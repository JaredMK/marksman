// Planning-screen layout prototypes. The same formation pairing, routes and QB choices in each; only where the controls live (and how the camera frames the field) differs: ?v=A..D
// Formations and routes come from the game's own code (../../play/index.html, untouched), the art from ../turkey-bowl/kit.js. Nothing is saved or simulated.
'use strict';
const NOTES = { A: 'Bottom sheet', B: 'Controls in context', C: 'Side rails', D: 'Smart camera + sheet' };
(async () => {
  const Q = new URLSearchParams(location.search), V = (Q.get('v') || 'A').toUpperCase(), SIZE = Q.get('s') || 'fit', $ = id => document.getElementById(id);
  const txt = await (await fetch('../../play/index.html')).text(), src = /<script>([\s\S]*?)<\/script>/.exec(txt)[1], B = new Function(src.slice(0, src.indexOf("if (typeof document !== 'undefined') (function initUI")) + '\nreturn BB;')();
  $('nav').innerHTML = '<a href="./">All</a>' + Object.keys(NOTES).map(k => `<a href="?v=${k}&s=${SIZE}"${k === V ? ' class="on"' : ''}>${k}</a>`).join('') + ['se', 'max', 'fit'].map(k => `<a href="?v=${V}&s=${k}"${k === SIZE ? ' class="on"' : ''}>${{ se: 'SE', max: 'Max', fit: 'Mine' }[k]}</a>`).join('');
  // the stage: this phone, or an iPhone SE / 15 Pro Max screen scaled to fit
  const stage = $('stage'), SW = SIZE === 'se' ? 320 : SIZE === 'max' ? 430 : Math.min(window.innerWidth, 430), SH = SIZE === 'se' ? 568 : SIZE === 'max' ? 932 : window.innerHeight - $('top').offsetHeight;
  const fit = Math.min(1, window.innerWidth / SW, (window.innerHeight - $('top').offsetHeight) / SH); stage.style.cssText = `width:${SW}px;height:${SH}px;transform:scale(${fit});`; stage.className = 'v' + V; document.body.style.setProperty('--fit', fit);
  // pixel text and icons as images, the way the game does it
  const IMG = new Map(), T = (s, col = PAL.w, sc = 2) => { s = norm(s); const k = s + col; let u = IMG.get(k); if (!u) { const c = mkCanvas(Math.max(1, s.length * 6 - 1), 7); ptext(c.getContext('2d'), s, 0, 0, col); u = c.toDataURL(); IMG.set(k, u); } return `<img class="px" alt="${s}" src="${u}" style="width:${(s.length * 6 - 1) * sc}px;height:${7 * sc}px">`; };
  const btn = (a, label, o = {}) => `<button data-a="${a}"${o.v != null ? ` data-v="${o.v}"` : ''} class="${o.on ? 'on' : ''} ${o.cls || ''}">${o.raw || ''}${T(label, o.on || /go/.test(o.cls || '') ? PAL.k : PAL.w, o.sc || 2)}</button>`;
  // the pairing: three offensive formations to choose from, against the Deep shell
  const los = 20, forms = B.genForms(B.OFF_FORMS, los, B.rngMake(3)), def = B.placeForm(B.DEF_FORMS[2], los, false).pts, oR = B.teamPlayers('pie'), dR = B.teamPlayers('gravy'), oT = B.TEAMS.pie, dT = B.TEAMS.gravy;
  const ROUTES = ['go', 'slant', 'out', 'post', 'curl', 'flat'], SAVED = [['go', 'slant', 'out'], ['post', 'curl', 'flat']];
  const st = { step: 'form', fi: 0, sel: 1, asg: {}, pt: 'pass', reads: [], hold: 1.1, after: 'yards', open: V === 'A' || V === 'D', blockPick: false, pan: 0 };
  const off = () => forms[st.fi].pts, routePts = i => { const a = st.asg[i], p = off()[i]; if (!a) return null; if (a.pts) return [p].concat(a.pts); if (a.block) return null; return [p].concat(B.presetRoute(a.name, p, los, false).pts); };
  const job = i => { const a = st.asg[i]; return !a ? '?' : a.block ? (a.target != null ? 'BLOCK' : 'PROTECT') : a.pts ? 'DRAWN' : a.name.toUpperCase(); };
  // ---------- controls ----------
  const thumb = f => { const c = mkCanvas(56, 30), x = c.getContext('2d'); R(x, 0, 0, 56, 30, PAL.g2); R(x, 0, 0, 56, 15, PAL.g1); pline(x, 0, 5, 55, 5, PAL.blue, 3, 2); for (const p of f.pts) { const px = Math.round(p.x / 26 * 50) + 1, py = Math.round(6 + (los - p.y) * 3.4); R(x, px - 1, py - 1, 5, 5, PAL.k); R(x, px, py, 3, 3, oT.color); } return c.toDataURL(); };
  function optsHTML() {
    const a = st.asg[st.sel];
    if (st.step === 'form') return `<div class="row cards">${forms.map((f, i) => `<button data-a="form" data-v="${i}" class="card ${i === st.fi ? 'on' : ''}"><img class="th" src="${thumb(f)}">${T(f.name, i === st.fi ? PAL.k : PAL.w)}</button>`).join('')}</div>`;
    if (st.step === 'routes') return (V === 'A' || V === 'D' ? `<div class="row chips">${[1, 2, 3].map(i => btn('sel', oR[i].num + ' ' + job(i), { v: i, on: st.sel === i, cls: st.asg[i] ? '' : 'need' })).join('')}</div><div class="row saved">${btn('new', 'New')}${SAVED.map((_, k) => btn('saved', 'ABC'[k], { v: k })).join('')}</div>` : '')
      + `<div class="grid">${btn('route', 'Drawn', { v: 'drawn', on: !!(a && a.pts) })}${ROUTES.map(r => btn('route', r, { v: r, on: !!(a && a.name === r) })).join('')}${btn('route', 'Block', { v: 'block', on: !!(a && a.block) })}</div>`;
    return `<div class="row big">${['pass', 'handoff', 'keep'].map(k => btn('pt', k, { v: k, on: st.pt === k })).join('')}</div>`
      + (st.pt === 'pass' ? `<div class="row reads">${[0, 1, 2].map(k => `<span class="slot ${st.reads[k] ? 'set' : ''}">${T(st.reads[k] ? String(oR[st.reads[k]].num) : String(k + 1), st.reads[k] ? PAL.k : PAL.dim)}</span>${T('>', PAL.dim)}`).join('')}<span class="slot run">${T('RUN', PAL.glow, 1)}</span></div>` : '')
      + `<div class="row after">${btn('after', 'Go for yards', { v: 'yards', on: st.after === 'yards', sc: SW < 360 ? 1 : 2 })}${btn('after', 'Stop the clock', { v: 'clock', on: st.after === 'clock', sc: SW < 360 ? 1 : 2 })}</div>`
      + (V === 'A' || V === 'D' ? timing() : '');
  }
  const timing = () => st.pt === 'pass' ? `<div class="row timing"><span class="ball"></span><input id="hold" type="range" min="0.5" max="3" step="0.1" value="${st.hold}">${T(st.hold.toFixed(1) + 'S', PAL.w)}</div>` : '';
  const summary = () => st.step === 'form' ? T(forms[st.fi].name, PAL.w) : st.step === 'routes' ? T(`${oR[st.sel].num}  ${job(st.sel)}`, st.asg[st.sel] ? PAL.w : PAL.glow) : T(st.pt + (st.pt === 'pass' && st.reads.length ? '  ' + st.reads.map(i => oR[i].num).join(' > ') : ''), PAL.w);
  function ui() {
    const pill = (k, l) => `<button data-a="step" data-v="${k}" class="pill ${st.step === k ? 'on' : ''}">${T(l, st.step === k ? PAL.k : PAL.w)}</button>`;
    $('bar').innerHTML = ((V === 'B' || V === 'C') && st.step === 'routes' ? `<div class="row saved">${btn('new', 'New')}${SAVED.map((_, k) => btn('saved', 'ABC'[k], { v: k })).join('')}</div>` : '') + ((V === 'B' || V === 'C') && st.step === 'qb' ? timing() : '')
      + `<div class="row">${pill('form', SW < 360 ? 'Form' : 'Formation')}${pill('routes', 'Routes')}${pill('qb', 'QB')}${btn('lock', SW < 360 ? 'Lock' : 'Lock in', { cls: 'go' })}</div>`;
    const o = $('opts'); o.className = (V === 'A' || V === 'D' ? 'sheet' + (st.open ? ' open' : '') : V === 'B' ? 'pop' : 'rail') + ' s-' + st.step;
    o.innerHTML = (V === 'A' || V === 'D' ? `<div class="handle" data-a="toggle"><i></i>${st.open ? '' : summary()}</div>` : '') + `<div class="body">${optsHTML()}</div>`;
    if (V === 'B') o.style.display = st.step === 'routes' && st.popHide ? 'none' : '';
  }
  stage.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
    if (a === 'step') { st.step = v; st.open = V === 'A' || V === 'D' ? v !== 'routes' || !st.asg[st.sel] : true; st.blockPick = false; st.popHide = false; }
    if (a === 'toggle') st.open = !st.open;
    if (a === 'form') { st.fi = +v; st.asg = {}; st.reads = []; }
    if (a === 'sel') { st.sel = +v; st.open = true; }
    if (a === 'route') { if (v === 'block') { st.asg[st.sel] = { block: true, target: null }; st.blockPick = true; } else if (v === 'drawn') { delete st.asg[st.sel]; st.drawHint = performance.now(); } else st.asg[st.sel] = { name: v }; st.reads = st.reads.filter(i => st.asg[i] && !st.asg[i].block);
      if (V === 'A' || V === 'D') st.open = false; if (V === 'B') st.popHide = true; const nx = [1, 2, 3].find(i => !st.asg[i]); if (nx && v !== 'block' && v !== 'drawn') { st.sel = nx; st.popHide = false; if (V === 'A' || V === 'D') st.open = true; } }
    if (a === 'saved') { SAVED[+v].forEach((r, k) => { st.asg[k + 1] = { name: r }; }); st.open = false; st.popHide = true; }
    if (a === 'new') { st.asg = {}; st.reads = []; st.sel = 1; }
    if (a === 'pt') st.pt = v; if (a === 'after') st.after = v;
    if (a === 'lock') { st.flash = performance.now(); }
    ui(); });
  stage.addEventListener('input', e => { if (e.target.id === 'hold') { st.hold = +e.target.value; e.target.nextElementSibling.outerHTML = T(st.hold.toFixed(1) + 'S', PAL.w); } });
  // ---------- field ----------
  const cv = $('cv'), c = cv.getContext('2d'), CW = Math.round(SW / 2), CH = Math.round(SH / 2); cv.width = CW; cv.height = CH; c.imageSmoothingEnabled = false;
  const cam = { y0: los - 8, z: 1, bot: CH }, PPY = CW / 30, X = x => Math.round(CW / 2 + (x - 13) * PPY * cam.z), Y = y => Math.round(cam.bot - (y - cam.y0) * PPY * cam.z), FX = px => 13 + (px - CW / 2) / (PPY * cam.z), FY = py => cam.y0 + (cam.bot - py) / (PPY * cam.z);
  const SPR = new Map(), spr = (pl, team, face, qb) => { const k = pl.id + face + qb; let im = SPR.get(k); if (!im) { const g = playerGrid(pl, team, face, false, 0, false); if (qb) { gr(g, 5, 1, 6, 3, PAL.w); gr(g, 5, 3, 6, 1, PAL.glow); gr(g, 7, 0, 2, 1, PAL.glow); } im = mkCanvas(18, 30); stamp(im.getContext('2d'), g, 1, 1, PAL.k); SPR.set(k, im); } return im; };
  const rnd = rngOf(4), specks = Array.from({ length: 500 }, () => [rnd() * 26, rnd() * 70 - 6, LEAF[Math.floor(rnd() * LEAF.length)]]);
  const free = () => { const r = stage.getBoundingClientRect(), k = 1 / fit / 2, o = $('opts').getBoundingClientRect(), b = $('bar').getBoundingClientRect(); return { top: 22, bot: ((V === 'A' || V === 'D' ? Math.min(o.top, b.top) : b.top) - r.top) * k }; };
  let drag = null, last = performance.now();
  const P = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * CW, (e.clientY - r.top) / r.height * CH]; };
  const nearest = (pts, px, py, rad) => { let b = -1, bd = rad; pts.forEach((q, i) => { const d = Math.hypot(px - X(q.x), py - (Y(q.y) - 11 * cam.z)); if (d < bd) { bd = d; b = i; } }); return b; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const [px, py] = P(e), i = nearest(off(), px, py, 20), d = nearest(def, px, py, 20);
    if (st.step === 'form') return;
    if (st.blockPick && d >= 0) { st.asg[st.sel] = { block: true, target: d }; st.blockPick = false; return ui(); }
    if (st.step === 'qb') { if (i > 0 && st.pt === 'pass' && st.asg[i] && !st.asg[i].block) { const k = st.reads.indexOf(i); if (k >= 0) st.reads.splice(k, 1); else if (st.reads.length < 3) st.reads.push(i); ui(); } return; }
    if (i > 0) { st.sel = i; st.blockPick = false; st.popHide = false; if (V === 'A' || V === 'D') st.open = !st.asg[i]; drag = { i, pts: [], moved: false, x: px, y: py }; ui(); } else if (V === 'B') { st.popHide = true; ui(); } });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [px, py] = P(e); drag.px = px; drag.py = py; if (!drag.moved && Math.hypot(px - drag.x, py - drag.y) > 5) { drag.moved = true; st.open = false; st.popHide = true; ui(); }
    if (drag.moved) { const q = { x: Math.max(0.8, Math.min(25.2, FX(px))), y: FY(py) }, l = drag.pts[drag.pts.length - 1] || off()[drag.i]; if (Math.hypot(q.x - l.x, q.y - l.y) > 0.6) drag.pts.push(q); } });
  const up = () => { if (drag && drag.moved && drag.pts.length) { st.asg[drag.i] = { pts: drag.pts.filter((_, k) => k % 3 === 2 || k === drag.pts.length - 1) }; const nx = [1, 2, 3].find(i => !st.asg[i]); if (nx) { st.sel = nx; st.popHide = false; } } drag = null; ui(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const poly = (pts, col, w, dash) => { for (let i = 1; i < pts.length; i++) { pline(c, X(pts[i - 1].x), Y(pts[i - 1].y) + 1, X(pts[i].x), Y(pts[i].y) + 1, PAL.k, dash ? 3 : 0, dash ? 2 : 0, w); pline(c, X(pts[i - 1].x), Y(pts[i - 1].y), X(pts[i].x), Y(pts[i].y), col, dash ? 3 : 0, dash ? 2 : 0, w); } const a = pts[pts.length - 2], b = pts[pts.length - 1]; if (a) { const an = Math.atan2(Y(b.y) - Y(a.y), X(b.x) - X(a.x)); for (const d of [-0.55, 0.55]) pline(c, X(b.x), Y(b.y), X(b.x) - Math.cos(an + d) * 5, Y(b.y) - Math.sin(an + d) * 5, col, 0, 0, 2); } };
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const F = free(), O = off();
    // the camera. A-C: the game's framing (yard width fills the screen, offense at the bottom of the free area). D: fit all eight players plus room downfield, and pan up while a route is dragged near the top
    const lo = Math.min(...O.map(q => q.y)) - 3.2, hi = Math.max(...def.map(q => q.y)) + (V === 'D' ? 9 : 0), fh = F.bot - F.top;
    const tz = V === 'D' ? Math.min(1, fh / ((hi - lo) * PPY)) : 1; if (V === 'D') { if (drag && drag.moved && drag.py < F.top + 26) st.pan = Math.min(26, st.pan + dt * 14); else if (!drag) st.pan = Math.max(0, st.pan - dt * 20); }
    const e = Math.min(1, dt * 7); cam.z += (tz - cam.z) * e; cam.bot += (F.bot - cam.bot) * e; cam.y0 += (lo + st.pan - cam.y0) * e;
    R(c, 0, 0, CW, CH, PAL.g3); for (let y = -10; y < 70; y += 5) R(c, X(0), Y(y + 5), X(26) - X(0), Y(y) - Y(y + 5), y >= 60 || y < 0 ? '#557f2e' : (y / 5) % 2 ? PAL.g1 : PAL.g2);
    for (const [x, y, col] of specks) R(c, X(x), Y(y), 2, 1, col);
    for (let y = 10; y < 60; y += 10) ptext(c, String(y), X(0) + 3, Y(y) - 3, 'rgba(255,246,216,.5)');
    pline(c, X(0), Y(40) + 1, X(26), Y(40) + 1, PAL.k, 0, 0, 1); pline(c, X(0), Y(40), X(26), Y(40), '#f8e020', 0, 0, 2); pline(c, X(0), Y(los), X(26), Y(los), PAL.blue, 4, 3);
    const draw = (q, pl, team, face, o = {}) => { const x = X(q.x), y = Y(q.y), z = cam.z; shadowOf(c, x + 2, y - 1, 13 * z); c.globalAlpha = o.dim ? 0.5 : 1; c.drawImage(spr(pl, team, face, o.qb ? 1 : 0), Math.round(x - 9 * z), Math.round(y - 27 * z), Math.round(18 * z), Math.round(30 * z)); c.globalAlpha = 1;
      if (o.sel) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const bx = x + sx * 11 * z, by = y - 12 * z + sy * 17 * z; R(c, sx < 0 ? bx : bx - 3, by, 4, 1, PAL.w); R(c, bx, sy < 0 ? by : by - 3, 1, 4, PAL.w); }
      if (o.tag) { R(c, x - 5, y - 37 * z, 11, 9, PAL.k); R(c, x - 4, y - 36 * z, 9, 7, PAL.glow); ptext(c, o.tag, x - 2, y - 36 * z, PAL.k); } if (o.need && Math.floor(now / 350) % 2) ptext(c, '?', x + 8, y - 34 * z, PAL.glow, 1, { outline: PAL.k }); };
    def.slice().sort((a, b) => b.y - a.y).forEach(q => draw(q, dR[def.indexOf(q)], dT, true, { sel: st.blockPick && Math.floor(now / 300) % 2 }));
    O.slice().sort((a, b) => b.y - a.y).forEach(q => { const i = O.indexOf(q), r = st.reads.indexOf(i); draw(q, oR[i], oT, false, { qb: i === 0, sel: st.step === 'routes' && st.sel === i, dim: st.step === 'routes' && i !== st.sel && !drag, tag: st.step === 'qb' && r >= 0 ? String(r + 1) : null, need: st.step === 'routes' && i > 0 && !st.asg[i] }); });
    if (st.step !== 'form') for (const i of [1, 2, 3]) { const pts = routePts(i), a = st.asg[i]; if (pts) poly(pts, st.sel === i && st.step === 'routes' ? PAL.glow : PAL.w, 2, !(st.sel === i)); else if (a && a.block) { const t = a.target != null ? def[a.target] : O[0]; poly([O[i], t], PAL.w, 1, a.target == null); } }
    if (drag && drag.moved && drag.pts.length) poly([O[drag.i]].concat(drag.pts), PAL.glow, 2);
    if (st.step === 'routes' && !st.asg[st.sel] && !drag) { const q = O[st.sel], k = Math.floor(now / 210) % 4; poly([{ x: q.x, y: q.y + 1.4 }, { x: q.x, y: q.y + 2.8 + k * 1.1 }], PAL.glow, 2); }      // drag from here
    if (st.flash && now - st.flash < 500) { c.globalAlpha = 0.5; R(c, 0, 0, CW, CH, PAL.glow); c.globalAlpha = 1; }
    R(c, 0, 0, CW, 22, '#1c120b'); R(c, 0, 22, CW, 1, '#000'); ptext(c, 'PIE 0', 4, 8, oT.color); ptext(c, '1ST & 20', CW / 2, 3, PAL.glow, 1, { align: 'center' }); ptext(c, 'ON 20  15:00', CW / 2, 12, PAL.w, 1, { align: 'center' }); ptext(c, '0 GRAVY', CW - 4, 8, dT.color, 1, { align: 'right' });
    if (V === 'B') { const o = $('opts'), q = st.step === 'qb' ? O[0] : st.step === 'routes' ? O[st.sel] : null, k = 2;      // the popover sits beside the player it belongs to
      if (q) { const w = o.offsetWidth, h = o.offsetHeight, px = X(q.x) * k, py = (Y(q.y) - 14) * k, left = px + 26 + w < SW - 4 ? px + 26 : px - 26 - w; o.style.left = Math.max(4, left) + 'px'; o.style.top = Math.max(50, Math.min(py - h / 2, F.bot * k - h - 6)) + 'px'; } else { o.style.left = '6px'; o.style.right = '6px'; o.style.top = (F.bot * 2 - o.offsetHeight - 8) + 'px'; } if (q) o.style.right = 'auto'; }
    requestAnimationFrame(frame);
  }
  ui(); requestAnimationFrame(frame);
})().catch(e => { document.title = 'Error: ' + e.message; });
