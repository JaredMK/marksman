// What Hard keeps of a coach's own drawings, and what it makes of them. No browser, about 10 s.
//   node tools/tests/hard-film.js
// 1. a zone drawn over a receiver goes over a receiver again however the offense lines up next; one drawn away from every receiver stays where it was drawn
// 2. a drawn route keeps its sense from any lineup: one that broke to the sideline still does when its man lines up on the other side of the field
// 3. a scouting report saved by an older page (no distance to go, no receiver under a zone, two numbers per call) still loads, plans and is carried on
// 4. a call whose real results keep falling short of what its trial runs promised gives way to another
// 5. Easy and Medium take no notice of any of it: with the new notes or without them they call the same plays
'use strict';
const fs = require('fs'), path = require('path');
new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'play', 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1])();
const B = globalThis.BB, A = B.AI, K = B.CONFIG, W = K.field.width, MID = W / 2;
const rng = B.rngMake(5), pick = n => Math.floor(rng() * n), coin = () => rng() < 0.5, any = list => list[pick(list.length)], say = [];
const check = (name, ok, note) => { say.push(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${note}`); return ok; };
const offForm = los => B.placeForm(any(B.OFF_FORMS), los, coin()), defForm = los => B.placeForm(any(B.DEF_FORMS), los, coin());
const blitz = () => ({ type: 'blitz', pts: [], smooth: true }), zone = (x, y, r) => ({ type: 'zone', x, y, r });
const clone = o => JSON.parse(JSON.stringify(o));

// 1 ---- zones
let over = 0, overN = 0, stay = 0, stayN = 0;
for (let k = 0; k < 300; k++) {
  const los = 10 + pick(40), los2 = 10 + pick(40), of = offForm(los), raw = any(B.DEF_FORMS), df = B.placeForm(raw, los, false), op = B.makeOffPlan(of), dp = B.makeDefPlan(df), D = dp.players;
  const r = 1 + pick(3), dx = Math.round((rng() * 3 - 1.5) * 10) / 10, gaps = Array.from({ length: W - 3 }, (_, x) => x + 2).map(x => [Math.min(...[1, 2, 3].map(i => Math.abs(of.pts[i].x - x))), x]).sort((a, b) => b[0] - a[0])[0];
  D[0].assign = blitz(); D[1].assign = { type: 'man', target: r % 3 + 1 }; D[2].assign = zone(of.pts[r].x + dx, los + 6, 5); D[3].assign = zone(gaps[1], los + 15, 8);
  const mem = A.newMemory(); A.observe(mem, 'def', dp, { los, down: 1, off: op });
  const of2 = offForm(los2), rp = A.replayDef(mem.def[0], B.placeForm(raw, los2, false), of2.pts, los2), z = rp && rp.players[2].assign, far = rp && rp.players[3].assign;
  overN++; if (z && z.type === 'zone' && Math.abs(z.y - (los2 + 6)) < 0.06 && Math.min(...[1, 2, 3].map(i => Math.abs(of2.pts[i].x - z.x))) <= Math.abs(dx) + 0.06) over++;
  if (gaps[0] > K.ai.filmOver + 0.5) { stayN++; if (far && far.type === 'zone' && Math.abs(far.x - gaps[1]) < 0.06 && Math.abs(far.y - (los2 + 15)) < 0.06) stay++; }
}
check('zones', over === overN && stay === stayN && stayN > 50, `${over} of ${overN} zones drawn over a receiver went over one again; ${stay} of ${stayN} drawn away from them stayed put`);

// 2 ---- routes
let sense = 0, senseN = 0, flipped = 0;
for (let k = 0; k < 600; k++) {
  const los = 10 + pick(30), los2 = 10 + pick(30), of = offForm(los), op = B.makeOffPlan(of), P = op.players, i = 1 + pick(3), out = coin() ? 1 : -1, side = P[i].x < MID ? -1 : 1;
  if (Math.abs(P[i].x - MID) < 1) continue;
  [1, 2, 3].forEach(j => P[j].assign = j === i ? { type: 'route', preset: 'custom', smooth: true, pts: [{ x: P[i].x + side * out * 3, y: los + 8 }] } : B.presetRoute('go', P[j], los));
  op.playType = 'pass'; op.reads = [1, 2, 3]; op.live = { cmd: { step: 60, to: i } };
  const mem = A.newMemory(); A.observe(mem, 'off', op, { los, down: 1 });
  const of2 = offForm(los2), rp = A.replayOff(mem.off[0], of2, los2), q = rp && rp.players[rp.live.cmd.to], end = q && q.assign.pts[q.assign.pts.length - 1], side2 = q && (q.x < MID ? -1 : 1);
  if (!q || Math.abs(q.x - MID) < 1 || q.x < 2 || q.x > W - 2) continue;
  senseN++; if ((end.x - q.x) * side2 * out > 0) sense++; if (side2 !== side) flipped++;
}
check('routes', sense === senseN && flipped > 50, `${sense} of ${senseN} drawn routes still broke the same way (to the sideline or to the middle); ${flipped} of them from the other side of the field`);

// a coach with habits of his own: one rusher, one in man, two zones over receivers; three drawn routes and a Live throw. 40 snaps of each, filed as the page files them
function habits() {
  const mem = A.newMemory();
  for (let k = 0; k < 40; k++) {
    const los = 10 + pick(40), down = 1 + pick(4), of = offForm(los), df = defForm(los), op = B.makeOffPlan(of), dp = B.makeDefPlan(df), D = dp.players, P = op.players;
    D[0].assign = blitz(); D[1].assign = { type: 'man', target: 1 }; D[2].assign = zone(of.pts[2].x + 1, los + 6, 5); D[3].assign = zone(of.pts[3].x - 1, los + 7, 5);
    A.observe(mem, 'def', dp, { los, down, off: op });
    [1, 2, 3].forEach(j => P[j].assign = { type: 'route', preset: 'custom', smooth: true, pts: [{ x: P[j].x + (j === 2 ? -4 : 4), y: los + 6 + 3 * j }] });
    op.playType = 'pass'; op.reads = [1, 2, 3]; op.live = { cmd: { step: 50 + pick(30), to: 1 + pick(3) } };
    A.observe(mem, 'off', op, { los, down, run: null });
    A.learn(mem, op, A.defPlan(pick(A.DEF_PLAYS.length), df, of.pts, los), { los, down, cpuOff: false, result: { type: 'tackle', y: los + pick(12) } });
    A.learn(mem, A.offPlan(0, of, df.pts, los) || op, dp, { los, down, cpuOff: true, result: { type: 'tackle', y: los + pick(12) } });
  }
  return mem;
}
const olden = m => { m = clone(m); for (const o of m.off.concat(m.def)) delete o.tg; for (const o of m.def) o.film = o.film.map(f => f.slice(0, 6)); for (const s of ['off', 'def']) for (const k in m.own[s]) m.own[s][k] = m.own[s][k].slice(0, 2); return m; };
const spot = () => { const los = 10 + pick(40), of = offForm(los), df = defForm(los); return { los, down: 1 + pick(4), of, df }; };
const plan = (level, mem, s, seed) => { const c = { level, los: s.los, down: s.down, mem, rng: B.rngMake(seed) }; return [A.planOffense(Object.assign({ form: s.of, defForm: s.df }, c)), A.planDefense(Object.assign({ form: s.df, offForm: s.of }, c))]; };

// 3 ---- an older page's scouting report
{
  const mem = A.newMemory(A.carry(olden(habits()), 'hard')); let ok = mem.off.length === K.ai.hard.scout && mem.def.length === K.ai.hard.scout, n = 0;
  for (let k = 0; k < 12 && ok; k++) { const s = spot(), [op, dp] = plan('hard', mem, s, 100 + k); ok = !!(op && dp && op.players.length === 4 && dp.players.length === 4); if (ok) { n++; A.learn(mem, op, dp, { los: s.los, down: s.down, cpuOff: k % 2 === 0, result: { type: 'incomplete' } }); A.observe(mem, 'def', dp, { los: s.los, down: s.down, off: op }); } }
  const next = A.carry(mem, 'hard'), nums = v => typeof v === 'number' ? Number.isFinite(v) : v && typeof v === 'object' ? Object.values(v).every(nums) : true;
  check('old report', ok && n === 12 && nums(next) && JSON.stringify(next).length < 60000, `an older page's scouting report loaded, planned ${n} of 12 downs and was carried on (${JSON.stringify(next).length} bytes)`);
}

// 4 ---- trial runs against what really happened
{
  let studied = 0, moved = 0, N = 30;
  for (let k = 0; k < N; k++) {
    const mem = habits(), s = spot(), first = plan('hard', mem, s, 200 + k)[0]; if (first.exp == null) continue; studied++;
    for (let n = 0; n < 6; n++) A.learn(mem, first, B.makeDefPlan(s.df), { los: s.los, down: s.down, cpuOff: true, result: { type: 'sack', y: s.los - 5 } });
    if (plan('hard', mem, s, 200 + k)[0].call !== first.call) moved++;
  }
  check('trial runs', studied >= N * 0.8 && moved >= studied * 0.8, `against a coach's own coverage Hard went by its trial runs on ${studied} of ${N} downs; after six sacks on the call they chose, it called something else on ${moved}`);
}

// 5 ---- Easy and Medium
{
  const mem = habits(), old = olden(mem); old.off = old.off.slice(-K.ai.adaptKeep); old.def = old.def.slice(-K.ai.adaptKeep); let same = 0, N = 0;
  for (const level of ['easy', 'medium']) for (let k = 0; k < 40; k++) { const s = spot(), key = p => JSON.stringify(p.map(q => [q.call, q.players.map(x => x.assign), q.reads, q.hold])); N++; if (key(plan(level, clone(mem), s, 300 + k)) === key(plan(level, clone(old), s, 300 + k))) same++; }
  check('easy and medium', same === N, `${same} of ${N} Easy and Medium plans are the same with Hard's new notes in the memory as without them`);
}

console.log(say.join('\n'));
const ok = say.every(l => l.startsWith('ok'));
console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
