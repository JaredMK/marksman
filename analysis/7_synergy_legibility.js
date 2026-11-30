// Experiment 7 — do plan elements support each other, and is the result explainable by the plans?
//  (a) blocks: a handoff with lead blockers vs the same handoff with those two players running decoy go-routes or standing still
//  (b) protection: a deep pass with 0 / 1 / 2 players kept in to block, against pressure and against coverage
//  (c) timing: quick routes and deep routes at four hold times
//  (d) legibility: how often does a live play end the way the dice-free version of the same two plans ends?
//   node analysis/7_synergy_legibility.js [seeds=80] [workers=1]
'use strict';
const L = require('./lib.js'), { B, A, C, f1 } = L;
const PAIRS = [['Backfield', 'Box'], ['I-back', 'Diamond'], ['Twin backs', 'Umbrella'], ['Wall', 'Press'], ['Tight', 'Deep shell'], ['Backfield', 'Spread'], ['I-back', 'Tight'], ['Wall', 'Overload']];
const PASSP = [['Spread', 'Box'], ['Trips', 'Deep shell'], ['Twins', 'Umbrella'], ['Bunch', 'Press'], ['Stack', 'Diamond'], ['Twin backs', 'Blitz look'], ['Wall', 'Spread'], ['Tight', 'Overload']];
const go = (op, i) => { op.players[i].assign = B.presetRoute('go', op.players[i], L.LOS); }, stand = (op, i) => { op.players[i].assign = { type: 'route', preset: 'custom', smooth: true, pts: [{ x: op.players[i].x, y: op.players[i].y + 0.4 }] }; };
exports.work = ({ kind, pi, n }) => {
  const out = {}, add = (k, S) => { const s = L.summary(S); out[k] = { y: s.yards, v: s.value, sack: s.sack, td: s.td, int: s.int, comp: s.comp, thrown: s.thrown }; };
  if (kind === 'blocks') { const [o, d] = PAIRS[pi], of = L.offForm(o), df = L.defForm(d);
    for (const call of ['manFree', 'under', 'cover3', 'manBlitz']) { const dp = L.defPlay(call, df, of), base = L.offPlay('dive', of, df); if (!base) return null; const others = [1, 2, 3].filter(i => i !== base.ballTo);
      const mk = f => { const op = JSON.parse(JSON.stringify(base)); others.forEach(i => f(op, i)); return L.sample(op, dp, n); };
      add('lead blocks|' + call, L.sample(base, dp, n)); add('decoy go routes|' + call, mk(go)); add('stand still|' + call, mk(stand)); } }
  if (kind === 'protect') { const [o, d] = PASSP[pi], of = L.offForm(o), df = L.defForm(d);
    for (const call of ['manBlitz', 'blitz2', 'manFree', 'cover3']) { const dp = L.defPlay(call, df, of), b2 = L.offPlay('maxProtect', of, df), w = b2.reads[0], rest = [1, 2, 3].filter(i => i !== w);
      const mk = k => { const op = JSON.parse(JSON.stringify(b2)); rest.slice(0, 2 - k).forEach(i => go(op, i)); op.reads = [w, ...rest.slice(0, 2 - k)]; return L.sample(op, dp, n); };
      for (const k of [0, 1, 2]) add(`${k} blockers|${call}`, mk(k)); } }
  if (kind === 'timing') { const [o, d] = PASSP[pi], of = L.offForm(o), df = L.defForm(d);
    for (const play of ['slants', 'deepShot']) for (const h of [0.6, 1.1, 1.8, 2.6]) { let S = []; for (const call of ['manFree', 'cover3', 'under', 'manBlitz']) { const op = L.offPlay(play, of, df); op.hold = h; S = S.concat(L.sample(op, L.defPlay(call, df, of), Math.ceil(n / 2))); } add(`${play}|${h}`, S); } }
  if (kind === 'legible') {            // random playbook matchups: compare every live replay with the dice-free replay of the same plans
    const rng = B.rngMake(700 + pi), R = k => Math.floor(rng() * k), res = { same: 0, near: 0, n: 0, pass: { same: 0, near: 0, n: 0 }, run: { same: 0, near: 0, n: 0 }, fired: {} };
    for (let m = 0; m < 40; m++) { const of = L.offForm(B.OFF_FORMS[R(10)].name), df = L.defForm(B.DEF_FORMS[R(10)].name), oi = R(A.OFF_PLAYS.length), op = A.offPlan(oi, of, df.pts, L.LOS, L.ON, 1); if (!op) continue; const dp = A.defPlan(R(9), df, of.pts, L.LOS, L.DN);   // (all-out blitz left out)
      L.freeze(L.SOURCES); const det = L.score(L.run(op, dp, 1).result); L.freeze([]);
      for (const s of L.sample(op, dp, 25)) { const same = s.type === det.type, near = same && Math.abs(s.yards - det.yards) <= 3, g = A.OFF_PLAYS[oi].pass ? res.pass : res.run; for (const o of [res, g]) { o.n++; if (same) o.same++; if (near) o.near++; }
        for (const t of ['catch', 'breakup', 'int', 'tip', 'brokenTackle']) if (s.events.some(e => e.type === t && (t !== 'catch' || e.contested))) res.fired[t] = (res.fired[t] || 0) + 1; } }
    return res; }
  return out;
};
if (require.main === module) (async () => {
  const n = +process.argv[2] || 80, W = +process.argv[3] || 1, jobs = [];
  for (let pi = 0; pi < 8; pi++) for (const kind of ['blocks', 'protect', 'timing', 'legible']) jobs.push({ kind, pi, n });
  const res = await require('./par.js').pool(__filename, jobs, W), avg = (kind, key, f) => L.mean(res.filter((r, i) => r && jobs[i].kind === kind && r[key] && Number.isFinite(r[key][f])).map(r => r[key][f]));
  const calls1 = ['manFree', 'under', 'cover3', 'manBlitz'], calls2 = ['manBlitz', 'blitz2', 'manFree', 'cover3'], lg = res.filter((r, i) => jobs[i].kind === 'legible'), sum = (f) => lg.reduce((a, r) => a + f(r), 0), pc = x => Math.round(100 * x) + '%';
  L.out('7_synergy_legibility.md', `## 7. Do plan elements support each other? Is the result explainable?\n\n### (a) Lead blocks on a handoff (dive, 8 formation pairings, yards per play)\n\n` +
    L.table(['The two non-carriers...', ...calls1], ['lead blocks', 'decoy go routes', 'stand still'].map(k => [k, ...calls1.map(c => f1(avg('blocks', k + '|' + c, 'y')))])) +
    `\n\n### (b) Pass protection on a deep post (yards per play / sack rate)\n\n` +
    L.table(['Kept in to block', ...calls2], [0, 1, 2].map(k => [k, ...calls2.map(c => `${f1(avg('protect', `${k} blockers|${c}`, 'y'))} / ${pc(avg('protect', `${k} blockers|${c}`, 'sack'))}`)])) +
    `\n\n### (c) Route timing vs hold time (yards per play / share of snaps the ball is thrown / completion rate when thrown)\n\n` +
    L.table(['Play', '0.6 s', '1.1 s (auto)', '1.8 s', '2.6 s'], ['slants', 'deepShot'].map(p => [p, ...[0.6, 1.1, 1.8, 2.6].map(h => `${f1(avg('timing', p + '|' + h, 'y'))} / ${pc(avg('timing', p + '|' + h, 'thrown'))} / ${pc(avg('timing', p + '|' + h, 'comp'))}`)])) +
    `\n\n### (d) Legibility: live result vs the dice-free result of the same two plans (${sum(r => r.n)} replays of ${lg.length * 40} random playbook matchups, all-out blitz excluded)\n\n` +
    L.table(['', 'Same kind of result', 'Same result within 3 yards'], [['All plays', pc(sum(r => r.same) / sum(r => r.n)), pc(sum(r => r.near) / sum(r => r.n))], ['Pass plays', pc(sum(r => r.pass.same) / sum(r => r.pass.n)), pc(sum(r => r.pass.near) / sum(r => r.pass.n))], ['Run plays', pc(sum(r => r.run.same) / sum(r => r.run.n)), pc(sum(r => r.run.near) / sum(r => r.run.n))]]) +
    `\n\nShare of all replays in which a dice roll visibly decided something: ` + ['catch', 'breakup', 'int', 'tip', 'brokenTackle'].map(t => `${t === 'catch' ? 'contested catch won' : t} ${pc(sum(r => r.fired[t] || 0) / sum(r => r.n))}`).join(', ') + '.\n');
})();
