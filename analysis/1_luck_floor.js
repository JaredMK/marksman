// Experiment 1 — luck floor. The SAME offense plan vs the SAME defense plan, replayed N times with different seeds.
// Then freeze the random sources one at a time (and all but one) to see which of them produce the spread.
//   node analysis/1_luck_floor.js [N=600]
'use strict';
const L = require('./lib.js'), { f1, p0 } = L, N = +process.argv[2] || 600;
const CASES = [     // [label, offense formation, play, defense formation, call]
  ['Deep shot vs man-free',      'Spread',    'deepShot',   'Box',        'manFree'],
  ['Slants vs cover 3',          'Trips',     'slants',     'Deep shell', 'cover3'],
  ['Curl-flat vs under zone',    'Twins',     'curlFlat',   'Umbrella',   'under'],
  ['Max protect vs 2-man blitz', 'Backfield', 'maxProtect', 'Blitz look', 'blitz2'],
  ['Dive (handoff) vs man-free', 'I-back',    'dive',       'Box',        'manFree'],
  ['QB sweep vs under zone',     'Wall',      'qbSweep',    'Diamond',    'under'],
];
const rows = [], src = [], S0 = {};
for (const [label, ofN, play, dfN, call] of CASES) {
  const of = L.offForm(ofN), df = L.defForm(dfN), op = L.offPlay(play, of, df), dp = L.defPlay(call, df, of);
  L.freeze([]); const S = L.sample(op, dp, N), s = L.summary(S); S0[label] = s;
  const types = {}; for (const x of S) types[x.type] = (types[x.type] || 0) + 1;
  rows.push([label, f1(s.yards), f1(s.sdYards), `${s.p10} / ${s.p50} / ${s.p90}`, p0(s.comp), p0(s.td), p0(s.int), f1(s.value, 2), f1(s.sdValue, 2),
    Object.entries(types).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / N * 100)}%`).join(', ')]);
  // which roll matters: SD of yards with only that source live (everything else frozen), and with only that source frozen
  const only = {}, without = {};
  for (const t of L.SOURCES) { L.freeze(L.SOURCES.filter(x => x !== t)); only[t] = L.sd(L.sample(op, dp, N).map(x => x.yards)); L.freeze([t]); without[t] = L.sd(L.sample(op, dp, N).map(x => x.yards)); }
  L.freeze(L.SOURCES); const det = L.summary(L.sample(op, dp, 20));
  src.push([label, f1(s.sdYards), ...L.SOURCES.map(t => `${f1(only[t])} (${f1(without[t])})`), `${f1(det.yards)} yd, sd ${f1(det.sdYards)}`]);
}
L.freeze([]);
L.out('1_luck_floor.md', `## 1. Luck floor: identical plans, ${N} replays each\n\n` +
  L.table(['Matchup', 'Mean yds', 'SD yds', 'p10 / p50 / p90', 'Comp', 'TD', 'INT', 'Drive value', 'SD value', 'Result mix'], rows) +
  `\n\n### Which random source makes the spread\nSD of yards with ONLY that source rolling (in brackets: SD with only that source frozen). Last column: the fully deterministic outcome.\n\n` +
  L.table(['Matchup', 'All live', ...L.SOURCES.map(t => t), 'All frozen'], src) + '\n');
