// Exact value and optimal mixes of a zero-sum matrix game by the simplex method (rows maximise). A second, independent method to check the regret-matching solver against.
'use strict';
exports.lp = M => {
  const n = M.length, m = M[0].length, lo = Math.min(...M.map(r => Math.min(...r))), sh = 1 - lo, EPS = 1e-9;
  // max sum(w)  s.t.  sum_j (M_ij + sh) w_j <= 1 for every row i,  w >= 0.   Tableau columns: w_0..w_{m-1}, slack_0..slack_{n-1}, rhs
  const T = M.map((r, i) => { const t = new Float64Array(m + n + 1); for (let j = 0; j < m; j++) t[j] = r[j] + sh; t[m + i] = 1; t[m + n] = 1; return t; });
  const z = new Float64Array(m + n + 1); for (let j = 0; j < m; j++) z[j] = -1;
  const basis = Array.from({ length: n }, (_, i) => m + i);
  for (let it = 0; it < 10000; it++) {
    let e = -1; for (let j = 0; j < m + n; j++) if (z[j] < -EPS) { e = j; break; }            // Bland's rule: no cycling
    if (e < 0) break;
    let l = -1, best = Infinity; for (let i = 0; i < n; i++) if (T[i][e] > EPS) { const r = T[i][m + n] / T[i][e]; if (r < best - EPS || (r < best + EPS && basis[i] < basis[l])) { best = r; l = i; } }
    const pv = T[l][e]; for (let j = 0; j <= m + n; j++) T[l][j] /= pv;
    for (let i = 0; i < n; i++) if (i !== l && Math.abs(T[i][e]) > 0) { const f = T[i][e]; for (let j = 0; j <= m + n; j++) T[i][j] -= f * T[l][j]; }
    const f = z[e]; for (let j = 0; j <= m + n; j++) z[j] -= f * T[l][j]; basis[l] = e;
  }
  const sum = z[m + n], v = 1 / sum, q = new Array(m).fill(0); basis.forEach((b, i) => { if (b < m) q[b] = T[i][m + n] * v; });
  const p = Array.from({ length: n }, (_, i) => z[m + i] * v);
  return { value: v - sh, p, q };
};
