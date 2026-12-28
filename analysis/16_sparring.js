// Sparring partners for the computer: bots that play the way real players do, so a computer level can be measured (and tuned) against them.
// The bot is side 0, as a person is; the computer keeps its scouting from game to game, as it does on a phone.
//
//   node analysis/16_sparring.js play/index.html 64 hard tester                       the play-tester's whole game, as logged Dec 24-27 2026 (see TESTER below)
//   node analysis/16_sparring.js play/index.html 64 hard reader                       a careful player who uses the QB's reads and the playbook's ideas
//   node analysis/16_sparring.js play/index.html 32 hard old:/tmp/main.html:hard      another build's computer on the other side
//   flags: seed=<n>, defOnly / offOnly (measure one side of the ball), hard.<setting>=<n> (one of CONFIG.ai.hard's numbers for this run), ai.<setting>=<n> (one of CONFIG.ai's; a list as JSON),
//          nocarry (every game starts with no scouting), tds=<n> (touchdowns to win), W=<workers>, v (print every play of worker 0's first game), think (how long the computer takes over a call: use W=1)
//   the tester, changed: zones=over|safety|wide|fit|short|stand|odd (pin where his zones go), throw=ring (he watches the rings instead), jit=<s> (how far off his tap can be), adapt=0 (he never changes), hand=<yds>, temp=<n>
//   wrongfilm (with zones=safety offOnly): the computer's film shows his zones short over the receivers while a safety really sits deep. Tests that its real results correct what its trial runs get wrong
//   ceilings, to see how far there is to go: cheatO / cheatD (the computer is told his call), cheatM=<n> / cheatMD=<n> (it knows how he decides, not the dice; n of his likely calls)
//
// What the tester does (166 of his snaps on offense and 120 on defense, 11 games against Hard, after his page had updated):
//   offense: Bunch if it is offered, then Trips. Three routes of his own (deep crossers and outs: BOOK below holds where each one ended), nobody blocks, a Live throw at 1.2 to 2.0 s
//            (9.0 yards a play, 1 in 5 incomplete). Short yardage and from Bunch or Tight: the QB keeps it behind three blockers (6.6 a carry). At the goal line: two blockers and a quick out, thrown at 0.3 s.
//   defense: Blitz look, Tight, Spread, Box, Umbrella, Overload, in that order of liking. The two men nearest the QB: one rushes, one plays man. The other two play zones, which he drags into place (see PLACE).
//   Against the Hard of Dec 23 he won 9 of 11: he scored on 27 of 34 drives and the computer on 15 of 28 (13 sacks in 120 plays, every one on its deep shot).
//   The bot is a little easier to score on than he is (that Hard scores on about 3 of 4 drives against it), so read these as comparisons between builds, not as forecasts.
//
// Hard against the tester, games won by Hard (64 games a seed), and the share of drives each side scores on:
//   keeping the plays you draw (Dec 23):                                          47 of 128 (37%); Hard scores on 74% of its drives, the bot on 85%
//   coverages for a Live thrower (Dec 24):                                        64 of 128 (50%); 75% and 73%
//   studying the film: the knockouts, zones filed over receivers (Dec 28):        192 of 256 (75%); 83% and 58%
// Dec 24 and Dec 28 against the others (64 games): reader 64 and 64; zones=odd 39 and 52; throw=ring 54 and 62; zones=stand 45 and 50.
// wrongfilm (share of drives Hard scores on): Dec 24 77%; the knockout with nothing checking it 70%; with miss() 84%.
// How far there is to go: cheatO 100% of drives, cheatM=6 89%; cheatD holds the bot to 19% of drives, cheatMD=3 to 46%.
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs');
function load(file) { new Function(fs.readFileSync(file, 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1])(); const B = globalThis.BB; delete globalThis.BB; return B; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pickW = (list, w, rng) => { let t = rng() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) if ((t -= w[i]) <= 0) return list[i]; return list[list.length - 1]; };

/* ---------------- the play-tester ---------------- */
// His plays by formation, as logged: [times seen, route of A, of B, of C]. A route: [yards past the line where it ended, yards toward the middle (+) or away from it (-)], or a preset's name.
const BOOK = {
  'Backfield':  [[3, [14, 18], [15, 17], [6, -8]], [4, [15, 10], [17, -4], [8, -9]], [1, [19, 11], [21, -5], [13, -9]], [1, [16, 14], [10, -5], [9, -10]], [1, [17, 13], [19, 14], [14, -10]], [1, [16, 11], [23, -5], [18, -10]], [1, [12, 17], [15, 14], [10, -9]], [1, [16, 13], [20, 11], [8, -9]]],
  'Bunch':      [[14, 'post', [16, -7], 'slant'], [5, [17, 18], [15, -7], [21, 16]], [4, [9, 8], [13, -7], [14, 6]], [2, [20, 10], [21, -7], [13, 18]], [1, [14, 16], [16, -8], [16, 11]], [1, [11, 11], [11, -7], [10, 15]], [1, [12, 18], [12, -7], [12, 16]], [1, [16, 11], [27, -8], [10, 15]], [1, [17, 8], [22, -7], [18, 12]], [1, [21, 11], [14, -8], [15, 14]]],
  'I-back':     [[2, [10, -11], [20, 14], [19, 18]], [1, [6, -10], [15, 13], [12, -4]], [1, [6, -10], [17, 11], [17, 17]], [1, [8, -9], [17, 9], [19, 15]]],
  'Spread':     [[4, [13, 15], [8, 14], [7, -7]], [1, [13, 20], [14, 16], [5, -7]], [3, [20, -2], [16, 12], [13, -7]], [1, [20, 16], [19, 21], [13, -8]], [1, [20, -2], [19, 15], [17, -7]]],
  'Stack':      [[2, 'post', [17, -1], [12, -2]], [1, [10, 16], [11, -3], [12, 17]], [1, [12, 14], [18, -3], [18, -3]], [1, [15, -1], [11, 12], [15, 1]]],
  'Tight':      [[2, [13, 13], [20, -11], [12, 15]], [1, [12, 17], [6, 11], [14, 15]], [1, [13, 16], [7, -11], [10, 14]]],
  'Trips':      [[7, [14, -7], [16, 14], [18, 16]], [4, [18, -8], [16, 15], [17, 11]], [2, [12, -7], [12, 17], [16, 16]], [3, [15, -7], 'slant', 'post'], [2, [17, -7], [14, 20], [17, 16]], [2, [18, -8], [15, 15], [19, 14]], [3, [26, -8], [24, 12], [26, 11]], [2, [16, -8], [14, 14], [17, 12]], [1, [10, -8], [13, 16], [15, 15]]],
  'Twin backs': [[1, [12, -9], [9, -9], [19, 17]], [3, [15, -9], [12, -9], [15, 12]], [1, [9, -9], [13, -9], [14, 11]], [1, [13, -8], [15, -9], [18, 11]], [1, [16, -10], [6, -9], [14, -2]], [1, [5, -7], [10, -8], [11, 9]], [1, [7, -7], [10, -9], [14, 16]], [1, [8, -9], [15, 9], 'go']],
  'Twins':      [[3, [15, 18], [14, -5], [14, 18]], [1, [14, 13], [12, -5], [16, -2]], [1, [12, 10], [9, -5], [11, -1]], [1, [14, 12], [17, -5], [17, 0]], [1, [16, 9], 'go', 'go'], [2, [19, 10], [20, -5], 'go'], [1, 'go', 'post', 'go']],
  'Wall':       [[3, [11, 13], [8, 14], [12, 22]], [3, [12, -9], [15, -9], [17, 17]], [1, [12, -8], [14, -10], [12, 11]], [1, [16, -10], [18, -9], [18, 16]], [1, [9, -10], [15, -10], [18, 15]]],
};
const TESTER = {
  offLike: ['Bunch', 'Trips'],                                                                   // then whatever comes first
  defLike: ['Blitz look', 'Tight', 'Spread', 'Box', 'Umbrella', 'Overload', 'Press', 'Diamond', 'Deep shell', 'Prevent'],
  // how often the QB keeps it behind three blockers [before the first-down line, past it]: with 4 or fewer to go, from Bunch, from Tight, otherwise
  keepShort: [0.28, 0.32], keepBunch: [0.12, 0.42], keepTight: [0.12, 0.12], keepElse: [0.02, 0.10],
  outShort: [0.22, 0.50], outElse: 0.02,                                                         // two blockers and a quick out to the sideline, thrown at 0.2 to 0.4 s: with 4 or fewer to go, otherwise
};
// Where his zones sit is not logged. Guesses, scored by how well each reproduces what the computer's 120 plays against him gained (it got 6.4 yards a play; log-likelihood in brackets):
//   over: each zone over the nearest receiver nobody has yet, 6 yards past the line, the Zone button's radius [-135.5, 7.5 yards]
//   wide: where the man stands, but at least 8 yards from the middle and 7 past the line, radius 6.5 [-142.3, 6.4 yards]
//   fit: the best of 192 such placements for each lineup on its own (ZONES: [from the middle, past the line, radius]) [-116.3, but that is 6 lineups each picking its own]
//   safety: the deeper man 16 yards deep on his own side with a big zone, the other over a receiver [worse over all 120 plays, but the only one that explains the computer's 21 deep shots:
//           13 sacks, 5 incomplete, 3 caught. Over those 21 plays: safety -15.7, wide -23.9, over -27.2]
//   stand: where the man stands, the Zone button's default [-168.5, 13 yards: not what he does]
const ZONES = { 'Blitz look': [0, 7, 6.5], 'Tight': [8, 7, 8], 'Spread': [5, 0, 4], 'Box': [0, 7, 8], 'Umbrella': [0, 0, 5], 'Overload': [8, 7, 4], else: [8, 7, 6.5] };
// One of his routes from where this man stands today. Only where each route ended is logged; the shape comes from replaying his 134 logged throws (same moment, same man) against the calls the computer could have been in:
// a route that ends outside goes to the sideline in the first quarter of its depth and then straight up it (a wheel); one that ends inside is a straight line. That reproduces his 8.4 yards a throw and 1 miss in 5.
function testerRoute(B, p, los, spec, rng) {
  if (typeof spec === 'string') return B.presetRoute(spec, p, los);
  const W = B.CONFIG.field.width, top = B.CONFIG.field.length + B.CONFIG.field.endZone - 1, inn = p.x < W / 2 ? 1 : -1, cl = (x, y) => ({ x: Math.min(W - 0.8, Math.max(0.8, x)), y: Math.min(top, y) });
  const end = cl(p.x + inn * spec[1], los + spec[0]), pts = spec[1] < 0 ? [cl(end.x, los + spec[0] * (0.2 + 0.1 * rng())), end] : [end];
  return { type: 'route', preset: 'custom', smooth: true, pts };
}
function testerOffense(B, form, los, rng, o, val) {
  const p = B.makeOffPlan(form), P = p.players, K = TESTER, F = B.CONFIG.field, fd = B.CONFIG.rules.firstDownAt, goal = !(fd && los < fd), togo = (goal ? F.length : fd) - los, blk = () => ({ type: 'block', protect: 0 });
  const z = goal ? 1 : 0, k = rng(), pk = (togo <= 4 ? K.keepShort : form.name === 'Bunch' ? K.keepBunch : form.name === 'Tight' ? K.keepTight : K.keepElse)[z], po = togo <= 4 ? K.outShort[z] : K.outElse;
  if (!o.nokeep && k < pk) { P[0].assign = B.presetRoute('dive', P[0], los); for (const i of [1, 2, 3]) P[i].assign = blk(); p.playType = 'keep'; p.call = 'bot keep'; return p; }
  if (!o.noout && k < pk + po) {                   // two stay in, the third breaks to the sideline right away
    const far = [1, 2, 3].sort((a, b) => Math.abs(P[b].x - P[0].x) - Math.abs(P[a].x - P[0].x))[0];
    for (const i of [1, 2, 3]) P[i].assign = i === far ? testerRoute(B, P[i], los, [3 + Math.floor(rng() * 3), -(2 + Math.floor(rng() * 3))], () => 0) : blk();
    p.playType = 'pass'; p.reads = [far]; p.live = { cmd: { step: Math.round((0.15 + 0.3 * rng()) / B.CONFIG.sim.dt), to: far } }; p.call = 'bot out'; p.fixed = true; return p;
  }
  const name = BOOK[form.name] ? form.name : 'Trips', book = BOOK[name], play = pickW(book, book.map((b, n) => b[0] * Math.exp((val(name + '#' + n, 8) - 8) / 6)), rng);      // the plays he has drawn from this lineup, the ones that have been working more often
  [1, 2, 3].forEach(i => P[i].assign = testerRoute(B, P[i], los, play[i], rng));
  p.playType = 'pass'; p.reads = [1, 2, 3]; p.live = { cmd: null }; p.call = 'bot pass'; p.key = name + '#' + book.indexOf(play); return p;
}
// Who does what is logged (the nearest man to the QB rushes, the next plays man, two sit in zones); where he drags the zones is not, and he moves them when something keeps beating him.
// So the bot has four placements, leans to the ones that fit his logged plays best (LIKE), and shifts toward whichever has been giving up the least from that lineup.
const PLACE = ['over', 'safety', 'wide', 'fit'], LIKE = [3, 3, 2, 2];      // zones=<name> pins him to one (also: short, stand)
function testerDefense(B, form, O, los, rng, o, val) {
  const p = B.makeDefPlan(form), D = p.players, W = B.CONFIG.field.width, near = D.map((_, i) => i).sort((a, b) => dist(D[a], O[0]) - dist(D[b], O[0]));
  let [a, b] = near; if (dist(D[b], O[0]) - dist(D[a], O[0]) < 1.5 && rng() < 0.5) [a, b] = [b, a];
  const k = rng(), solo = ['Diamond', 'Deep shell', 'Prevent'].includes(form.name), used = new Set(), zone = (x, y, r) => ({ type: 'zone', x: Math.min(W - 1, Math.max(1, x)), y, r });
  const free = i => { let t = 0, bd = 1e9; for (let r = 1; r < O.length; r++) { const d = dist(O[r], D[i]); if (!used.has(r) && d < bd) { bd = d; t = r; } } used.add(t); return t; };
  D[a].assign = { type: 'blitz', pts: [], smooth: true };
  if (k < 0.07) D[b].assign = { type: 'blitz', pts: [], smooth: true };          // now and then both come
  else if (k < 0.12 || solo) { /* one rusher, three zones */ }
  else D[b].assign = { type: 'man', target: free(b) };
  const Z = o.zones || pickW(PLACE, PLACE.map((v, n) => LIKE[n] * Math.exp((14 - val(form.name + ':' + v, 7) - val(':' + v, 7)) / (o.temp ?? 4))), rng), hand = o.hand ?? 2, zs = D.map((_, i) => i).filter(i => !D[i].assign).sort((i, j) => D[j].y - D[i].y);
  zs.forEach((i, n) => { const d = D[i], dx = d.x - W / 2, sg = dx < 0 ? -1 : 1, jx = (rng() + rng() - 1) * hand, jy = (rng() + rng() - 1) * hand, F = ZONES[form.name] || ZONES.else, t = Z === 'over' || (Z === 'safety' && n) ? free(i) : 0;      // dragged into place by hand: a little different every snap
    const wideO = [1, 2, 3].sort((x, y) => Math.abs(O[y].x - O[0].x) - Math.abs(O[x].x - O[0].x));
    d.assign = Z === 'stand' ? zone(d.x, d.y, B.CONFIG.zone.def)
      : Z === 'odd' ? zone(O[wideO[n % 3]].x + jx, los + 9 + jy, 6)                                           // a habit the computer's film reads wrong: his zones go over the widest receivers, whoever stands nearest
      : Z === 'safety' && !n ? zone(d.x + jx, los + 16 + jy, 8)                                                 // the deeper of the two plays safety on his side, the other sits over a receiver
      : t ? zone(O[t].x + jx, los + 6 + jy, B.CONFIG.zone.def)                                                 // over the nearest receiver nobody has yet, 6 yards past the line
      : Z === 'wide' ? zone(W / 2 + sg * Math.max(Math.abs(dx), 8) + jx, Math.max(d.y, los + 7) + jy, 6.5)     // where he stands, but at least 8 from the middle and 7 past the line
      : Z === 'short' ? zone(d.x + jx, los + 4 + jy, 5.5)                                                      // up on the short stuff
      : zone(W / 2 + sg * Math.max(Math.abs(dx), F[0]) + jx, Math.max(d.y, los + F[1]) + jy, F[2]); });       // 'fit': the best placement for this lineup on its own
  p.call = 'bot'; p.key = form.name + ':' + Z; p.place = Z; return p;
}
// His Live throw, two models of it.
// 'ring' (throw=ring): he watches the rings and taps the first man who looks open enough, a beat late; the longer he waits the less he asks for. Nothing by 2.6 s: he runs.
function throwRing(B, op, dp, los, opts, o, rng) {
  const C = B.CONFIG, s = B.createSim(op, dp, los, opts), late = Math.round((o.react ?? 0.22) / C.sim.dt), t0 = o.tmin ?? 1.0, need0 = o.need ?? 2.6; let cmd = null;
  while (!s.done) {
    if (!cmd && s.live && s.ball.holder === s.qb && !s.thrown && s.t >= t0) {
      const need = s.t < 1.6 ? need0 : s.t < 2.1 ? need0 * 0.7 : need0 * 0.4; let best = null;
      for (const r of s.reads) { const w = B.throwWindow(s, r); if (w.x < need) continue; const sc = w.x + (o.deep ?? 0.12) * (w.p.y - los); if (!best || sc > best.sc) best = { sc, r }; }
      if (best) cmd = { step: s.step + late + Math.floor(rng() * 4), to: best.r.i };
      else if (s.t > (o.tuck ?? 2.6)) cmd = { step: s.step + 1, to: 'run' };
      if (cmd) s.live.cmd = cmd;
    }
    B.stepSim(s);
  }
  op.live = { cmd };
  return { result: s.result, events: s.events };
}
// 'oracle' (default): he has seen these coverages many times and knows which of his routes comes open against each. Of five moments and every man out he takes the best,
// leaning to his habits (4 of 5 of his throws go to a route that breaks outside, at 1.4 to 1.7 s); then his hand is off by up to jit seconds, which is where his 1 miss in 5 comes from.
function throwOracle(B, op, dp, los, opts, o, rng, down) {
  const C = B.CONFIG, W = C.field.width, P = op.players, jit = o.jit ?? 0.3; let best = null;
  const outs = [1, 2, 3].filter(i => { const a = P[i].assign, e = a && a.pts && a.pts[a.pts.length - 1]; return e && (e.x - P[i].x) * (P[i].x < W / 2 ? 1 : -1) < -1.5; });
  for (const t of [1.2, 1.4, 1.6, 1.8, 2.0]) for (const to of [1, 2, 3]) {
    if (!P[to].assign || P[to].assign.type !== 'route') continue;
    op.live = { cmd: { step: Math.round(t / C.sim.dt), to } }; const r = B.runPlay(op, dp, los, opts), v = B.AI.valueOf(los, down, r.result) + (outs.includes(to) ? (o.outs ?? 0.12) : 0) - (o.late ?? 0.04) * Math.abs(t - 1.5) + 0.02 * rng();
    if (!best || v > best.v) best = { v, r, cmd: op.live.cmd };
  }
  if (outs.length && rng() < (o.miss ?? 0.15)) best = { cmd: { step: Math.round(1.5 / C.sim.dt), to: outs[Math.floor(rng() * outs.length)] }, r: null };      // now and then he just throws his outside route on time, open or not
  if (best.r == null) { op.live = { cmd: best.cmd }; best.r = B.runPlay(op, dp, los, opts); }
  if (jit) {      // a rusher in his face he can see: he does not hold it into a sack
    const cmd = { step: Math.max(20, best.cmd.step + Math.round((rng() * 2 - 1) * jit / C.sim.dt)), to: best.cmd.to }; op.live = { cmd }; const r = B.runPlay(op, dp, los, opts);
    if (r.result.type !== 'sack' || best.r.result.type === 'sack') return r;
  }
  op.live = { cmd: best.cmd }; return best.r;
}
const tester = (B, rng, o) => {
  const ema = {}, val = (k, d) => o.adapt !== 0 && ema[k] && ema[k][1] > 0.5 ? ema[k][0] / ema[k][1] : d; let lastO = null, lastD = null;      // what each of his plays and placements has been worth lately (yards; a touchdown counts extra)
  const note = (k, v) => { const e = ema[k] || (ema[k] = [0, 0]); e[0] = e[0] * 0.85 + v; e[1] = e[1] * 0.85 + 1; };
  return {
    offForm: forms => { for (const n of TESTER.offLike) { const i = forms.findIndex(f => f.name === n); if (i >= 0) return i; } return Math.floor(rng() * forms.length); },
    defForm: forms => forms.map((f, i) => [TESTER.defLike.indexOf(f.name), i]).sort((a, b) => a[0] - b[0])[0][1],
    offense(form, defForm, los, down) { const p = testerOffense(B, form, los, rng, o, val); lastO = p.key; return p; },
    defense(form, offForm, los, down) { const p = testerDefense(B, form, offForm.pts, los, rng, o, val); lastD = p.key; return p; },
    peek: (form, offForm, los) => testerDefense(B, form, offForm.pts, los, rng, o, val), peekO: (form, los) => testerOffense(B, form, los, rng, o, val),
    run: (op, dp, los, down, so) => !op.live || op.fixed ? B.runPlay(op, dp, los, so) : o.throw === 'ring' ? throwRing(B, op, dp, los, so, o, rng) : throwOracle(B, op, dp, los, so, o, rng, down),
    seen(side, gain, ty) { const k = side === 'off' ? lastO : lastD, v = side === 'off' ? (ty === 'td' ? gain + 5 : ty === 'int' ? -10 : gain) : (ty === 'td' ? gain + 10 : gain); if (k) { note(k, v); if (side === 'def') note(k.slice(k.indexOf(':')), v); } },
  };
};

/* ---------------- a careful reader: the playbook's ideas, his own mix, the QB's reads ---------------- */
// offense: a sensible call for the distance from a short list, read order by who has the most room; defense: one of six sound coverages, leaning on what just worked
const reader = (B, rng, o) => {
  const A = B.AI, off = ['slants', 'slantFlat', 'outs', 'curlFlat', 'goCurl', 'mesh', 'dive', 'sweep', 'draw'], def = ['manFree', 'cover2', 'cover3', 'zoneBlitz', 'manBlitz', 'under'], w = {};
  const idx = (list, id) => list.findIndex(p => p.id === id);
  return {
    offForm: forms => Math.floor(rng() * forms.length), defForm: forms => Math.floor(rng() * forms.length),
    offense(form, defForm, los, down) { for (let n = 0; n < 20; n++) { const id = pickW(off, off.map(k => Math.max(0.2, 1 + (w['o' + k] || 0))), rng), p = A.offPlan(idx(A.OFF_PLAYS, id), form, defForm.pts, los); if (p) { this.lastO = id; return p; } } return A.randomOffense(form, los, undefined, rng); },
    defense(form, offForm, los, down) { const id = pickW(def, def.map(k => Math.max(0.2, 1 + (w['d' + k] || 0))), rng); this.lastD = id; return A.defPlan(idx(A.DEF_PLAYS, id), form, offForm.pts, los); },
    run: (op, dp, los, down, so) => B.runPlay(op, dp, los, so),
    seen(side, gain) { const k = side === 'off' ? 'o' + this.lastO : 'd' + this.lastD, g = side === 'off' ? gain : -gain; w[k] = (w[k] || 0) * 0.8 + (g >= 8 ? 0.6 : g <= 0 ? -0.4 : 0.1); },
  };
};
/* ---------------- another build's computer ---------------- */
const old = (B, rng, o, file, level) => {
  const B2 = load(file), A2 = B2.AI; let mem = A2.newMemory(), scout = null;
  return {
    B2, level,
    offForm: (forms, los, down) => A2.pickFormation('off', level, los, down, forms, rng), defForm: (forms, los, down) => A2.pickFormation('def', level, los, down, forms, rng),
    offense: (form, defForm, los, down, c) => A2.planOffense(Object.assign({ level, form, defForm, los, down, rng, mem }, c)),
    defense: (form, offForm, los, down, c) => A2.planDefense(Object.assign({ level, form, offForm, los, down, rng, mem }, c)),
    run: (op, dp, los, down, so) => B.runPlay(op, dp, los, so),
    seen() {},
    watch(side, plan, c) { A2.observe(mem, side, plan, c); }, learn(op, dp, c) { if (A2.learn) A2.learn(mem, op, dp, c); },
    newGame() { if (A2.carry && !o.nocarry) scout = A2.carry(mem, level); mem = A2.newMemory(scout); },
  };
};
const OPP = { tester, reader };

/* ---------------- a game: the bot is side 0 (PIE, as a person is), the computer side 1 ---------------- */
function playGame(B, level, rng, first, o, st, bot, log) {
  const A = B.AI, g = B.game; B.newGame({ offense: first });
  const mem = A.newMemory(o.nocarry ? null : st.scout); let downs = 0; if (bot.newGame) bot.newGame();
  while (g.winner == null && downs < 600) {
    const off = g.offense, los = g.los, down = g.down, cpuOff = off === 1;
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng);
    const ot = B.teamPlayers(g.teams[off]), dt = B.teamPlayers(g.teams[1 - off]), so = { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: ot, defTeam: dt };
    const base = { level, los, down, rng, offTeam: ot, defTeam: dt, mem }, tc = { offTeam: ot, defTeam: dt };
    let r, op, dp;
    if ((cpuOff && o.defOnly) || (!cpuOff && o.offOnly)) r = { result: { type: 'incomplete' }, events: [] };
    else if (!cpuOff) {                                               // the bot has the ball
      const of = oF[bot.offForm(oF, los, down)], df = dF[A.pickFormation('def', level, los, down, dF, rng)];
      dp = A.planDefense(Object.assign({ form: df, offForm: of }, base)); op = bot.offense(of, df, los, down, tc);
      if (o.cheatMD && bot.peekO) {      // a second ceiling: the computer knows how he chooses his plays (not the dice): the call that does best on average against a few of his likely plays, his throw chosen again for each
        const calls = A.DEF_PLAYS.map((_, i) => A.defPlan(i, df, of.pts, los)).concat((A.LIVE_PLAYS || []).map((_, k) => A.livePlan(k, df, of.pts, los))), ops = Array.from({ length: o.cheatMD }, () => bot.peekO(of, los)); let bv = 9e9;
        for (const c of calls) { let tot = 0; for (const q of ops) { const sd = { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: ot, defTeam: dt }; let v = -1;
            if (q.live && !q.fixed) { for (const t of [1.2, 1.5, 1.8]) for (const to of [1, 2, 3]) v = Math.max(v, A.valueOf(los, down, B.runPlay(Object.assign({}, q, { live: { cmd: { step: Math.round(t / B.CONFIG.sim.dt), to } } }), c, los, sd).result)); }
            else v = A.valueOf(los, down, B.runPlay(q, c, los, sd).result); tot += v; }
          if (tot < bv) { bv = tot; dp = c; } }
      }
      if (o.cheatD) {      // a ceiling: the computer is told his play, and takes whichever of its calls does best against it (his throw chosen again for each)
        const calls = A.DEF_PLAYS.map((_, i) => A.defPlan(i, df, of.pts, los)).concat((A.LIVE_PLAYS || []).map((_, k) => A.livePlan(k, df, of.pts, los))); let bv = 9;
        for (const c of calls) { let v = -1; if (op.live && !op.fixed) { for (const t of [1.2, 1.5, 1.8]) for (const to of [1, 2, 3]) v = Math.max(v, A.valueOf(los, down, B.runPlay(Object.assign({}, op, { live: { cmd: { step: Math.round(t / B.CONFIG.sim.dt), to } } }), c, los, so).result)); }
          else v = A.valueOf(los, down, B.runPlay(op, c, los, so).result); if (v < bv) { bv = v; dp = c; } }
      }
      r = bot.run(op, dp, los, down, so);
      A.observe(mem, 'off', op, { los, down, run: r }); if (A.learn) A.learn(mem, op, dp, { los, down, cpuOff: false, result: r.result, run: r });
      if (bot.watch) { bot.watch('def', dp, { los, down }); bot.learn(op, dp, { los, down, cpuOff: true, result: r.result, run: r }); }
    } else {                                                          // the computer has the ball
      const of = oF[A.pickFormation('off', level, los, down, oF, rng)], df = dF[bot.defForm(dF, los, down)];
      dp = bot.defense(df, of, los, down, tc); op = A.planOffense(Object.assign({ form: of, defForm: df }, base));
      if (o.cheatM && bot.peek) { let bv = -1;      // a second ceiling: the computer knows how he decides (not the dice): the play that does best on average against a few of his likely coverages
        const ds = Array.from({ length: o.cheatM }, () => bot.peek(df, of, los));
        A.OFF_PLAYS.forEach((pl, i) => { for (const t of !pl.pass ? [1] : o.cheatT ? [A.argmax(A.qTime(pl.id, A.pressLook(df.pts, los)))] : [0, 1, 2]) { const c = A.offPlan(i, of, df.pts, los, undefined, t); if (!c) continue; let v = 0; for (const d of ds) v += A.valueOf(los, down, B.runPlay(c, d, los, { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: ot, defTeam: dt }).result); if (v > bv) { bv = v; op = c; } } }); }
      if (o.cheatO) { let bv = -1;      // a ceiling: the computer is told his coverage, and takes the best of its playbook (every timing) against it
        A.OFF_PLAYS.forEach((pl, i) => { for (const t of pl.pass ? [0, 1, 2] : [1]) { const c = A.offPlan(i, of, df.pts, los, undefined, t); if (!c) continue; const v = A.valueOf(los, down, B.runPlay(c, dp, los, so).result); if (v > bv) { bv = v; op = c; } } }); }
      r = B.runPlay(op, dp, los, so); if (op.exp != null) st.studied++;
      let shown = dp;
      if (o.wrongfilm) {      // a test of the safety net: the computer's film shows his zones sitting short over the receivers, while he really keeps a safety deep. Its trial runs are then wrong about every deep throw; only its real results can tell it so
        shown = JSON.parse(JSON.stringify(dp)); const used = new Set(dp.players.filter(d => d.assign.type === 'man').map(d => d.assign.target));
        shown.players.forEach(d => { if (d.assign.type !== 'zone') return; let t = 0, bd = 1e9; for (let r = 1; r < of.pts.length; r++) { const dd = dist(of.pts[r], d); if (!used.has(r) && dd < bd) { bd = dd; t = r; } } used.add(t); if (t) d.assign = { type: 'zone', x: of.pts[t].x, y: los + 6, r: 5 }; });
      }
      A.observe(mem, 'def', shown, { los, down, off: op }); if (A.learn) A.learn(mem, op, dp, { los, down, cpuOff: true, result: r.result, run: r });
      if (bot.watch) { bot.watch('off', op, { los, down, run: r }); bot.learn(op, dp, { los, down, cpuOff: false, result: r.result, run: r }); }
    }
    const a = B.advance(los, down, r.result), ty = r.result.type, gain = ty === 'td' ? B.CONFIG.field.length - los : a.gain || 0;
    if (op) {
      const S = st[cpuOff ? 'c' : 'b']; S.n++; S.y += gain; S[ty] = (S[ty] || 0) + 1;
      if (cpuOff && dp.place) { const c3 = st.forms['zones ' + dp.place] || (st.forms['zones ' + dp.place] = [0, 0, 0, 0, 0]); c3[0]++; c3[1] += gain; if (ty === 'sack') c3[2]++; if (ty === 'incomplete' || ty === 'int') c3[3]++; if (ty === 'td') c3[4]++; }
      const key = (cpuOff ? '' : 'D:') + (cpuOff ? op.call : dp.call), c = st.calls[key] || (st.calls[key] = [0, 0, 0, 0, 0]); c[0]++; c[1] += gain; if (ty === 'sack') c[2]++; if (ty === 'incomplete' || ty === 'int') c[3]++; if (ty === 'td') c[4]++;
      const cm = !cpuOff && op.live && !op.fixed && op.live.cmd, tq = cm && cm.to !== 'run' && op.players[cm.to], te = tq && tq.assign.pts && tq.assign.pts[tq.assign.pts.length - 1];
      const k2 = (cpuOff ? 'vs ' + dp.form : op.call + (!cm ? '' : cm.to === 'run' ? ', ran' : te && (te.x - tq.x) * (tq.x < B.CONFIG.field.width / 2 ? 1 : -1) < -1.5 ? ' outside' : ' inside')), c2 = st.forms[k2] || (st.forms[k2] = [0, 0, 0, 0, 0]); c2[0]++; c2[1] += gain; if (ty === 'sack') c2[2]++; if (ty === 'incomplete' || ty === 'int') c2[3]++; if (ty === 'td') c2[4]++;
      if (!cpuOff && op.live && op.live.cmd && !op.fixed) { st.tt.push(op.live.cmd.to === 'run' ? -1 : op.live.cmd.step * B.CONFIG.sim.dt); }
      bot.seen(cpuOff ? 'def' : 'off', gain, ty);
      if (log) log(`${cpuOff ? 'C' : 'B'} ${down}&${B.lineToGain(los) - los} at ${los}  ${op.form} v ${dp.form}  ${op.call} v ${dp.call}  ${ty} ${gain}`);
    }
    const sc = g.score[off]; B.applyResult(r.result); downs++;
    if (g.score[off] > sc || g.offense !== off || g.winner != null) { st[off ? 'cd' : 'bd']++; if (g.score[off] > sc) st[off ? 'ct' : 'bt']++; }
  }
  if (A.carry) st.scout = A.carry(mem, level);
  return g.winner;
}
if (!isMainThread) {
  const w = workerData, o = w.o, B = load(w.file), rng = B.rngMake(w.seed);
  for (const k in o) { if (k.startsWith('hard.')) B.CONFIG.ai.hard[k.slice(5)] = o[k]; else if (k.startsWith('ai.')) B.CONFIG.ai[k.slice(3)] = o[k]; }
  if (o.tds) B.CONFIG.rules.tdsToWin = o.tds;
  const [name, file, lvl] = w.opp.split(':'), bot = name === 'old' ? old(B, rng, o, file, lvl || 'hard') : OPP[name](B, rng, o);
  const st = { b: { n: 0, y: 0 }, c: { n: 0, y: 0 }, calls: {}, forms: {}, tt: [], bot: 0, games: 0, bd: 0, bt: 0, cd: 0, ct: 0, studied: 0, thinkO: [], thinkD: [] };
  if (o.think) for (const [k, f] of [['thinkO', 'planOffense'], ['thinkD', 'planDefense']]) { const g = B.AI[f]; B.AI[f] = c => { const t = performance.now(), r = g(c); st[k].push(performance.now() - t); return r; }; }      // how long the computer takes over each call (run with W=1 on a quiet machine)
  for (let k = 0; k < w.games; k++) { if (playGame(B, w.level, rng, (k + w.k) % 2, o, st, bot, o.v && !w.k && !k ? s => console.log(s) : null) === 0) st.bot++; st.games++; }
  delete st.scout; parentPort.postMessage(st);
} else (async () => {
  const [file, games = 48, level = 'hard', opp = 'tester', ...flags] = process.argv.slice(2), o = {}; for (const f of flags) { const [k, v] = f.split('='); o[k] = v == null ? 1 : v[0] === '[' ? JSON.parse(v) : isNaN(+v) ? v : +v; }
  const W = o.W || 4, t0 = Date.now(), res = await Promise.all(Array.from({ length: W }, (_, k) => new Promise((ok, no) => { const w = new Worker(__filename, { workerData: { file, games: Math.ceil(games / W), level, opp, seed: 9001 + k * 131 + (o.seed || 0) * 7919, k, o } }); w.once('message', ok); w.once('error', no); })));
  const add = (a, r) => { for (const k in r) { if (typeof r[k] === 'number') a[k] = (a[k] || 0) + r[k]; else if (Array.isArray(r[k])) a[k] = (a[k] || []).concat(r[k]); else { a[k] = a[k] || {}; for (const c in r[k]) { if (Array.isArray(r[k][c])) { a[k][c] = a[k][c] || r[k][c].map(() => 0); r[k][c].forEach((v, i) => a[k][c][i] += v); } else a[k][c] = (a[k][c] || 0) + r[k][c]; } } } return a; };
  const S = res.reduce(add, {}), pc = (a, b) => b ? Math.round(100 * a / b) + '%' : '-', side = (s, d, t) => `${(s.y / s.n).toFixed(1)} yds/play, scored on ${t}/${d} drives (${pc(t, d)}), sacked ${s.sack || 0}, incomplete ${s.incomplete || 0}, intercepted ${s.int || 0}, in ${s.n} plays`;
  const cw = S.games - S.bot, se = Math.sqrt(cw * S.bot / S.games) / S.games;
  console.log(`${file.split('/').slice(-2).join('/')} ${level} v ${opp} ${JSON.stringify(o)}: computer wins ${cw}/${S.games} (${pc(cw, S.games)} +-${Math.round(100 * se)})  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  console.log(`  computer's offense: ${side(S.c, S.cd, S.ct)}` + (S.studied ? `; went by the film on ${S.studied}` : ''));
  console.log(`  bot's offense:      ${side(S.b, S.bd, S.bt)}`);
  const tt = (S.tt || []).filter(t => t >= 0).sort((a, b) => a - b); if (tt.length) console.log(`  bot's Live throws: ${tt.length}, at ${tt[tt.length >> 2].toFixed(2)} / ${tt[tt.length >> 1].toFixed(2)} / ${tt[(tt.length * 3) >> 2].toFixed(2)} s (quartiles); ran instead ${S.tt.length - tt.length}`);
  const ms = a => { a = a.slice().sort((x, y) => x - y); return a.length ? `${Math.round(a.reduce((t, v) => t + v, 0) / a.length)} ms a call, 19 in 20 under ${Math.round(a[Math.floor(a.length * 0.95)])}, slowest ${Math.round(a[a.length - 1])} (${a.length} calls)` : '-'; };
  if (o.think) console.log(`  computer thinks: offense ${ms(S.thinkO || [])}; defense ${ms(S.thinkD || [])}`);
  const tab = (T, f) => Object.entries(T).filter(([k]) => f(k)).sort((a, b) => b[1][0] - a[1][0]).map(([c, v]) => `${c} ${v[0]}x ${(v[1] / v[0]).toFixed(1)}y` + (v[2] ? ` sk${v[2]}` : '') + (v[3] ? ` inc${v[3]}` : '') + (v[4] ? ` td${v[4]}` : '')).join(', ');
  console.log('  computer calls:   ' + tab(S.calls, k => !k.startsWith('D:')));
  console.log('  computer defends: ' + tab(S.calls, k => k.startsWith('D:')));
  console.log('  against his lineups: ' + tab(S.forms, k => k.startsWith('vs ')));
  if (Object.keys(S.forms).some(k => k.startsWith('zones '))) console.log('  his zones: ' + tab(S.forms, k => k.startsWith('zones ')).replace(/zones /g, ''));
  console.log('  his plays: ' + tab(S.forms, k => k.startsWith('bot ')).replace(/bot /g, ''));
})();
