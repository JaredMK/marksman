// Experiment 5 — information and reads.
//  (a) Repetition: one side calls the same thing every down; the other side is the hard AI, with and without its memory of what it has seen.
//  (b) Read order: the same pass play with its reads in every possible order, and with 1, 2 or 3 reads before the QB runs.
//  (c) QB-run fallback: how often it happens and what it is worth, vs. a QB who keeps cycling through his reads (CONFIG.qb.cycles = 3).
//   node analysis/5_reads_info.js [workers=3]
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L;
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(p => [x, ...p]));
function work(job) {
  const rng = B.rngMake(job.seed), los = L.LOS, down = 1;
  if (job.kind === 'repeat') {          // each sequence: `plays` snaps of 1st down at the 20, formations dealt at random as in the game
    const buckets = [[], [], []], calls = {};
    for (let q = 0; q < job.seqs; q++) { const mem = A.newMemory();
      for (let k = 0; k < job.plays; k++) {
        const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng), of = oF[0], df = dF[0], base = { los, down, rng, offTeam: L.OT, defTeam: L.DT };
        let op, dp;
        if (job.side === 'off') { for (const f of oF) { op = A.offPlan(L.playIdx(job.call), f, df.pts, los, L.ON, 1); if (op) { op.form = f; break; } } if (!op) continue;
          dp = A.planDefense(Object.assign({ level: 'hard', form: df, offForm: op.form, mem: job.memory ? mem : null, names: L.DN, offNames: L.ON }, base)); }
        else { dp = A.defPlan(L.defIdx(job.call), df, of.pts, los, L.DN); op = A.planOffense(Object.assign({ level: 'hard', form: of, defForm: df, mem: job.memory ? mem : null, names: L.ON, defNames: L.DN }, base)); }
        const run = B.runPlay(op, dp, los, { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: L.OT, defTeam: L.DT }), s = L.score(run.result, los, down);
        A.observe(mem, 'off', A.classifyOff(op, run, los)); A.observe(mem, 'def', A.classifyDef(dp, los));
        buckets[k < 4 ? 0 : k < 10 ? 1 : 2].push(s.value); if (k >= 10) { const c = job.side === 'off' ? dp.call : op.call; calls[c] = (calls[c] || 0) + 1; }
      } }
    return { job, buckets: buckets.map(b => ({ n: b.length, sum: b.reduce((x, y) => x + y, 0) })), calls };
  }
  if (job.kind === 'reads') {           // one pass play in one matchup: value for each read order and each number of reads
    const of = L.offForm(job.of), df = L.defForm(job.df), base = L.offPlay(job.play, of, df), dp = L.defPlay(job.call, df, of); if (!base || base.reads.length < 3) return null;
    const val = reads => { const op = JSON.parse(JSON.stringify(base)); op.reads = reads; const S = L.sample(op, dp, job.n); return { v: L.mean(S.map(s => s.value)), y: L.mean(S.map(s => s.yards)), scr: L.rate(S, s => s.events.some(e => e.type === 'scramble')), scrY: L.mean(S.filter(s => s.events.some(e => e.type === 'scramble')).map(s => s.yards)), scrN: S.filter(s => s.events.some(e => e.type === 'scramble')).length }; };
    const orders = perms(base.reads).map(val), counts = [1, 2, 3].map(k => val(base.reads.slice(0, k)));
    C.qb.cycles = 3; const cyc = val(base.reads); C.qb.cycles = 1;
    return { job, ai: orders[0], best: Math.max(...orders.map(o => o.v)), worst: Math.min(...orders.map(o => o.v)), bestY: Math.max(...orders.map(o => o.y)), worstY: Math.min(...orders.map(o => o.y)), counts, cyc };
  }
}
exports.work = work;
if (require.main === module) (async () => {
  const W = +process.argv[2] || 3, jobs = [];
  for (const [side, call] of [['off', 'slants'], ['off', 'deepShot'], ['off', 'dive'], ['def', 'allBlitz'], ['def', 'prevent'], ['def', 'manFree']]) for (const memory of [true, false]) for (let k = 0; k < 3; k++) jobs.push({ kind: 'repeat', side, call, memory, seqs: 8, plays: 20, seed: 77 + k });
  let k = 0; for (const play of ['slants', 'slantFlat', 'curlFlat', 'outs']) for (const [of, df] of [['Spread', 'Box'], ['Trips', 'Deep shell'], ['Twins', 'Umbrella'], ['Bunch', 'Press'], ['Stack', 'Spread'], ['Tight', 'Diamond']]) for (const call of ['manFree', 'cover3', 'under', 'manBlitz'])
    jobs.push({ kind: 'reads', play, of, df, call, n: 150, seed: 500 + k++ });
  const res = (await require('./par.js').pool(__filename, jobs, W)).filter(Boolean), rep = {}, pc = v => f1(100 * v, 0);
  for (const r of res.filter(r => r.job.kind === 'repeat')) { const key = `${r.job.side}|${r.job.call}|${r.job.memory}`, o = rep[key] = rep[key] || { b: [0, 1, 2].map(() => ({ n: 0, sum: 0 })), calls: {} }; r.buckets.forEach((b, i) => { o.b[i].n += b.n; o.b[i].sum += b.sum; }); for (const c in r.calls) o.calls[c] = (o.calls[c] || 0) + r.calls[c]; }
  const repRows = Object.entries(rep).map(([key, o]) => { const [side, call, memory] = key.split('|'), top = Object.entries(o.calls).sort((a, b) => b[1] - a[1]).slice(0, 3), tot = Object.values(o.calls).reduce((a, b) => a + b, 0);
    return [side === 'off' ? `Offense always calls ${call}` : `Defense always calls ${call}`, memory === 'true' ? 'on' : 'off', ...o.b.map(b => pc(b.sum / b.n)), top.map(([c, n]) => `${c} ${Math.round(100 * n / tot)}%`).join(', ')]; });
  const rd = res.filter(r => r.job.kind === 'reads'), m = f => L.mean(rd.map(f)), scr = rd.reduce((a, r) => a + r.ai.scrN, 0), scrY = rd.reduce((a, r) => a + (r.ai.scrN ? r.ai.scrY * r.ai.scrN : 0), 0) / (scr || 1);
  const byCall = {}; for (const r of rd) (byCall[r.job.call] = byCall[r.job.call] || []).push(r);
  L.out('5_reads_info.md', `## 5. Information and reads\n\n### (a) Is repetition punished? Does the AI adapt?\nDrive value (0-100) of the OFFENSE on each snap (1st down at the 20), by how far into the sequence it is. "Memory" = the hard AI's record of what the opponent has called.\n\n` +
    L.table(['Repeated call', 'AI memory', 'Snaps 1-4', 'Snaps 5-10', 'Snaps 11-20', "AI's answers on snaps 11-20"], repRows) +
    `\n\n### (b) Does read order matter?\n${rd.length} pass plays with three reads (4 plays x 6 formation pairs x 4 coverages), 150 replays per order.\n\n` +
    L.table(['Coverage', 'Best order (value)', 'Worst order', 'Gap', 'Yards: best / worst', '1 read', '2 reads', '3 reads'], Object.entries(byCall).map(([c, a]) => { const M = f => L.mean(a.map(f)); return [c, pc(M(r => r.best)), pc(M(r => r.worst)), pc(M(r => r.best - r.worst)), `${f1(M(r => r.bestY))} / ${f1(M(r => r.worstY))}`, ...[0, 1, 2].map(k => pc(M(r => r.counts[k].v)))]; })
      .concat([['ALL', pc(m(r => r.best)), pc(m(r => r.worst)), pc(m(r => r.best - r.worst)), `${f1(m(r => r.bestY))} / ${f1(m(r => r.worstY))}`, ...[0, 1, 2].map(k => pc(m(r => r.counts[k].v)))]])) +
    `\n\nNoise check: with 150 replays the standard error of one order's value is about 1.5 points, so the best-of-6 vs worst-of-6 gap would be about 4 points by chance alone.\n` +
    `\n### (c) The QB-run fallback\nWith three reads the QB ran on ${pc(m(r => r.ai.scr))}% of snaps for ${f1(scrY)} yd on average. With 1 / 2 / 3 reads he ran on ${[0, 1, 2].map(k => pc(m(r => r.counts[k].scr)) + '%').join(' / ')} of snaps.\n` +
    `Same plays with a QB who cycles through his reads three times instead of running (old behaviour): value ${pc(m(r => r.cyc.v))} vs ${pc(m(r => r.ai.v))} now; yards ${f1(m(r => r.cyc.y))} vs ${f1(m(r => r.ai.y))}.\n`);
})();
