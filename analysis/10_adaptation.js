// Experiment 10 — does the AI punish a habit, and only a habit?
// A scripted coach calls the same thing every snap, or picks from the playbook at random. The other side is the Medium or Hard AI, once with its memory and once without.
// Every snap is 1st down at the drive start with formations dealt as in the game, so the only thing that changes from snap to snap is what the AI has seen.
//   node analysis/10_adaptation.js [workers=4] [sequences per call=16] [levels=medium,hard]     -> out/10_adaptation.md
//   node analysis/10_adaptation.js 4 16 medium,hard --bait=300    only the bait test, 300 tries per bait                -> out/10_bait.md
'use strict';
const L = require('./lib.js'), { B, A, f1 } = L;
const SNAPS = 8, adj = s => s.int ? -15 : s.yards;
const BAITS = [['dive', 'deepShot'], ['slants', 'deepShot'], ['deepShot', 'dive'], ['goCurl', 'qbDive']];      // show the first four times, then call the second

exports.work = job => {
  const rng = B.rngMake(job.seed), los = L.LOS, down = 1, sum = Array.from({ length: SNAPS }, () => ({ n: 0, y: 0, v: 0 }));
  const pick = id => id === 'mix' ? (job.side === 'off' ? A.OFF_PLAYS : A.DEF_PLAYS)[Math.floor(rng() * (job.side === 'off' ? A.OFF_PLAYS : A.DEF_PLAYS).length)].id : id;
  for (let q = 0; q < job.seqs; q++) { const mem = A.newMemory();
    for (let k = 0; k < (job.bait ? 5 : SNAPS); k++) {
      const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng), base = { level: job.level, los, down, rng, offTeam: L.OT, defTeam: L.DT, mem: job.memory ? mem : null };
      const call = job.bait ? (k < 4 ? job.bait[0] : k === 4 ? job.bait[1] : 'mix') : job.call, id = pick(call === 'mix' ? 'mix' : call); let op, dp, of, df;
      if (job.side === 'off') {       // scripted offense, AI defense
        df = dF[A.pickFormation('def', job.level, los, down, dF, rng)];
        for (const f of oF) { op = A.offPlan(L.playIdx(id), f, df.pts, los, L.ON); if (op) { of = f; break; } } if (!op) continue;
        dp = A.planDefense(Object.assign({ form: df, offForm: of, names: L.DN, offNames: L.ON }, base));
      } else {                        // scripted defense, AI offense
        of = oF[A.pickFormation('off', job.level, los, down, oF, rng)]; df = dF[0]; dp = A.defPlan(L.defIdx(id), df, of.pts, los, L.DN);
        op = A.planOffense(Object.assign({ form: of, defForm: df, names: L.ON, defNames: L.DN }, base));
      }
      const run = B.runPlay(op, dp, los, { lite: true, offTeam: L.OT, defTeam: L.DT }), s = L.score(run.result, los, down);
      A.observe(mem, job.side, job.side === 'off' ? op : dp, { los, down, run });
      sum[k].n++; sum[k].y += adj(s); sum[k].v += s.value;
    } }
  return { job, sum };
};

if (require.main === module) (async () => {
  const W = +process.argv[2] || 4, seqs = +process.argv[3] || 16, jobs = [];
  const LEVELS = (process.argv[4] || 'medium,hard').split(',');
  const baitArg = process.argv.find(a => a.startsWith('--bait=')), baitN = baitArg ? +baitArg.slice(7) : 0;
  for (const level of LEVELS) for (const memory of [1, 0]) {
    if (baitN) { BAITS.forEach((bait, i) => { for (let k = 0; k < 4; k++) jobs.push({ kind: 'bait', level, memory, side: 'off', bait, seqs: Math.ceil(baitN / 4), seed: 5000 + 10 * i + k }); }); continue; }
    A.OFF_PLAYS.forEach((p, i) => jobs.push({ kind: 'rep', level, memory, side: 'off', call: p.id, seqs, seed: 1000 + i }));
    A.DEF_PLAYS.forEach((p, i) => jobs.push({ kind: 'rep', level, memory, side: 'def', call: p.id, seqs, seed: 2000 + i }));
    for (const side of ['off', 'def']) for (let k = 0; k < 6; k++) jobs.push({ kind: 'mix', level, memory, side, call: 'mix', seqs: Math.ceil(seqs * 14 / 6), seed: 3000 + k });
  }
  const res = await require('./par.js').pool(__filename, jobs, W);
  if (baitN) { const f1s = v => (v >= 0 ? '+' : '') + f1(v), cell = (level, bait, memory) => { let n = 0, y = 0; for (const r of res) if (r.job.level === level && r.job.memory === memory && (!bait || r.job.bait === bait || r.job.bait.join() === bait.join())) { n += r.sum[4].n; y += r.sum[4].y; } return { n, y: y / (n || 1) }; };
    let md = `## 10b. Bait: can the AI's memory be used against it?\n\nThe scripted offense shows one play four times, then calls a different one on the fifth snap. Adjusted yards on that fifth snap, 1st down at the ${L.LOS}, with the AI's memory on and off. About ${baitN} tries per bait per setting; with a spread of about 9 yd a play, differences under about 1 yd for one bait (0.5 for all four together) are noise.\n\n`;
    for (const level of LEVELS) md += `### ${level[0].toUpperCase() + level.slice(1)}\n\n` + L.table(['Shown four times, then called', 'Memory on', 'Memory off', 'Gain from the bait', 'Tries'], BAITS.concat([null]).map(b => { const a = cell(level, b, 1), c = cell(level, b, 0); return [b ? `${b[0]}, then ${b[1]}` : '**All four**', f1(a.y), f1(c.y), f1s(a.y - c.y), a.n]; })) + '\n\n';
    return L.out('10_bait.md', md); }
  const agg = f => { const t = Array.from({ length: SNAPS }, () => ({ n: 0, y: 0, v: 0 })); for (const r of res) if (f(r.job)) r.sum.forEach((x, k) => { t[k].n += x.n; t[k].y += x.y; t[k].v += x.v; }); return t.map(x => ({ n: x.n, y: x.y / (x.n || 1), v: 100 * x.v / (x.n || 1) })); };
  const head = ['Snap', ...Array.from({ length: SNAPS }, (_, k) => k + 1), 'Snaps 1-2', 'Snaps 4-8'], avg = (t, a, b) => L.mean(t.slice(a, b).map(x => x.y));
  const line = (name, t) => [name, ...t.map(x => f1(x.y)), f1(avg(t, 0, 2)), f1(avg(t, 3, 8))], sign = v => (v >= 0 ? '+' : '') + f1(v);
  const diff = (name, a, b) => [name, ...a.map((x, k) => sign(x.y - b[k].y)), sign(avg(a, 0, 2) - avg(b, 0, 2)), sign(avg(a, 3, 8) - avg(b, 3, 8))];
  let md = `## 10. Adaptation: does the AI punish a habit?\n\nAdjusted yards per play (interception = -15) on each snap of a sequence, 1st down at the ${L.LOS} every time, formations dealt as in the game. "Memory off" is the same AI with nothing remembered, so the difference is what the habit costs. ${seqs} sequences per call per setting.\n\n`;
  for (const level of LEVELS) {
    const g = (kind, side, memory) => agg(j => j.kind === kind && j.level === level && j.side === side && j.memory === memory);
    md += `### ${level[0].toUpperCase() + level.slice(1)}\n\n**Scripted offense** (yards it gains; lower = the AI's defense has caught on)\n\n` + L.table(head, [
      line('Repeats one play, AI remembers', g('rep', 'off', 1)), line('Repeats one play, memory off', g('rep', 'off', 0)), diff('**Cost of the habit**', g('rep', 'off', 1), g('rep', 'off', 0)),
      line('Mixes at random, AI remembers', g('mix', 'off', 1)), line('Mixes at random, memory off', g('mix', 'off', 0)), diff('**Cost of mixing**', g('mix', 'off', 1), g('mix', 'off', 0))]) + '\n\n';
    md += `**Scripted defense** (yards it allows; higher = the AI's offense has caught on)\n\n` + L.table(head, [
      line('Repeats one call, AI remembers', g('rep', 'def', 1)), line('Repeats one call, memory off', g('rep', 'def', 0)), diff('**Cost of the habit**', g('rep', 'def', 1), g('rep', 'def', 0)),
      line('Mixes at random, AI remembers', g('mix', 'def', 1)), line('Mixes at random, memory off', g('mix', 'def', 0)), diff('**Cost of mixing**', g('mix', 'def', 1), g('mix', 'def', 0))]) + '\n\n';
    const worst = arr => arr.map(([id, a, b]) => [id, avg(a, 3, 8) - avg(b, 3, 8)]).sort((x, y) => x[1] - y[1]);
    const po = worst(A.OFF_PLAYS.map(p => [p.id, agg(j => j.kind === 'rep' && j.level === level && j.side === 'off' && j.call === p.id && j.memory === 1), agg(j => j.kind === 'rep' && j.level === level && j.side === 'off' && j.call === p.id && j.memory === 0)]));
    const pd = worst(A.DEF_PLAYS.map(p => [p.id, agg(j => j.kind === 'rep' && j.level === level && j.side === 'def' && j.call === p.id && j.memory === 1), agg(j => j.kind === 'rep' && j.level === level && j.side === 'def' && j.call === p.id && j.memory === 0)]));
    md += `Per call, snaps 4-8, change from remembering: offense ${po.map(([id, v]) => `${id} ${sign(v)}`).join(', ')}. Defense (yards allowed) ${pd.reverse().map(([id, v]) => `${id} ${sign(v)}`).join(', ')}.\n\n`;
  }
  L.out('10_adaptation.md', md);
})();
