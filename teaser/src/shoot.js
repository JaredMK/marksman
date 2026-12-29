// Film one take: node shoot.js <as|rl> <title|hero|def|draft|wish|g2|legs> [nofilm]
const D = require('./lib/director.js'), H = D.H, fs = require('fs');
const fmt = process.argv[2] || 'as', take = process.argv[3] || 'title', film = process.argv[4] !== 'nofilm';
const S = 21, WISH = 'joe,rose,zoe,danny'.split(','), dir = `out/${fmt}/${take}`;
const CANON = { hero: [[4.6, 36.47], [7.87, 40.83], [4.53, 47.34], [4.46, 63.86]], zone: { x: 13, y: 47, r: 8 }, blitz: [[10.48, 34.22], [11.95, 33.06], [12.88, 29.84]] };
const start = () => D.start(dir, Object.assign({ shoot: false }, D.SIZES[fmt]));
const P = async T => T.page.evaluate(() => ({ off: BB.ui.offPlan.players.map(q => ({ x: q.x, y: q.y })), def: BB.ui.defPlan.players.map(q => ({ x: q.x, y: q.y })) }));
const tapAt = async (T, q, hold = 3, after = 4) => { await T.tap(...await T.fieldPx(q), hold); await T.f(after); };
const on = T => { T.shoot = film; Object.assign(T.hot, { a: 0, ring: 0, down: false }); };      // camera on, with no trace of the taps made off camera
// run the play that has just been locked: marks for the snap, the key event and the result panel
async function runPlay(T, key, extra) {
  const p = T.page; let ph = '', n = 0;
  for (;;) { await T.f(1); n++; const s = await p.evaluate(() => ({ ph: BB.ui.phase, t: BB.ui.pb ? BB.ui.pb.t : 0, dur: BB.ui.run ? BB.ui.run.dur : 0, r: BB.ui.run && BB.ui.run.result.type }));
    if (s.ph === 'play' && ph !== 'play') T.mark('snap'); if (s.ph === 'play' && s.dur && s.t >= s.dur && T.marks[key] == null) { T.mark(key); T.notes = Object.assign(T.notes || {}, { result: s.r, dur: s.dur }); }
    if (s.ph === 'result') { T.mark('result'); break; } ph = s.ph; if (n > 900) throw new Error('the play never ended'); }
  await T.f(extra);
}
const TAKES = {
  async title(T) { const p = T.page;
    await p.addStyleTag({ content: '#menu{visibility:hidden!important}' }); await T.skip(600);
    on(T); T.mark('start'); await T.f(170); },
  async hero(T) { const p = T.page;
    await D.draftTo(T, S); await D.draftAll(T, WISH); await D.toFinal(T); await D.kickoff(T);
    await D.stage(T, { score: [1, 1], clock: 40, down: 2, los: 36, offense: 0, deal: 2 }); await D.aiSeed(T, 1); await H.fire(p, 'form', 0); await H.fire(p, 'lockForm'); await T.skip(300);
    const pos = await P(T);
    await tapAt(T, pos.off[3]); await T.tapBtn('preset', 'block'); await T.f(4); await tapAt(T, pos.off[1]); await T.tapBtn('preset', 'block'); await T.f(4); await tapAt(T, pos.off[2]);      // Nana Rose and Danny escort; Zoe is next
    await T.skip(400); on(T); T.mark("start"); await T.f(60);
    const top = await p.evaluate(() => document.getElementById('cv').getBoundingClientRect().top + 40);
    T.mark('draw'); await T.drag([pos.off[2], { x: 8, y: 41 }, { x: 4.5, y: 47.5 }, { x: 4.5, y: 64 }], 32, { minY: top }); T.mark('drawn');
    await p.evaluate(c => { BB.ui.offPlan.players[2].assign.pts = c.map(q => ({ x: q[0], y: q[1] })); BB.planChanged(true); }, CANON.hero);
    await T.f(22); T.mark('qb'); if ((await T.state()).step !== 'qb') throw new Error('not on the QB step');
    await tapAt(T, pos.off[2], 3, 26); T.mark("read");
    const ev = await D.evalPlay(p); console.log('PLAY', JSON.stringify(ev.r), JSON.stringify(ev.ev.map(e => e.type + '@' + e.t))); if (ev.r.type !== 'td') throw new Error('not a touchdown');
    T.mark('hike'); await T.tapBtn('lock'); await runPlay(T, 'td', 110); },
  async def(T) { const p = T.page;
    await D.draftTo(T, S); await D.draftAll(T, WISH); await D.toFinal(T); await D.kickoff(T);
    await p.evaluate(() => { BB.game.used.refresh[1] = Math.max(1, BB.game.used.refresh[1]); }); await D.stage(T, { score: [2, 1], clock: 20, down: 4, los: 33, offense: 1, deal: 1 }); await D.aiSeed(T, 3); await p.evaluate(() => { const i = BB.ui.offForms.findIndex(f => f.name === 'Twins'); if (i < 0) throw new Error('Twins was not dealt: ' + BB.ui.offForms.map(f => f.name)); BB.ui.offPick = i; }); console.log('CPUFORM', await p.evaluate(() => JSON.stringify([BB.ui.offForms.map(f => f.name + (f.mirror ? '*' : '')), BB.ui.offPick, BB.game.used, BB.ui.phase]))); await H.fire(p, 'form', 0); await H.fire(p, 'lockForm'); await T.skip(300);
    const pos = await P(T);
    await T.tapBtn('sel', 1); await T.f(3); await tapAt(T, pos.off[1]); await T.tapBtn('sel', 2); await T.f(3); await tapAt(T, pos.off[3]); await T.tapBtn('sel', 3); await T.f(3);
    await T.skip(400); on(T); T.mark('start'); await T.f(40);
    T.mark('zone'); await T.drag([{ x: 13, y: 47 }, { x: 18.66, y: 52.66 }], 16); await p.evaluate(z => { Object.assign(BB.ui.defPlan.players[3].assign, z); BB.planChanged(true); }, CANON.zone); await T.f(12);
    T.mark('blitz'); await T.drag([pos.def[0], { x: 12, y: 33 }, { x: 13, y: 29.5 }], 13); await p.evaluate(c => { BB.ui.defPlan.players[0].assign.pts = c.map(q => ({ x: q[0], y: q[1] })); BB.planChanged(true); }, CANON.blitz); await T.f(14);
    console.log('jobs', JSON.stringify(await p.evaluate(() => BB.ui.defPlan.players.map(q => q.assign && q.assign.type + (q.assign.target != null ? '>' + q.assign.target : '')))));
    T.mark('lock'); await T.tapBtn('lock'); await runPlay(T, 'int', 100);
    console.log('OFF', await p.evaluate(() => JSON.stringify([BB.ui.offForms[BB.ui.offPick].name, BB.ui.offPlan.playType, BB.ui.offPlan.reads, BB.ui.offPlan.hold, BB.ui.offPlan.players.map(q => [q.x, q.y, q.assign && q.assign.type, q.assign && q.assign.preset, q.assign && q.assign.pts])]))); console.log('DEF', await p.evaluate(() => JSON.stringify(BB.ui.defPlan.players.map(q => [q.x, q.y, q.assign]))), 'EV', await p.evaluate(() => JSON.stringify(BB.ui.run.events.map(e => e.type + '@' + e.t.toFixed(2)))));
    if (T.notes.result !== 'int') throw new Error('not an interception: ' + T.notes.result);
    T.shoot = false; await H.fire(p, 'devEnd'); await T.skip(300); on(T); T.mark('over'); await T.f(70);
    T.mark('continue'); await T.tapBtn('tNext'); await T.f(6); T.mark('champs'); await T.f(170); },
  async draft(T) { const p = T.page;
    await D.draftTo(T, S); await H.fire(p, 'tRevX'); await T.skip(300);
    for (let g = 0; g < 400; g++) { const st = await p.evaluate(() => { const t = BB.ui.tour, on = BB.TOUR.onClock(t); return { on, human: on >= 0 && t.teams[on].human, pool: BB.TOUR.pool(t), round: Math.floor(t.pick / 8) }; });
      if (st.human && st.pool.includes('joe')) break; if (st.on < 0) throw new Error('the draft ended');
      if (st.human) { await H.fire(p, 'tPick', WISH.slice(1).find(w => st.pool.includes(w))); await T.skip(150); } else { await H.fire(p, 'tSkipPicks'); await T.skip(250); } }
    await T.skip(1200); console.log('buttons', (await H.buttons(p)).join(' ').slice(0, 400));
    on(T); T.mark('start'); await T.f(26); T.mark('row'); await T.tapBtn('tRow', 'joe', 3); await T.f(16); T.mark('pick'); await T.tapBtn('tPick', 'joe', 3); await T.f(80); },
  async wish(T) { const p = T.page;      // the first-round game: seed 21 gives my crew the ball there (who gets it is set by the bracket, not by chance)
    await D.draftTo(T, S); await D.draftAll(T, WISH); if (process.argv[5] === 'final') await D.toFinal(T); if (process.argv[5] === 'semi') { await H.fire(p, 'devJump', 1); await T.skip(300); } await H.fire(p, 'tPlay'); await T.skip(200); await H.fire(p, 'tKick'); await T.skip(100);
    const who = await p.evaluate(() => [BB.game.offense, BB.ui.phase, BB.game.teams.map(id => BB.teamNames ? id : id)]); console.log('offense', JSON.stringify(who)); if (who[0] !== 0) throw new Error('the other crew won the wishbone');
    on(T); T.mark('start'); await T.f(50); T.mark('pull'); const b = await p.evaluate(() => { const r = document.getElementById('cv').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.3]; }); await T.tap(b[0], b[1], 3); await T.f(120); },
  async g2(T) { const p = T.page;
    await D.draftTo(T, S); await D.draftAll(T, WISH); await D.toFinal(T); await D.kickoff(T);
    await D.stage(T, { score: [1, 1], clock: 121, down: 1, los: 30, offense: 0, deal: 2 }); await D.aiSeed(T, 5); await H.fire(p, 'form', 0); await H.fire(p, 'lockForm'); await T.skip(300);
    await p.evaluate(() => { const P = BB.ui.offPlan; P.players[1].assign = BB.presetRoute('out', P.players[1], BB.ui.los, false); P.players[2].assign = BB.presetRoute('slant', P.players[2], BB.ui.los, false); P.players[3].assign = { type: 'block', protect: 0 }; P.reads = [2, 1]; BB.planChanged(true); });
    await H.fire(p, 'lock'); await T.skipUntil(() => BB.ui.phase === 'result', 20000); await T.skip(500);
    console.log(JSON.stringify(await p.evaluate(() => ({ clock: BB.game.clock, say: BB.game.say, r: BB.ui.run.result.type }))));
    on(T); T.mark('start'); await H.fire(p, 'next'); await T.f(160); },
  async legs(T) { const p = T.page;
    await D.draftTo(T, S); await D.draftAll(T, WISH); await D.kickoff(T); await p.evaluate(() => { BB.game.score = [3, 0]; }); await H.fire(p, 'devEnd'); await T.skip(600);
    await H.fire(p, 'tNext'); await T.skip(400); for (let i = 0; i < 14 && await p.evaluate(() => BB.ui.phase) !== 'tLegs'; i++) { await H.fire(p, 'tSimSkip'); await T.skip(300); }
    await T.skip(500); on(T); T.mark('start'); await T.f(20);
    for (const v of ['zoe.speed', 'zoe.catching', 'danny.catching', 'rose.catching']) { await T.tapBtn('tLeg', v, 3); await T.f(7); }
    await T.f(6); T.mark('done'); await T.tapBtn('tLegsDone', null, 3); T.mark('feast'); await T.f(130); },
};
(async () => {
  const t0 = Date.now(), T = await start(); if (film) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
  try { await TAKES[take](T); } catch (e) { console.error('FAILED', e.message); console.error('errors', T.errors); await T.browser.close(); process.exit(1); }
  const r = await T.end(); console.log(fmt, take, 'frames', r.frames, 'marks', JSON.stringify(r.marks), 'blanks', T.blanks || 0, 'errors', r.errors.length, 'sec', ((Date.now() - t0) / 1000).toFixed(1));
})();
