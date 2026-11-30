// Experiment 6 — formation value, from analysis/out/grid.json. Do formations change which plans work, or are they cosmetic?
'use strict';
const L = require('./lib.js'), { A, B, f1 } = L, X = require('./3_counter_matrix.js'), { G, OP, DP, agg, solve } = X;
const OF = B.OFF_FORMS.map(f => f.name), DF = B.DEF_FORMS.map(f => f.name), pc = x => f1(100 * x, 0);
const rank = a => { const s = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = []; s.forEach(([, i], k) => r[i] = k); return r; };
const corr = (a, b) => { const ma = L.mean(a), mb = L.mean(b); return L.mean(a.map((x, i) => (x - ma) * (b[i] - mb))) / (L.sd(a) * L.sd(b) || 1); };
function side(forms, key, rows, cols, rk, ck, maximise) {
  const out = forms.map(f => { const M = agg(c => c[key] === f ? c[rk] : null, c => c[ck]), have = rows.filter(r => M[r]), val = (r, c) => M[r][c].v, eq = solve(have, cols, val);
    const avg = have.map(r => L.mean(cols.map(c => M[r][c].v))), yards = have.map(r => L.mean(cols.map(c => M[r][c].y)));
    return { f, eq: eq.value, have, avg, yards, missing: rows.filter(r => !M[r]), bestAvg: have[avg.indexOf(Math.max(...avg))], bestY: have[yards.indexOf(Math.max(...yards))], mix: have.map((r, i) => [r, eq.p[i]]).filter(x => x[1] > 0.1).sort((a, b) => b[1] - a[1]).map(([r, p]) => `${r} ${Math.round(p * 100)}%`).join(', '), M }; });
  return out;
}
const off = side(OF, 'of', OP, DP, 'op', 'dp'), def = OF && DF.map(f => { const M = agg(c => c.df === f ? c.op : null, c => c.dp), eq = solve(OP, DP, (r, c) => M[r][c].v), col = DP.map(c => L.mean(OP.map(r => M[r][c].v))), colY = DP.map(c => L.mean(OP.map(r => M[r][c].y)));
  return { f, eq: eq.value, best: DP[col.indexOf(Math.min(...col))], bestY: DP[colY.indexOf(Math.min(...colY))], mix: DP.map((c, i) => [c, eq.q[i]]).filter(x => x[1] > 0.1).sort((a, b) => b[1] - a[1]).map(([c, p]) => `${c} ${Math.round(p * 100)}%`).join(', '), allY: L.mean(colY), col, colY }; });
// do play values keep the same order from formation to formation? (rank correlation of per-play yards between formations, plays available in both)
const cors = []; for (let i = 0; i < off.length; i++) for (let j = i + 1; j < off.length; j++) { const both = off[i].have.filter(r => off[j].have.includes(r)); cors.push(corr(rank(both.map(r => off[i].yards[off[i].have.indexOf(r)])), rank(both.map(r => off[j].yards[off[j].have.indexOf(r)])))); }
const dcors = []; for (let i = 0; i < def.length; i++) for (let j = i + 1; j < def.length; j++) dcors.push(corr(rank(def[i].colY), rank(def[j].colY)));
// what the formation choice is worth: the same play+call from the best vs the worst formation
const byPlay = agg(c => c.op + '|' + c.dp, c => c.of), spreadOff = L.mean(Object.values(byPlay).map(m => { const y = Object.values(m).map(o => o.y); return Math.max(...y) - Math.min(...y); }));
const byPlayD = agg(c => c.op + '|' + c.dp, c => c.df), spreadDef = L.mean(Object.values(byPlayD).map(m => { const y = Object.values(m).map(o => o.y); return Math.max(...y) - Math.min(...y); }));
// variance of cell-mean yards split into play, call, formations and their interactions (main effects by simple averaging)
const cells = G.cells, gm = L.mean(cells.map(c => c.y)), eff = key => { const m = {}; for (const c of cells) (m[c[key]] = m[c[key]] || []).push(c.y); const e = {}; for (const k in m) e[k] = L.mean(m[k]) - gm; return e; };
const E = { op: eff('op'), dp: eff('dp'), of: eff('of'), df: eff('df') }, tot = L.mean(cells.map(c => (c.y - gm) ** 2)), ve = k => L.mean(cells.map(c => E[k][c[k]] ** 2)) / tot;
const pair = (a, b) => { const m = {}; for (const c of cells) (m[c[a] + '|' + c[b]] = m[c[a] + '|' + c[b]] || []).push(c.y - gm - E[a][c[a]] - E[b][c[b]]); return L.mean(cells.map(c => L.mean(m[c[a] + '|' + c[b]]) ** 2)) / tot; };
const pairs = agg(c => c.of, c => c.df), pv = OF.flatMap(o => DF.map(d => pairs[o][d].y));
L.out('6_formations.md', `## 6. Formation value\n\n### Offensive formations (each vs all 10 defensive formations and all 10 calls)\n\n` +
  L.table(['Formation', 'Equilibrium value', 'Equilibrium offense', 'Best play on average (yards)', 'Avg yards, all plays', 'Plays it cannot run'], off.map(o => [o.f, pc(o.eq), o.mix, `${o.bestY} (${f1(Math.max(...o.yards))})`, f1(L.mean(o.yards)), o.missing.join(', ') || '-'])) +
  `\n\n### Defensive formations (each vs all 10 offensive formations and all 14 plays)\n\n` +
  L.table(['Formation', 'Equilibrium value', 'Equilibrium defense', 'Stingiest call on average (yards)', 'Avg yards allowed, all calls'], def.map(o => [o.f, pc(o.eq), o.mix, `${o.bestY} (${f1(Math.min(...o.colY))})`, f1(o.allY)])) +
  `\n\n### Does the formation change which plans work?\n` +
  `- Distinct "best play" across the 10 offensive formations: ${new Set(off.map(o => o.bestY)).size} (${[...new Set(off.map(o => o.bestY))].join(', ')}). Distinct stingiest call across the 10 defensive formations: ${new Set(def.map(o => o.bestY)).size} (${[...new Set(def.map(o => o.bestY))].join(', ')}).\n` +
  `- Rank correlation of play quality between two offensive formations: mean ${f1(L.mean(cors), 2)} (min ${f1(Math.min(...cors), 2)}). Between two defensive formations (call quality): mean ${f1(L.mean(dcors), 2)} (min ${f1(Math.min(...dcors), 2)}). 1.00 would mean the formation never changes the ranking.\n` +
  `- Same play vs same call, best formation minus worst formation: offense ${f1(spreadOff)} yd on average, defense ${f1(spreadDef)} yd.\n` +
  `- Formation pairing alone (averaging over every play and call): ${f1(Math.min(...pv))} to ${f1(Math.max(...pv))} yd/play.\n` +
  `- Share of the variance in expected yards: offensive play ${pc(ve('op'))}%, defensive call ${pc(ve('dp'))}%, play x call interaction ${pc(pair('op', 'dp'))}%, offensive formation ${pc(ve('of'))}%, defensive formation ${pc(ve('df'))}%, formation x play ${pc(pair('of', 'op'))}%, def formation x call ${pc(pair('df', 'dp'))}%, formation x formation ${pc(pair('of', 'df'))}%.\n`);
