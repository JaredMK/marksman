// Headless check that drawn assignments are obeyed from the snap:  node tools/check-routes.js
// Three receivers get distinct routes (a preset, a freehand route whose first leg bends back past the
// player, and a flipped preset). No receiver is the QB's read, so none of them is ever thrown to.
// Each must stay on its drawn path and keep making progress along it. Also checks a drawn blitz path
// and a block assignment on defense/offense.
'use strict';
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'play', 'index.html'), 'utf8');
new Function(html.match(/<script>([\s\S]*?)<\/script>/)[1])();
const B = globalThis.BB, los = 20;
const off = B.makeOffPlan(B.placeForm(B.OFF_FORMS[0], los, false)), P = off.players;     // Spread
const def = B.makeDefPlan(B.placeForm(B.DEF_FORMS[2], los, false)), D = def.players;     // Deep shell
P[1].assign = B.presetRoute('post', P[1], los);
// exactly what a thumb drag produces when it lands a little behind and inside the player: a tiny hook, then upfield
P[2].assign = { type: 'route', preset: 'custom', smooth: true,
  pts: [[-0.6, -0.54], [0.18, 0.23], [0.02, 2.69], [-5, 15]].map(([dx, dy]) => ({ x: P[2].x + dx, y: P[2].y + dy })) };
P[3].assign = B.presetRoute('out', P[3], los, true);
P[0].assign = B.presetRoute('dive', P[0], los); off.playType = 'keep';                  // QB keeps it: nobody is ever a target
D[0].assign = { type: 'blitz', smooth: true, pts: [{ x: D[0].x + 3, y: D[0].y - 1 }, { x: P[0].x + 1, y: P[0].y + 1 }] };
D[1].assign = { type: 'zone', x: 6, y: los + 14, r: 6 }; D[2].assign = { type: 'zone', x: 13, y: los + 18, r: 6 }; D[3].assign = { type: 'zone', x: 20, y: los + 14, r: 6 };
const run = B.runPlay(off, def, los, { seed: 1 });

function distToPath(pts, q) {          // shortest distance from q to a polyline
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1e-9;
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L));
    best = Math.min(best, Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y));
  }
  return best;
}
let fail = 0;
function check(label, side, i, pl, a, tMax, minMove = 3) {
  // the sim follows the smoothed curve; compare against the drawn control polyline with a little slack for corner rounding
  const pts = [{ x: pl.x, y: pl.y }, ...a.pts], n = Math.min(run.frames.length - 1, Math.round(tMax * 60));
  let maxOff = 0, line = [];
  for (let k = 0; k <= n; k++) { const e = run.frames[k][side][i], q = { x: e[0], y: e[1] }; maxOff = Math.max(maxOff, distToPath(pts, q)); if (k % 30 === 0) line.push(`${(k / 60).toFixed(1)}s (${q.x.toFixed(1)},${q.y.toFixed(1)})`); }
  const e0 = run.frames[0][side][i], e1 = run.frames[n][side][i], moved = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
  const ok = moved > minMove && maxOff < 1.6;
  if (!ok) fail++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label.padEnd(30)} moved ${moved.toFixed(1)} yd, max ${maxOff.toFixed(2)} yd off its drawn path`);
  console.log('     ' + line.join('  '));
}
const tEnd = Math.min(run.dur, 1.8);
check(`${P[1].role} post (preset)`, 'o', 1, P[1], P[1].assign, tEnd);
check(`${P[2].role} freehand, hooks at start`, 'o', 2, P[2], P[2].assign, tEnd);
check(`${P[3].role} out (flipped preset)`, 'o', 3, P[3], P[3].assign, tEnd);
const tBlitz = (run.events.find(e => e.type === 'tackle' || e.type === 'sack') || { t: tEnd }).t;
check(`${D[0].role} drawn blitz path`, 'd', 0, D[0], D[0].assign, Math.min(tBlitz, 0.9), 1.5);     // the QB keeper meets him at the line, so the play is short: he only has to be on his path
// block assignment: an offensive player told to block engages someone
const blk = B.makeOffPlan(B.placeForm(B.OFF_FORMS[5], los, false)), BP = blk.players;      // Wall
BP[1].assign = { type: 'block', target: 0 }; BP[2].assign = { type: 'block', target: null }; BP[3].assign = B.presetRoute('go', BP[3], los);
BP[0].assign = B.presetRoute('dive', BP[0], los); blk.playType = 'keep';
const bdef = B.makeDefPlan(B.placeForm(B.DEF_FORMS[4], los, false)); bdef.players.forEach(d => d.assign = { type: 'blitz', pts: [] });
const brun = B.runPlay(blk, bdef, los, { seed: 2 }), eng = brun.events.filter(e => e.type === 'engage');
const b1 = eng.some(e => e.b === 1 && e.d === 0), b2 = eng.some(e => e.b === 2);
if (!b1 || !b2) fail++;
console.log(`${b1 && b2 ? 'ok  ' : 'FAIL'} block assignments                ${BP[1].role} engaged ${bdef.players[0].role}: ${b1}; ${BP[2].role} (auto) engaged someone: ${b2}`);
console.log(fail ? `\n${fail} check(s) failed` : '\nall checks passed');
process.exit(fail ? 1 : 0);
