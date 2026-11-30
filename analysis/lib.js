// Shared helpers for the skill-vs-luck experiments. Loads the game's sim core from ../index.html WITHOUT modifying it.
// The only trick: in the in-memory copy, each random draw is tagged by its source so experiments can freeze sources one at a time.
'use strict';
const fs = require('fs'), path = require('path');
let src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const TAGS = [
  ['block',   '(s.rng() * 2 - 1) * B.holdVar',                         "(s.rngT('block') * 2 - 1) * B.holdVar"],
  ['tip',     'if (s.rng() < P.deflectChance)',                        "if (s.rngT('tip') < P.deflectChance)"],
  ['scatter', 'Math.sqrt(s.rng()), an = s.rng() * Math.PI * 2',        "Math.sqrt(s.rngT('scatter')), an = s.rngT('scatterAngle') * Math.PI * 2"],
  ['contest', 'if (s.rng() >= pCatch)',                                "if (s.rngT('contest') >= pCatch)"],
  ['int',     'if (s.rng() < clamp(P.intBase',                         "if (s.rngT('int') < clamp(P.intBase"],
  ['tackle',  '!pocket && s.rng() < C.tackle.breakChance',             "!pocket && s.rngT('tackle') < C.tackle.breakChance"],
];
for (const [tag, a, b] of TAGS) { if (src.split(a).length !== 2) throw new Error('random source not found (game code changed?): ' + tag); src = src.replace(a, b); }
if (/s\.rng\(\)/.test(src.slice(0, src.indexOf('const AI = ')))) throw new Error('untagged random source in the sim');
// frozen sources return a fixed value instead of a roll: scatter -> 0 (ball goes exactly where aimed), everything else -> 0.5 (the median: "threshold" resolution)
const FROZEN = new Set(), FIX = { scatter: 0, scatterAngle: 0 }, COUNT = {};
src = src.replace("const s = { t: 0, step: 0, los, preview: pv, rng: rngMake(opts.seed ?? 12345),", "const s = { t: 0, step: 0, los, preview: pv, rngT(tag) { globalThis.__COUNT[tag] = (globalThis.__COUNT[tag] || 0) + 1; return globalThis.__FROZEN.has(tag.replace('Angle', '')) ? (globalThis.__FIX[tag] ?? 0.5) : this.rng(); }, rng: rngMake(opts.seed ?? 12345),");
if (!src.includes('rngT(tag)')) throw new Error('could not hook createSim');
globalThis.__FROZEN = FROZEN; globalThis.__FIX = FIX; globalThis.__COUNT = COUNT;
new Function(src)();
const B = globalThis.BB, A = B.AI, C = B.CONFIG;
const SOURCES = TAGS.map(t => t[0]);
const freeze = list => { FROZEN.clear(); for (const t of list) FROZEN.add(t); };
const OT = B.teamPlayers('pie'), DT = B.teamPlayers('gravy'), ON = B.teamNames('pie'), DN = B.teamNames('gravy');
const LOS = C.field.startYard;
const form = (list, name, los = LOS, mirror = false) => B.placeForm(list.find(f => f.name === name), los, mirror);
const offForm = (n, los, m) => form(B.OFF_FORMS, n, los, m), defForm = (n, los, m) => form(B.DEF_FORMS, n, los, m);
const playIdx = id => A.OFF_PLAYS.findIndex(p => p.id === id), defIdx = id => A.DEF_PLAYS.findIndex(p => p.id === id);
const offPlay = (id, of, df, los = LOS, t = 1) => A.offPlan(playIdx(id), of, df.pts, los, ON, t);
const defPlay = (id, df, of, los = LOS) => A.defPlan(defIdx(id), df, of.pts, los, DN);
const run = (op, dp, seed, los = LOS, lite = true) => B.runPlay(op, dp, los, { seed, lite, offTeam: OT, defTeam: DT });
// one number per play. yards: gain (a TD counts the yards to the goal line, an interception 0). value: the trained model's chance the drive ends in a TD after this play (1st down).
function score(r, los = LOS, down = 1) {
  const a = B.advance(los, down, r), td = r.type === 'td', int = r.type === 'int';
  return { yards: td ? C.field.length - los : int || r.type === 'incomplete' ? 0 : a.gain, td, int, sack: r.type === 'sack', inc: r.type === 'incomplete', value: A.valueOf(los, down, r), type: r.type };
}
function sample(op, dp, n, los = LOS, seed0 = 1) {       // n replays of the same two plans, different seeds
  const out = []; for (let k = 0; k < n; k++) { const R = run(op, dp, seed0 + k * 7919, los), s = score(R.result, los); s.events = R.events; out.push(s); } return out;
}
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const rate = (a, f) => mean(a.map(x => f(x) ? 1 : 0));
function summary(S) {
  const y = S.map(s => s.yards), v = S.map(s => s.value), passes = S.filter(s => s.events.some(e => e.type === 'throw'));
  return { n: S.length, yards: mean(y), sdYards: sd(y), p10: pct(y, 0.1), p50: pct(y, 0.5), p90: pct(y, 0.9), value: mean(v), sdValue: sd(v),
    td: rate(S, s => s.td), int: rate(S, s => s.int), sack: rate(S, s => s.sack), thrown: passes.length / S.length, comp: passes.length ? rate(passes, s => s.events.some(e => e.type === 'catch')) : NaN,
    scramble: rate(S, s => s.events.some(e => e.type === 'scramble')) };
}
const f1 = (v, d = 1) => Number.isFinite(v) ? v.toFixed(d) : '-', p0 = v => Number.isFinite(v) ? Math.round(v * 100) + '%' : '-';
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map(r => '| ' + r.join(' | ') + ' |').join('\n');
const out = (name, text) => { fs.writeFileSync(path.join(__dirname, 'out', name), text); console.log(text); };
fs.mkdirSync(path.join(__dirname, 'out'), { recursive: true });
module.exports = { B, A, C, SOURCES, COUNT, freeze, OT, DT, ON, DN, LOS, offForm, defForm, offPlay, defPlay, playIdx, defIdx, run, score, sample, mean, sd, pct, rate, summary, f1, p0, table, out };
