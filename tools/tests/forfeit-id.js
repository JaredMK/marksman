// Play by turns: Forfeit names the game by its id. The list is refreshed (and reordered) between "Forfeit" and "Sure?", and the game that was tapped is the one forfeited.
const assert = require('node:assert/strict');
const L = require('./lib');

(async () => {
  const mk = (id, name) => ({ id, me: 0, status: 'active', rated: true, sent: true, rules: { hours: 24, downs: 20 }, state: { score: [0, 0], used: [0, 0], offense: 0, down: 1, los: 15 }, turn: 1, turn_at: new Date().toISOString(), winner: null, opp: { id: 'u-' + id, username: name, colors: 1, rating: 1000 } });
  const a = mk('game-a', 'Alpha'), b = mk('game-b', 'Bravo'); let list = [a, b]; const sent = [];
  const t = await L.open({ seedStorage: { turkeybowl: '{"tutDone":true}' } }), { page } = t;
  const say = (re, body) => page.context().route(re, r => { if (/game_forfeit/.test(r.request().url())) sent.push(JSON.parse(r.request().postData()).p_game); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(typeof body === 'function' ? body() : body) }); });
  await say(/rest\/v1\/profiles/, [{ id: 'u1', username: 'Me', colors: 0, rating: 1000, wins: 0, games: 0 }]); await say(/rpc\/my_games/, () => ({ games: list })); await say(/rpc\/game_forfeit/, {});
  await page.evaluate(s => localStorage.setItem('turkeybowl.acct', s), JSON.stringify({ at: 'x', rt: 'x', exp: Date.now() + 9e6, id: 'u1' }));
  await page.goto(L.ORIGIN + '/marksman/play/?games'); await page.waitForSelector('[data-a="gDo"]');
  await L.act(page, 'gDo', 'quit:game-b');                                   // Forfeit on Bravo: asks "Sure?"
  assert.deepEqual(sent, []);
  list = [b, a]; await page.evaluate(() => BB.ui.on.list.games.reverse());   // the list comes back in another order before the second tap
  await L.act(page, 'gDo', 'quit:game-b'); await L.sleep(400);
  assert.deepEqual(sent, ['game-b']);
  L.done(t.errors, t.browser, true, 'forfeit: the tapped game is the one forfeited after the list reorders');
})().catch(e => { console.error(e); process.exit(1); });
