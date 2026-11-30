// Experiment 3b — is there ANY answer to the dominant calls? Throw hundreds of randomly drawn plans at them and re-test the best.
//  (i)  random offenses (random routes/blocks/reads/hold, or a QB run) vs man-free, compared with the same offenses vs cover 3 and the under zone
//  (ii) random defenses (random man/zone/blitz jobs) vs the deep shot
//   node analysis/3b_counter_search.js [plans=200] [workers=3]
'use strict';
const L = require('./lib.js'), { B, A, f1 } = L;
const PAIRS = [['Spread', 'Box'], ['Trips', 'Deep shell'], ['Bunch', 'Press'], ['Twins', 'Diamond'], ['Stack', 'Umbrella'], ['Wall', 'Spread']];
exports.work = ({ pi, kind, vs, plans, seed }) => {
  const [ofN, dfN] = PAIRS[pi], of = L.offForm(ofN), df = L.defForm(dfN), rng = B.rngMake(seed), res = [];
  const fixed = kind === 'off' ? L.defPlay(vs, df, of) : L.offPlay(vs, of, df);
  for (let k = 0; k < plans; k++) { const p = kind === 'off' ? A.randomOffense(of, L.LOS, L.ON, rng) : A.randomDefense(df, of.pts, L.LOS, L.DN, rng), S = kind === 'off' ? L.sample(p, fixed, 12, L.LOS, 3) : L.sample(fixed, p, 12, L.LOS, 3); res.push({ p, y: L.mean(S.map(s => s.yards)) }); }
  res.sort((a, b) => kind === 'off' ? b.y - a.y : a.y - b.y);
  const top = res.slice(0, 3).map(r => { const S = kind === 'off' ? L.sample(r.p, fixed, 300, L.LOS, 999) : L.sample(fixed, r.p, 300, L.LOS, 999), s = L.summary(S); return { y: s.yards, v: s.value, td: s.td, int: s.int, desc: kind === 'off' ? `${r.p.playType}${r.p.playType === 'pass' ? ' hold ' + (r.p.hold == null ? 'auto' : r.p.hold.toFixed(1)) : ''}: ` + r.p.players.slice(1).map(q => q.assign.type === 'block' ? 'block' : q.assign.preset).join('/') : r.p.players.map(q => q.assign.type).join('/') }; });
  const ys = res.map(r => r.y);
  return { pi, kind, vs, median: L.pct(ys, 0.5), p90: L.pct(ys, kind === 'off' ? 0.9 : 0.1), top };
};
if (require.main === module) (async () => {
  const plans = +process.argv[2] || 200, W = +process.argv[3] || 3, jobs = [];
  PAIRS.forEach((_, pi) => { for (const vs of ['manFree', 'cover3', 'under']) jobs.push({ pi, kind: 'off', vs, plans, seed: 40 + pi }); jobs.push({ pi, kind: 'def', vs: 'deepShot', plans, seed: 90 + pi }); });
  const res = await require('./par.js').pool(__filename, jobs, W), rows = [], best = [];
  for (const vs of ['manFree', 'cover3', 'under']) { const a = res.filter(r => r.kind === 'off' && r.vs === vs), tops = a.map(r => r.top.slice().sort((x, y) => y.y - x.y)[0]); rows.push([`Random offense vs ${vs}`, f1(L.mean(a.map(r => r.median))), f1(L.mean(a.map(r => r.p90))), f1(L.mean(tops.map(t => t.y))), f1(100 * L.mean(tops.map(t => t.v)), 0), `${Math.round(100 * L.mean(tops.map(t => t.td)))}% / ${Math.round(100 * L.mean(tops.map(t => t.int)))}%`]); if (vs === 'manFree') a.forEach((r, i) => best.push(`${PAIRS[r.pi].join(' vs ')}: ${tops[i].desc} -> ${f1(tops[i].y)} yd`)); }
  { const a = res.filter(r => r.kind === 'def'), tops = a.map(r => r.top.slice().sort((x, y) => x.y - y.y)[0]); rows.push(['Random defense vs deepShot (lower is better for the defense)', f1(L.mean(a.map(r => r.median))), f1(L.mean(a.map(r => r.p90))), f1(L.mean(tops.map(t => t.y))), f1(100 * L.mean(tops.map(t => t.v)), 0), `${Math.round(100 * L.mean(tops.map(t => t.td)))}% / ${Math.round(100 * L.mean(tops.map(t => t.int)))}%`]); a.forEach((r, i) => best.push(`${PAIRS[r.pi].join(' vs ')}: best random defense vs deepShot = ${tops[i].desc} -> ${f1(tops[i].y)} yd`)); }
  L.out('3b_counter_search.md', `## 3b. Searching for counters (${plans} random plans per formation pairing, ${PAIRS.length} pairings; the best 3 of each re-tested on 300 fresh replays)\n\n` +
    L.table(['Search', 'Median plan (yd/play)', 'Top-10% plan', 'Best plan found, re-tested', 'Its drive value', 'Its TD% / INT%'], rows) + `\n\nBest plans found:\n` + best.map(b => '- ' + b).join('\n') + '\n');
})();
