// A playtester's way of beating the computer, played by a bot, to measure a computer level against it.
// Built from one tester's 67 Hard games (Dec 2026): on defense, the nearest man rushes, the next plays man, two deep zones, from Tight / Blitz look / Box when offered;
// on offense, three routes, nobody blocks, and a Live throw at the best moment to the best man (the bot tries a grid of moments and men and keeps the best, which gains what the tester gained: about 9.5 yards a play).
//
//   node analysis/15_playtester.js play/index.html 48 hard mix oracle=1 zy=11 carry
//   args: the page to test, games, level, then flags. mix: random routes. oracle=1: best-moment Live thrower. jit=0.3: his tap lands up to 0.3 s early or late (misses about 1 throw in 4, as the tester does). zy=11: depth of the bot's two zones.
//   hard.<setting>=<n>: one of CONFIG.ai.hard's numbers, changed for this run. carry: the computer keeps its scouting from game to game, as it does on a phone. defOnly / offOnly: measure one side of the ball.
// Hard against this bot, in games won by Hard:
//   before it kept the plays you draw (Dec 22):                          0 of 24
//   keeping them, zones only against a Live thrower (Dec 23):            27 of 48 (56%); 33 of 48 with jit=0.15; 41 of 48 with jit=0.3
//   a zone in front of each receiver, the throw chosen again (Dec 24):   122 of 192 (64%); 89 of 96 with jit=0.15; 91 of 96 with jit=0.3
// The line under the result counts drives: against the best-moment thrower the bot scored on 94% of its drives before Dec 24 and on 86% after.
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs');
function load(file) { new Function(fs.readFileSync(file, 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1])(); return globalThis.BB; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function botDefense(B, form, O, los, rng, o) {       // rush 1 (or 2), one man, zones
  const p = B.makeDefPlan(form), D = p.players, near = D.map((_, i) => i).sort((a, b) => dist(D[a], O[0]) - dist(D[b], O[0]));
  const nb = o.rush2 && rng() < o.rush2 ? 2 : 1;
  near.forEach((i, k) => {
    if (k < nb) D[i].assign = { type: 'blitz', pts: [], smooth: true };
    else if (k === nb) { let b = 1, bd = 1e9; for (let r = 1; r < O.length; r++) { const d = dist(O[r], D[i]); if (d < bd) { bd = d; b = r; } } D[i].assign = { type: 'man', target: b }; }
    else D[i].assign = o.zy ? { type: 'zone', x: B.CONFIG.field.width * (k === near.length - 1 ? 0.72 : 0.28), y: los + o.zy, r: o.zr || 7 } : { type: 'zone', x: D[i].x, y: Math.max(D[i].y, los + 5), r: 6 };
  });
  p.call = 'bot'; return p;
}
const COMBOS = [['go', 'post', 'slant'], ['go', 'go', 'out'], ['post', 'go', 'curl'], ['go', 'slant', 'post'], ['post', 'out', 'go'], ['go', 'post', 'go']];
function botOffense(B, form, los, rng, o) {
  const RT = ['go', 'slant', 'out', 'post', 'curl', 'flat', 'go', 'post'];
  const p = B.makeOffPlan(form), P = p.players, c = o && o.mix ? [0, 1, 2].map(() => RT[Math.floor(rng() * RT.length)]) : COMBOS[Math.floor(rng() * COMBOS.length)];
  [1, 2, 3].forEach((i, k) => P[i].assign = B.presetRoute(c[k], P[i], los));
  p.playType = 'pass'; p.reads = [1, 2, 3]; p.live = { cmd: null }; p.call = 'bot'; return p;
}
// the live thrower: watches the rings, throws to the deepest man who looks open, after a reaction delay; gets rid of it under pressure
function runLive(B, op, dp, los, opts, o) {
  const C = B.CONFIG, s = B.createSim(op, dp, los, opts), delay = Math.round((o.react ?? 0.2) / C.sim.dt); let cmd = null;
  while (!s.done) {
    if (!cmd && s.live && s.ball.holder === s.qb && !s.thrown && s.t >= (o.tmin ?? 0.4)) {
      const w = s.reads.map(r => ({ r, x: B.throwWindow(s, r).x })).filter(v => v.x > -5);
      let near = 99; for (const d of s.def) if (d.stun <= 0 && !d.eng) near = Math.min(near, dist(d, s.qb));
      const thr = near < 4 ? 0.6 : s.t > 3.2 ? 0.9 : (o.thr ?? 1.5), ok = w.filter(v => v.x >= thr);
      if (ok.length) { const t = ok.sort((a, b) => o.win ? b.x - a.x : b.r.y - a.r.y)[0]; cmd = { step: s.step + (near < 4 ? 1 : delay), to: t.r.i }; }
      else if (s.t > 3.8) cmd = { step: s.step + 1, to: 'run' };
      if (cmd) s.live.cmd = cmd;
    }
    B.stepSim(s);
  }
  op.live.cmd = cmd;
  return { result: s.result, events: s.events };
}
function runOracle(B, op, dp, los, opts, o, down) {    // a thrower who has seen it all before: best of a grid of moments and men
  let best = null; const C = B.CONFIG;
  for (let t = 1.0; t <= 2.25; t += 0.25) for (const to of [1, 2, 3]) { op.live = { cmd: { step: Math.round(t / C.sim.dt), to } }; const r = B.runPlay(op, dp, los, opts), v = B.AI.valueOf(los, down, r.result); if (!best || v > best.v) best = { v, r, cmd: op.live.cmd }; }
  if (o.jit) { op.live = { cmd: { step: Math.max(20, best.cmd.step + Math.round((o.rng() * 2 - 1) * o.jit / C.sim.dt)), to: best.cmd.to } }; return B.runPlay(op, dp, los, opts); }      // his hand is not exact: the tap lands up to jit seconds early or late
  op.live = { cmd: best.cmd }; return best.r;
}
function runProxy(B, op, dp, los, opts, o, down) {   // one look at the play with no throw, then the best-looking moments tried for real
  const C = B.CONFIG, s = B.createSim(Object.assign({}, op, { live: { cmd: null } }), dp, los, opts), opt = [];
  while (!s.done && s.t < 2.6 && !s.thrown && s.ball.holder === s.qb && !s.scramble) {
    if (s.t >= 0.7 && s.step % 3 === 0) for (const r of s.reads) { const w = B.throwWindow(s, r); if (w.x >= (o.px ?? 1.0)) opt.push({ step: s.step + 1, to: r.i, sc: (w.p.y - los) + (o.pw ?? 1) * Math.min(w.x, 4) }); }
    B.stepSim(s);
  }
  opt.sort((a, b) => b.sc - a.sc); const pick = []; for (const c of opt) { if (!pick.some(p => p.to === c.to && Math.abs(p.step - c.step) < 12)) pick.push(c); if (pick.length >= (o.pn ?? 2)) break; }
  if (!pick.length) pick.push({ step: Math.round(1.5 / C.sim.dt), to: 'run' });
  let best = null; for (const c of pick) { op.live = { cmd: { step: c.step, to: c.to } }; const r = B.runPlay(op, dp, los, opts), v = B.AI.valueOf(los, down, r.result); if (!best || v > best.v) best = { v, r, cmd: op.live.cmd }; }
  op.live = { cmd: best.cmd }; return best.r;
}
function playGame(B, level, rng, first, o, st) {
  const A = B.AI, g = B.game; B.newGame({ offense: first });
  const mem = A.newMemory(o.carry ? st.scout : null); let downs = 0; o.rng = rng;                      // bot is side 0, computer side 1
  const pref = ['Tight', 'Blitz look', 'Box'];
  while (g.winner == null && downs < 600) {
    const off = g.offense, los = g.los, down = g.down;
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng);
    const ot = B.teamPlayers(g.teams[off]), dt = B.teamPlayers(g.teams[1 - off]), so = { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: ot, defTeam: dt };
    const base = { level, los, down, rng, offTeam: ot, defTeam: dt, mem };
    let r, op, dp;
    if (off === 1 && o.offOnly) { r = { result: { type: 'incomplete' } }; }
    else if (off === 0 && o.defOnly) { r = { result: { type: 'incomplete' } }; }
    else if (off === 0) {                                             // bot on offense, computer defends
      const of = oF[Math.floor(rng() * 3)], df = dF[A.pickFormation('def', level, los, down, dF, rng)];
      dp = A.planDefense(Object.assign({ form: df, offForm: of }, base)); op = botOffense(B, of, los, rng, o);
      r = o.proxy ? runProxy(B, op, dp, los, so, o, down) : o.reads ? (delete op.live, B.runPlay(op, dp, los, so)) : o.oracle && rng() < o.oracle ? runOracle(B, op, dp, los, so, o, down) : runLive(B, op, dp, los, so, o);
      A.observe(mem, 'off', op, { los, down, run: r }); if (A.learn) A.learn(mem, op, dp, { los, down, cpuOff: false, result: r.result, run: r });
      const a = B.advance(los, down, r.result); { const k = 'D:' + dp.call; st.calls[k] = st.calls[k] || [0, 0, 0]; st.calls[k][0]++; st.calls[k][1] += r.result.type === 'td' ? 45 : a.gain || 0; } st.bn++; st.by += r.result.type === 'td' ? B.CONFIG.field.length - los : a.gain || 0; if (r.result.type === 'sack') st.bs++; if (r.result.type === 'int') st.bi++;
    } else {
      const of = oF[A.pickFormation('off', level, los, down, oF, rng)], df = dF.find(f => pref.includes(f.name)) || dF[0];
      dp = botDefense(B, df, of.pts, los, rng, o); op = A.planOffense(Object.assign({ form: of, defForm: df }, base));
      r = B.runPlay(op, dp, los, so);
      A.observe(mem, 'def', dp, { los, down }); if (A.learn) A.learn(mem, op, dp, { los, down, cpuOff: true, result: r.result, run: r });
      const a = B.advance(los, down, r.result); st.cn++; st.cy += r.result.type === 'td' ? B.CONFIG.field.length - los : a.gain || 0; if (r.result.type === 'sack') st.cs++;
      st.calls[op.call] = st.calls[op.call] || [0, 0, 0]; st.calls[op.call][0]++; st.calls[op.call][1] += a.gain || 0; if (r.result.type === 'sack') st.calls[op.call][2]++;
    }
    const sc = g.score[off]; B.applyResult(r.result); downs++;
    if (g.score[off] > sc || g.offense !== off || g.winner != null) { st[off ? 'cd' : 'bd']++; if (g.score[off] > sc) st[off ? 'ct' : 'bt']++; }      // drives, and the ones that scored
  }
  if (A.carry) st.scout = A.carry(mem, level);
  return g.winner;
}
if (!isMainThread) {
  const w = workerData, B = load(w.file), rng = B.rngMake(w.seed); for (const k in w.o) if (k.startsWith('hard.')) B.CONFIG.ai.hard[k.slice(5)] = w.o[k];      // hard.rethrow=0 and the like: one of Hard's settings, for this run only
  const st = { bn: 0, by: 0, bs: 0, bi: 0, cn: 0, cy: 0, cs: 0, calls: {}, bot: 0, games: 0, bd: 0, bt: 0, cd: 0, ct: 0 };
  for (let k = 0; k < w.games; k++) { if (playGame(B, w.level, rng, (k + w.k) % 2, w.o, st) === 0) st.bot++; st.games++; }
  parentPort.postMessage(st);
} else (async () => {
  const [file, games = 40, level = 'hard', ...flags] = process.argv.slice(2), o = {}; for (const f of flags) { const [k, v] = f.split('='); o[k] = v == null ? 1 : +v; }
  const W = 4, t0 = Date.now(), res = await Promise.all(Array.from({ length: W }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { file, games: Math.ceil(games / W), level, seed: 501 + k * 17 + (o.seed || 0), k, o } }); w.once('message', ok); w.once('error', no); })));
  const S = res.reduce((a, r) => { for (const k of ['bn', 'by', 'bs', 'bi', 'cn', 'cy', 'cs', 'bot', 'games', 'bd', 'bt', 'cd', 'ct']) a[k] = (a[k] || 0) + r[k]; for (const c in r.calls) { a.calls[c] = a.calls[c] || [0, 0, 0]; r.calls[c].forEach((v, i) => a.calls[c][i] += v); } return a; }, { calls: {} });
  console.log(`${file.split('/').slice(-3).join('/')} ${level} ${JSON.stringify(o)}: bot wins ${S.bot}/${S.games}; bot offense ${(S.by / S.bn).toFixed(1)} yds/play, sacked ${S.bs}/${S.bn}, int ${S.bi}; computer offense ${(S.cy / S.cn).toFixed(1)} yds/play, sacked ${S.cs}/${S.cn}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  console.log(`  drives that scored: bot ${S.bt}/${S.bd}, computer ${S.ct}/${S.cd}`);
  console.log('  computer calls: ' + Object.entries(S.calls).sort((a, b) => b[1][0] - a[1][0]).map(([c, v]) => `${c} ${v[0]}x ${(v[1] / v[0]).toFixed(1)}y sk${v[2]}`).join(', '));
})();
