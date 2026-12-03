// Live-throw prototypes. One canned pass play against one defense, looping, run by the game's own sim (loaded from ../../play/index.html, untouched)
// and drawn with its art (../turkey-bowl/kit.js). Only how you tell the QB to throw differs: ?v=A..F
'use strict';
const NOTES = {
  A: ['Buttons under the receivers', 'Current build. A numbered button slides along under each receiver; RUN under the QB.'],
  B: ['Tap the receiver', 'Tap a receiver on the field. His ring brightens as he gets open. Tap the QB to run.'],
  C: ['Throw to a spot', 'Tap anywhere: the ball goes exactly there and the nearest receiver goes for it. Tap the QB to run.'],
  D: ['Flick', 'Swipe toward a receiver. A fast swipe is a bullet, a slow one a lob. Swipe down to run.'],
  E: ['Openness meters', 'Bottom buttons as in A, each filling up as its receiver gets open.'],
  F: ['Hold and release', 'Press a receiver to wind up (the ring closes), let go to throw. Let go early and nothing happens. Tap the QB to run.'],
};
(async () => {
  const V = (new URLSearchParams(location.search).get('v') || 'A').toUpperCase(), cv = document.getElementById('cv'), c = cv.getContext('2d');
  document.getElementById('note').textContent = V + '. ' + NOTES[V][1];
  document.getElementById('nav').innerHTML = '<a href="./">All</a>' + Object.keys(NOTES).map(k => `<a href="?v=${k}"${k === V ? ' class="on"' : ''}>${k}</a>`).join('');
  // the game's core (config, sim, AI), without its UI
  const txt = await (await fetch('../../play/index.html')).text(), src = /<script>([\s\S]*?)<\/script>/.exec(txt)[1], core = src.slice(0, src.indexOf("if (typeof document !== 'undefined') (function initUI"));
  const B = new Function(core + '\nreturn BB;')(), C = B.CONFIG, los = 20, DT = C.sim.dt, SPEED = 0.75;
  // the canned play: Spread, post / slant / out, against man-free out of the Box
  const of = B.placeForm(B.OFF_FORMS[0], los, false), df = B.placeForm(B.DEF_FORMS[0], los, false), op = B.makeOffPlan(of);
  ['post', 'slant', 'out'].forEach((r, k) => { op.players[k + 1].assign = B.presetRoute(r, op.players[k + 1], los, false); }); op.playType = 'pass'; op.reads = [];
  const dp = B.AI.defPlan(0, df, of.pts, los), oR = B.teamPlayers('pie'), dR = B.teamPlayers('gravy'), oT = B.TEAMS.pie, dT = B.TEAMS.gravy;
  // view: 195 x 300 pixels, 6.5 px a yard
  const W = 195, H = Math.max(200, Math.min(300, Math.floor((window.innerHeight - cv.getBoundingClientRect().top - 4) / (cv.getBoundingClientRect().width / 195)))), S = 6.5,      // as much field as fits the screen under the header
   OX = 13, Y0 = los - 9, X = x => Math.round(OX + x * S), Y = y => Math.round(H - (y - Y0) * S), FOOT = 11;
  cv.width = W; cv.height = H; c.imageSmoothingEnabled = false;
  const bg = mkCanvas(W, H), g = bg.getContext('2d'), rnd = rngOf(4);
  for (let y = 0; y < 60; y += 5) R(g, 0, Y(y + 5), W, Y(y) - Y(y + 5), (y / 5) % 2 ? PAL.g1 : PAL.g2); for (let i = 0; i < 260; i++) R(g, rnd() * W, rnd() * H, 1, 2, PAL.g3); leaves(g, rnd, 0, 0, W, H, 160, LEAF);
  R(g, 0, 0, X(0), H, PAL.g3); R(g, X(26), 0, W, H, PAL.g3); pline(g, X(0), Y(40) + 1, X(26), Y(40) + 1, PAL.k, 0, 0, 1); pline(g, X(0), Y(40), X(26), Y(40), '#f8e020', 0, 0, 2); pline(g, X(0), Y(los), X(26), Y(los), PAL.blue, 4, 3);
  const SPR = new Map(), spr = (pl, team, face, step, qb) => { const k = pl.id + face + step + qb; let im = SPR.get(k); if (!im) { const gd = playerGrid(pl, team, face, step, 0, false); if (qb) { gr(gd, 5, 1, 6, 3, PAL.w); gr(gd, 5, 3, 6, 1, PAL.glow); gr(gd, 7, 0, 2, 1, PAL.glow); } im = mkCanvas(18, 30); stamp(im.getContext('2d'), gd, 1, 1, PAL.k); SPR.set(k, im); } return im; };
  const ring = (x, y, r, col, a) => { c.globalAlpha = a; const n = Math.ceil(6.3 * r * 1.4); for (let q = 0; q < n; q++) { const an = q / (r * 1.4); R(c, Math.round(x + Math.cos(an) * r), Math.round(y + Math.sin(an) * r * 0.9), 1, 1, col); } c.globalAlpha = 1; };
  const btn = (x, y, w, h, label, gold, fill) => { R(c, x + 2, y + 2, w, h, '#000'); R(c, x, y, w, h, gold ? PAL.glow : PAL.w); R(c, x + 1, y + 1, w - 2, h - 2, gold ? PAL.glow : '#2e1e12'); if (fill != null) { const fh = Math.round((h - 2) * fill); R(c, x + 1, y + h - 1 - fh, w - 2, fh, fill > 0.75 ? '#4f8a62' : fill > 0.4 ? '#8a7a2a' : '#6a2a22'); } ptext(c, label, x + (w >> 1), y + ((h - (gold ? 7 : 14)) >> 1), gold ? PAL.k : PAL.w, gold ? 1 : 2, { align: 'center' }); };
  // state
  let s, acc = 0, wait = 0.7, endAt = 0, pend = null, msg = '', btns = [], ptr = null, fx = null, last = performance.now(), wasThrown = false;
  const recs = () => [1, 2, 3].filter(i => s.off[i].path), live = () => s && !s.done && !s.thrown && !s.scramble && s.ball.holder === s.qb && wait <= 0;
  const open01 = i => Math.max(0, Math.min(1, (B.throwWindow(s, s.off[i]).x - 0.1) / 2.2));
  const feet = e => [X(e.x), Y(e.y)], body = e => [X(e.x), Y(e.y) - FOOT];
  function reset() { op.live = { cmd: null }; s = B.createSim(op, dp, los, {}); acc = 0; wait = 0.7; pend = null; msg = ''; fx = null; wasThrown = false; }
  function throwTo(i, k) { if (!live()) return; s.live.cmd = { step: s.step + 1, to: i }; pend = { k: k || 1 }; }
  function run() { if (live()) s.live.cmd = { step: s.step + 1, to: 'run' }; }
  function spot(x, y) {              // C: the ball goes to a point on the field; the nearest route runner goes after it. (The game's sim throws to a man, so this is done here.)
    if (!live()) return; const q = s.qb, b = s.ball, P = C.pass, d0 = Math.hypot(x - q.x, y - q.y), tau = Math.max(P.minFlight, d0 / P.speed + P.lob * d0 * d0);
    const r = recs().map(i => s.off[i]).sort((a, e) => Math.hypot(a.x - x, a.y - y) - Math.hypot(e.x - x, e.y - y))[0];
    s.target = r; Object.assign(b, { state: 'air', holder: null, fx: q.x, fy: q.y, tx: x, ty: y, T: tau, t0: s.t, H: P.arcBase + P.arcPerYd * d0 }); s.thrown = true; wasThrown = true;
    s.events.push({ t: s.t, type: 'throw', to: r.i, x, y, T: tau, sep: 0 }); for (const d of s.def) { d.breakAt = d.assign.type === 'blitz' ? null : s.t + 0.25; d.spotT = null; }
    fx = { x, y };
  }
  const near = (px, py, rad) => { let best = null, bd = rad; for (const i of recs()) { const [x, y] = body(s.off[i]), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i; } } return best; };
  const onQB = (px, py) => { const [x, y] = body(s.qb); return Math.hypot(px - x, py - y) < 16; };
  const P = e => { const r = cv.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); const [x, y] = P(e); ptr = { x, y, x0: x, y0: y, t0: performance.now(), on: null };
    if (!live()) return;
    if (V === 'A' || V === 'E') { const b = btns.find(q => x >= q.x - 2 && x <= q.x + q.w + 2 && y >= q.y - 4); if (b) b.i ? throwTo(b.i) : run(); return; }
    if (V !== 'D' && onQB(x, y)) return run();
    if (V === 'B') { const i = near(x, y, 26); if (i) throwTo(i); }
    if (V === 'C') spot(Math.max(0.5, Math.min(25.5, (x - OX) / S)), Math.max(los - 6, Y0 + (H - y) / S));
    if (V === 'F') { const i = near(x, y, 26); if (i) ptr.on = i; } });
  cv.addEventListener('pointermove', e => { if (!ptr) return; const [x, y] = P(e); ptr.x = x; ptr.y = y; if (V === 'F' && ptr.on && near(x, y, 34) !== ptr.on) ptr.on = null; });
  const up = e => { if (!ptr) return; const p = ptr; ptr = null; if (!live()) return;
    if (V === 'F' && p.on && performance.now() - p.t0 >= 350) throwTo(p.on);
    if (V === 'D') { const dx = p.x - p.x0, dy = p.y - p.y0, len = Math.hypot(dx, dy), ms = Math.max(30, performance.now() - p.t0); if (len < 14) return; if (dy > 0 && Math.abs(dy) > Math.abs(dx)) return run();
      const [qx, qy] = body(s.qb), a = Math.atan2(dy, dx); let best = null, bd = 0.6; for (const i of recs()) { const [x, y] = body(s.off[i]); let d = Math.abs(Math.atan2(y - qy, x - qx) - a); if (d > Math.PI) d = 2 * Math.PI - d; if (d < bd) { bd = d; best = i; } }
      if (best) { const v = len / ms; throwTo(best, v > 0.9 ? 0.78 : v < 0.45 ? 1.3 : 1); fx = { flick: v > 0.9 ? 'BULLET' : v < 0.45 ? 'LOB' : '' }; } } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { ptr = null; });
  function result() { const r = s.result, yd = r.y != null ? Math.round(r.y - los) : 0, th = s.events.some(e => e.type === 'throw');
    return r.type === 'td' ? 'TOUCHDOWN' : r.type === 'int' ? 'INTERCEPTED' : r.type === 'sack' ? 'SACKED' : r.type === 'incomplete' ? (r.why === 'thrown away' ? 'THROWN AWAY' : 'INCOMPLETE') : (th ? 'CAUGHT ' : 'RUN ') + (yd >= 0 ? '+' : '') + yd; }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (wait > 0) wait -= dt; else if (!s.done) { acc += dt * SPEED; while (acc >= DT && !s.done) { acc -= DT; B.stepSim(s);
        if (s.thrown && !wasThrown) { wasThrown = true; if (pend && pend.k !== 1) { const b = s.ball; b.T *= pend.k; b.H *= pend.k > 1 ? 1.7 : 0.5; if (pend.k < 1 && Math.hypot(b.tx - b.fx, b.ty - b.fy) > 16) { b.tx += (b.fx - b.tx) * 0.12; b.ty += (b.fy - b.ty) * 0.12; } } } }      // D: a bullet gets there sooner (and dies on a long one), a lob hangs
      if (s.done) { msg = result(); endAt = now + 1700; } }
    else if (now > endAt) reset();
    // draw
    c.drawImage(bg, 0, 0); const step = Math.floor(now / 140) % 2, L = live();
    if (L && (V === 'B' || V === 'F')) for (const i of recs()) { const [x, y] = body(s.off[i]), o = open01(i); ring(x, y, 13, o > 0.75 ? PAL.glow : PAL.w, 0.25 + 0.75 * o); if (o > 0.75) ring(x, y, 14, PAL.glow, 1); }
    if (L && V !== 'A' && V !== 'E' && V !== 'D') { const [x, y] = feet(s.qb); ptext(c, 'RUN', x, y + 4, PAL.glow, 1, { align: 'center', outline: PAL.k }); }
    const all = s.def.map((e, i) => ({ e, pl: dR[i], t: dT, f: true })).concat(s.off.map((e, i) => ({ e, pl: oR[i], t: oT, f: false, qb: i === 0 }))).sort((a, b) => b.e.y - a.e.y);
    for (const q of all) { const [x, y] = feet(q.e), mv = Math.hypot(q.e.vx, q.e.vy) > 0.6; shadowOf(c, x + 2, y - 1, 13); c.globalAlpha = q.e.stun > 0 ? 0.6 : 1; c.drawImage(spr(q.pl, q.t, q.f, mv && step ? 1 : 0, q.qb ? 1 : 0), x - 9, y - 27); c.globalAlpha = 1; }
    const b = s.ball; if (b.state === 'held' && b.holder) { const [x, y] = feet(b.holder); drawBall(c, x + 8, y - 8, true); } else { const x = X(b.x), y = Y(b.y); ell(c, x, y + 1, 3, 1, PAL.sh); drawBall(c, x, y - 8 - Math.round((b.h || 0) * S * 0.55), true); }
    if (fx && fx.x != null && b.state === 'air') { const x = X(fx.x), y = Y(fx.y); pline(c, x - 4, y - 4, x + 4, y + 4, PAL.glow, 0, 0, 2); pline(c, x + 4, y - 4, x - 4, y + 4, PAL.glow, 0, 0, 2); }
    if (fx && fx.flick && b.state === 'air') ptext(c, fx.flick, W / 2, 8, PAL.glow, 1, { align: 'center', outline: PAL.k });
    if (L && V === 'D' && ptr) pline(c, ptr.x0, ptr.y0, ptr.x, ptr.y, PAL.glow, 2, 2, 2);
    if (L && V === 'F' && ptr && ptr.on) { const [x, y] = body(s.off[ptr.on]), u = Math.min(1, (performance.now() - ptr.t0) / 350), [qx, qy] = body(s.qb); pline(c, qx, qy, x, y, PAL.glow, 1, 3); ring(x, y, 22 - 9 * u, u >= 1 ? PAL.glow : PAL.w, 1); if (u >= 1) ring(x, y, 12, PAL.glow, 1); }
    btns = []; if (L && (V === 'A' || V === 'E')) { const ids = [0].concat(recs()), BW = 30, G = 4, it = ids.map(i => ({ i, x: X(s.off[i].x) })).sort((a, e) => a.x - e.x); let prev = -1e9;
      for (const q of it) { q.l = Math.max(q.x - BW / 2, prev + G, 3); prev = q.l + BW; } for (let k = it.length - 1; k >= 0; k--) it[k].l = Math.min(it[k].l, k === it.length - 1 ? W - 3 - BW : it[k + 1].l - G - BW);
      for (const q of it) { const x = Math.round(q.l), y = H - 34; btn(x, y, BW, 30, q.i ? String(oR[q.i].num) : 'RUN', !q.i, V === 'E' && q.i ? open01(q.i) : null); btns.push({ i: q.i, x, y, w: BW }); } }
    if (s.done && msg) ptext(c, msg, W / 2, 120, PAL.glow, 2, { align: 'center', outline: PAL.k });
    if (wait > 0) ptext(c, 'HUT!', W / 2, 120, PAL.w, 2, { align: 'center', outline: PAL.k });
    requestAnimationFrame(frame);
  }
  reset(); requestAnimationFrame(frame);
})().catch(e => { document.getElementById('note').textContent = 'Could not start: ' + e.message; });
