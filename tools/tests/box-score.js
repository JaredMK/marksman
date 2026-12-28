// The final stats. First the counting, over plays from the whole playbook: every yard, catch and score adds up. Then the screen at the end of a Quick Play,
// Pass & play, Turkey Bowl and live game and a game by turns (a made-up server), and a saved game keeps its stats.
const assert = require('node:assert/strict');
const L = require('./lib'), { act, sleep } = L, TB = require('../../analysis/lib.js'), { A, B } = TB;
const seed = { turkeybowl: '{"tutDone":true}' };

function counting() {
  const oT = ['pie12', 'pie80', 'pie21', 'pie34'].map(k => B.ROSTER[k]), dT = ['gravy16', 'gravy24', 'gravy55', 'gravy99'].map(k => B.ROSTER[k]), ids = [oT, dT].map(t => t.map(p => p.id)), seen = {}, plays = [];
  const box = B.newBox(), want = { yards: 0, pass: 0, rush: 0, lost: 0, cmp: 0, att: 0, ints: 0, sacks: 0, pd: 0, td: 0, plays: 0 };
  for (const los of [20, 70]) for (const oF of B.OFF_FORMS) for (const dF of B.DEF_FORMS.slice(0, 3)) {
    const of = TB.offForm(oF.name, los), df = TB.defForm(dF.name, los);
    A.OFF_PLAYS.forEach((_, oi) => { const op = A.offPlan(oi, of, df.pts, los, TB.ON); if (!op) return;
      A.DEF_PLAYS.forEach((_, di) => { if ((oi + di) % 2) return; const run = B.runPlay(op, A.defPlan(di, df, of.pts, los, TB.DN), los, { lite: true }), r = run.result, g = B.advance(los, 1, r).gain, has = t => run.events.some(e => e.type === t);
        const kind = r.type === 'td' ? (has('catch') ? 'pass td' : 'run td') : r.type === 'incomplete' ? r.why : has('catch') ? 'catch' : r.type === 'int' || r.type === 'sack' ? r.type : 'run'; seen[kind] = (seen[kind] | 0) + 1;
        want.plays++; if (r.type === 'sack') { want.lost -= g; want.sacks++; } else if (has('catch') && r.type !== 'int') { want.pass += g; want.cmp++; } else if (!has('throw') && r.type !== 'incomplete') want.rush += g;
        if (has('throw') || has('throwaway')) want.att++; if (r.type === 'int') want.ints++; if (r.type === 'td') want.td++; if (r.why === 'breakup' || r.why === 'tipped') want.pd++; want.yards += g;
        B.tally(box, run, los, 1, 0, oT, dT); plays.push(r.type); }); });
  }
  const o = B.boxTeam(box, 0, ids), d = B.boxTeam(box, 1, ids), P = Object.values(box.pl), sum = k => P.reduce((n, p) => n + (p[k] | 0), 0);
  assert.deepEqual([o.yards, o.pass, o.rush, o.lost, o.cmp, o.att, o.plays, d.ints, d.sacks, d.pd], [want.yards, want.pass, want.rush, want.lost, want.cmp, want.att, want.plays, want.ints, want.sacks, want.pd]);
  assert.equal(sum('rec'), sum('cmp')); assert.equal(sum('cy'), sum('py')); assert.equal(sum('ctd'), sum('ptd')); assert.equal(sum('int'), sum('di')); assert.equal(sum('sk'), sum('ds')); assert.equal(sum('ptd') + sum('rtd'), want.td);
  for (const k of ['catch', 'run', 'int', 'sack', 'breakup', 'pass td', 'run td']) assert.ok(seen[k] > 0, 'the sample has a ' + k);
  assert.equal(d.plays, 0); return plays.length;
}

// what the screen says against the counts behind it, on all three tabs. Every touchdown on the scoreboard is somebody's
async function checkScreen(page, name) {
  const words = sel => page.evaluate(s => [...document.querySelectorAll(s)].map(d => [...d.querySelectorAll('img[alt]')].map(i => i.alt).filter(Boolean).join(' ')), sel);
  const v = await page.evaluate(() => { const g = BB.game, ids = g.teams.map(id => BB.teamPlayers(id).map(p => p.id)), t = [0, 1].map(i => BB.boxTeam(g.box, i, ids)), td = i => ids[i].reduce((n, id) => n + ((g.box.pl[id] || {}).ptd | 0) + ((g.box.pl[id] || {}).rtd | 0), 0); return { t, td: [td(0), td(1)], score: g.score, plays: t[0].plays + t[1].plays }; });
  assert.ok(v.plays > 0, name); assert.deepEqual(v.td, v.score, name + ': touchdowns match the score');
  const rows = await words('.bteam>div'); assert.ok(rows.includes(`${v.t[0].yards} TOTAL YARDS ${v.t[1].yards}`), name + ': ' + rows[1]); assert.ok(rows.includes(`${v.t[0].ints} INTERCEPTIONS ${v.t[1].ints}`));
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-teams.png` });
  for (const i of [0, 1]) { await act(page, 'boxTab', i); const r = await words('.bplay>div'); assert.equal(r.length - r.findIndex(x => x.startsWith('DEFENSE')), 5, name + ': four defenders');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}-players${i}.png` }); }
  const fits = await page.evaluate(() => { const c = document.querySelector('#cover'), w = c.getBoundingClientRect(), b = document.querySelector('#cover .bar button').getBoundingClientRect(); return { side: c.scrollWidth <= c.clientWidth, btn: b.bottom <= w.bottom && b.top >= w.top }; });
  assert.deepEqual(fits, { side: true, btn: true }, name + ': nothing runs off the side, buttons on screen');
  await act(page, 'boxTab', 'both');
}
async function game(name, start, opt = {}) {
  const t = await L.open({ seedStorage: seed, ...opt }), { page } = t;
  try { await start(page); await sleep(200); await checkScreen(page, name); assert.deepEqual(t.errors, []); } finally { await t.browser.close(); }
}
const end = async page => { await page.evaluate(() => BB.act.devEnd()); await fireUpdate(page); }, fireUpdate = page => L.fire(page, 'boxTab', 'both');

// two phones: the host and the guest count the same stats, and both see them at the end
async function live() {
  const t = await L.open({ seedStorage: seed }), host = t.page, ctx = host.context(), guest = await ctx.newPage(); guest.on('pageerror', e => t.errors.push(String(e.stack || e)));
  try {
    const url = L.ORIGIN + '/marksman/play/?transport=bc'; await host.goto(url); await guest.goto(url);
    for (const p of [host, guest]) { await act(p, 'friend'); await act(p, p === host ? 'netHost' : 'netJoinView'); }
    const code = await host.waitForFunction(() => BB.ui.net && BB.ui.net.code).then(h => h.jsonValue()); await guest.fill('#code', code); await act(guest, 'netJoin');
    const plays = `BB.game.box.t[0].plays + BB.game.box.t[1].plays`, first = new Function(`return BB.game.box && BB.ui.phase === 'result' && ${plays} === 1`), over = () => BB.ui.phase === 'over';
    await Promise.all([host, guest].map(p => L.autoPlay(p, first)));
    await host.evaluate(() => { BB.game.clock = 0.5; });      // the next play is the last, unless it ties: then the next score is
    await host.evaluate(() => { const g = BB.game, o = g.offense; if (g.score[0] === g.score[1]) { g.score[o]++; const id = BB.teamPlayers(g.teams[o])[0].id; (g.box.pl[id] = g.box.pl[id] || {}).rtd = 1; } });
    await Promise.all([host, guest].map(p => L.autoPlay(p, over)));
    const box = await Promise.all([host, guest].map(p => p.evaluate(() => JSON.stringify(BB.game.box)))); assert.equal(box[0], box[1], 'both phones have the same stats');
    for (const p of [host, guest]) await checkScreen(p, 'live' + (p === host ? 'Host' : 'Guest')); assert.deepEqual(t.errors, []);
  } finally { await t.browser.close(); }
}
// a game by turns: this phone replays only the last play, and the stats still cover all of them, both sides', missed turns left out
async function turns() {
  const los = 20, of = TB.offForm(B.OFF_FORMS[0].name, los), df = TB.defForm(B.DEF_FORMS[0].name, los), after = { score: [1, 0], used: [5, 4], offense: 1, down: 1, los: 15 }, plays = [];
  for (let i = 0; plays.length < 9; i++) { const off = A.offPlan(i % A.OFF_PLAYS.length, of, df.pts, los, TB.ON); if (!off) continue; const def = A.defPlan(i % A.DEF_PLAYS.length, df, of.pts, los, TB.DN), n = plays.length;
    plays.push({ turn: n + 1, play: n === 4 ? { missed: 0, los, down: 1, offense: 0, after } : { off, def, los, down: 1, offense: n % 2, result: B.runPlay(off, def, los, { lite: true }).result, after } }); }
  const ran = plays.filter(p => p.play.result), td = [0, 1].map(i => ran.filter(p => p.play.offense === i && p.play.result.type === 'td').length), yards = [0, 1].map(i => ran.filter(p => p.play.offense === i).reduce((n, p) => n + B.advance(los, 1, p.play.result).gain, 0));
  after.score = td; const g = { id: 'g1', me: 0, status: 'done', rated: false, rules: { hours: 24, downs: 20 }, state: after, turn: 10, turn_at: new Date().toISOString(), winner: 0, reason: 'downs', opp: { id: 'u2', username: 'Rival', colors: 1, rating: 1000 } };
  const s = { at: 'x', rt: 'x', exp: Date.now() + 9e6, id: 'u1' }, t = await L.open({ seedStorage: seed }), { page } = t; let asked = '';
  const say = (re, body) => page.context().route(re, r => { if (/game_plays/.test(r.request().url())) asked = r.request().url(); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }); });
  try {
    await say(/rest\/v1\/profiles/, [{ id: 'u1', username: 'Me', colors: 0, rating: 1000, wins: 0, games: 0 }]); await say(/rpc\/my_games/, { games: [g] }); await say(/functions\/v1\/online/, { game: g, me: 0, sent: false, last: plays[8] }); await say(/rest\/v1\/game_plays/, plays);
    await page.evaluate(a => localStorage.setItem('turkeybowl.acct', a), JSON.stringify(s)); await page.goto(L.ORIGIN + '/marksman/play/?games'); await page.waitForSelector('[data-a="gDo"]'); await act(page, 'gDo', 'open:g1'); await page.waitForFunction(() => BB.ui.phase !== 'on');
    await L.autoPlay(page, () => BB.ui.phase === 'over'); await page.waitForSelector('.bscore'); assert.match(asked, /game_id=eq\.g1/);
    assert.deepEqual(await page.evaluate(() => [0, 1].map(i => BB.game.box.t[i].plays)), [0, 1].map(i => ran.filter(p => p.play.offense === i).length));
    const got = await page.evaluate(() => { const ids = BB.game.teams.map(id => BB.teamPlayers(id).map(p => p.id)); return [0, 1].map(i => BB.boxTeam(BB.game.box, i, ids).yards); }); assert.deepEqual(got, yards);
    await checkScreen(page, 'turns'); assert.deepEqual(t.errors, []);
  } finally { await t.browser.close(); }
}

(async () => {
  const n = counting();
  await game('quick', async page => {      // real downs through the buttons, a reload in the middle, then on to the end
    await act(page, 'levels'); await act(page, 'quick', 'easy'); const downs = k => new Function(`return BB.ui.phase === 'result' && BB.game.box.t[0].plays + BB.game.box.t[1].plays >= ${k}`);
    await L.autoPlay(page, downs(2)); const was = await page.evaluate(() => JSON.stringify(BB.game.box));
    await page.reload(); await act(page, 'saveGo'); assert.equal(await page.evaluate(() => JSON.stringify(BB.game.box)), was, 'a saved game keeps its stats');
    await L.autoPlay(page, downs(3)); await end(page);
  });
  await game('pass', async page => { await act(page, 'friend'); await act(page, 'ppView'); await page.fill('#pp0', 'THE GRANDMAS'); await act(page, 'ppGo'); await end(page); }, { width: 320, height: 568 });
  await game('tour', async page => {
    await act(page, 'tour'); await act(page, 'tStart'); await page.evaluate(() => BB.act.devJump(2)); await L.fire(page, 'boxTab', 'both'); await act(page, 'tPlay'); await sleep(200); await act(page, 'tKick');
    await page.waitForFunction(() => BB.game.tour && BB.game.final); await end(page); assert.equal(await page.locator('[data-a="tNext"]').count(), 1);
    await page.reload(); await act(page, 'tCont');      // the finished game's stats are still there after a reload
  });
  await live(); await turns();
  const old = { win: 'either', score: [0, 1], teams: ['pie', 'gravy'], cpu: { side: 1, level: 'easy' }, offense: 1, down: 2, los: 20 };      // saved before there were stats: half a game's would mislead, so none
  const o = await L.open({ seedStorage: { ...seed, 'turkeybowl.game': JSON.stringify({ v: 1, mode: 'cpu', game: old }) } }); await act(o.page, 'saveGo'); await end(o.page);
  assert.deepEqual(await o.page.evaluate(() => [BB.ui.phase, BB.game.box, document.querySelectorAll('.bscore').length]), ['over', null, 0]); assert.deepEqual(o.errors, []); await o.browser.close();
  console.log(`PASS final stats: ${n} plays add up; Quick Play, Pass & play, Turkey Bowl, live, by turns, saved games`);
})().catch(e => { console.error(e); process.exit(1); });
