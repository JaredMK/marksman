// Round 1 acceptance: every criterion from the strategy rebuild, measured on all 100 formation pairings (1st down at the 20).
//   node analysis/8_acceptance.js [workers=4]
// The sim has no random numbers any more, so every cell is a single replay.
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L;
const OARCH = { 'Deep pass': ['deepShot', 'maxProtect'], 'Mid pass': ['curlFlat', 'goCurl'], 'Quick pass': ['slants', 'slantFlat', 'flat', 'outs', 'mesh'], 'Handoff': ['dive', 'sweep', 'draw'], 'QB keep': ['qbDive', 'qbSweep'] };
const DARCH = { 'Man': ['manFree', 'manSpy'], 'Zone': ['under'], 'Deep shell': ['cover2', 'cover3', 'prevent'], 'Blitz': ['manBlitz', 'zoneBlitz', 'blitz2'], 'All-out blitz': ['allBlitz'] };
const adj = s => s.int ? -C.field.startYard + 5 : s.yards;                  // adjusted yards: an interception costs 15 (the yards a drive is roughly worth); a TD counts the yards to the goal line
const sig = r => JSON.stringify([r.result, r.events.map(e => [e.type, Math.round(e.t * 1000)])]);
const clone = o => JSON.parse(JSON.stringify(o));
exports.work = ({ ofN }) => {
  const out = { cells: [], det: { n: 0, bad: 0 }, fifty: 0, plays: 0, blockTarget: [], blockDecoy: [], prot: [], nudge: [], runs: [] }, of = L.offForm(ofN);
  for (const dF of B.DEF_FORMS) { const df = L.defForm(dF.name);
    A.OFF_PLAYS.forEach((pl, oi) => { const op = A.offPlan(oi, of, df.pts, L.LOS, L.ON); if (!op) return;
      A.DEF_PLAYS.forEach((dl, di) => { const dp = A.defPlan(di, df, of.pts, L.LOS, L.DN), r = L.run(op, dp, 1), s = L.score(r.result);
        out.cells.push({ of: ofN, df: dF.name, op: pl.id, dp: dl.id, y: s.yards, ay: adj(s), td: +s.td, to: +s.int, sack: +s.sack, inc: +s.inc });
        out.plays++; if (r.events.some(e => e.fifty) || r.result.fifty) out.fifty++;
        if ((oi + di) % 3 === 0) { out.det.n++; if (sig(r) !== sig(L.run(clone(op), clone(dp), 77 + oi))) out.det.bad++; }            // same plans, different "seed", fresh objects
        const y0 = s.yards, P = op.players, ev = (o2, d2 = dp) => L.score(L.run(o2, d2, 1).result).yards, man = dl.cat === 'man' ? 'man' : dl.cat === 'zone' || dl.cat === 'deep' ? 'zone' : 'blitz';
        if (op.playType === 'handoff' && di % 2 === 0) {                     // blocks on a run: whom the lead blocker takes, and block vs running his man off
          const bl = [1, 2, 3].filter(i => i !== op.ballTo && P[i].assign.type === 'block');
          if (bl.length) { const i = bl[0], ys = [null, 0, 1, 2, 3].map(t => { const o2 = clone(op); o2.players[i].assign = { type: 'block', target: t }; return ev(o2); }); out.blockTarget.push(Math.max(...ys) - Math.min(...ys));
            const o3 = clone(op); o3.players[i].assign = B.presetRoute('go', o3.players[i], L.LOS); out.blockDecoy.push({ man, d: ev(o3) - y0 }); }
          out.runs.push({ op: pl.id, dp: dl.id, y: y0 });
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
function solve(rows, cols, val) {      // zero-sum equilibrium by multiplicative weights
  let p = rows.map(() => 1 / rows.length), q = cols.map(() => 1 / cols.length), ps = rows.map(() => 0), qs = cols.map(() => 0); const T = 40000, eta = 2;
  for (let t = 0; t < T; t++) { const u = rows.map(r => cols.reduce((a, c, j) => a + q[j] * val(r, c), 0)), w = cols.map(c => rows.reduce((a, r, i) => a + p[i] * val(r, c), 0));
    p = p.map((x, i) => x * Math.exp(eta * u[i])); q = q.map((x, j) => x * Math.exp(-eta * w[j])); const sp = p.reduce((a, b) => a + b), sq = q.reduce((a, b) => a + b); p = p.map(x => x / sp); q = q.map(x => x / sq); p.forEach((x, i) => ps[i] += x / T); q.forEach((x, j) => qs[j] += x / T); }
  return { p: ps, q: qs, value: rows.reduce((a, r, i) => a + ps[i] * cols.reduce((b, c, j) => b + qs[j] * val(r, c), 0), 0) };
}
exports.solve = solve; exports.OARCH = OARCH; exports.DARCH = DARCH;
if (require.main === module) (async () => {
  const res = await require('./par.js').pool(__filename, B.OFF_FORMS.map(f => ({ ofN: f.name })), +process.argv[2] || 4), cat = k => [].concat(...res.map(r => r[k])), cells = cat('cells');
  require('fs').writeFileSync(__dirname + '/out/grid.json', JSON.stringify({ n: 1, cells }));
  const arch = (m, id) => Object.keys(m).find(k => m[k].includes(id)), agg = (rf, cf) => { const m = {}; for (const c of cells) { const o = (m[rf(c)] = m[rf(c)] || {})[cf(c)] = m[rf(c)][cf(c)] || { n: 0, y: 0, ay: 0, td: 0, to: 0, sack: 0, inc: 0 }; o.n++; for (const k of ['y', 'ay', 'td', 'to', 'sack', 'inc']) o[k] += c[k]; } for (const r in m) for (const k in m[r]) for (const f of ['y', 'ay', 'td', 'to', 'sack', 'inc']) m[r][k][f] /= m[r][k].n; return m; };
  const OP = A.OFF_PLAYS.map(p => p.id), DP = A.DEF_PLAYS.map(p => p.id), M = agg(c => c.op, c => c.dp), MA = agg(c => arch(OARCH, c.op), c => arch(DARCH, c.dp)), pc = v => Math.round(100 * v) + '%', OA = Object.keys(OARCH), DA = Object.keys(DARCH);
  const eq = solve(OP, DP, (r, c) => M[r][c].ay / 40), mix = (n, w) => n.map((x, i) => [x, w[i]]).filter(x => x[1] >= 0.03).sort((a, b) => b[1] - a[1]).map(([x, v]) => `${x} ${Math.round(100 * v)}%`).join(', '), over = w => w.filter(v => v >= 0.10).length;
  const domO = OA.filter(a => OA.some(b => b !== a && DA.every(c => MA[b][c].ay >= MA[a][c].ay + 0.25))), domD = DA.filter(a => DA.some(b => b !== a && OA.every(r => MA[r][b].ay <= MA[r][a].ay - 0.25)));
  const domOc = OP.filter(a => OP.some(b => b !== a && DP.every(c => M[b][c].ay >= M[a][c].ay + 0.25))), domDc = DP.filter(a => DP.some(b => b !== a && OP.every(r => M[r][b].ay <= M[r][a].ay - 0.25)));
  const det = res.reduce((a, r) => ({ n: a.n + r.det.n, bad: a.bad + r.det.bad }), { n: 0, bad: 0 }), fifty = res.reduce((a, r) => a + r.fifty, 0);
  const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))], bt = cat('blockTarget'), bd = cat('blockDecoy'), pr = cat('prot'), ng = cat('nudge'), n3 = ng.filter(x => x.dx === 3).map(x => x.d), n15 = ng.filter(x => x.dx === 1.5).map(x => x.d);
  const runCells = cells.filter(c => OARCH.Handoff.includes(c.op) || OARCH['QB keep'].includes(c.op)), protRow = (label, f) => { const a = pr.filter(f); return [label, ...[0, 1, 2].map(k => `${pc(L.mean(a.map(x => x['s' + k])))} / ${f1(L.mean(a.map(x => x['y' + k])))} yd`)]; };
  L.out('8_acceptance.md', `## Round 1 acceptance (${cells.length} plan pairs: every formation pairing x every play x every call)\n\n` +
    `### 1. Identical plans give identical results\n${det.n} matchups re-run from fresh copies of the same two plans: **${det.bad} differed**. A "50/50 ball" (the seeded coin) decided ${fifty} of ${cells.length} plays (${f1(100 * fifty / cells.length)}%).\n\n` +
    `### 2. Counter matrix: yards per play / TD% / turnover% / sack%\n\n` + L.table(['Offense \\\\ Defense', ...DA], OA.map(r => [r, ...DA.map(c => `${f1(MA[r][c].y)} / ${Math.round(100 * MA[r][c].td)} / ${Math.round(100 * MA[r][c].to)} / ${Math.round(100 * MA[r][c].sack)}`)])) +
    `\n\nAdjusted yards (interception = -15) for every play against every call:\n\n` + L.table(['', ...DP], OP.map(r => [r, ...DP.map(c => f1(M[r][c].ay))])) +
    `\n\n### 3. Equilibrium (on adjusted yards)\n- Offense: ${mix(OP, eq.p)} — **${over(eq.p)} calls above 10%**\n- Defense: ${mix(DP, eq.q)} — **${over(eq.q)} calls above 10%**\n- Value: ${f1(40 * eq.value)} adjusted yards per play\n` +
    `- Strictly dominated archetypes (another is at least 0.25 yd better in every column): offense ${domO.join(', ') || 'none'}; defense ${domD.join(', ') || 'none'}\n- Strictly dominated single calls: offense ${domOc.join(', ') || 'none'}; defense ${domDc.join(', ') || 'none'}\n\n` +
    `### 4. Runs\n` + L.table(['Run', ...DP], [...OARCH.Handoff, ...OARCH['QB keep']].map(r => [r, ...DP.map(c => M[r] && M[r][c] ? f1(M[r][c].y) : '-')])) + `\n\n${pc(runCells.filter(c => c.y >= 5).length / runCells.length)} of all run matchups gain 5 or more; best archetype cells: handoff ${f1(Math.max(...DA.map(c => MA.Handoff[c].y)))}, QB keep ${f1(Math.max(...DA.map(c => MA['QB keep'][c].y)))} yd/play.\n\n` +
    `### 5. Blocks, decoys, protection\n- **Whom the lead blocker takes** (5 options, ${bt.length} handoffs): best minus worst = median ${f1(q(bt, 0.5))} yd, mean ${f1(L.mean(bt))}, 90th percentile ${f1(q(bt, 0.9))}.\n` +
    `- **Block vs decoy route** for that player: mean change ${['man', 'zone', 'blitz'].map(k => `${k} ${f1(L.mean(bd.filter(x => x.man === k).map(x => x.d)))} yd`).join(', ')} (positive = the decoy is better); mean absolute change ${f1(L.mean(bd.map(x => Math.abs(x.d))))} yd.\n` +
    `- **Blockers kept in on a deep post** (sack rate / yards):\n\n` + L.table(['Against', '0 blockers', '1 blocker', '2 blockers'], [protRow('1-man blitzes', x => ['manBlitz', 'zoneBlitz'].includes(x.dp)), protRow('2-man blitz', x => x.dp === 'blitz2'), protRow('All-out blitz', x => x.dp === 'allBlitz'), protRow('Man (no blitz)', x => x.cat === 'man'), protRow('Zones', x => x.cat === 'zone' || x.cat === 'deep'), protRow('ALL', () => true)]) +
    `\n\n### 6. Small plan changes, small result changes\nMoving the end of the first read's route sideways (${n3.length} cases each):\n\n` + L.table(['Nudge', 'Median change', '75th pct', '90th pct', 'Changed by more than 5 yd'], [['1.5 yd', f1(q(n15, 0.5)), f1(q(n15, 0.75)), f1(q(n15, 0.9)), pc(n15.filter(d => d > 5).length / n15.length)], ['3 yd', f1(q(n3, 0.5)), f1(q(n3, 0.75)), f1(q(n3, 0.9)), pc(n3.filter(d => d > 5).length / n3.length)]]) + '\n');
})();
