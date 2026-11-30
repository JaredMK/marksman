// Experiment 3 — counter matrix, from analysis/out/grid.json (run grid.js first). Every offensive play vs every defensive call,
// averaged over all formation pairs. Looks for dominant strategies, real counters, and the mixed-strategy equilibrium.
'use strict';
const L = require('./lib.js'), { A, f1 } = L, fs = require('fs'), G = JSON.parse(fs.readFileSync(__dirname + '/out/grid.json', 'utf8'));
const OP = A.OFF_PLAYS.map(p => p.id), DP = A.DEF_PLAYS.map(p => p.id);
const OARCH = { 'Deep pass': ['deepShot', 'maxProtect'], 'Mid pass': ['curlFlat', 'goCurl'], 'Quick pass': ['slants', 'slantFlat', 'flat', 'outs', 'mesh'], 'Handoff': ['dive', 'sweep', 'draw'], 'QB keep': ['qbDive', 'qbSweep'] };
const DARCH = { 'Man': ['manFree', 'manSpy'], 'Zone (under)': ['under'], 'Deep shell': ['cover2', 'cover3', 'prevent'], 'Blitz': ['manBlitz', 'zoneBlitz', 'blitz2', 'allBlitz'] };
const agg = (rowsOf, colsOf) => { const m = {}; for (const c of G.cells) { const r = rowsOf(c), k = colsOf(c); if (r == null || k == null) continue; const o = (m[r] = m[r] || {})[k] = m[r][k] || { n: 0, y: 0, v: 0, td: 0, to: 0, sack: 0 }; o.n++; o.y += c.y; o.v += c.v; o.td += c.td; o.to += c.to; o.sack += c.sack; } for (const r in m) for (const k in m[r]) { const o = m[r][k]; for (const key of ['y', 'v', 'td', 'to', 'sack']) o[key] /= o.n; } return m; };
const arch = (map, id) => Object.keys(map).find(k => map[k].includes(id));
const M = agg(c => c.op, c => c.dp), MA = agg(c => arch(OARCH, c.op), c => arch(DARCH, c.dp));
// zero-sum game on the drive-value matrix (offense maximises): multiplicative-weights -> approximate equilibrium
function solve(rows, cols, val) {
  let p = rows.map(() => 1 / rows.length), q = cols.map(() => 1 / cols.length), ps = rows.map(() => 0), qs = cols.map(() => 0); const T = 20000, eta = 3;
  for (let t = 0; t < T; t++) { const u = rows.map((r, i) => cols.reduce((a, c, j) => a + q[j] * val(r, c), 0)), w = cols.map((c, j) => rows.reduce((a, r, i) => a + p[i] * val(r, c), 0));
    p = p.map((x, i) => x * Math.exp(eta * u[i])); q = q.map((x, j) => x * Math.exp(-eta * w[j])); const sp = p.reduce((a, b) => a + b), sq = q.reduce((a, b) => a + b); p = p.map(x => x / sp); q = q.map(x => x / sq); p.forEach((x, i) => ps[i] += x / T); q.forEach((x, j) => qs[j] += x / T); }
  const offVs = rows.map(r => cols.reduce((a, c, j) => a + qs[j] * val(r, c), 0)), defVs = cols.map(c => rows.reduce((a, r, i) => a + ps[i] * val(r, c), 0));
  return { p: ps, q: qs, value: (Math.max(...offVs) + Math.min(...defVs)) / 2, gap: Math.max(...offVs) - Math.min(...defVs) };
}
exports.solve = solve; exports.agg = agg; exports.G = G; exports.OP = OP; exports.DP = DP;
if (require.main === module) {
  const v = (r, c) => M[r][c].v, eq = solve(OP, DP, v), pc = x => f1(100 * x, 0), mix = (names, w) => names.map((n, i) => [n, w[i]]).filter(x => x[1] > 0.03).sort((a, b) => b[1] - a[1]).map(([n, x]) => `${n} ${Math.round(100 * x)}%`).join(', ');
  const dominatedOff = OP.filter(a => OP.some(b => b !== a && DP.every(c => v(b, c) >= v(a, c) + 0.005))), dominatedDef = DP.filter(a => DP.some(b => b !== a && OP.every(r => v(r, b) <= v(r, a) - 0.005)));
  const rowMin = r => Math.min(...DP.map(c => v(r, c))), colMax = c => Math.max(...OP.map(r => v(r, c))), brOff = c => OP.reduce((a, r) => v(r, c) > v(a, c) ? r : a), brDef = r => DP.reduce((a, c) => v(r, c) < v(r, a) ? c : a);
  // how much of a single play's result is decided by the two plans, and how much by the dice (variance within identical plans)
  const share = (cells, k, k2) => { const n = G.n, within = L.mean(cells.map(c => (c[k2] - c[k] * c[k]) * n / (n - 1))), mm = L.mean(cells.map(c => c[k])), between = Math.max(0, L.mean(cells.map(c => (c[k] - mm) ** 2)) - within / n); return between / (between + within); };
  const isPass = c => A.OFF_PLAYS.find(p => p.id === c.op).pass, passes = G.cells.filter(isPass), runs = G.cells.filter(c => !isPass(c)), sane = passes.filter(c => !['allBlitz', 'blitz2', 'under'].includes(c.dp)), vsMan = passes.filter(c => c.dp === 'manFree');
  let chain = [], d = 'manFree'; for (let k = 0; k < 2; k++) { const o = brOff(d); chain.push(`${d} -> beaten by ${o} (${pc(v(o, d))})`); d = brDef(o); chain.push(`${o} -> stopped by ${d} (${pc(v(o, d))})`); }
  const cell = (o, f) => f(o);
  L.out('3_counter_matrix.md', `## 3. Counter matrix (${G.cells.length} plan pairs x ${G.n} replays, all 100 formation pairings, 1st down at the 20)\n\n### Archetypes: yards per play / TD% / turnover%\n\n` +
    L.table(['Offense \\ Defense', ...Object.keys(DARCH)], Object.keys(OARCH).map(r => [r, ...Object.keys(DARCH).map(c => `${f1(MA[r][c].y)} / ${pc(MA[r][c].td)} / ${pc(MA[r][c].to)}`)])) +
    `\n\n### Archetypes: drive value (chance the drive ends in a TD, 0-100; 1st down at the 20 = 33, 2nd down after an incompletion = 28)\n\n` +
    L.table(['Offense \\ Defense', ...Object.keys(DARCH), 'worst case'], Object.keys(OARCH).map(r => [r, ...Object.keys(DARCH).map(c => pc(MA[r][c].v)), pc(Math.min(...Object.keys(DARCH).map(c => MA[r][c].v)))])) +
    `\n\n### Full playbook: yards per play\n\n` + L.table(['', ...DP], OP.map(r => [r, ...DP.map(c => f1(M[r][c].y))])) +
    `\n\n### Full playbook: drive value\n\n` + L.table(['', ...DP, 'if defense guesses right'], OP.map(r => [r, ...DP.map(c => pc(v(r, c))), pc(rowMin(r))])) +
    `\n\n| if offense guesses right | ${DP.map(c => pc(colMax(c))).join(' | ')} | |\n` +
    `\n### Strategy analysis (on drive value)\n` +
    `- Equilibrium (neither side can gain by changing its mix): value **${pc(eq.value)}** (solver gap ${f1(100 * eq.gap, 1)}).\n` +
    `- Offense mix: ${mix(OP, eq.p)}\n- Defense mix: ${mix(DP, eq.q)}\n` +
    `- Strictly dominated offensive plays (another play is at least as good against every call): ${dominatedOff.join(', ') || 'none'}\n` +
    `- Strictly dominated defensive calls: ${dominatedDef.join(', ') || 'none'}\n` +
    `- Best pure offense if the defense always guesses right: ${OP.reduce((a, r) => rowMin(r) > rowMin(a) ? r : a)} (${pc(Math.max(...OP.map(rowMin)))}). Best pure defense if the offense always guesses right: ${DP.reduce((a, c) => colMax(c) < colMax(a) ? c : a)} (${pc(Math.min(...DP.map(colMax)))}).\n` +
    `- Value of out-guessing: offense that always knows the call averages ${pc(L.mean(DP.map(colMax)))}; defense that always knows the play holds it to ${pc(L.mean(OP.map(rowMin)))}.\n` +
    `- Best-response chain: ${chain.join('; ')}\n` +
    `\n### How much of one play's result is the plans, how much is dice\nShare of the variance in a single play's outcome explained by which two plans were called (the rest is the spread between replays of identical plans):\n\n` +
    L.table(['', 'Yards', 'Drive value'], [['All plays', pc(share(G.cells, 'y', 'y2')) + '%', pc(share(G.cells, 'v', 'v2')) + '%'], ['Pass plays', pc(share(passes, 'y', 'y2')) + '%', pc(share(passes, 'v', 'v2')) + '%'], ['Run plays', pc(share(runs, 'y', 'y2')) + '%', pc(share(runs, 'v', 'v2')) + '%'], ['Pass plays vs sound defenses (no all-out or 2-man blitz, no under zone)', pc(share(sane, 'y', 'y2')) + '%', pc(share(sane, 'v', 'v2')) + '%'], ['Pass plays vs man-free only', pc(share(vsMan, 'y', 'y2')) + '%', pc(share(vsMan, 'v', 'v2')) + '%']]) + '\n');
}
