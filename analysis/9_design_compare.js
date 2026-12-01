// Experiment 9 — which design turns each snap back into a guess?
//   A  baseline: formations revealed, then both plan
//   B  blind + audible: plan blind, lineups revealed, each side changes one player's job (hidden)
//   C  shift: formations revealed, both plan, each side moves one player 5 yards before the snap (hidden from the other's planning)
// node analysis/9_design_compare.js [workers=4]            -> out/9_design_compare.md
// node analysis/9_design_compare.js [workers=4] --robust=C -> out/9_robust.md   (design B or C at +/-10% on key CONFIG values, 3 x 3 formations)
'use strict';
const fs = require('fs'), path = require('path');
const L = require('./lib.js'), { B, A, C } = L;
const CACHE = path.join(__dirname, 'out', 'dc_cache'), W = C.field.width, LOS = L.LOS;
const adj = s => s.int ? -15 : s.yards;                                    // adjusted yards: an interception costs 15
const SUB_O = ['Spread', 'Trips', 'Twins', 'Backfield', 'I-back', 'Wall'], SUB_D = ['Box', 'Deep shell', 'Press', 'Umbrella', 'Diamond', 'Spread'];   // the 6 x 6 sample the robustness sweep uses
const NP = A.OFF_PLAYS.length, NC = A.DEF_PLAYS.length, PID = A.OFF_PLAYS.map(p => p.id), CID = A.DEF_PLAYS.map(p => p.id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), clone = o => JSON.parse(JSON.stringify(o));
const ay = (op, dp) => adj(L.score(L.run(op, dp, 1).result));

// ---- the options each design adds
const OJOBS = ['go', 'slant', 'out', 'post', 'curl', 'flat', 'block'];
const ZONES = [[0.2, 5, 5.5], [0.5, 5, 5.5], [0.8, 5, 5.5], [0.25, 13, 7], [0.5, 13, 7], [0.75, 13, 7]];                 // three underneath, three deep
const SHIFTS = [null].concat(...[0, 1, 2, 3].map(i => [[0, -5], [0, 5], [-5, 0], [5, 0]].map(([dx, dy]) => ({ i, dx, dy }))));   // one defender, 5 yards any way
const MOTIONS = [null].concat(...[1, 2, 3].map(i => [-5, 5].map(dx => ({ i, dx, dy: 0 }))));                             // one receiver or back, 5 yards along the line
const moved = (f, m, minY) => { if (!m) return f; const g = clone(f), p = g.pts[m.i]; p.x = clamp(p.x + m.dx, 1.5, W - 1.5); p.y = Math.max(minY, p.y + m.dy); return g; };
function offAudibles(op) {             // every single-job change the planner allows: any non-carrier to a preset route or a block
  const out = [];
  for (const i of [1, 2, 3]) { if (op.playType === 'handoff' && op.ballTo === i) continue; const cur = op.players[i].assign, was = cur.type === 'block' ? 'block' : cur.preset;
    for (const job of OJOBS) if (job !== was) out.push({ i, job }); }
  return out;
}
function audO(op, a) {
  if (!a) return op; const p = clone(op), pl = p.players[a.i];
  pl.assign = a.job === 'block' ? { type: 'block', target: null } : B.presetRoute(a.job, pl, LOS);
  if (p.playType === 'pass') { const had = p.reads.includes(a.i); if (a.job === 'block') p.reads = p.reads.filter(r => r !== a.i); else if (!had) p.reads.push(a.i); }
  return p;
}
function defAudibles(dp) {             // one defender to: man on anyone (0 = spy the QB), blitz, or one of six zones
  const out = [];
  for (const i of [0, 1, 2, 3]) { const cur = dp.players[i].assign;
    for (const k of [0, 1, 2, 3]) if (!(cur.type === 'man' && cur.target === k)) out.push({ i, t: 'man', k });
    if (cur.type !== 'blitz') out.push({ i, t: 'blitz' });
    ZONES.forEach((z, k) => out.push({ i, t: 'zone', k })); }
  return out;
}
function audD(dp, b) {
  if (!b) return dp; const p = clone(dp), z = ZONES[b.k];
  p.players[b.i].assign = b.t === 'man' ? { type: 'man', target: b.k } : b.t === 'blitz' ? { type: 'blitz', pts: [], smooth: true } : { type: 'zone', x: W * z[0], y: LOS + z[1], r: z[2] };
  return p;
}
const withCfg = (cfg, fn) => { if (!cfg) return fn(); const p = cfg.key.split('.'), last = p[p.length - 1]; let o = C; for (const k of p.slice(0, -1)) o = o[k]; const was = o[last]; o[last] = was * cfg.mult; try { return fn(); } finally { o[last] = was; } };

// ---- worker jobs (each result is cached on disk, so a restart loses nothing)
const cfile = j => path.join(CACHE, [j.kind, j.ofN, j.dfN, j.cfg ? j.cfg.key + '_' + j.cfg.mult : ''].join('~').replace(/ /g, '_') + '.json');
exports.work = job => withCfg(job.cfg, () => {
  const of = L.offForm(job.ofN), df = L.defForm(job.dfN); let r;
  if (job.kind === 'base') {            // play x call
    const M = PID.map((_, pi) => { const op = A.offPlan(pi, of, df.pts, LOS, L.ON); return op ? CID.map((_, ci) => ay(op, A.defPlan(ci, df, of.pts, LOS, L.DN))) : null; });
    r = { M };
  } else if (job.kind === 'aud') {      // short-list the 3 best single-job changes per call against the opponent's blind mix, then the full table over the short-lists
    const ops = PID.map((_, pi) => A.offPlan(pi, of, df.pts, LOS, L.ON)), dps = CID.map((_, ci) => A.defPlan(ci, df, of.pts, LOS, L.DN));
    const top = (opts, score, sign) => opts.map(o => [score(o), o]).sort((a, b) => sign * (b[0] - a[0])).slice(0, 3).map(x => x[1]);
    const sO = job.po.map((p, i) => [p, i]).filter(x => x[0] > 0.03 && ops[x[1]]), sD = job.pd.map((p, i) => [p, i]).filter(x => x[0] > 0.03);
    const KA = ops.map(op => op ? [null].concat(top(offAudibles(op), a => { const q = audO(op, a); return sD.reduce((s, [p, ci]) => s + p * ay(q, dps[ci]), 0); }, 1)) : null);
    const KB = dps.map(dp => [null].concat(top(defAudibles(dp), b => { const q = audD(dp, b); return sO.reduce((s, [p, pi]) => s + p * ay(ops[pi], q), 0); }, -1)));
    const T = ops.map((op, pi) => op ? KA[pi].map(a => { const q = audO(op, a); return dps.map((dp, ci) => KB[ci].map(b => ay(q, audD(dp, b)))); }) : null);
    r = { KA, KB, T };
  } else {                              // 'shift': (play, motion) x (call, shift). Each side plans against the look it was shown.
    const dps = CID.map((_, ci) => SHIFTS.map(s => A.defPlan(ci, moved(df, s, LOS + 1), of.pts, LOS, L.DN)));
    const T = PID.map((_, pi) => { if (!A.offPlan(pi, of, df.pts, LOS, L.ON)) return null;
      return MOTIONS.map(m => { const op = A.offPlan(pi, moved(of, m, -99), df.pts, LOS, L.ON); return op ? dps.map(row => row.map(dp => ay(op, dp))) : null; }); });
    r = { T };
  }
  fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(cfile(job), JSON.stringify(r)); return 1;
});
async function runJobs(jobs, Wk) { const todo = jobs.filter(j => !fs.existsSync(cfile(j))); if (todo.length) await require('./par.js').pool(__filename, todo, Wk); return jobs.map(j => JSON.parse(fs.readFileSync(cfile(j), 'utf8'))); }

// ---- solvers
function solveM(M) {                    // zero-sum matrix game by regret matching+ (alternating, linear averaging). Rows maximise.
  const n = M.length, m = M[0].length, R = new Float64Array(n), S = new Float64Array(m), ps = new Float64Array(n), qs = new Float64Array(m);
  let p = new Float64Array(n).fill(1 / n), q = new Float64Array(m).fill(1 / m), tot = 0, gap = 9, P, Q;
  const norm = (r, k) => { let s = 0; for (let i = 0; i < k; i++) s += r[i]; const o = new Float64Array(k); for (let i = 0; i < k; i++) o[i] = s > 0 ? r[i] / s : 1 / k; return o; };
  for (let t = 1; t <= 40000 && gap > 0.01; t++) {
    let eu = 0; const u = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0; const r = M[i]; for (let j = 0; j < m; j++) s += q[j] * r[j]; u[i] = s; eu += p[i] * s; }
    for (let i = 0; i < n; i++) R[i] = Math.max(0, R[i] + u[i] - eu); p = norm(R, n);
    let ev = 0; const w = new Float64Array(m); for (let i = 0; i < n; i++) { const r = M[i], pi = p[i]; if (pi) for (let j = 0; j < m; j++) w[j] += pi * r[j]; } for (let j = 0; j < m; j++) ev += q[j] * w[j];
    for (let j = 0; j < m; j++) S[j] = Math.max(0, S[j] + ev - w[j]); q = norm(S, m);
    for (let i = 0; i < n; i++) ps[i] += t * p[i]; for (let j = 0; j < m; j++) qs[j] += t * q[j]; tot += t;
    if (t % 500 === 0) { P = Array.from(ps, x => x / tot); Q = Array.from(qs, x => x / tot);
      let hi = -1e9, lo = 1e9; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) s += Q[j] * M[i][j]; if (s > hi) hi = s; } for (let j = 0; j < m; j++) { let s = 0; for (let i = 0; i < n; i++) s += P[i] * M[i][j]; if (s < lo) lo = s; } gap = hi - lo; var value = (hi + lo) / 2; }
  }
  const floor = Math.max(...M.map(r => Math.min(...r))), ceil = Math.min(...M[0].map((_, j) => Math.max(...M.map(r => r[j]))));
  return { p: P, q: Q, value, gap, floor, ceil, pureO: floor >= value - 0.05, pureD: ceil <= value + 0.05 };   // pureO: one call the offense can announce in advance and lose nothing
}
// two stages with private types (formations dealt, a blind call, then an audible once both lineups show), by CFR+.
// G[fo][fd] = { rows: [play indices], T[r][a][c][b] }; useA / useB switch each side's audible on.
function solveB(G, nO, nD, useA, useB, iters = 4000) {
  const rows = G.map(g => g[0].rows.length), ka = useA ? 4 : 1, kb = useB ? 4 : 1, w = 1 / (nO * nD), F = (n, v = 0) => new Float64Array(n).fill(v);
  const mk = (dims, f) => dims.length ? Array.from({ length: dims[0] }, () => mk(dims.slice(1), f)) : f();
  const s1o = rows.map(n => F(n, 1 / n)), r1o = rows.map(n => F(n)), a1o = rows.map(n => F(n)), s1d = mk([nD], () => F(NC, 1 / NC)), r1d = mk([nD], () => F(NC)), a1d = mk([nD], () => F(NC));
  const each2 = f => G.map((g, fo) => g.map(() => Array.from({ length: f === 'o' ? rows[fo] : NC }, () => ({ s: F(f === 'o' ? ka : kb, 1 / (f === 'o' ? ka : kb)), r: F(f === 'o' ? ka : kb), a: F(f === 'o' ? ka : kb), cf: F(f === 'o' ? ka : kb) }))));
  const o2 = each2('o'), d2 = each2('d');
  const rm = (r, s) => { let t = 0; for (const x of r) t += x; for (let i = 0; i < r.length; i++) s[i] = t > 0 ? r[i] / t : 1 / r.length; };
  for (let t = 1; t <= iters; t++) {
    const c1o = rows.map(n => F(n)), c1d = mk([nD], () => F(NC));
    for (let fo = 0; fo < nO; fo++) for (let fd = 0; fd < nD; fd++) { const T = G[fo][fd].T, O = o2[fo][fd], D = d2[fo][fd];
      for (const x of O) x.cf.fill(0); for (const x of D) x.cf.fill(0);
      for (let r = 0; r < rows[fo]; r++) { const xo = s1o[fo][r], so = O[r].s;
        for (let c = 0; c < NC; c++) { const yd = s1d[fd][c], sd = D[c].s; let e = 0;
          for (let a = 0; a < ka; a++) for (let b = 0; b < kb; b++) { const v = T[r][a][c][b]; O[r].cf[a] += w * yd * sd[b] * v; D[c].cf[b] += w * xo * so[a] * v; e += so[a] * sd[b] * v; }
          c1o[fo][r] += w * yd * e; c1d[fd][c] += w * xo * e; } } }
    for (let fo = 0; fo < nO; fo++) { let ev = 0; for (let r = 0; r < rows[fo]; r++) ev += s1o[fo][r] * c1o[fo][r];
      for (let fd = 0; fd < nD; fd++) for (let r = 0; r < rows[fo]; r++) { const x = o2[fo][fd][r]; let e = 0; for (let a = 0; a < ka; a++) e += x.s[a] * x.cf[a];
        for (let a = 0; a < ka; a++) { x.a[a] += t * s1o[fo][r] * x.s[a]; x.r[a] = Math.max(0, x.r[a] + x.cf[a] - e); } rm(x.r, x.s); }
      for (let r = 0; r < rows[fo]; r++) { a1o[fo][r] += t * s1o[fo][r]; r1o[fo][r] = Math.max(0, r1o[fo][r] + c1o[fo][r] - ev); } rm(r1o[fo], s1o[fo]); }
    for (let fd = 0; fd < nD; fd++) { let ev = 0; for (let c = 0; c < NC; c++) ev += s1d[fd][c] * c1d[fd][c];
      for (let fo = 0; fo < nO; fo++) for (let c = 0; c < NC; c++) { const x = d2[fo][fd][c]; let e = 0; for (let b = 0; b < kb; b++) e += x.s[b] * x.cf[b];
        for (let b = 0; b < kb; b++) { x.a[b] += t * s1d[fd][c] * x.s[b]; x.r[b] = Math.max(0, x.r[b] + e - x.cf[b]); } rm(x.r, x.s); }
      for (let c = 0; c < NC; c++) { a1d[fd][c] += t * s1d[fd][c]; r1d[fd][c] = Math.max(0, r1d[fd][c] + ev - c1d[fd][c]); } rm(r1d[fd], s1d[fd]); }
  }
  const nz = a => { let t = 0; for (const x of a) t += x; return Array.from(a, (x, i) => t > 0 ? x / t : i ? 0 : 1); };
  const po = a1o.map(nz), pd = a1d.map(nz), xo = o2.map(g => g.map(l => l.map(x => nz(x.a)))), xd = d2.map(g => g.map(l => l.map(x => nz(x.a))));
  let value = 0, brO = 0, brD = 0;      // value under the average strategies, and what each side could get by best-responding (their difference is the solver's error)
  for (let fo = 0; fo < nO; fo++) for (let fd = 0; fd < nD; fd++) { const T = G[fo][fd].T;
    for (let r = 0; r < rows[fo]; r++) for (let c = 0; c < NC; c++) for (let a = 0; a < ka; a++) for (let b = 0; b < kb; b++) value += w * po[fo][r] * pd[fd][c] * xo[fo][fd][r][a] * xd[fo][fd][c][b] * T[r][a][c][b]; }
  for (let fo = 0; fo < nO; fo++) { let best = -1e9; for (let r = 0; r < rows[fo]; r++) { let s = 0;
      for (let fd = 0; fd < nD; fd++) { const T = G[fo][fd].T; let ba = -1e9; for (let a = 0; a < ka; a++) { let e = 0; for (let c = 0; c < NC; c++) for (let b = 0; b < kb; b++) e += pd[fd][c] * xd[fo][fd][c][b] * T[r][a][c][b]; if (e > ba) ba = e; } s += w * ba; }
      if (s > best) best = s; } brO += best; }
  for (let fd = 0; fd < nD; fd++) { let best = 1e9; for (let c = 0; c < NC; c++) { let s = 0;
      for (let fo = 0; fo < nO; fo++) { const T = G[fo][fd].T; let bb = 1e9; for (let b = 0; b < kb; b++) { let e = 0; for (let r = 0; r < rows[fo]; r++) for (let a = 0; a < ka; a++) e += po[fo][r] * xo[fo][fd][r][a] * T[r][a][c][b]; if (e < bb) bb = e; } s += w * bb; }
      if (s < best) best = s; } brD += best; }
  return { po, pd, xo, xd, value, gap: brO - brD };
}
const live = p => p.filter(x => x > 0.1).length;
const tally = (rows, f) => { const t = { n: rows.length, o2: 0, o3: 0, d2: 0, d3: 0, both2: 0, dom: 0, domO: 0, domD: 0 }; for (const r of rows) { const [lo, ld] = f(r); if (lo >= 2) t.o2++; if (lo >= 3) t.o3++; if (ld >= 2) t.d2++; if (ld >= 3) t.d3++; if (lo >= 2 && ld >= 2) t.both2++; if (lo === 1 || ld === 1) t.dom++; if (lo === 1) t.domO++; if (ld === 1) t.domD++; } return t; };
const pc = (a, n) => Math.round(100 * a / n) + '%', f1 = L.f1, mean = L.mean;

// ---- per-design analysis on a set of pairings
function designA(base) { return base.map(b => { const rows = b.M.map((r, i) => r ? i : -1).filter(i => i >= 0), s = solveM(rows.map(i => b.M[i])); return Object.assign(s, { rows, of: b.of, df: b.df, M: b.M }); }); }
function designC(sh, base) {           // four games per pairing: no shifts, defense only, offense only, both
  return sh.map((x, k) => { const rows = [], T = x.T; T.forEach((t, pi) => t && t.forEach((mrow, mi) => mrow && rows.push([pi, mi])));
    const cols = []; for (let c = 0; c < NC; c++) for (let s = 0; s < SHIFTS.length; s++) cols.push([c, s]);
    const sub = (um, us) => { const R = rows.filter(r => um || r[1] === 0), Cc = cols.filter(c => us || c[1] === 0); return Object.assign(solveM(R.map(([pi, mi]) => Cc.map(([c, s]) => T[pi][mi][c][s]))), { R, Cc }); };
    return { of: base[k].of, df: base[k].df, T, none: sub(0, 0), def: sub(0, 1), off: sub(1, 0), both: sub(1, 1) }; });
}
function coach(kind, d) {              // rule-of-thumb coach: the call that does best on average against a random-playbook opponent, using only what the design lets him see. Returns [his offense vs random defense, random offense vs his defense, random vs random]
  const avg = a => mean(a); let off = [], def = [], rnd = [];
  if (kind === 'A' || kind === 'C') for (const x of d) { const T = kind === 'A' ? null : x.T, rowsA = kind === 'A' ? x.rows.map(i => x.M[i]) : null;
    if (kind === 'A') { off.push(Math.max(...rowsA.map(avg))); def.push(Math.min(...CID.map((_, c) => avg(rowsA.map(r => r[c]))))); rnd.push(avg(rowsA.map(avg))); }
    else { const base = x.both.R.filter(r => r[1] === 0); off.push(Math.max(...x.both.R.map(([pi, mi]) => avg(CID.map((_, c) => T[pi][mi][c][0]))))); def.push(Math.min(...x.both.Cc.map(([c, s]) => avg(base.map(([pi]) => T[pi][0][c][s]))))); rnd.push(avg(base.map(([pi]) => avg(CID.map((_, c) => T[pi][0][c][0]))))); } }
  else { const { G, nO, nD } = d;
    for (let fo = 0; fo < nO; fo++) { const n = G[fo][0].rows.length; let br = 0, bv = -1e9; for (let r = 0; r < n; r++) { const v = avg(G[fo].map(g => avg(CID.map((_, c) => g.T[r][0][c][0])))); if (v > bv) { bv = v; br = r; } }
      for (let fd = 0; fd < nD; fd++) { const T = G[fo][fd].T; off.push(Math.max(...[0, 1, 2, 3].map(a => avg(CID.map((_, c) => T[br][a][c][0]))))); rnd.push(avg(T.map(t => avg(CID.map((_, c) => t[0][c][0]))))); } }
    for (let fd = 0; fd < nD; fd++) { let bc = 0, bv = 1e9; for (let c = 0; c < NC; c++) { const v = avg(G.map(g => avg(g[fd].T.map(t => t[0][c][0])))); if (v < bv) { bv = v; bc = c; } }
      for (let fo = 0; fo < nO; fo++) { const T = G[fo][fd].T; def.push(Math.min(...[0, 1, 2, 3].map(b => avg(T.map(t => t[0][bc][b]))))); } } }
  return [mean(off), mean(def), mean(rnd)];
}
function designB(base, aud, nO, nD) {
  const G = []; for (let fo = 0; fo < nO; fo++) { G.push([]); for (let fd = 0; fd < nD; fd++) { const k = fo * nD + fd, rows = base[k].M.map((r, i) => r ? i : -1).filter(i => i >= 0); G[fo].push({ rows, T: rows.map(i => aud[k].T[i]), KA: aud[k].KA, KB: aud[k].KB }); } }
  const S = { none: solveB(G, nO, nD, 0, 0), off: solveB(G, nO, nD, 1, 0), def: solveB(G, nO, nD, 0, 1), both: solveB(G, nO, nD, 1, 1) };
  return { G, nO, nD, S };
}
const blindG = (base, nO, nD) => { const G = []; for (let fo = 0; fo < nO; fo++) { G.push([]); for (let fd = 0; fd < nD; fd++) { const b = base[fo * nD + fd], rows = b.M.map((r, i) => r ? i : -1).filter(i => i >= 0); G[fo].push({ rows, T: rows.map(i => [b.M[i].map(v => [v])]) }); } } return G; };
const finalPlans = (S, G, fo, fd) => {  // what each side might be running at the snap, as the other side sees it once the lineups show
  const o = [], d = []; G[fo][fd].rows.forEach((_, r) => S.xo[fo][fd][r].forEach((x, a) => o.push(S.po[fo][r] * x))); for (let c = 0; c < NC; c++) S.xd[fo][fd][c].forEach((x, b) => d.push(S.pd[fd][c] * x)); return [o, d]; };
async function audJobs(ofs, dfs, base, Wk, cfg) {   // the blind game without audibles gives each side's mix; the audible short-lists are best responses to it
  const nO = ofs.length, nD = dfs.length, S0 = solveB(blindG(base, nO, nD), nO, nD, 0, 0), jobs = [];
  for (let fo = 0; fo < nO; fo++) for (let fd = 0; fd < nD; fd++) { const rows = base[fo * nD + fd].M.map((r, i) => r ? i : -1).filter(i => i >= 0), po = PID.map(() => 0); rows.forEach((i, r) => po[i] = S0.po[fo][r]);
    jobs.push({ kind: 'aud', ofN: ofs[fo], dfN: dfs[fd], po, pd: S0.pd[fd], cfg }); }
  return runJobs(jobs, Wk);
}

if (require.main === module) (async () => {
  const Wk = +process.argv[2] || 4, rob = (process.argv.find(a => a.startsWith('--robust=')) || '').split('=')[1];
  const pairs = (ofs, dfs, kind, cfg) => [].concat(...ofs.map(o => dfs.map(d => ({ kind, ofN: o, dfN: d, cfg }))));
  const tag = (res, ofs, dfs) => res.map((r, k) => Object.assign(r, { of: ofs[Math.floor(k / dfs.length)], df: dfs[k % dfs.length] }));
  const row = (name, t) => [name, pc(t.o2, t.n), pc(t.o3, t.n), pc(t.d2, t.n), pc(t.d3, t.n), pc(t.both2, t.n), pc(t.dom, t.n)];

  if (rob) {                            // the chosen design again with each key value at -10% and +10%
    const KEYS = ['speed.def', 'pass.speed', 'pass.holdOn', 'cover.zoneReact'], ofs = SUB_O.slice(0, 3), dfs = SUB_D.slice(0, 3), out = [];
    for (const cfg of [null].concat(...KEYS.map(key => [0.9, 1.1].map(mult => ({ key, mult }))))) {
      const base = tag(await runJobs(pairs(ofs, dfs, 'base', cfg), Wk), ofs, dfs), a = tally(designA(base), s => [live(s.p), live(s.q)]); let t, v;
      if (rob === 'B') { const b = designB(base, await audJobs(ofs, dfs, base, Wk, cfg), 3, 3); t = tally(base.map((_, k) => k), k => finalPlans(b.S.both, b.G, Math.floor(k / 3), k % 3).map(live)); v = b.S.both.value; }
      else { const c = designC(await runJobs(pairs(ofs, dfs, 'shift', cfg), Wk), base); t = tally(c, x => [live(x.both.p), live(x.both.q)]); v = mean(c.map(x => x.both.value)); }
      out.push([cfg ? cfg.key + ' x' + cfg.mult : 'unchanged', pc(a.both2, a.n), pc(a.dom, a.n), pc(t.o2, t.n), pc(t.d2, t.n), pc(t.both2, t.n), pc(t.dom, t.n), f1(v)]); console.error(out[out.length - 1].join(' | '));
    }
    return L.out('9_robust.md', `## 9b. Design ${rob} at +/-10% on key CONFIG values (${ofs.length} x ${dfs.length} formations)\n\n` + L.table(['Value', 'Baseline: 2+ live both sides', 'Baseline: dominant call', 'Offense 2+ live', 'Defense 2+ live', 'Both 2+ live', 'Dominant call either side', 'Value'], out) + '\n');
  }

  // 1. the baseline on all 100 pairings
  const OF = B.OFF_FORMS.map(f => f.name), DF = B.DEF_FORMS.map(f => f.name), base100 = tag(await runJobs(pairs(OF, DF, 'base'), Wk), OF, DF), A100 = designA(base100);
  const cls = s => s.pureO && s.pureD ? 'both' : s.pureO ? 'offense' : s.pureD ? 'defense' : 'neither', cnt = (a, f) => { const t = {}; for (const x of a) { const k = f(x); if (k != null) t[k] = (t[k] || 0) + 1; } return t; };
  const byCls = cnt(A100, cls), t100 = tally(A100, s => [live(s.p), live(s.q)]), top = (t, n = 6) => Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ');
  const bestRow = s => s.rows[s.M ? s.rows.map(i => Math.min(...s.M[i])).reduce((b, v, i, a) => v > a[b] ? i : b, 0) : 0], bestCol = s => CID.map((_, c) => Math.max(...s.rows.map(i => s.M[i][c]))).reduce((b, v, i, a) => v < a[b] ? i : b, 0);
  const arch = require('./8_acceptance.js'), archOf = (m, id) => Object.keys(m).find(k => m[k].includes(id));
  let md = `## 9. Design comparison: how to turn a snap back into a guess\n\nAdjusted yards (interception = -15), 1st down at the ${LOS}. "Live" = a call carrying more than 10% of that side's mix. "Can announce" = the side has one call it could tell the opponent in advance and lose nothing (within 0.05 yd).\n\n### 1. Baseline, all 100 formation pairings\n\n`;
  md += L.table(['Who can announce his call', 'Pairings'], ['both', 'offense', 'defense', 'neither'].map(k => [k === 'both' ? 'Both sides (a pure saddle point)' : k === 'neither' ? 'Neither (a real guess)' : 'Only the ' + k, byCls[k] || 0])) + '\n\n';
  md += `- One live call for either side (the ROUND1B measure, interception now -15): ${t100.dom} of 100 (offense ${t100.domO}, defense ${t100.domD}). Two or more live calls on both sides: ${t100.both2}.\n`;
  md += `- What announcing costs when it costs anything: offense ${f1(mean(A100.map(s => s.value - s.floor)), 2)} yd/play on average, defense ${f1(mean(A100.map(s => s.ceil - s.value)), 2)}. Mean value ${f1(mean(A100.map(s => s.value)), 2)}; solver error at most ${f1(Math.max(...A100.map(s => s.gap)), 3)} yd.\n`;
  md += `- Offense's announceable call (${A100.filter(s => s.pureO).length} pairings): by play: ${top(cnt(A100.filter(s => s.pureO), s => PID[bestRow(s)]), 8)}. By type: ${top(cnt(A100.filter(s => s.pureO), s => archOf(arch.OARCH, PID[bestRow(s)])))}.\n`;
  md += `- Defense's announceable call (${A100.filter(s => s.pureD).length} pairings): by call: ${top(cnt(A100.filter(s => s.pureD), s => CID[bestCol(s)]), 8)}. By type: ${top(cnt(A100.filter(s => s.pureD), s => archOf(arch.DARCH, CID[bestCol(s)])))}.\n\n`;
  md += L.table(['Offensive formation', 'Offense can announce (of 10)', 'Mean value', 'Defensive formation', 'Defense can announce (of 10)', 'Mean value allowed'], OF.map((o, i) => { const a = A100.filter(s => s.of === o), d = A100.filter(s => s.df === DF[i]); return [o, a.filter(s => s.pureO).length, f1(mean(a.map(s => s.value))), DF[i], d.filter(s => s.pureD).length, f1(mean(d.map(s => s.value)))]; })) + '\n\n';
  const ints = A100.filter(s => Math.abs(s.value - Math.round(s.value)) < 0.05).length; md += `${ints} of 100 pairing values are whole numbers of yards: outcomes are quantised (a route breaks at 6, the catch is made at 6).\n\n`;
  fs.writeFileSync(path.join(__dirname, 'out', '9_design_compare.md'), md);

  // 2. the three designs on the 6 x 6 sample
  const nO = SUB_O.length, nD = SUB_D.length, base = tag(await runJobs(pairs(SUB_O, SUB_D, 'base'), Wk), SUB_O, SUB_D), dA = designA(base);
  const dB = designB(base, await audJobs(SUB_O, SUB_D, base, Wk), nO, nD), idx = base.map((_, k) => k), fp = S => k => finalPlans(S, dB.G, Math.floor(k / nD), k % nD).map(live);
  const dC = designC(await runJobs(pairs(SUB_O, SUB_D, 'shift'), Wk), base);
  const tA = tally(dA, s => [live(s.p), live(s.q)]), tB0 = tally(idx, fp(dB.S.none)), tB = tally(idx, fp(dB.S.both)), tCd = tally(dC, x => [live(x.def.p), live(x.def.q)]), tCo = tally(dC, x => [live(x.off.p), live(x.off.q)]), tC = tally(dC, x => [live(x.both.p), live(x.both.q)]);
  md += `### 2. The three designs, ${nO} x ${nD} formation sample (${nO * nD} pairings / reveals)\n\nShare of pairings (A, C) or reveals (B). A "call" is what the other side has to guess at the snap: the play (A), the play plus the job change (B), the play plus the shift (C).\n\n`;
  md += L.table(['Design', 'Offense 2+ live', 'Offense 3+', 'Defense 2+ live', 'Defense 3+', 'Both sides 2+', 'One live call for either side'], [row('A baseline', tA), row('B blind, no audible', tB0), row('B blind + audible', tB), row('C defense shift only', tCd), row('C offense motion only', tCo), row('C shift + motion', tC)]) + '\n\n';
  md += `What it costs a side per play to have its call known in advance: A offense ${f1(mean(dA.map(s => s.value - s.floor)), 2)} yd, defense ${f1(mean(dA.map(s => s.ceil - s.value)), 2)}; C (shift + motion) offense ${f1(mean(dC.map(x => x.both.value - x.both.floor)), 2)}, defense ${f1(mean(dC.map(x => x.both.ceil - x.both.value)), 2)}.\n\n`;
  const vA = mean(dA.map(s => s.value)), SB = dB.S, see = (S, side) => { let v = 0; for (let fo = 0; fo < nO; fo++) for (let fd = 0; fd < nD; fd++) { const T = dB.G[fo][fd].T; if (side === 'o') for (let c = 0; c < NC; c++) v += S.pd[fd][c] * Math.max(...T.map(t => t[0][c][0])); else T.forEach((t, r) => v += S.po[fo][r] * Math.min(...t[0].map(x => x[0]))); } return v / (nO * nD); };
  const seeA = side => mean(dA.map(s => side === 'o' ? s.q.reduce((a, q, c) => a + q * Math.max(...s.rows.map(i => s.M[i][c])), 0) : s.p.reduce((a, p, r) => a + p * Math.min(...s.M[s.rows[r]]), 0)));
  md += `### 3. What the adjustment is worth (adjusted yards per play, offense's point of view)\n\n` + L.table(['Design', 'Nobody adjusts', 'Only offense adjusts', 'Only defense adjusts', 'Both adjust', 'Offense gain', 'Defense gain', 'For scale: seeing the other call outright'],
    [['B (audible)', f1(SB.none.value, 2), f1(SB.off.value, 2), f1(SB.def.value, 2), f1(SB.both.value, 2), '+' + f1(SB.off.value - SB.none.value, 2), '-' + f1(SB.none.value - SB.def.value, 2), `offense +${f1(see(SB.none, 'o') - SB.none.value, 2)}, defense -${f1(SB.none.value - see(SB.none, 'd'), 2)}`],
     ['C (shift)', f1(vA, 2), f1(mean(dC.map(x => x.off.value)), 2), f1(mean(dC.map(x => x.def.value)), 2), f1(mean(dC.map(x => x.both.value)), 2), '+' + f1(mean(dC.map(x => x.off.value - x.none.value)), 2), '-' + f1(mean(dC.map(x => x.none.value - x.def.value)), 2), `offense +${f1(seeA('o') - vA, 2)}, defense -${f1(vA - seeA('d'), 2)}`]]) + '\n\n';
  md += `Baseline value on this sample ${f1(vA, 2)}. Solver error: B ${f1(Math.max(SB.none.gap, SB.off.gap, SB.def.gap, SB.both.gap), 3)} yd, C ${f1(Math.max(...dC.map(x => Math.max(x.both.gap, x.def.gap, x.off.gap))), 3)} yd.\n\n`;
  // how often and how the adjustment is used
  let uo = 0, ud = 0; const jo = {}, jd = {}; for (let fo = 0; fo < nO; fo++) for (let fd = 0; fd < nD; fd++) { const g = dB.G[fo][fd]; g.rows.forEach((pi, r) => SB.both.xo[fo][fd][r].forEach((x, a) => { if (a) { const p = SB.both.po[fo][r] * x / (nO * nD); uo += p; jo[g.KA[pi][a].job] = (jo[g.KA[pi][a].job] || 0) + p; } })); for (let c = 0; c < NC; c++) SB.both.xd[fo][fd][c].forEach((x, b) => { if (b) { const p = SB.both.pd[fd][c] * x / (nO * nD), k = g.KB[c][b]; ud += p; const nm = k.t === 'zone' ? (k.k < 3 ? 'underneath zone' : 'deep zone') : k.t === 'man' ? (k.k ? 'man' : 'spy') : 'blitz'; jd[nm] = (jd[nm] || 0) + p; } }); }
  const share = (t, tot) => Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pc(v, tot)}`).join(', ');
  let so = 0, sd = 0; const mo = {}, ms = {}; for (const x of dC) { x.both.R.forEach(([pi, mi], r) => { if (mi) { so += x.both.p[r] / dC.length; const k = MOTIONS[mi].dx < 0 ? 'left' : 'right'; mo[k] = (mo[k] || 0) + x.both.p[r]; } }); x.both.Cc.forEach(([c, s], j) => { if (s) { sd += x.both.q[j] / dC.length; const h = SHIFTS[s], k = h.dy < 0 ? 'up to the line' : h.dy > 0 ? 'back' : 'sideways'; ms[k] = (ms[k] || 0) + x.both.q[j]; } }); }
  md += `- B: the offense changes a job on ${pc(uo, 1)} of snaps (${share(jo, uo)}); the defense on ${pc(ud, 1)} (${share(jd, ud)}).\n- C: the offense motions on ${pc(so, 1)} of snaps (${share(mo, so * dC.length)}); the defense shifts on ${pc(sd, 1)} (${share(ms, sd * dC.length)}).\n`;
  md += `- B, calls live before the reveal (the blind pick alone): offense ${f1(mean(SB.both.po.map(live)))} per formation, defense ${f1(mean(SB.both.pd.map(live)))}.\n\n`;
  const cA = coach('A', dA), cB = coach('B', dB), cC = coach('C', dC), cr = (n, c) => [n, f1(c[0]), f1(c[1]), f1(c[2]), '+' + f1(c[0] - c[1])];
  md += `### 4. Skill check: a rule-of-thumb coach against a random playbook\n\nThe coach calls whatever does best on average against random calls, using only what the design lets him see, and makes his one adjustment the same way. The random coach picks any play and never adjusts.\n\n` + L.table(['Design', 'His offense vs random defense', 'Random offense vs his defense', 'Random vs random', 'His edge per play'], [cr('A', cA), cr('B', cB), cr('C', cC)]) + '\n';
  L.out('9_design_compare.md', md);
})();
exports.runJobs = runJobs; exports.solveM = solveM;
