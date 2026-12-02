// Experiment 11 — timed games. The trained AI plays itself with each win condition; we count plays per game (to tune the
// between-plays runoff so a timed game lasts about as long as first-to-3), how games end, and how the AI manages the clock.
//   node analysis/11_clock.js [games per level and mode=60] [workers=4] [runoff=CONFIG] [levels=medium,hard]     -> out/11_clock.md
'use strict';
const L = require('./lib.js'), { B, A, C } = L;
function playGame(level, win, rng, first) {
  const g = B.game, mem = [A.newMemory(), A.newMemory()], st = { plays: 0, oob: 0, hurry: 0, hurryOob: 0, kill: 0, wentOut: 0, wentOutCalled: 0, breaks: [0, 0], breakAt: [], said: [] };
  B.newGame({ offense: first, win }); let downs = 0;
  while (g.winner == null && downs < 900) {
    const o = g.offense, d = 1 - o, los = g.los, down = g.down;
    const ck = side => B.timed() ? { left: B.huddle(true), diff: g.score[side] - g.score[1 - side], running: g.pend, breaks: g.breaks[side] } : null;
    for (const side of [d, o]) if (A.wantBreak(ck(side)) && B.useBreak(side)) { st.breaks[side]++; st.breakAt.push(g.clock); }      // either side may call it while planning
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng);
    const of = oF[A.pickFormation('off', level, los, down, oF, rng)], df = dF[A.pickFormation('def', level, los, down, dF, rng)];
    const base = { level, los, down, rng, offTeam: B.teamPlayers(g.teams[o]), defTeam: B.teamPlayers(g.teams[d]) };
    const dp = A.planDefense(Object.assign({ form: df, offForm: of, mem: mem[d], names: B.teamNames(g.teams[d]), offNames: B.teamNames(g.teams[o]), clock: ck(d) }, base));
    const op = A.planOffense(Object.assign({ form: of, defForm: df, mem: mem[o], names: B.teamNames(g.teams[o]), defNames: B.teamNames(g.teams[d]), clock: ck(o) }, base));
    const mode = A.clockMode({ clock: ck(o) }), oob = op.after === 'clock';
    const run = B.runPlay(op, dp, los, { lite: true, offTeam: base.offTeam, defTeam: base.defTeam });
    A.observe(mem[d], 'off', op, { los, down, run }); A.observe(mem[o], 'def', dp, { los, down });
    st.plays++; if (oob) st.oob++; if (mode === 'hurry') { st.hurry++; if (oob) st.hurryOob++; } if (mode === 'kill') st.kill++;
    if (run.result.type === 'oob') { st.wentOut++; if (oob) st.wentOutCalled++; }
    B.applyResult(run.result); st.said.push(...g.say); downs++;
  }
  return { winner: g.winner, dinner: g.dinner, sudden: g.sudden, score: g.score.slice(), st };
}
exports.work = ({ level, win, games, seed, runoff }) => {
  if (runoff != null) C.clock.runoff = runoff;
  const rng = B.rngMake(seed), out = []; for (let k = 0; k < games; k++) out.push(playGame(level, win, rng, k % 2)); return { level, win, runoff: C.clock.runoff, out };
};
if (require.main === module) (async () => {
  const N = +process.argv[2] || 60, W = +process.argv[3] || 4, runoff = process.argv[4] != null ? +process.argv[4] : null, jobs = [], per = 10;
  const LV = (process.argv[5] || 'medium,hard').split(',');
  for (const level of LV) for (const win of ['tds', 'clock', 'either']) for (let k = 0; k < N / per; k++) jobs.push({ level, win, games: per, seed: 7000 + k * 13 + (level === 'hard') * 500 + ['tds', 'clock', 'either'].indexOf(win) * 50, runoff });
  const res = await require('./par.js').pool(__filename, jobs, W), pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
  const rows = [], ai = [];
  for (const level of LV) for (const win of ['tds', 'clock', 'either']) {
    const G = [].concat(...res.filter(r => r.level === level && r.win === win).map(r => r.out)), n = G.length, plays = G.map(x => x.st.plays), mean = L.mean(plays);
    const sd = Math.sqrt(L.mean(plays.map(p => (p - mean) ** 2)));
    rows.push([level, { tds: 'First to 3', clock: 'Dinner bell', either: 'Whichever first' }[win], n, mean.toFixed(1), sd.toFixed(1), pct(G.filter(x => x.dinner).length, n), pct(G.filter(x => x.sudden).length, n), (L.mean(G.map(x => x.score[0] + x.score[1]))).toFixed(1)]);
    if (win !== 'tds') { const P = G.reduce((a, x) => a + x.st.plays, 0), o = G.reduce((a, x) => a + x.st.oob, 0), h = G.reduce((a, x) => a + x.st.hurry, 0), ho = G.reduce((a, x) => a + x.st.hurryOob, 0), kl = G.reduce((a, x) => a + x.st.kill, 0);
      const br = G.reduce((a, x) => a + x.st.breaks[0] + x.st.breaks[1], 0), at = [].concat(...G.map(x => x.st.breakAt));
      const wc = G.reduce((a, x) => a + x.st.wentOutCalled, 0);
      ai.push([level, { clock: 'Dinner bell', either: 'Whichever first' }[win], pct(o, P), pct(wc, o), pct(h, P), pct(ho, h), pct(kl, P), `${br} in ${n} games (${(br / n / 2 * 100).toFixed(0)}% of breaks)`, at.length ? `${Math.round(L.mean(at))} s left` : '-']); }
  }
  L.out('11_clock.md', `## 11. Timed games (runoff ${res[0].runoff} s between plays while the clock runs)\n\nThe trained AI against itself, ${N} games per level and win condition.\n\n` +
    L.table(['Level', 'Win condition', 'Games', 'Plays per game', 'SD', 'Reached 4:00', 'Sudden death', 'Touchdowns per game'], rows) +
    `\n\n### How the AI manages the clock\n\n` + L.table(['Level', 'Win condition', 'Plays called Stop the clock', '...that ended out of bounds', 'Plays late and trailing', '...of which Stop the clock', 'Plays late and leading (runs)', 'Bathroom breaks used', 'Average time left when used'], ai) + '\n');
})();
