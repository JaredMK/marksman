// Experiment 4 — sensitivity. Take a sound play in a fixed matchup and change ONE decision at a time.
// "Leverage" of a decision = how far the drive value (chance the drive ends in a TD) moves between its best and worst option.
//   node analysis/4_sensitivity.js [N=400] [workers=3]
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L;
const SCEN = [    // [label, offense formation, play, defense formation, call]
  ['Quick pass: slant-flat from Spread vs man-free (Box)',   'Spread',    'slantFlat', 'Box',      'manFree'],
  ['Deep pass: deep shot from Backfield vs cover 2 (Umbrella)', 'Backfield', 'deepShot',  'Umbrella', 'cover2'],
  ['Run: dive from I-back vs under zone (Diamond)',          'I-back',    'dive',      'Diamond',  'under'],
];
const clone = o => JSON.parse(JSON.stringify(o));
function build(si) { const [, ofN, play, dfN, call] = SCEN[si], of = L.offForm(ofN), df = L.defForm(dfN); return { of, df, op: L.offPlay(play, of, df), dp: L.defPlay(call, df, of), play, call }; }
// every one-step variation of scenario si: { group, name, mk(base) -> { op, dp } }
function variants(si) {
  const b = build(si), V = [], add = (group, name, mk) => V.push({ group, name, mk }), P = b.op.players, perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
  if (b.op.playType === 'pass') {
    for (const h of [0.5, 0.8, 1.1, 1.5, 2.0, 2.5, 3.0]) add('Hold time (throw marker)', h + 's', x => { x.op.hold = h; });
    for (const p of perms(b.op.reads)) add('Read order', p.join('>'), x => { x.op.reads = p; });
    for (let k = 1; k <= b.op.reads.length; k++) add('How many reads before he runs', String(k), x => { x.op.reads = b.op.reads.slice(0, k); });
  }
  const routeRunners = [1, 2, 3].filter(i => P[i].assign.type === 'route' && i !== b.op.ballTo);
  for (const i of routeRunners) for (const r of ['go', 'slant', 'out', 'post', 'curl', 'flat']) add(`Route of receiver ${i} (${P[i].assign.preset})`, r, x => { x.op.players[i].assign = B.presetRoute(r, x.op.players[i], L.LOS); });
  for (const i of routeRunners) for (const d of [-3, -1.5, 1.5, 3]) add(`Nudge end of receiver ${i}'s route sideways`, (d > 0 ? '+' : '') + d + ' yd', x => { const a = x.op.players[i].assign; a.preset = 'custom'; a.pts[a.pts.length - 1].x = Math.max(1, Math.min(C.field.width - 1, a.pts[a.pts.length - 1].x + d)); });
  for (const i of [1, 2, 3]) if (i !== b.op.ballTo) { const a = P[i].assign;
    if (a.type === 'route') add(`Receiver ${i}: route or block`, 'block', x => { x.op.players[i].assign = { type: 'block', target: null }; x.op.reads = x.op.reads.filter(r => r !== i); });
    else { add(`Blocker ${i}: who he blocks`, 'auto', x => { x.op.players[i].assign = { type: 'block', target: null }; }); for (let d = 0; d < 4; d++) add(`Blocker ${i}: who he blocks`, 'defender ' + d, x => { x.op.players[i].assign = { type: 'block', target: d }; });
      add(`Blocker ${i}: block or decoy route`, 'block', () => {}); add(`Blocker ${i}: block or decoy route`, 'go route', x => { x.op.players[i].assign = B.presetRoute('go', x.op.players[i], L.LOS); }); } }
  for (const f of B.OFF_FORMS) add('Offense formation (same play)', f.name, x => { const of = L.offForm(f.name), op = L.offPlay(b.play, of, b.df); if (!op) return false; x.op = op; x.dp = L.defPlay(b.call, b.df, of); });
  for (const pl of A.OFF_PLAYS) add('Offense play call (same formation)', pl.id, x => { const op = L.offPlay(pl.id, b.of, b.df); if (!op) return false; x.op = op; });
  for (const dl of A.DEF_PLAYS) add('Defense call (same formation)', dl.id, x => { x.dp = L.defPlay(dl.id, b.df, b.of); });
  for (const f of B.DEF_FORMS) add('Defense formation (same call)', f.name, x => { const df = L.defForm(f.name); x.dp = L.defPlay(b.call, df, b.of); x.op = L.offPlay(b.play, b.of, df) || x.op; });
  for (let d = 0; d < 4; d++) { add(`Defender ${d}'s job (${b.dp.players[d].assign.type})`, 'as called', () => {}); add(`Defender ${d}'s job (${b.dp.players[d].assign.type})`, 'blitz', x => { x.dp.players[d].assign = { type: 'blitz', pts: [], smooth: true }; });
    add(`Defender ${d}'s job (${b.dp.players[d].assign.type})`, 'deep zone', x => { x.dp.players[d].assign = { type: 'zone', x: C.field.width / 2, y: L.LOS + 13, r: 8 }; }); add(`Defender ${d}'s job (${b.dp.players[d].assign.type})`, 'spy QB', x => { x.dp.players[d].assign = { type: 'man', target: 0 }; }); }
  return { base: b, V };
}
exports.work = ({ si, vi, n }) => { const { base, V } = variants(si), x = { op: clone(base.op), dp: clone(base.dp) }; if (vi >= 0 && V[vi].mk(x) === false) return null; const s = L.summary(L.sample(x.op, x.dp, n)); return { yards: s.yards, value: s.value, td: s.td, int: s.int, sdV: s.sdValue }; };
if (require.main === module) (async () => {
  const n = +process.argv[2] || 400, W = +process.argv[3] || 3, jobs = [], meta = [];
  SCEN.forEach((_, si) => { const { V } = variants(si); jobs.push({ si, vi: -1, n }); meta.push({ si, base: true }); V.forEach((v, vi) => { jobs.push({ si, vi, n }); meta.push({ si, group: v.group, name: v.name }); }); });
  const res = await require('./par.js').pool(__filename, jobs, W); let text = `## 4. Sensitivity: change one decision, ${n} replays per option\n\nDrive value = chance the drive ends in a touchdown (trained model), in points out of 100. Standard error of each mean is about ${f1(100 * 0.19 / Math.sqrt(n), 1)} points, so a range under ~${f1(300 * 0.19 / Math.sqrt(n), 0)} points is noise.\n`;
  SCEN.forEach(([label], si) => {
    const base = res[meta.findIndex(m => m.si === si && m.base)], groups = {};
    meta.forEach((m, k) => { if (m.si === si && !m.base && res[k]) (groups[m.group] = groups[m.group] || []).push(Object.assign({ name: m.name }, res[k])); });
    const rows = Object.entries(groups).map(([g, a]) => { const s = a.slice().sort((x, y) => y.value - x.value), hi = s[0], lo = s[s.length - 1]; return { g, n: a.length, rng: 100 * (hi.value - lo.value), yr: Math.max(...a.map(x => x.yards)) - Math.min(...a.map(x => x.yards)), hi, lo }; }).sort((x, y) => y.rng - x.rng);
    text += `\n### ${label}\nBaseline: ${f1(base.yards)} yd/play, value ${f1(100 * base.value, 0)}, TD ${Math.round(base.td * 100)}%, INT ${Math.round(base.int * 100)}%\n\n` +
      L.table(['Decision', 'Options', 'Value range', 'Yards range', 'Best option', 'Worst option'], rows.map(r => [r.g, r.n, f1(r.rng, 0), f1(r.yr), `${r.hi.name} (${f1(100 * r.hi.value, 0)}, ${f1(r.hi.yards)} yd)`, `${r.lo.name} (${f1(100 * r.lo.value, 0)}, ${f1(r.lo.yards)} yd)`])) + '\n';
  });
  L.out('4_sensitivity.md', text);
})();
