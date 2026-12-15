// Play by turns, end to end against the live server (see analysis/ONLINE.md): friends, a challenge, a whole game through the edge function,
// each replay re-run here with the game's own sim and compared, and the privacy rules (an opponent's plan is unreadable, direct writes refused).
// Needs two throwaway email/password users in the turkey-bowl project (create them in the dashboard):  tbtest1@example.com, tbtest2@example.com, password below.
// Run:  node analysis/14_online.js [path to play/index.html]   Delete the two users (and their rows) afterwards.
// end-to-end server test: two accounts, friends, challenge, play a whole game by turns through the edge function
const API = 'https://uksgncqhstamacsyynim.supabase.co', KEY = 'sb_publishable_jBpfVLGpxx66gsnJGEnl-g_D6AtfJ6m', PW = 'tb-Test-94-pw!';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'play', 'index.html'), 'utf8'), src = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const BB = new Function(src.slice(0, src.indexOf("(typeof window !== 'undefined' ? window : globalThis).BB = BB;")) + '\nreturn BB;')();
async function call(url, tok, body, method = 'POST') { const r = await fetch(API + url, { method, headers: { apikey: KEY, Authorization: 'Bearer ' + (tok || KEY), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), t = await r.text(); let j; try { j = t ? JSON.parse(t) : null; } catch (e) { j = t; } if (!r.ok) throw new Error(url + ' ' + r.status + ' ' + t.slice(0, 300)); return j; }
const login = async e => (await call('/auth/v1/token?grant_type=password', null, { email: e, password: PW })).access_token;
const rpc = (tok, fn, a = {}) => call('/rest/v1/rpc/' + fn, tok, a), fnc = (tok, b) => call('/functions/v1/online', tok, b);
(async () => {
  const t = [await login('tbtest1@example.com'), await login('tbtest2@example.com')];
  console.log('profiles', (await rpc(t[0], 'set_profile', { p_username: 'TestOne', p_colors: 0 })).username, (await rpc(t[1], 'set_profile', { p_username: 'Test_Two', p_colors: 4 })).username);
  for (const bad of ['sh1t_head', 'ab', 'TESTONE']) try { await rpc(t[1], 'set_profile', { p_username: bad, p_colors: 1 }); console.log('!! accepted', bad); } catch (e) { console.log('refused', bad, '->', JSON.parse(e.message.slice(e.message.indexOf('{'))).message); }
  console.log('request', await rpc(t[0], 'friend_request', { p_username: 'test_two' }));
  const f1 = await rpc(t[1], 'my_friends'); console.log('incoming', f1.friends.map(f => [f.username, f.status, f.incoming]));
  await rpc(t[1], 'friend_respond', { p_user: f1.friends[0].id, p_accept: true });
  const f0 = await rpc(t[0], 'my_friends'); console.log('friends', f0.friends.map(f => [f.username, f.status]));
  // clear any earlier game
  for (const k of [0, 1]) for (const g of (await rpc(t[k], 'my_games')).games) if (g.status !== 'done') await rpc(t[k], 'game_forfeit', { p_game: g.id });
  const gid = await rpc(t[0], 'challenge', { p_user: f0.friends[0].id }); console.log('challenge', gid);
  await rpc(t[1], 'challenge_respond', { p_game: gid, p_accept: true });
  // the opponent's plan must not be readable
  let n = 0, t0 = Date.now(), secret = 'ok';
  for (;;) {
    const v = [await fnc(t[0], { action: 'open', game: gid }), await fnc(t[1], { action: 'open', game: gid })], g = v[0].game;
    if (g.status !== 'active') { console.log('OVER', g.status, 'winner', g.winner, g.reason, JSON.stringify(g.state), 'turns', g.turn - 1, 'delta', JSON.stringify(g.delta)); break; }
    const st = g.state, o = st.offense, ids = ['pie', 'gravy'];
    const ctx = { los: st.los, down: st.down, level: 'hard', mem: BB.AI.newMemory ? BB.AI.newMemory() : null };
    const offP = BB.makeOffPlan(g.forms.off, BB.teamNames(ids[o], 'off')), defP = BB.makeDefPlan(g.forms.def, BB.teamNames(ids[1 - o], 'def'));
    // simple plans: everyone runs a go/slant, QB reads all; defense mans up
    offP.players.forEach((p, i) => { if (i) p.assign = BB.presetRoute(['go', 'slant', 'out', 'post'][(i + n) % 4], p, st.los, false); }); offP.reads = [1, 2, 3];
    defP.players.forEach((p, i) => { p.assign = i < 3 ? { type: 'man', target: i + 1 } : { type: 'zone', x: 13, y: st.los + 12, r: 5 }; });
    const first = n % 2, second = 1 - first, planOf = k => k === o ? offP : defP;
    const a = await fnc(t[first], { action: 'plan', game: gid, turn: g.turn, plan: planOf(first) });
    if (a.game.turn !== g.turn || !a.sent) { console.log('!! first plan resolved early', a.game.turn, a.sent); }
    // privacy: the second player tries to read the first one's plan
    const peek = await call(`/rest/v1/game_plans?game_id=eq.${gid}&select=*`, t[second], null, 'GET'); if (peek.length) secret = 'LEAK';
    const own = await call(`/rest/v1/game_plans?game_id=eq.${gid}&select=turn`, t[first], null, 'GET'); if (own.length !== 1) secret = 'own plan not visible';
    const b = await fnc(t[second], { action: 'plan', game: gid, turn: g.turn, plan: planOf(second) });
    const pl = b.last.play, local = BB.runPlay(pl.off, pl.def, pl.los, { offTeam: BB.teamPlayers(ids[pl.offense], 'off'), defTeam: BB.teamPlayers(ids[1 - pl.offense], 'def') }).result;
    const norm = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])), same = norm(local) === norm(pl.result); if (!same) console.log(norm(local), norm(pl.result));
    n++; if (n <= 2 || !same) console.log(`turn ${g.turn} off=${o} ${st.down}&${st.los} -> ${pl.result.type} y=${pl.result.y == null ? '' : pl.result.y.toFixed(1)} after=${JSON.stringify(pl.after)} replay=${same ? 'same' : 'DIFFERENT'}`);
    if (n > 60) { console.log('too long'); break; }
  }
  console.log('plans private:', secret, '| turns', n, '| ms/turn', Math.round((Date.now() - t0) / n));
  try { await call(`/rest/v1/rpc/srv_plans`, t[0], { p_game: gid, p_turn: 1 }); console.log('!! srv_plans callable'); } catch (e) { console.log('srv door closed:', e.message.slice(0, 60)); }
  try { await call('/rest/v1/games?id=eq.' + gid, t[0], { winner: 0 }, 'PATCH'); const g = (await call('/rest/v1/games?id=eq.' + gid + '&select=winner,status', t[0], null, 'GET'))[0]; console.log('direct write ->', JSON.stringify(g)); } catch (e) { console.log('direct write refused:', e.message.slice(0, 80)); }
  console.log('anon reads profiles:', (await call('/rest/v1/profiles?select=username', null, null, 'GET')).length);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
