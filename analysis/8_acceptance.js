// Acceptance for the strategy rebuild (rounds 1 and 1b): every criterion, measured on all 100 formation pairings (1st down at the drive start).
//   node analysis/8_acceptance.js [workers=4] [--robust] [--ai]
//   --robust  also re-solves the equilibrium with each key CONFIG value at -10% and +10% (all 100 formation pairings each; about 25 minutes on 4 cores)
//   --ai      also plays the trained AI against itself and reports how often drives score
// The sim has no random numbers any more, so every cell is a single replay.
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L;
const OARCH = { 'Deep pass': ['deepShot', 'maxProtect'], 'Mid pass': ['curlFlat', 'goCurl'], 'Quick pass': ['slants', 'slantFlat', 'flat', 'outs', 'mesh'], 'Handoff': ['dive', 'sweep', 'draw'], 'QB keep': ['qbDive', 'qbSweep'] };
const DARCH = { 'Man': ['manFree', 'manSpy'], 'Zone': ['under'], 'Deep shell': ['cover2', 'cover3', 'prevent'], 'Blitz': ['manBlitz', 'zoneBlitz', 'blitz2'], 'All-out blitz': ['allBlitz'] };
const adj = s => s.int ? -15 : s.yards;                  // adjusted yards: an interception costs 15 (the yards a drive is roughly worth); a TD counts the yards to the goal line
const sig = r => JSON.stringify([r.result, r.events.map(e => [e.type, Math.round(e.t * 1000)])]);
const clone = o => JSON.parse(JSON.stringify(o));
const KEYS = ['qb.throwMargin', 'qb.tightMargin', 'qb.hotMargin', 'pass.speed', 'pass.holdOn', 'pass.cleanMargin', 'speed.def', 'accel.def', 'speed.carrierMult', 'tackle.radius',
  'cover.zoneReact', 'cover.manReact', 'cover.manTurn', 'cover.manCutLag', 'cover.zoneSink', 'cover.runReactZone', 'cover.runReactMan', 'rush.home', 'block.holdBase', 'block.protHold'];
function robust({ key, mult }) {       // one CONFIG value nudged; every play against every call in all 100 formation pairings, pooled and pairing by pairing
  const path = key.split('.'), last = path[path.length - 1]; let o = C; for (const p of path.slice(0, -1)) o = o[p]; const was = o[last]; o[last] = was * mult;
  const M = {}, { lp } = require('./lp.js'), DP = A.DEF_PLAYS.map(p => p.id); let ann = 0, n = 0, co = Infinity, cd = Infinity;
  for (const oF of B.OFF_FORMS) for (const dF of B.DEF_FORMS) { const X = [], of = L.offForm(oF.name), df = L.defForm(dF.name);
    A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return; const row = [];
      A.DEF_PLAYS.forEach((dl, di) => { const c = (M[pl.id] = M[pl.id] || {})[dl.id] = M[pl.id][dl.id] || { n: 0, ay: 0 }, y = adj(L.score(L.run(op, A.defPlan(di, df, of.pts, L.LOS, L.DN), 1).result)); c.n++; c.ay += y; row.push(y); }); X.push(row); });
    const v = lp(X).value, a = v - Math.max(...X.map(r => Math.min(...r))), b = Math.min(...DP.map((_, j) => Math.max(...X.map(r => r[j])))) - v;       // what announcing its call costs each side in this pairing
    n++; if (a <= 0.05 || b <= 0.05) ann++; co = Math.min(co, a); cd = Math.min(cd, b); }
  o[last] = was;                       // put it back: the worker goes on to other jobs
  return { key, mult, M, ann, n, co, cd };
}
function selfPlay({ level, games, seed }) { const r = require('./2_skill_ladder.js').work({ a: level, b: level, games, seed }), t = { plays: 0, yards: 0, drives: 0, tds: 0, tos: 0 }; for (const x of r.st) for (const k in t) t[k] += x[k]; return { level, t }; }
exports.work = (job) => {
  if (job.kind === 'robust') return robust(job);
  if (job.kind === 'ai') return selfPlay(job);
  const { ofN } = job;
  const out = { fails: [], cells: [], det: { n: 0, bad: 0 }, fifty: 0, plays: 0, blockTarget: [], blockDecoy: [], blockJob: [], prot: [], nudge: [], runs: [] }, of = L.offForm(ofN);
  for (const dF of B.DEF_FORMS) { const df = L.defForm(dF.name);
    A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return;
      A.DEF_PLAYS.forEach((dl, di) => { const dp = A.defPlan(di, df, of.pts, L.LOS, L.DN), r = L.run(op, dp, 1), s = L.score(r.result);
        out.cells.push({ of: ofN, df: dF.name, op: pl.id, dp: dl.id, y: s.yards, ay: adj(s), td: +s.td, to: +s.int, sack: +s.sack, inc: +s.inc });
        out.plays++; if (r.events.some(e => e.fifty) || r.result.fifty) out.fifty++;
        if (s.int || (s.inc && r.result.why === 'breakup')) { const th = r.events.filter(e => e.type === 'throw').pop(); out.fails.push({ int: +s.int, kind: th.pressure ? 'hurried' : th.tight ? 'forced' : 'misread', how: r.result.how || 'short', sep: th.sep }); }
        if ((oi + di) % 3 === 0) { out.det.n++; if (sig(r) !== sig(L.run(clone(op), clone(dp), 77 + oi))) out.det.bad++; }            // same plans, different "seed", fresh objects
        const y0 = s.yards, P = op.players, ev = (o2, d2 = dp) => L.score(L.run(o2, d2, 1).result).yards, man = dl.cat === 'man' ? 'man' : dl.cat === 'zone' || dl.cat === 'deep' ? 'zone' : 'blitz';
        if (op.playType === 'handoff' && di % 2 === 0) {                     // blocks on a run: whom the lead blocker takes, and block vs running his man off
          const bl = [1, 2, 3].filter(i => i !== op.ballTo && P[i].assign.type === 'block');
          if (bl.length) { const i = bl[0], ys = [null, 0, 1, 2, 3].map(t => { const o2 = clone(op); o2.players[i].assign = { type: 'block', target: t }; return ev(o2); }); out.blockTarget.push(Math.max(...ys) - Math.min(...ys));
            const o3 = clone(op); o3.players[i].assign = B.presetRoute('go', o3.players[i], L.LOS); out.blockDecoy.push({ man, d: ev(o3) - y0 }); }
          out.runs.push({ op: pl.id, dp: dl.id, y: y0 });
        }
        if (op.playType === 'pass' && di % 2 === 0) {                        // a pass blocker's job: protect the QB, protect a teammate, or block one of the four defenders
          const i = [1, 2, 3].find(k => P[k].assign && P[k].assign.type === 'block');
          if (i) { const jobs = [['qb', { type: 'block', protect: 0 }], ...[1, 2, 3].filter(k => k !== i).map(k => ['mate', { type: 'block', protect: k }]), ...[0, 1, 2, 3].map(t => ['def', { type: 'block', target: t }])];
            const ys = jobs.map(([, a]) => { const o2 = clone(op); o2.players[i].assign = a; return adj(L.score(L.run(o2, dp, 1).result)); }), top = Math.max(...ys);
            out.blockJob.push({ span: top - Math.min(...ys), best: jobs[ys.indexOf(top)][0], qb: top - ys[0] }); }
        }
        if (pl.id === 'maxProtect') {                                         // how many stay in to block on a deep post
          const w = op.reads[0], rest = [1, 2, 3].filter(i => i !== w), row = { dp: dl.id, cat: dl.cat };
          for (const k of [0, 1, 2]) { const o2 = clone(op); rest.slice(0, 2 - k).forEach(i => { o2.players[i].assign = B.presetRoute('go', o2.players[i], L.LOS); }); o2.reads = [w, ...rest.slice(0, 2 - k)]; const s2 = L.score(L.run(o2, dp, 1).result); row['y' + k] = s2.yards; row['s' + k] = +s2.sack; }
          out.prot.push(row);
        }
        if (pl.pass && (oi + di) % 2 === 0) {                                // nudge the end of the first read's route sideways
          const i = op.reads[0];
          for (const dx of [-3, -1.5, 1.5, 3]) { const o2 = clone(op), a = o2.players[i].assign; a.preset = 'custom'; a.pts[a.pts.length - 1].x = Math.max(1, Math.min(C.field.width - 1, a.pts[a.pts.length - 1].x + dx)); out.nudge.push({ dx: Math.abs(dx), d: Math.abs(ev(o2) - y0) }); }
        }
      }); }); }
  return out;
};
function solve(rows, cols, val) {      // zero-sum equilibrium by regret matching+ (alternating updates, linear averaging); stops once neither side can gain 0.01 yd by deviating
  const M = rows.map(r => cols.map(c => val(r, c))), n = rows.length, m = cols.length, R = new Array(n).fill(0), S = new Array(m).fill(0), ps = new Array(n).fill(0), qs = new Array(m).fill(0);
  let p = R.map(() => 1 / n), q = S.map(() => 1 / m), tot = 0, gap = 9, P = p, Q = q, value = 0;
  const norm = r => { const s = r.reduce((a, b) => a + b, 0); return r.map(x => s > 0 ? x / s : 1 / r.length); };
  for (let t = 1; t <= 60000 && gap > 0.01; t++) {
    const u = M.map(r => r.reduce((a, v, j) => a + q[j] * v, 0)), eu = u.reduce((a, v, i) => a + p[i] * v, 0); for (let i = 0; i < n; i++) R[i] = Math.max(0, R[i] + u[i] - eu); p = norm(R);
    const w = cols.map((_, j) => M.reduce((a, r, i) => a + p[i] * r[j], 0)), ev = w.reduce((a, v, j) => a + q[j] * v, 0); for (let j = 0; j < m; j++) S[j] = Math.max(0, S[j] + ev - w[j]); q = norm(S);
    for (let i = 0; i < n; i++) ps[i] += t * p[i]; for (let j = 0; j < m; j++) qs[j] += t * q[j]; tot += t;
    if (t % 500 === 0) { P = ps.map(x => x / tot); Q = qs.map(x => x / tot); const hi = Math.max(...M.map(r => r.reduce((a, v, j) => a + Q[j] * v, 0))), lo = Math.min(...cols.map((_, j) => M.reduce((a, r, i) => a + P[i] * r[j], 0))); gap = hi - lo; value = (hi + lo) / 2; }
  }
  return { p: P, q: Q, value, gap };   // gap: what the better-off side could still gain by deviating (the solver's error)
}
exports.solve = solve; exports.OARCH = OARCH; exports.DARCH = DARCH;
if (require.main === module) (async () => {
  const W = +process.argv[2] || 4, flag = f => process.argv.includes(f), pool = require('./par.js').pool;
  const res = await pool(__filename, B.OFF_FORMS.map(f => ({ ofN: f.name })), W), cat = k => [].concat(...res.map(r => r[k])), cells = cat('cells');
  const rob = flag('--robust') ? await pool(__filename, [{ kind: 'robust', key: 'qb.throwMargin', mult: 1 }].concat(...KEYS.map(key => [0.9, 1.1].map(mult => ({ kind: 'robust', key, mult })))), W) : null;
  const ai = flag('--ai') ? await pool(__filename, [].concat(...[0, 1, 2, 3].map(k => [{ kind: 'ai', level: 'hard', games: 6, seed: 300 + k }, { kind: 'ai', level: 'medium', games: 14, seed: 400 + k }]).concat([4, 5, 6, 7].map(k => ({ kind: 'ai', level: 'hard', games: 6, seed: 300 + k })))), W) : null;
  require('fs').writeFileSync(__dirname + '/out/grid.json', JSON.stringify({ n: 1, cells }));
  const arch = (m, id) => Object.keys(m).find(k => m[k].includes(id)), agg = (rf, cf) => { const m = {}; for (const c of cells) { const o = (m[rf(c)] = m[rf(c)] || {})[cf(c)] = m[rf(c)][cf(c)] || { n: 0, y: 0, ay: 0, td: 0, to: 0, sack: 0, inc: 0 }; o.n++; for (const k of ['y', 'ay', 'td', 'to', 'sack', 'inc']) o[k] += c[k]; } for (const r in m) for (const k in m[r]) for (const f of ['y', 'ay', 'td', 'to', 'sack', 'inc']) m[r][k][f] /= m[r][k].n; return m; };
  const OP = A.OFF_PLAYS.map(p => p.id), DP = A.DEF_PLAYS.map(p => p.id), M = agg(c => c.op, c => c.dp), MA = agg(c => arch(OARCH, c.op), c => arch(DARCH, c.dp)), pc = v => Math.round(100 * v) + '%', OA = Object.keys(OARCH), DA = Object.keys(DARCH);
  const eq = solve(OP, DP, (r, c) => M[r][c].ay), mix = (n, w) => n.map((x, i) => [x, w[i]]).filter(x => x[1] >= 0.03).sort((a, b) => b[1] - a[1]).map(([x, v]) => `${x} ${Math.round(100 * v)}%`).join(', '), over = w => w.filter(v => v >= 0.10).length;
  const domO = OA.filter(a => OA.some(b => b !== a && DA.every(c => MA[b][c].ay >= MA[a][c].ay + 0.25))), domD = DA.filter(a => DA.some(b => b !== a && OA.every(r => MA[r][b].ay <= MA[r][a].ay - 0.25)));
  const domOc = OP.filter(a => OP.some(b => b !== a && DP.every(c => M[b][c].ay >= M[a][c].ay + 0.25))), domDc = DP.filter(a => DP.some(b => b !== a && OP.every(r => M[r][b].ay <= M[r][a].ay - 0.25)));
  // a second, independent method (exact simplex) on the same games, and the per-pairing question: is there a call a side could announce and lose nothing?
  const { lp } = require('./lp.js'), lpAvg = lp(OP.map(r => DP.map(c => M[r][c].ay))), byPair = {};
  for (const c of cells) { const m = byPair[c.of + ' vs ' + c.df] = byPair[c.of + ' vs ' + c.df] || {}; (m[c.op] = m[c.op] || {})[c.dp] = c.ay; }
  const pairs = Object.entries(byPair).map(([name, m]) => { const ops = OP.filter(o => m[o]), X = ops.map(o => DP.map(c => m[o][c])), a = lp(X), b = solve(ops, DP, (r, c) => m[r][c]);
    return { name, v: a.value, dv: Math.abs(a.value - b.value), co: a.value - Math.max(...X.map(r => Math.min(...r))), cd: Math.min(...DP.map((_, j) => Math.max(...X.map(r => r[j])))) - a.value }; });
  const least = k => pairs.slice().sort((x, y) => x[k] - y[k])[0], ann = pairs.filter(p => p.co <= 0.05 || p.cd <= 0.05);
  const det = res.reduce((a, r) => ({ n: a.n + r.det.n, bad: a.bad + r.det.bad }), { n: 0, bad: 0 }), fifty = res.reduce((a, r) => a + r.fifty, 0);
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))], bt = cat('blockTarget'), bd = cat('blockDecoy'), bj = cat('blockJob'), pr = cat('prot'), ng = cat('nudge'), n3 = ng.filter(x => x.dx === 3).map(x => x.d), n15 = ng.filter(x => x.dx === 1.5).map(x => x.d);
  const runCells = cells.filter(c => OARCH.Handoff.includes(c.op) || OARCH['QB keep'].includes(c.op)), protRow = (label, f) => { const a = pr.filter(f); return [label, ...[0, 1, 2].map(k => `${pc(L.mean(a.map(x => x['s' + k])))} / ${f1(L.mean(a.map(x => x['y' + k])))} yd`)]; };
  L.out('8_acceptance.md', `## Acceptance, rounds 1, 1b and 2 (${cells.length} plan pairs: every formation pairing x every play x every call)\n\n` +
    `### 1. Identical plans give identical results\n${det.n} matchups re-run from fresh copies of the same two plans: **${det.bad} differed**. A "50/50 ball" (the seeded coin) decided ${fifty} of ${cells.length} plays (${f1(100 * fifty / cells.length)}%).\n\n` +
    `### 2. Counter matrix: yards per play / TD% / turnover% / sack%\n\n` + L.table(['Offense \\\\ Defense', ...DA], OA.map(r => [r, ...DA.map(c => `${f1(MA[r][c].y)} / ${Math.round(100 * MA[r][c].td)} / ${Math.round(100 * MA[r][c].to)} / ${Math.round(100 * MA[r][c].sack)}`)])) +
    `\n\nAdjusted yards (interception = -15) for every play against every call:\n\n` + L.table(['', ...DP], OP.map(r => [r, ...DP.map(c => f1(M[r][c].ay))])) +
    `\n\n### 3. Equilibrium (on adjusted yards)\n- Offense: ${mix(OP, eq.p)} — **${over(eq.p)} calls above 10%**\n- Defense: ${mix(DP, eq.q)} — **${over(eq.q)} calls above 10%**\n- Value: ${f1(eq.value)} adjusted yards per play\n` +
    `- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense ${domO.join(', ') || 'none'}; defense ${domD.join(', ') || 'none'}\n- Strictly dominated single calls: offense ${domOc.join(', ') || 'none'}; defense ${domDc.join(', ') || 'none'}\n` +
    `- Second method: an exact linear-programme solve of the same matrix gives ${f1(lpAvg.value, 2)} (regret matching ${f1(eq.value, 2)}), with ${over(lpAvg.p)} offensive and ${over(lpAvg.q)} defensive calls above 10%. Over the ${pairs.length} single-pairing games the two methods differ by at most ${f1(Math.max(...pairs.map(p => p.dv)), 3)} yd.\n\n` +
    `### 3b. Once the formations are known, can either side announce its call?\nPairings where a side could name its call in advance and lose 0.05 yd or less: **${ann.length} of ${pairs.length}**${ann.length ? ' (' + ann.map(p => p.name).join('; ') + ')' : ''}. ` +
    `Being read costs the offense ${f1(L.mean(pairs.map(p => p.co)), 2)} yd a play on average and never less than ${f1(least('co').co, 2)} (${least('co').name}); the defense ${f1(L.mean(pairs.map(p => p.cd)), 2)} and never less than ${f1(least('cd').cd, 2)} (${least('cd').name}). Mean value of a pairing ${f1(L.mean(pairs.map(p => p.v)), 2)}.\n\n` +
    `### 4. Runs\n` + L.table(['Run', ...DP], [...OARCH.Handoff, ...OARCH['QB keep']].map(r => [r, ...DP.map(c => M[r] && M[r][c] ? f1(M[r][c].y) : '-')])) + `\n\n${pc(runCells.filter(c => c.y >= 5).length / runCells.length)} of all run matchups gain 5 or more; best archetype cells: handoff ${f1(Math.max(...DA.map(c => MA.Handoff[c].y)))}, QB keep ${f1(Math.max(...DA.map(c => MA['QB keep'][c].y)))} yd/play.\n\n` +
    `### 5. Blocks, decoys, protection\n- **Whom the lead blocker takes** (5 options, ${bt.length} handoffs): best minus worst = median ${f1(q(bt, 0.5))} yd, mean ${f1(L.mean(bt))}, 90th percentile ${f1(q(bt, 0.9))}.\n` +
    `- **A pass blocker's job** (protect the QB, protect either teammate, or block any of the four defenders; ${bj.length} pass plays, adjusted yards): best minus worst = median ${f1(q(bj.map(x => x.span), 0.5))} yd, mean ${f1(L.mean(bj.map(x => x.span)))}, 90th percentile ${f1(q(bj.map(x => x.span), 0.9))}. The best job is protecting the QB in ${pc(bj.filter(x => x.best === 'qb').length / (bj.length || 1))} of them, protecting a teammate in ${pc(bj.filter(x => x.best === 'mate').length / (bj.length || 1))}, blocking a defender in ${pc(bj.filter(x => x.best === 'def').length / (bj.length || 1))}; the best job beats protecting the QB by ${f1(L.mean(bj.map(x => x.qb)))} yd on average.\n` +
    `- **Block vs decoy route** for that player: mean change ${['man', 'zone', 'blitz'].map(k => `${k} ${f1(L.mean(bd.filter(x => x.man === k).map(x => x.d)))} yd`).join(', ')} (positive = the decoy is better); mean absolute change ${f1(L.mean(bd.map(x => Math.abs(x.d))))} yd.\n` +
    `- **Blockers kept in on a deep post** (sack rate / yards):\n\n` + L.table(['Against', '0 blockers', '1 blocker', '2 blockers'], [protRow('1-man blitzes', x => ['manBlitz', 'zoneBlitz'].includes(x.dp)), protRow('2-man blitz', x => x.dp === 'blitz2'), protRow('All-out blitz', x => x.dp === 'allBlitz'), protRow('Man (no blitz)', x => x.cat === 'man'), protRow('Zones', x => x.cat === 'zone' || x.cat === 'deep'), protRow('ALL', () => true)]) +
    `\n\n### 6. Small plan changes, small result changes\nMoving the end of the first read's route sideways (${n3.length} cases each):\n\n` + L.table(['Nudge', 'Median change', '75th pct', '90th pct', 'Changed by more than 5 yd'], [['1.5 yd', f1(q(n15, 0.5)), f1(q(n15, 0.75)), f1(q(n15, 0.9)), pc(n15.filter(d => d > 5).length / n15.length)], ['3 yd', f1(q(n3, 0.5)), f1(q(n3, 0.75)), f1(q(n3, 0.9)), pc(n3.filter(d => d > 5).length / n3.length)]]) +
    (() => {      // 7. where interceptions and breakups come from
      const F = cat('fails'), n = F.length, by = (k, v) => F.filter(x => x[k] === v), HOW = { zone: 'a zone defender reading the QB broke on the throw', close: "the receiver's man closed while the ball was in the air", jump: "the receiver's man jumped the route", help: 'another defender came off his own man', short: 'the ball fell short of the receiver' };
      const mis = by('kind', 'misread'), passes = cells.filter(c => A.OFF_PLAYS.find(p => p.id === c.op).pass).length;
      return `\n\n### 7. Interceptions and breakups: misread or bad throw?\n${n} of ${passes} pass plays ended in an interception (${F.filter(x => x.int).length}) or a breakup (${F.filter(x => !x.int).length}).\n\n` +
        L.table(['Why the throw was made', 'Share', 'Interceptions', 'Breakups'], [["Misread: the QB saw a clean window and a defender's plan beat it", 'misread'], ['Forced: no clean look, he tried the tightest window', 'forced'], ['Hurried: thrown early and short with a rusher on him', 'hurried']].map(([l, k]) => [l, pc(by('kind', k).length / n), by('kind', k).filter(x => x.int).length, by('kind', k).filter(x => !x.int).length])) +
        `\n\nHow the misread throws were beaten: ` + Object.keys(HOW).map(h => [h, mis.filter(x => x.how === h).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(([h, c]) => `${HOW[h]} ${pc(c / mis.length)}`).join('; ') + `. On those throws the QB saw his receiver open by ${f1(L.mean(mis.map(x => x.sep)))} yd on average.`;
    })() +
    (rob ? (() => {      // 8. robustness
      const eqOf = r => { const ops = OP.filter(o => r.M[o]), e = solve(ops, DP, (a, c) => r.M[a][c].ay / r.M[a][c].n); return { o: e.p.filter(v => v >= 0.1).length, d: e.q.filter(v => v >= 0.1).length, v: e.value, om: mix(ops, e.p), dm: mix(DP, e.q), ann: r.ann, n: r.n, co: r.co, cd: r.cd }; };
      const base = eqOf(rob[0]), rows = rob.slice(1).map(r => Object.assign({ key: r.key, mult: r.mult }, eqOf(r))), bad = rows.filter(r => r.o < 2 || r.d < 2), two = rows.filter(r => r.o < 3 || r.d < 3);
      return `\n\n### 8. Robustness: each key CONFIG value at -10% and +10% (all ${base.n} formation pairings)\nUnchanged: offense ${base.o} calls above 10%, defense ${base.d}, value ${f1(base.v)}; pairings with a call a side could announce: ${base.ann}. Each cell: calls above 10% for offense / defense on the pooled matrix, its value, then the number of pairings with an announceable call.\n\n` +
        L.table(['Value', '-10%: calls off / def, value, announceable', '+10%: calls off / def, value, announceable'], KEYS.map(k => { const a = rows.find(r => r.key === k && r.mult < 1), b = rows.find(r => r.key === k && r.mult > 1); return [k, `${a.o} / ${a.d}, ${f1(a.v)}, ${a.ann}`, `${b.o} / ${b.d}, ${f1(b.v)}, ${b.ann}`]; })) +
        `\n\nAcross all ${rows.length} variations: offense ${Math.min(...rows.map(r => r.o))}-${Math.max(...rows.map(r => r.o))} calls above 10%, defense ${Math.min(...rows.map(r => r.d))}-${Math.max(...rows.map(r => r.d))}, value ${f1(Math.min(...rows.map(r => r.v)))}-${f1(Math.max(...rows.map(r => r.v)))}. **Collapsed to one call on a side: ${bad.length ? bad.map(r => `${r.key} x${r.mult} (${r.om} | ${r.dm})`).join('; ') : 'none'}.** Fewer than 3 on a side: ${two.length} of ${rows.length}. Pairings with an announceable call: ${Math.min(...rows.map(r => r.ann))}-${Math.max(...rows.map(r => r.ann))} of ${base.n} (${rows.filter(r => r.ann === 0).length} of ${rows.length} variations have none); worst: ${rows.slice().sort((x, y) => y.ann - x.ann).slice(0, 3).map(r => `${r.key} x${r.mult} ${r.ann}`).join(', ')}.`;
    })() : '') +
    (ai ? (() => { const row = lv => { const t = { plays: 0, yards: 0, drives: 0, tds: 0, tos: 0 }; for (const r of ai.filter(x => x.level === lv)) for (const k in t) t[k] += r.t[k]; return [lv + ' vs ' + lv, t.drives, pc(t.tds / t.drives), pc(t.tos / t.drives), f1(t.yards / t.plays), f1(t.plays / t.drives)]; };
      return `\n\n### 9. The trained AI against itself\n\n` + L.table(['Matchup', 'Drives', 'Touchdown', 'Turnover', 'Yards per play', 'Plays per drive'], [row('hard'), row('medium')]); })() : '') + '\n');
})();
