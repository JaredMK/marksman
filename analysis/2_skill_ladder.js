// Experiment 2 — skill ladder. Five coaches play full games (first to 3 TDs) against each other.
//   masher     random routes, random reads, random coverage: what button-mashing produces
//   playbook   picks a sensible play from the playbook at random (the game's "easy")
//   heuristic  a dozen lines of if/then a casual player could follow (below)
//   medium, hard   the game's trained, searching AI
//   node analysis/2_skill_ladder.js [games=120] [workers=3]
'use strict';
const L = require('./lib.js'), { B, A, C } = L;
const shallowN = (D, los) => D.filter(d => d.y < los + 4).length, deepN = (D, los) => D.filter(d => d.y >= los + 9).length;
const HEUR = {
  form(side, offered) { if (side === 'def') return 0; const k = offered.findIndex(f => f.pts.slice(1).some(p => Math.hypot(p.x - f.pts[0].x, p.y - f.pts[0].y) < 4)); return k < 0 ? 0 : k; },   // offense: a formation with a back near the QB if there is one
  offense(c) {
    const D = c.defForm.pts, togo = B.lineToGain(c.los) - c.los, tryPlays = ids => { for (const id of ids) { const p = A.offPlan(L.playIdx(id), c.form, D, c.los, c.names, id === 'slants' ? 0 : 1); if (p) return p; } };
    if (togo <= 4) return tryPlays(['dive', 'qbDive']);                              // short yardage: run it
    if (shallowN(D, c.los) >= 3) return tryPlays(['slants']);                        // they're crowding the line: quick slants, ball out fast
    if (deepN(D, c.los) >= 2) return tryPlays(c.down >= 3 ? ['curlFlat'] : ['dive', 'draw', 'curlFlat']);   // they're sitting deep: run or throw underneath
    return tryPlays(c.down === 1 || togo > 12 ? ['deepShot'] : ['slantFlat']);       // otherwise take a shot early, move the chains late
  },
  defense(c) { const togo = B.lineToGain(c.los) - c.los; return A.defPlan(L.defIdx(togo <= 4 ? 'under' : c.down >= 3 && togo >= 10 ? 'cover3' : 'manFree'), c.form, c.offForm.pts, c.los, c.names); },
};
const COACH = name => name === 'heuristic' ? HEUR : { level: name === 'masher' ? 'none' : name === 'playbook' ? 'easy' : name,
  form(side, offered, los, down, rng) { return A.pickFormation(side, this.level, los, down, offered, rng); },
  offense(c) { return A.planOffense(Object.assign({ level: this.level }, c)); }, defense(c) { return A.planDefense(Object.assign({ level: this.level }, c)); } };
function playGame(names, rng, first) {
  const g = B.game, co = names.map(COACH), mem = [A.newMemory(), A.newMemory()], st = [0, 1].map(() => ({ plays: 0, yards: 0, drives: 0, tds: 0, tos: 0 }));
  B.newGame({ offense: first }); let downs = 0, drive = -1;
  while (g.winner == null && downs < 600) {
    const o = g.offense, d = 1 - o, los = g.los, down = g.down;
    if (drive !== o || (down === 1 && los === C.field.startYard && st[o].last !== 'cont')) { st[o].drives++; drive = o; }
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng), of = oF[co[o].form('off', oF, los, down, rng)], df = dF[co[d].form('def', dF, los, down, rng)];
    const base = { los, down, rng, offTeam: B.teamPlayers(g.teams[o]), defTeam: B.teamPlayers(g.teams[d]) };
    const dp = co[d].defense(Object.assign({ form: df, offForm: of, mem: mem[d], names: B.teamNames(g.teams[d]), offNames: B.teamNames(g.teams[o]) }, base));
    const op = co[o].offense(Object.assign({ form: of, defForm: df, mem: mem[o], names: B.teamNames(g.teams[o]), defNames: B.teamNames(g.teams[d]) }, base));
    const run = B.runPlay(op, dp, los, { seed: (rng() * 2 ** 31) | 0, lite: true, offTeam: base.offTeam, defTeam: base.defTeam }), s = L.score(run.result, los, down);
    A.observe(mem[d], 'off', A.classifyOff(op, run, los)); A.observe(mem[o], 'def', A.classifyDef(dp, los));
    st[o].plays++; st[o].yards += s.yards; if (s.td) st[o].tds++; if (s.int) st[o].tos++;
    B.applyResult(run.result); downs++; st[o].last = g.offense === o ? 'cont' : 'over'; if (g.offense !== o) drive = -1;
  }
  return { winner: g.winner, st };
}
exports.work = ({ a, b, games, seed }) => { const rng = B.rngMake(seed), r = { a, b, games, wins: 0, st: [0, 1].map(() => ({ plays: 0, yards: 0, drives: 0, tds: 0, tos: 0 })) };
  for (let k = 0; k < games; k++) { const g = playGame([a, b], rng, k % 2); if (g.winner === 0) r.wins++; g.st.forEach((s, i) => { for (const key in r.st[i]) r.st[i][key] += s[key]; }); } return r; };
if (require.main === module) (async () => {
  const games = +process.argv[2] || 120, W = +process.argv[3] || 3, names = ['masher', 'playbook', 'heuristic', 'medium', 'hard'], jobs = [], per = 20;
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) for (let k = 0; k < games / per; k++) jobs.push({ a: names[j], b: names[i], games: per, seed: 1000 + i * 100 + j * 10 + k });
  jobs.sort((x, y) => (y.a === 'hard') - (x.a === 'hard'));
  const res = await require('./par.js').pool(__filename, jobs, W), pair = {}, off = {};
  for (const r of res) { const k = r.a + '>' + r.b, p = pair[k] = pair[k] || { w: 0, n: 0 }; p.w += r.wins; p.n += r.games;
    [[r.a, r.b, r.st[0]], [r.b, r.a, r.st[1]]].forEach(([me, opp, s]) => { const o = off[me + '|' + opp] = off[me + '|' + opp] || { plays: 0, yards: 0, drives: 0, tds: 0, tos: 0 }; for (const key in o) o[key] += s[key]; }); }
  const win = (x, y) => x === y ? '-' : pair[x + '>' + y] ? Math.round(100 * pair[x + '>' + y].w / pair[x + '>' + y].n) + '%' : Math.round(100 - 100 * pair[y + '>' + x].w / pair[y + '>' + x].n) + '%';
  const ypp = (x, y) => { const o = off[x + '|' + y]; return o ? (o.yards / o.plays).toFixed(1) : '-'; }, tdd = (x, y) => { const o = off[x + '|' + y]; return o ? Math.round(100 * o.tds / o.drives) + '%' : '-'; };
  L.out('2_skill_ladder.md', `## 2. Skill ladder: ${games} games per pairing (first to ${C.rules.tdsToWin} TDs, first possession alternates)\n\n### Win rate of the row coach against the column coach\n\n` +
    L.table(['', ...names], names.map(x => [x, ...names.map(y => win(x, y))])) + `\n\n### Yards per play by the row coach's offense against the column coach's defense\n\n` +
    L.table(['', ...names], names.map(x => [x, ...names.map(y => ypp(x, y))])) + `\n\n### Share of the row coach's drives that end in a touchdown, against the column coach\n\n` +
    L.table(['', ...names], names.map(x => [x, ...names.map(y => tdd(x, y))])) + '\n');
})();
