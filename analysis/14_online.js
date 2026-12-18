// Play-by-turns integration checks for two dedicated accounts on an isolated Supabase project.
// See tools/tests/README.md for configuration.
'use strict';

const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: delay } = require('node:timers/promises');

const productionRef = 'uksgncqhstamacsyynim';
const teams = ['pie', 'gravy'];

function testOrigin(env) {
  if (!env.TB_TEST_API_URL) throw new Error('Set TB_TEST_API_URL to an isolated test Supabase URL.');
  const url = new URL(env.TB_TEST_API_URL);
  const stagingRef = env.TB_TEST_STAGING_REF;
  if (url.hostname.startsWith(productionRef + '.') || stagingRef === productionRef) {
    throw new Error('Refusing to test against production.');
  }
  const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
  const staging = /^[a-z0-9]{20}$/.test(stagingRef || '') &&
    url.hostname === `${stagingRef}.supabase.co` && url.protocol === 'https:' && !url.port;
  if (!(loopback && ['http:', 'https:'].includes(url.protocol)) && !staging) {
    throw new Error('Use loopback or an explicitly named Supabase staging project.');
  }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('TB_TEST_API_URL must contain just the origin.');
  }
  return url.origin;
}

function loadGame(file) {
  const source = fs.readFileSync(file, 'utf8').match(/<script>([\s\S]*?)<\/script>/)?.[1];
  const marker = "(typeof window !== 'undefined' ? window : globalThis).BB = BB;";
  const cut = source?.indexOf(marker);
  if (cut == null || cut < 0) throw new Error('Game simulation source not found.');
  return new Function(source.slice(0, cut) + '\nreturn BB;')();
}

function apiClient(origin, key) {
  return async (endpoint, token, body, method = 'POST') => {
    const response = await fetch(origin + endpoint, {
      method,
      headers: {
        apikey: key,
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(`${method} ${endpoint.split('?')[0]} returned ${response.status}`);
      error.status = response.status;
      error.rpcMessage = result?.message;
      throw error;
    }
    return result;
  };
}

function makePlans(BB, game, n) {
  const { los, offense } = game.state;
  const off = BB.makeOffPlan(game.forms.off, BB.teamNames(teams[offense], 'off'));
  const def = BB.makeDefPlan(game.forms.def, BB.teamNames(teams[1 - offense], 'def'));
  const presets = ['go', 'slant', 'out', 'post'];
  for (const [i, player] of off.players.entries()) {
    if (!i) continue;
    player.assign = BB.presetRoute(presets[(i + n) % presets.length], player, los, false);
    off.reads.push(i);
  }
  for (const [i, player] of def.players.entries()) {
    player.assign = i < off.players.length - 1
      ? { type: 'man', target: i + 1 }
      : { type: 'zone', x: BB.CONFIG.field.width / 2, y: los + 12, r: 5 };
  }
  return [off, def];
}

async function playGame(BB, call, gameId, tokens) {
  const gameCall = (i, action, data = {}) =>
    call('/functions/v1/online', tokens[i], { action, game: gameId, ...data });
  const open = i => gameCall(i, 'open');
  const submit = (i, turn, plan) => gameCall(i, 'plan', { turn, plan });
  let views = await Promise.all([open(0), open(1)]);
  assert.equal(views[0].game.status, 'active', 'Accepted challenge did not start');
  assert.deepEqual(views.map(view => view.me), [0, 1]);
  const budget = views[0].game.rules.downs;
  assert.ok(Number.isInteger(budget) && budget > 0, 'Invalid turn budget');

  let sequential = false;
  let simultaneous = false;
  for (let n = 0; n < 2 * budget; n++) {
    const { game } = views[0];
    const { turn } = game;
    const [off, def] = makePlans(BB, game, n);
    const plans = game.state.offense === 0 ? [off, def] : [def, off];
    const first = n % 2;
    const second = 1 - first;
    if (n % 3 === 1) {
      await Promise.all([submit(0, turn, plans[0]), submit(1, turn, plans[1])]);
      simultaneous = true;
    } else {
      const reply = await submit(first, turn, plans[first]);
      assert.equal(reply.game.turn, turn, 'The first plan advanced the turn');
      assert.equal(reply.sent, true, 'The first plan was not saved');
      const query = `/rest/v1/game_plans?game_id=eq.${encodeURIComponent(gameId)}&turn=eq.${turn}&select=turn`;
      const [own, other] = await Promise.all([
        call(query, tokens[first], undefined, 'GET'),
        call(query, tokens[second], undefined, 'GET'),
      ]);
      assert.deepEqual(own, [{ turn }], 'A player must see their submitted turn');
      assert.deepEqual(other, [], 'The other player must not see a submitted turn');
      await submit(second, turn, plans[second]);
      sequential = true;
    }

    for (let attempt = 0; attempt < 8; attempt++) {
      views = await Promise.all([open(0), open(1)]);
      if (views.every(view => view.game.turn > turn)) break;
      await delay(500);
    }
    for (const view of views) {
      assert.equal(view.game.turn, turn + 1, 'Both plans must advance exactly one turn');
      assert.equal(view.last?.turn, turn, 'The resolved play must be visible to both players');
    }
    assert.deepEqual(views[0].last, views[1].last, 'Both players must see the same replay');
    assert.deepEqual(views[0].game.state, views[1].game.state, 'Both players must see the same game state');
    const play = views[0].last.play;
    const { result } = BB.runPlay(play.off, play.def, play.los, {
      lite: true,
      offTeam: BB.teamPlayers(teams[play.offense], 'off'),
      defTeam: BB.teamPlayers(teams[1 - play.offense], 'def'),
    });
    assert.deepEqual(JSON.parse(JSON.stringify(result)), play.result, 'The local replay differs from the server result');
    if (views[0].game.status === 'done') {
      assert.equal(views[1].game.status, 'done');
      assert.ok(sequential && simultaneous, 'The game ended before both submission paths ran');
      return n + 1;
    }
    assert.equal(views[0].game.status, 'active');
  }
  assert.fail('The game exceeded both players’ turn budgets');
}

async function main() {
  const origin = testOrigin(process.env);
  const { TB_TEST_API_KEY: key } = process.env;
  const emails = [process.env.TB_TEST_EMAIL_A, process.env.TB_TEST_EMAIL_B];
  const passwords = [process.env.TB_TEST_PASSWORD_A, process.env.TB_TEST_PASSWORD_B];
  if (!key || emails.some(email => !email) || passwords.some(password => !passwords) ||
      emails[0].toLowerCase() === emails[1].toLowerCase()) {
    throw new Error('Set TB_TEST_API_KEY and distinct TB_TEST_EMAIL_A/B with TB_TEST_PASSWORD_A/B.');
  }
  const BB = loadGame(process.argv[2] || path.join(__dirname, '..', 'play', 'index.html'));
  const call = apiClient(origin, key);
  const sessions = await Promise.all(emails.map((email, i) =>
    call('/auth/v1/token?grant_type=password', null, { email, password: passwords[i] })));
  assert.ok(sessions.every(session => session?.access_token && session.user?.id), 'Test account sign-in failed');
  const ids = sessions.map(session => session.user.id);
  assert.notEqual(ids[0], ids[1], 'Two separate test accounts are required');
  const tokens = sessions.map(session => session.access_token);
  const rpc = (i, fn, args = {}) => call('/rest/v1/rpc/' + fn, tokens[i], args);
  const suffix = randomBytes(3).toString('hex');
  const names = [`TestA${suffix}`, `TestB${suffix}`];
  for (const [i, name] of names.entries()) {
    const profile = await rpc(i, 'set_profile', { p_username: name, p_colors: i });
    assert.equal(profile.username, name);
  }
  await assert.rejects(rpc(1, 'set_profile', { p_username: 'A_B', p_colors: 1 }), {
    status: 400, rpcMessage: 'Names are 3 to 14 letters and numbers',
  });

  let gameId;
  let blocked = false;
  try {
    assert.equal(await rpc(0, 'friend_request', { p_username: names[1] }), 'sent');
    const pending = (await rpc(1, 'my_friends')).friends.find(friend => friend.id === ids[0]);
    assert.ok(pending?.incoming && pending.status === 'pending', 'Friend request was not received');
    await rpc(1, 'friend_respond', { p_user: ids[0], p_accept: true });
    const accepted = (await rpc(0, 'my_friends')).friends.find(friend => friend.id === ids[1]);
    assert.equal(accepted?.status, 'accepted');
    gameId = await rpc(0, 'challenge', { p_user: ids[1] });
    assert.ok(typeof gameId === 'string' && gameId.length, 'Challenge did not return a game ID');
    await rpc(1, 'challenge_respond', { p_game: gameId, p_accept: true });
    const turns = await playGame(BB, call, gameId, tokens);

    await rpc(1, 'block_user', { p_user: ids[0] });
    blocked = true;
    const friends = await rpc(1, 'my_friends');
    assert.ok(friends.blocked.some(player => player.id === ids[0]));
    assert.ok(!friends.friends.some(player => player.id === ids[0]));
    await assert.rejects(rpc(0, 'challenge_name', { p_username: names[1] }), {
      status: 400, rpcMessage: 'No such player',
    });
    await assert.rejects(rpc(0, 'friend_request', { p_username: names[1] }), {
      status: 400, rpcMessage: 'No such player',
    });
    console.log(`PASS online: ${turns} turns, simultaneous submission, replay parity, private plans and blocks`);
  } finally {
    const cleanup = [
      rpc(0, 'friend_remove', { p_user: ids[1] }),
      ...(blocked ? [rpc(1, 'unblock_user', { p_user: ids[0] })] : []),
      ...(gameId ? [rpc(0, 'game_forfeit', { p_game: gameId })] : []),
    ];
    const failures = (await Promise.allSettled(cleanup)).filter(result => result.status === 'rejected');
    if (failures.length) {
      console.error('Cleanup failed. Remove the dedicated test accounts in the test project.');
      process.exitCode = 1;
    }
  }
}

main().catch(error => {
  console.error('FAIL online:', error.message);
  process.exitCode = 1;
});
