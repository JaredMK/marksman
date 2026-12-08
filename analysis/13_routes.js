// Route check. For every route preset, every player spot, every offensive formation (normal and mirrored, each jitter the deal can give),
// three things must agree: the picture on the route button, the line drawn while planning, and the path the sim actually runs.
//   1. side     the picture breaks the same way as the planning line
//   2. shape    the picture has a stem only if the route does, and its last leg points within 25 degrees of the route's
//   3. preview  the offense-alone sim (the planner's preview) runs the whole line, never more than 1.2 yd off it, and stops at its end
//   4. sim      against every defensive formation (normal and mirrored) the player stays on that line until the ball is thrown, he has run it out, or a defender is on him
//   5. saved    a saved play reloaded on a re-dealt or mirrored formation still breaks the same way (mirrored: the mirror image)
// Run: node analysis/13_routes.js [--quick]   (--quick skips step 4).  Exit code 1 on any mismatch.
'use strict';
const L = require('./lib.js'), { B, A, C, LOS: los } = L, W = C.field.width, quick = process.argv.includes('--quick');
const REC = ['go', 'slant', 'out', 'post', 'curl', 'flat'], QB = ['dive', 'sweepL', 'sweepR'], JIT = [-0.5, 0, 0.5];
const sgn = dx => Math.abs(dx) < 0.2 ? 0 : Math.sign(dx), deg = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
const shape = P => { const n = P.length, a = P[0], b = P[1];      // P: points, y up
  return { side: sgn(P[n - 1].x - a.x), stem: n > 2 && b.y > a.y && Math.abs(b.x - a.x) < 0.15 * (b.y - a.y), fin: deg(P[n - 2], P[n - 1]) }; };
function near(p, line) {      // nearest point on the line: how far off it, and how far along it
  let d = 1e9, s = 0, run = 0;
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (l * l || 1))), e = Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    if (e < d) { d = e; s = run + t * l; } run += l; }
  return { d, s, len: run };
}
const place = (f, mirror, j) => B.placeForm(f, los, mirror, () => j);
const REACH = { go: 2.5, slant: 8, out: 7, post: 8, curl: 1.2, flat: 8, sweepL: 9, sweepR: 9 };      // yards sideways each preset asks for
const TOL = 1.2;      // yards a player may be off his line and still count as running it (he rounds the corners)

function plan(F, i, name, flip, reads) {      // an offense where player i runs this preset and nobody else gets in the way
  const op = B.makeOffPlan(F, L.ON), P = op.players;
  P.forEach((p, k) => { if (k) p.assign = k === i ? B.presetRoute(name, p, los, flip) : i ? B.presetRoute('go', p, los, false) : { type: 'block', protect: 0 }; });
  if (i) { op.playType = 'pass'; op.reads = reads ? P.map((p, k) => k).filter(k => k && k !== i) : []; }      // no reads: nobody is thrown to, so the whole route is run
  else { op.playType = 'keep'; P[0].assign = B.presetRoute(name, P[0], los, flip); }
  return op;
}
// follow one player through a play: did he leave his line while free to run it, how much of it did he cover, where did he end up
function trace(R, i, line, tEnd) {
  let worst = 0, done = 0, hit = -99, left = false, k = 0, at = line[0];
  // off the line with a defender on him (or just out of a tackle), or with the route all but run: the play took him off it, not a mismatch
  for (; k < R.frames.length && k * R.dt <= tEnd; k++) { const [x, y, held] = R.frames[k].o[i], q = near({ x, y }, line); if (held) hit = k;
    if (q.d > TOL) { left = done < 0.9 && k - hit > 20 && !R.frames[k].d.some(d => Math.hypot(d[0] - x, d[1] - y) < 4); break; } worst = Math.max(worst, q.d); done = Math.max(done, q.s / q.len); at = { x, y }; }
  return { worst, left, done, at, secs: k * R.dt };
}

const bad = [], note = { squashed: {}, pinned: 0, combos: 0, shape: 0, preview: 0, sims: 0, done: 0, saved: 0, savedOld: 0, worst: 0 };
const fail = (step, ...a) => bad.push(step + ': ' + a.join(' '));
const defs = []; for (const f of B.DEF_FORMS) for (const m of [false, true]) defs.push(f.name + (m ? ' (mirrored)' : ''));

for (const f of B.OFF_FORMS) for (const mirror of [false, true]) for (const j of JIT) {
  const F = place(f, mirror, j);
  F.pts.forEach((p, i) => { for (const name of i ? REC : QB) for (const flip of i ? [false, true] : [false]) {
    const id = `${f.name}${mirror ? ' (mirrored)' : ''} jitter ${j}, spot ${i}, ${name}${flip ? ' flipped' : ''}`; note.combos++;
    const a = B.presetRoute(name, p, los, flip), side = B.routeSide(name, p, los, flip), line = B.resolveRoute(p, a), raw = [p, ...a.pts];
    const icon = shape(B.routeGlyph(name, side).map(([x, y]) => ({ x, y: -y }))), real = shape(raw), prev = sgn(line[line.length - 1].x - p.x);
    // 1. side
    if (icon.side !== prev || prev !== real.side) fail('side', id, `picture ${icon.side}, line ${prev}`);
    // 2. shape (a route flattened against the sideline is listed, not failed: the picture shows the route as called)
    const pinned = a.pts.some(q => q.x <= 1.001 || q.x >= W - 1.001);
    if (pinned) { const got = Math.abs(raw[raw.length - 1].x - p.x); note.pinned++; if (got < REACH[name] / 2) { const k = `${f.name}, spot ${i}`, r = name + (flip ? ' flipped' : ''), q = note.squashed[k] = note.squashed[k] || {}; q[r] = Math.min(q[r] == null ? 99 : q[r], got); } }
    else { note.shape++; const d = Math.abs(((icon.fin - real.fin + 540) % 360) - 180); if (icon.stem !== real.stem || d > 25) fail('shape', id, `picture stem ${icon.stem} last leg ${icon.fin.toFixed(0)}, route stem ${real.stem} last leg ${real.fin.toFixed(0)}`); }
    // 3. the planner's preview: offense alone
    const op = plan(F, i, name, flip, true), D0 = place(B.DEF_FORMS[0], false, 0);
    if (i) { const R = B.runPlay(plan(F, i, name, flip, false), null, los, { preview: 'off', ghosts: D0.pts, offTeam: L.OT, defTeam: L.DT }), t = trace(R, i, line, 1e9), end = line[line.length - 1]; note.preview++; note.worst = Math.max(note.worst, t.worst);
      if (t.left || t.done < 0.97 || Math.hypot(t.at.x - end.x, t.at.y - end.y) > 1) fail('preview', id, `left the line ${t.left}, ran ${Math.round(t.done * 100)}% of it, stopped ${Math.hypot(t.at.x - end.x, t.at.y - end.y).toFixed(1)} yd from its end`); }
    // 4. the real sim, against every defensive formation
    if (!quick && j === 0) for (const df of B.DEF_FORMS) for (const dm of [false, true]) {
      const D = place(df, dm, 0), dp = A.defPlan(0, D, F.pts, los, L.DN), R = B.runPlay(op, dp, los, { seed: 1, lite: false, offTeam: L.OT, defTeam: L.DT });
      const thrown = R.events.find(e => e.type === 'throw'), t = trace(R, i, line, thrown ? thrown.t : 1e9); note.sims++; note.done += t.done;
      if (t.left) fail('sim', id, `vs ${df.name}${dm ? ' (mirrored)' : ''}: left the line after ${t.secs.toFixed(1)}s with ${Math.round(t.done * 100)}% run`);
    }
    // 5. saved plays: stored as { name, flip, side in the formation's own frame }, reloaded on every other deal of the same formation
    const m = mirror ? -1 : 1, st = { name, flip, side: side * m };
    for (const mir2 of [false, true]) for (const j2 of JIT) { const p2 = place(f, mir2, j2).pts[i], m2 = mir2 ? -1 : 1, swap = mir2 !== mirror && name[0] === 's' && name[1] === 'w';
      const name2 = swap ? (name === 'sweepL' ? 'sweepR' : 'sweepL') : name, want = side * m * m2, pts = r => sgn(r.pts[r.pts.length - 1].x - p2.x);
      note.saved++; if (pts(B.presetRoute(name2, p2, los, flip)) !== want) note.savedOld++;
      if (pts(B.presetSided(name2, p2, los, st.flip, st.side * m2)) !== want) fail('saved', id, `reloaded ${mir2 ? 'mirrored' : 'normal'} jitter ${j2}: breaks ${pts(B.presetSided(name2, p2, los, st.flip, st.side * m2))}, saved as ${want}`);
    }
  } });
}

L.out('13_routes.md', [`# Route check`, ``,
  `${note.combos} route calls (10 formations x normal/mirrored x 3 jitters x every spot x every preset, flipped and not).`, ``,
  L.table(['Check', 'Compared', 'Mismatches'], [
    ['1. picture vs planning line (side)', note.combos, bad.filter(b => b.startsWith('side')).length],
    ['2. picture vs route (shape)', note.shape, bad.filter(b => b.startsWith('shape')).length],
    ['3. planning line vs preview sim', note.preview, bad.filter(b => b.startsWith('preview')).length],
    [`4. planning line vs full sim, ${defs.length} defensive looks`, quick ? 'skipped' : `${note.sims} plays, ${Math.round(100 * note.done / note.sims)}% of the line run on average before the throw`, bad.filter(b => b.startsWith('sim')).length],
    ['5. saved play reloaded (re-dealt and mirrored)', note.saved, bad.filter(b => b.startsWith('saved')).length]]), ``,
  `Farthest a receiver strays from his line in the preview: ${note.worst.toFixed(2)} yd (corner rounding).`,
  `Saved-play reloads that changed direction before the fix: ${note.savedOld}.`, ``,
  `## Routes cut short by the sideline`,
  `${note.pinned} of the ${note.combos} calls reach the sideline before the route's sideways leg is done. The sim runs the shortened route and the planning line shows it;`,
  `the picture shows the route as called (and still the right way). Calls left with less than half their sideways leg (the shortest each gets):`, ``,
  ...Object.keys(note.squashed).map(k => `- ${k}: ` + Object.entries(note.squashed[k]).map(([r, g]) => `${r} ${g.toFixed(1)} of ${REACH[r.split(' ')[0]]} yd`).join(', ')), ``,
  bad.length ? `## MISMATCHES (${bad.length})\n\n` + bad.slice(0, 60).map(b => '- ' + b).join('\n') : `All agree.`].join('\n'));
process.exit(bad.length ? 1 : 0);
