// Shared by the player experiments: one full game between two coaches with drafted squads.
// coach: { level: 'hard' | 'medium' | 'easy' (the playbook coach: a sensible play at random) }, squad: four player ids in lineup order, legs: turkey legs { id: { stat: n } }
'use strict';
const L = require('./lib.js'), { B, A, C } = L;
exports.game = function (coaches, squads, rng, first = 0, legs = [null, null]) {
  const g = B.game, mem = [A.newMemory(), A.newMemory()], T = [B.squad(squads[0], legs[0]), B.squad(squads[1], legs[1])], st = [0, 1].map(() => ({ plays: 0, yards: 0, tds: 0 }));
  B.newGame({ offense: first, squads: { pie: T[0], gravy: T[1] } }); let downs = 0;
  while (g.winner == null && downs < 600) {
    const o = g.offense, d = 1 - o, los = g.los, down = g.down, lv = [coaches[0].level, coaches[1].level];
    const oF = B.genForms(B.OFF_FORMS, los, rng), dF = B.genForms(B.DEF_FORMS, los, rng), of = oF[A.pickFormation('off', lv[o], los, down, oF, rng)], df = dF[A.pickFormation('def', lv[d], los, down, dF, rng)];
    const base = { los, down, rng, offTeam: T[o], defTeam: T[d] }, nm = t => t.map(p => p.name);
    const dp = A.planDefense(Object.assign({ level: lv[d], form: df, offForm: of, mem: mem[d], names: nm(T[d]), offNames: nm(T[o]) }, base));
    const op = A.planOffense(Object.assign({ level: lv[o], form: of, defForm: df, mem: mem[o], names: nm(T[o]), defNames: nm(T[d]) }, base));
    const run = B.runPlay(op, dp, los, { lite: true, offTeam: T[o], defTeam: T[d] }), s = L.score(run.result, los, down);
    A.observe(mem[d], 'off', op, { los, down, run }); A.observe(mem[o], 'def', dp, { los, down });
    st[o].plays++; st[o].yards += s.yards; if (s.td) st[o].tds++;
    B.applyResult(run.result); downs++;
  }
  B.game.squads = null;
  return { winner: g.winner == null ? (g.score[0] >= g.score[1] ? 0 : 1) : g.winner, score: g.score.slice(), st };
};
