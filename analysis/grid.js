// Builds the data set used by experiments 3 and 6: every offensive formation x defensive formation x offensive play x defensive call,
// N seeds each, from the 20 on 1st down.   node analysis/grid.js [N=12] [workers=3]   -> analysis/out/grid.json
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path');
if (!isMainThread) {
  const L = require('./lib.js'), { B, A } = L, cells = [];
  for (const ofN of workerData.forms) for (const dfD of B.DEF_FORMS) {
    const of = L.offForm(ofN), df = L.defForm(dfD.name);
    A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON, 1); if (!op) return;
      A.DEF_PLAYS.forEach((dl, di) => { const dp = A.defPlan(di, df, of.pts, L.LOS, L.DN), S = L.sample(op, dp, workerData.n, L.LOS, 11 + oi * 131 + di * 17);
        const y = S.map(s => s.yards), v = S.map(s => s.value);
        cells.push({ of: ofN, df: dfD.name, op: pl.id, dp: dl.id, n: S.length, y: L.mean(y), y2: L.mean(y.map(x => x * x)), v: L.mean(v), v2: L.mean(v.map(x => x * x)), td: L.rate(S, s => s.td), to: L.rate(S, s => s.int), sack: L.rate(S, s => s.sack), inc: L.rate(S, s => s.inc) }); }); });
  }
  parentPort.postMessage(cells);
} else {
  const n = +process.argv[2] || 12, W = +process.argv[3] || 3, src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const forms = [...src.matchAll(/\{ name: '([^']+)',\s+pts: \[\[0, -/g)].map(m => m[1]);      // offensive formation names (their first spot is the QB, behind the line)
  const chunks = Array.from({ length: W }, (_, k) => forms.filter((_, i) => i % W === k)); let all = [], left = W; const t0 = Date.now();
  for (const c of chunks) new Worker(__filename, { workerData: { forms: c, n } }).on('message', cells => { all = all.concat(cells); if (!--left) { fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'out', 'grid.json'), JSON.stringify({ n, cells: all })); console.log(`grid: ${forms.length} offensive formations, ${all.length} cells x ${n} seeds in ${Math.round((Date.now() - t0) / 1000)}s`); } });
}
