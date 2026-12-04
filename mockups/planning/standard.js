// One standard planning panel (no resize handle), row labels, tap-to-clear, and the sharp zoom-out. For approval only: nothing is saved or simulated.
// Formations and routes come from the game's own code (../../play/index.html, untouched), the art from ../turkey-bowl/kit.js.
'use strict';
(async () => {
  const Q = new URLSearchParams(location.search), SIZE = Q.get('s') || 'fit', SHARP = Q.get('sharp') !== '0', ZO = Q.get('zo') === '1', MV = (Q.get('m') || '').toUpperCase(), $ = id => document.getElementById(id);
  const txt = await (await fetch('../../play/index.html')).text(), src = /<script>([\s\S]*?)<\/script>/.exec(txt)[1], B = new Function(src.slice(0, src.indexOf("if (typeof document !== 'undefined') (function initUI")) + '\nreturn BB;')();
  const link = (o, l, on) => `<a href="?s=${o.s || SIZE}&sharp=${(o.sharp != null ? o.sharp : SHARP) ? 1 : 0}&zo=${(o.zo != null ? o.zo : ZO) ? 1 : 0}${(o.m != null ? o.m : MV) ? '&m=' + (o.m != null ? o.m : MV) + (o.live ? '&live=1' : '') : ''}"${on ? ' class="on"' : ''}>${l}</a>`;
  $('nav').innerHTML = '<a href="./">All</a>' + ['se', 'max', 'fit'].map(k => link({ s: k }, { se: 'SE', max: 'Max', fit: 'Mine' }[k], k === SIZE)).join('')
    + (MV ? ['A', 'B', 'C'].map(k => link({ m: k }, k, k === MV)).join('') : link({ sharp: false }, 'Blurry', !SHARP) + link({ sharp: true }, 'Sharp', SHARP) + link({ zo: !ZO }, 'Zoom out', ZO));      // ?m=A..C: the reads / live choice, three ways
  const stage = $('stage'), SW = SIZE === 'se' ? 320 : SIZE === 'max' ? 430 : Math.min(window.innerWidth, 430), SH = SIZE === 'se' ? 568 : SIZE === 'max' ? 932 : window.innerHeight - $('top').offsetHeight, NARROW = SW < 360;
  const fit = Math.min(1, window.innerWidth / SW, (window.innerHeight - $('top').offsetHeight) / SH); stage.style.cssText = `width:${SW}px;height:${SH}px;transform:scale(${fit});`;
  // pixel text as images, the way the game does it; a label wraps between words
  const IMG = new Map(), T1 = (s, col, sc) => { const k = s + col; let u = IMG.get(k); if (!u) { const c = mkCanvas(Math.max(1, s.length * 6 - 1), 7); ptext(c.getContext('2d'), s, 0, 0, col); u = c.toDataURL(); IMG.set(k, u); } return `<img class="px" alt="${s}" src="${u}" style="width:${(s.length * 6 - 1) * sc}px;height:${7 * sc}px;margin:1px ${sc * 2}px">`; };
  const T = (s, col = PAL.w, sc = 2) => norm(s).split(' ').map(w => T1(w, col, sc)).join('');
  const btn = (a, label, o = {}) => `<button data-a="${a}"${o.v != null ? ` data-v="${o.v}"` : ''} class="${o.on ? 'on' : ''} ${o.cls || ''}"${o.dis ? ' disabled' : ''}>${o.raw || ''}${T(label, o.on || /go/.test(o.cls || '') ? PAL.k : o.dis ? '#7a6a50' : PAL.w, o.sc || 2)}</button>`;
  const lrow = (label, inner, cls = '') => `<div class="lab">${T(label, PAL.dim, 1)}</div><div class="row ${cls}">${inner}</div>`;      // every row: the same small label above it
  const los = 20, forms = B.genForms(B.OFF_FORMS, los, B.rngMake(3)), def = B.placeForm(B.DEF_FORMS[2], los, false).pts, oR = B.teamPlayers('pie'), dR = B.teamPlayers('gravy'), oT = B.TEAMS.pie, dT = B.TEAMS.gravy;
  const ROUTES = ['go', 'slant', 'out', 'post', 'curl', 'flat'], SAVED = [['go', 'slant', 'out'], ['post', 'curl', 'flat'], ['slant', 'go', 'curl']], SMODE = ['reads', 'live', 'reads'];      // a saved play remembers how its QB throws
  const SHAPE = { drawn: [[3, 11], [6, 7], [4, 4], [10, 1]], go: [[7, 11], [7, 1]], slant: [[4, 11], [4, 7], [11, 1]], out: [[4, 11], [4, 4], [12, 4]], post: [[5, 11], [5, 5], [10, 1]], curl: [[5, 11], [5, 2], [9, 2], [9, 6]], flat: [[4, 11], [4, 8], [12, 8]], block: [[7, 11], [7, 4], [3, 4], [11, 4]] };
  const icon = (n, col) => { const c = mkCanvas(15, 13), x = c.getContext('2d'), p = SHAPE[n]; for (let i = 1; i < p.length; i++) pline(x, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], col, n === 'drawn' ? 2 : 0, n === 'drawn' ? 1 : 0, 1); return `<img class="px ic" src="${c.toDataURL()}" style="width:30px;height:26px">`; };
  const UNDO = '..#....../.##....../#######../.##....#./..#.....#/........#/.......#./..#####..'.split('/'), undoIcon = col => { const c = mkCanvas(9, 8), x = c.getContext('2d'); UNDO.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') R(x, i, j, 1, 1, col); })); return `<img class="px" src="${c.toDataURL()}" style="width:18px;height:16px">`; };
  const st = { step: 'form', fi: 0, sel: 1, asg: {}, pt: 'pass', reads: [], ballTo: 0, keep: null, after: 'yards', saved: -1, pv: false, blockPick: false, pan: 0, undo: [], mode: 'reads' };
  if (MV) { SAVED[0].forEach((r, k) => { st.asg[k + 1] = { name: r }; }); st.step = 'qb'; st.saved = 0; if (Q.get('live') === '1') st.mode = 'live'; }      // the choice mockups open on the QB step
  const snap = () => { st.undo.push(JSON.stringify([st.asg, st.reads, st.saved, st.pt, st.ballTo, st.keep, st.mode])); if (st.undo.length > 30) st.undo.shift(); };
  const off = () => forms[st.fi].pts, routePts = i => { const a = st.asg[i], p = off()[i]; if (!a || a.block) return null; return [p].concat(a.pts || B.presetRoute(a.name, p, los, !!a.flip).pts); };
  const job = i => { const a = st.asg[i]; return !a ? '?' : a.block ? (a.target != null ? 'BLOCK' : 'PROTECT') : a.pts ? 'DRAWN' : a.name.toUpperCase(); };
  const runner = i => st.asg[i] && !st.asg[i].block;
  const KEEP = ['dive', 'sweepL', 'sweepR'], qbRun = () => st.keep == null ? null : [off()[0]].concat(st.keep.pts || B.presetRoute(KEEP[st.keep], off()[0], los, false).pts);
  const farCarrier = () => { const q = off()[0], pts = routePts(st.ballTo) || []; return !pts.some(p => Math.hypot(p.x - q.x, p.y - q.y) < 3); };      // stand-in for the game's handoff check
  // what the one big button says: the next step, and "Lock in" only when the play is ready (as in the game now)
  const next = () => { const open = [1, 2, 3].filter(i => !st.asg[i]);
    if (st.step === 'form') return { label: 'Lock formation', go: () => { st.step = 'routes'; } };
    if (st.step === 'routes') { const nx = open.find(i => i !== st.sel); return nx ? { label: 'Next player', go: () => { st.sel = nx; } } : open.length ? { label: 'Next player', dis: true } : { label: 'QB', go: () => { st.step = 'qb'; } }; }
    if (open.length) return { label: 'Next player', go: () => { st.step = 'routes'; st.sel = open[0]; } };
    if (st.pt === 'pass' && st.mode !== 'live' && !st.reads.length) return { label: 'Pick 1st read', need: true };
    if (st.pt === 'handoff' && !runner(st.ballTo)) return { label: 'Pick ball carrier', need: true };
    if (st.pt === 'handoff' && farCarrier()) return { label: 'Fix the handoff', need: true, warn: `Too far for a handoff! Move ${oR[st.ballTo].num}'s route closer to the QB.` };
    if (st.pt === 'keep' && st.keep == null) return { label: 'Draw QB run', need: true };
    return { label: 'Lock in', lock: true }; };
  const thumb = f => { const c = mkCanvas(56, 24), x = c.getContext('2d'); R(x, 0, 0, 56, 24, PAL.g2); R(x, 0, 0, 56, 12, PAL.g1); pline(x, 0, 5, 55, 5, PAL.blue, 3, 2); for (const p of f.pts) { const px = Math.round(p.x / 26 * 50) + 1, py = Math.round(6 + (los - p.y) * 3.4); R(x, px - 1, py - 1, 5, 5, PAL.k); R(x, px, py, 3, 3, oT.color); } return c.toDataURL(); };
  // the pass row. Reads: the 1 > 2 > 3 > Run slots. Live: who can be tapped during the play, and the QB's Run
  const AFT = () => `<button data-a="after" class="aft">${T(st.after === 'yards' ? 'Go for yards' : 'Stop the clock', PAL.w, 1)}</button>`;
  const slots = sm => [0, 1, 2].map(k => `<span class="slot ${sm ? 'sm' : ''} ${st.reads[k] ? 'set' : ''}">${T(st.reads[k] ? String(oR[st.reads[k]].num) : String(k + 1), st.reads[k] ? PAL.k : PAL.dim, sm ? 1 : 2)}</span>${T('>', PAL.dim, sm ? 1 : 2)}`).join('') + `<span class="slot run ${sm ? 'sm' : ''}">${T('RUN', PAL.glow, 1)}</span>`;
  const liveRow = sm => [1, 2, 3].filter(runner).map(i => `<span class="slot live ${sm ? 'sm' : ''}">${T(String(oR[i].num), PAL.glow, sm ? 1 : 2)}</span>`).join('') + `<span class="slot live run ${sm ? 'sm' : ''}">${T('RUN', PAL.glow, 1)}</span>`;
  const modeBtn = (m, l, cls) => `<button data-a="mode" data-v="${m}" class="${cls} ${st.mode === m ? 'on' : ''}">${T(l, st.mode === m ? PAL.k : PAL.w, 1)}</button>`;
  function passRow() { const live = st.mode === 'live';
    if (!MV) return lrow('Reads', slots() + AFT(), 'reads');
    if (MV === 'A') return lrow('Throw', `<div class="tabs">${modeBtn('reads', 'Reads', 'tab')}${modeBtn('live', 'Live', 'tab')}</div>${live ? liveRow(NARROW) : slots(NARROW)}${AFT()}`, 'reads');      // A: Reads over Live at the head of the row, the slots and the clock choice beside them
    if (MV === 'B') return lrow(live ? 'Live' : 'Reads', `<button data-a="mode" data-v="${live ? 'reads' : 'live'}" class="flip">${T(live ? 'Live' : 'Reads', PAL.w, 1)}${T('<>', PAL.dim, 1)}</button>` + (live ? liveRow(NARROW) : slots(NARROW)) + AFT(), 'reads');      // B: one button at the head of the row flips it
    return lrow(live ? 'Live' : 'Reads', (live ? liveRow() : slots()) + AFT(), 'reads'); }      // C: the choice was made in the Play row
  function ui() {
    const a = st.asg[st.sel], n = next(), pill = (k, l) => `<button data-a="step" data-v="${k}" class="pill ${st.step === k ? 'on' : ''}">${T(l, st.step === k ? PAL.k : PAL.w)}</button>`;
    let rows;
    if (st.step === 'form') rows = lrow('Formation', forms.map((f, i) => `<button data-a="form" data-v="${i}" class="card ${i === st.fi ? 'on' : ''}"><img class="th" src="${thumb(f)}">${T(f.name, i === st.fi ? PAL.k : PAL.w, NARROW ? 1 : 2)}</button>`).join(''));
    else if (st.step === 'routes') rows = lrow('Players', [1, 2, 3].map(i => `<button data-a="sel" data-v="${i}" class="chip ${st.sel === i ? 'on' : ''} ${st.asg[i] ? '' : 'need'}">${T(String(oR[i].num), st.sel === i ? PAL.k : PAL.w)}${T(job(i), st.sel === i ? PAL.k : st.asg[i] ? PAL.dim : PAL.glow, 1)}</button>`).join(''))
      + lrow('Routes', ['drawn'].concat(ROUTES, 'block').map(r => { const on = !!a && (r === 'drawn' ? !!a.pts : r === 'block' ? !!a.block : a.name === r); return `<button data-a="route" data-v="${r}" class="rt ${on ? 'on' : ''}">${icon(r, on ? PAL.k : PAL.w)}${T(r, on ? PAL.k : PAL.w, 1)}</button>`; }).join(''), 'routes')
      + lrow('Prev routes', SAVED.map((_, k) => `<button data-a="saved" data-v="${k}" class="sv ${st.saved === k ? 'on' : ''}">${T('ABC'[k], st.saved === k ? PAL.k : PAL.w)}${MV && SMODE[k] === 'live' ? T('Live', st.saved === k ? PAL.k : PAL.glow, 1) : ''}</button>`).join(''), 'saved');
    else rows = (MV === 'C' ? lrow('Play', [['pass', 'reads', 'Pass'], ['pass', 'live', 'Live'], ['handoff', '', 'Handoff'], ['keep', '', 'Keep']].map(([k, m, l]) => { const on = st.pt === k && (!m || st.mode === m); return `<button data-a="pt" data-v="${k}" data-m="${m}" class="${on ? 'on' : ''}">${T(l, on ? PAL.k : PAL.w, NARROW ? 1 : 2)}</button>`; }).join(''))
        : lrow('Play', ['pass', 'handoff', 'keep'].map(k => btn('pt', k, { v: k, on: st.pt === k })).join('')))
      + (st.pt === 'pass' ? passRow()
        : st.pt === 'handoff' ? lrow('Ball to', [1, 2, 3].map(i => btn('ballTo', String(oR[i].num), { v: i, on: st.ballTo === i, dis: !runner(i) })).join('') + `<button data-a="after" class="aft">${T(st.after === 'yards' ? 'Go for yards' : 'Stop the clock', PAL.w, 1)}</button>`)
        : lrow('QB run', btn('keepDrawn', 'Drawn', { on: !!(st.keep && st.keep.pts), sc: 1 }) + ['Dive', '<Sweep', 'Sweep>'].map((l, i) => btn('keep', l, { v: i, on: st.keep === i, sc: 1 })).join('') + `<button data-a="after" class="aft">${T(st.after === 'yards' ? 'Go for yards' : 'Stop the clock', PAL.w, 1)}</button>`));
    $('warn').innerHTML = st.warn ? T(st.warn.t, PAL.w) : ''; $('warn').style.display = st.warn ? 'block' : 'none'; $('warn').style.bottom = $('bar').offsetHeight + 6 + 'px';
    $('bar').innerHTML = (st.pv && st.step !== 'form' ? `<div class="row timing">${T('0.0S', PAL.dim, 1)}<input type="range" min="0" max="4" step="0.1" value="0">${T('4.0S', PAL.dim, 1)}</div>` : '')
      + `<div class="row steps">${pill('form', NARROW ? 'Form' : 'Formation')}<span class="chev">${T('>', PAL.dim)}</span>${pill('routes', 'Routes')}<span class="chev">${T('>', PAL.dim)}</span>${pill('qb', 'QB')}</div>` + rows
      + `<div class="row act">${st.step === 'form' ? '' : `<button data-a="undo" class="sq"${st.undo.length ? '' : ' disabled'}>${undoIcon(st.undo.length ? PAL.w : '#7a6a50')}</button><button data-a="clear" class="sq">${T('Clear', PAL.w, 1)}</button>${btn('pv', 'Preview', { on: st.pv, cls: 'pvb' })}`}`
      + `<button data-a="next" class="nx ${n.need ? 'need' : 'go'} ${n.lock ? 'pulse' : ''}"${n.dis ? ' disabled' : ''}>${T(n.label, n.need ? PAL.glow : PAL.k)}</button></div>`;
  }
  stage.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
    if (a === 'undo') { const s = st.undo.pop(); if (s) [st.asg, st.reads, st.saved, st.pt, st.ballTo, st.keep, st.mode] = JSON.parse(s); return ui(); }
    if (a !== 'step' && a !== 'sel' && a !== 'pv' && a !== 'next') snap();
    if (a === 'step') { st.step = v; st.blockPick = false; }
    if (a === 'form') { st.fi = +v; st.asg = {}; st.reads = []; st.saved = -1; }
    if (a === 'sel') { st.sel = +v; st.blockPick = false; }
    if (a === 'route') { const c = st.asg[st.sel], on = !!c && (v === 'drawn' ? !!c.pts : v === 'block' ? !!c.block : c.name === v); st.blockPick = false; st.saved = -1;
      if (on && c.name && !c.flip) c.flip = true;      // tap the selected route again: flipped, as in the game now
      else if (on) delete st.asg[st.sel];      // and once more: cleared
      else if (v === 'block') { st.asg[st.sel] = { block: true, target: null }; st.blockPick = true; } else if (v === 'drawn') { delete st.asg[st.sel]; st.hint = performance.now(); } else st.asg[st.sel] = { name: v };
      st.reads = st.reads.filter(runner); }
    if (a === 'mode') st.mode = v; if (a === 'pt' && b.dataset.m) st.mode = b.dataset.m; if (a === 'saved' && MV && st.saved !== +v) st.mode = SMODE[+v];
    if (a === 'saved') { if (st.saved === +v) { st.saved = -1; st.asg = {}; st.reads = []; st.sel = 1; }      // tap the selected one again: cleared
      else { st.saved = +v; st.asg = {}; SAVED[+v].forEach((r, k) => { st.asg[k + 1] = { name: r }; }); st.reads = []; } }
    if (a === 'clear') { st.asg = {}; st.reads = []; st.saved = -1; st.sel = 1; st.ballTo = 0; }
    if (a === 'pt') st.pt = v; if (a === 'after') st.after = st.after === 'yards' ? 'clock' : 'yards'; if (a === 'ballTo') st.ballTo = +v; if (a === 'keep') st.keep = st.keep === +v ? null : +v; if (a === 'keepDrawn') { st.keep = null; st.hint = performance.now(); } if (a === 'pv') st.pv = !st.pv;
    if (a === 'next') { const n = next(); st.blockPick = false; if (n.go) n.go(); else if (n.lock) st.flash = performance.now(); else if (n.need) st.needAt = performance.now(); st.warn = n.warn ? { t: n.warn, at: performance.now() } : null; } else st.warn = null;
    ui(); });
  // ---------- field ----------
  // The game draws the yard at half the screen's CSS size and lets the browser double it. Zoomed out, it draws full-size off screen and shrinks that into the half-size canvas with smoothing: that is the blur.
  // Sharp: the screen canvas is device resolution, the shrink is nearest-neighbour, and the zoom snaps so one art pixel is a whole number of device pixels.
  const cv = $('cv'), mc = cv.getContext('2d'), CW = Math.round(SW / 2), CH = Math.round(SH / 2), M = SHARP ? Math.max(2, Math.round(2 * (window.devicePixelRatio || 1) * fit)) : 1, ZMIN = 0.62;
  cv.width = CW * M; cv.height = CH * M; const wc = mkCanvas(Math.ceil(CW / 0.5), Math.ceil(CH / 0.5)), c = wc.getContext('2d'); c.imageSmoothingEnabled = false;
  const snapZ = z => { if (!SHARP || z >= 1) return Math.min(1, z); let n = Math.floor(z * M + 1e-6); while (n / M < ZMIN) n++; return Math.min(1, n / M); };
  const cam = { y0: los - 8, z: 1, bot: CH }, PPY = CW / 30, X = x => Math.round(CW / 2 / cam.z + (x - 13) * PPY), Y = y => Math.round(cam.bot / cam.z - (y - cam.y0) * PPY), FX = px => 13 + (px - CW / 2) / (PPY * cam.z), FY = py => cam.y0 + (cam.bot - py) / (PPY * cam.z);
  const SPR = new Map(), spr = (pl, team, face, qb) => { const k = pl.id + face + qb; let im = SPR.get(k); if (!im) { const g = playerGrid(pl, team, face, false, 0, false); if (qb) { gr(g, 5, 1, 6, 3, PAL.w); gr(g, 5, 3, 6, 1, PAL.glow); gr(g, 7, 0, 2, 1, PAL.glow); } im = mkCanvas(18, 30); stamp(im.getContext('2d'), g, 1, 1, PAL.k); SPR.set(k, im); } return im; };
  const rnd = rngOf(4), specks = Array.from({ length: 500 }, () => [rnd() * 26, rnd() * 70 - 6, LEAF[Math.floor(rnd() * LEAF.length)]]);
  const free = () => { const r = stage.getBoundingClientRect(), b = $('bar').getBoundingClientRect(); return { top: 22, bot: (b.top - r.top) / fit / 2 }; };
  let drag = null, last = performance.now();
  const P = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * CW, (e.clientY - r.top) / r.height * CH]; };
  const nearest = (pts, px, py, rad) => { let b = -1, bd = rad; pts.forEach((q, i) => { const d = Math.hypot(px - X(q.x) * cam.z, py - (Y(q.y) - 11) * cam.z); if (d < bd) { bd = d; b = i; } }); return b; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const [px, py] = P(e), i = nearest(off(), px, py, 20), d = nearest(def, px, py, 20);
    if (st.step === 'form') return;
    if (st.blockPick && d >= 0) { snap(); st.asg[st.sel] = { block: true, target: d }; st.blockPick = false; return ui(); }
    if (st.step === 'qb' && st.pt === 'keep' && i === 0) { drag = { i: 0, pts: [], moved: false, x: px, y: py }; return; }
    if (st.step === 'qb') { if (st.pt === 'pass' && st.mode === 'live') return; if (i > 0 && runner(i)) { snap(); if (st.pt === 'pass') { const k = st.reads.indexOf(i); if (k >= 0) st.reads.splice(k, 1); else if (st.reads.length < 3) st.reads.push(i); } else if (st.pt === 'handoff') st.ballTo = i; ui(); } return; }
    if (i > 0) { st.sel = i; st.blockPick = false; drag = { i, pts: [], moved: false, x: px, y: py }; ui(); } });
  cv.addEventListener('pointermove', e => { if (!drag) return; const [px, py] = P(e); drag.px = px; drag.py = py; if (!drag.moved && Math.hypot(px - drag.x, py - drag.y) > 5) drag.moved = true;
    if (drag.moved) { const q = { x: Math.max(0.8, Math.min(25.2, FX(px))), y: FY(py) }, l = drag.pts[drag.pts.length - 1] || off()[drag.i]; if (Math.hypot(q.x - l.x, q.y - l.y) > 0.6) drag.pts.push(q); } });
  const up = () => { if (drag && drag.moved && drag.pts.length && drag.i === 0) { snap(); st.keep = { pts: drag.pts.filter((_, k) => k % 3 === 2 || k === drag.pts.length - 1) }; }
    else if (drag && drag.moved && drag.pts.length) { snap(); st.saved = -1; st.asg[drag.i] = { pts: drag.pts.filter((_, k) => k % 3 === 2 || k === drag.pts.length - 1) }; } drag = null; ui(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const poly = (pts, col, w, dash) => { for (let i = 1; i < pts.length; i++) { pline(c, X(pts[i - 1].x), Y(pts[i - 1].y) + 1, X(pts[i].x), Y(pts[i].y) + 1, PAL.k, dash ? 3 : 0, dash ? 2 : 0, w); pline(c, X(pts[i - 1].x), Y(pts[i - 1].y), X(pts[i].x), Y(pts[i].y), col, dash ? 3 : 0, dash ? 2 : 0, w); } const a = pts[pts.length - 2], b = pts[pts.length - 1]; if (a) { const an = Math.atan2(Y(b.y) - Y(a.y), X(b.x) - X(a.x)); for (const d of [-0.55, 0.55]) pline(c, X(b.x), Y(b.y), X(b.x) - Math.cos(an + d) * 5, Y(b.y) - Math.sin(an + d) * 5, col, 0, 0, 2); } };
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const F = free(), O = off();
    // the game's smart camera: everyone in view plus room downfield, never smaller than ZMIN, and it pans up while a route is dragged near the top
    const lo = Math.min(...O.map(q => q.y)) - 3.2, hi = Math.max(...def.map(q => q.y)) + 9, fh = F.bot - F.top;
    let tz = Math.max(ZMIN, Math.min(1, fh / ((hi - lo) * PPY))); if (ZO) tz = Math.min(tz, 2 / 3); tz = snapZ(tz); st.tz = tz;
    if (drag && drag.moved && drag.py < F.top + 26) st.pan = Math.min(26, st.pan + dt * 14); else if (!drag) st.pan = Math.max(0, st.pan - dt * 20);
    const e = Math.min(1, dt * 7); cam.z += (tz - cam.z) * e; if (Math.abs(tz - cam.z) < 0.004) cam.z = tz; cam.bot += (F.bot - cam.bot) * e; cam.y0 += (lo + st.pan - cam.y0) * e;
    const sw = Math.ceil(CW / cam.z), sh = Math.ceil(CH / cam.z);
    R(c, 0, 0, sw, sh, PAL.g3); for (let y = -10; y < 70; y += 5) R(c, X(0), Y(y + 5), X(26) - X(0), Y(y) - Y(y + 5), y >= 60 || y < 0 ? '#557f2e' : (y / 5) % 2 ? PAL.g1 : PAL.g2);
    for (const [x, y, col] of specks) R(c, X(x), Y(y), 2, 1, col);
    for (let y = 10; y < 60; y += 10) ptext(c, String(y), X(0) + 3, Y(y) - 3, 'rgba(255,246,216,.5)');
    pline(c, X(0), Y(40) + 1, X(26), Y(40) + 1, PAL.k, 0, 0, 1); pline(c, X(0), Y(40), X(26), Y(40), '#f8e020', 0, 0, 2); pline(c, X(0), Y(los), X(26), Y(los), PAL.blue, 4, 3);
    const ringAt = (x, y, r, col) => { for (let k = 0; k < 44; k++) { if (k % 4 === Math.floor(now / 160) % 4) continue; const an = k / 44 * Math.PI * 2; R(c, x + Math.cos(an) * r - 1, y + Math.sin(an) * r * 0.9 - 1, 3, 3, PAL.k); } for (let k = 0; k < 44; k++) { if (k % 4 === Math.floor(now / 160) % 4) continue; const an = k / 44 * Math.PI * 2; R(c, x + Math.cos(an) * r, y + Math.sin(an) * r * 0.9, 1, 1, col); } };
    const draw = (q, pl, team, face, o = {}) => { const x = X(q.x), y = Y(q.y); if (o.ring) { ringAt(x, y - 12, 17, PAL.glow); if (o.ring === 'RUN') ptext(c, 'RUN', x, y + 8, PAL.glow, 1, { align: 'center', outline: PAL.k }); } shadowOf(c, x + 2, y - 1, 13); c.globalAlpha = o.dim ? 0.5 : 1; c.drawImage(spr(pl, team, face, o.qb ? 1 : 0), x - 9, y - 27); c.globalAlpha = 1;
      if (o.sel) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const bx = x + sx * 11, by = y - 12 + sy * 17; R(c, sx < 0 ? bx : bx - 3, by, 4, 1, PAL.w); R(c, bx, sy < 0 ? by : by - 3, 1, 4, PAL.w); }
      if (o.tag) { R(c, x - 5, y - 37, 11, 9, PAL.k); R(c, x - 4, y - 36, 9, 7, PAL.glow); ptext(c, o.tag, x - 2, y - 36, PAL.k); } if (o.need && Math.floor(now / 350) % 2) ptext(c, '?', x + 8, y - 34, PAL.glow, 1, { outline: PAL.k }); };
    def.slice().sort((a, b) => b.y - a.y).forEach(q => draw(q, dR[def.indexOf(q)], dT, true, { sel: st.blockPick && Math.floor(now / 300) % 2 }));
    const needQB = st.needAt && now - st.needAt < 1500 && Math.floor(now / 200) % 2;
    O.slice().sort((a, b) => b.y - a.y).forEach(q => { const i = O.indexOf(q), r = st.reads.indexOf(i); draw(q, oR[i], oT, false, { qb: i === 0, sel: (st.step === 'routes' && st.sel === i) || (needQB && i > 0 && runner(i)), dim: st.step === 'routes' && i !== st.sel && !drag, ring: st.step === 'qb' && st.pt === 'pass' && st.mode === 'live' && (i === 0 || runner(i)) ? (i === 0 ? 'RUN' : 1) : 0, tag: st.step === 'qb' && st.pt === 'pass' && st.mode !== 'live' && r >= 0 ? String(r + 1) : st.step === 'qb' && st.pt === 'handoff' && st.ballTo === i ? '*' : null, need: st.step === 'routes' && i > 0 && !st.asg[i] }); });
    if (st.step !== 'form') for (const i of [1, 2, 3]) { const pts = routePts(i), a = st.asg[i]; if (pts) poly(pts, st.sel === i && st.step === 'routes' ? PAL.glow : PAL.w, 2, !(st.sel === i)); else if (a && a.block) { const t = a.target != null ? def[a.target] : O[0]; poly([O[i], t], PAL.w, 1, a.target == null); } }
    if (st.step === 'qb' && st.pt === 'keep') { const r = qbRun(); if (r) poly(r, PAL.glow, 2); else if (!drag) { const q = O[0], k = Math.floor(now / 210) % 4; poly([{ x: q.x, y: q.y + 1.4 }, { x: q.x, y: q.y + 2.8 + k * 1.1 }], PAL.glow, 2); } }
    if (drag && drag.moved && drag.pts.length) poly([O[drag.i]].concat(drag.pts), PAL.glow, 2);
    if (st.step === 'routes' && !st.asg[st.sel] && !drag) { const q = O[st.sel], k = Math.floor(now / 210) % 4; poly([{ x: q.x, y: q.y + 1.4 }, { x: q.x, y: q.y + 2.8 + k * 1.1 }], PAL.glow, 2); }      // drag from here
    if (st.flash && now - st.flash < 500) { c.globalAlpha = 0.5; R(c, 0, 0, sw, sh, PAL.glow); c.globalAlpha = 1; }
    // onto the screen
    mc.setTransform(1, 0, 0, 1, 0, 0); mc.imageSmoothingEnabled = !SHARP && cam.z < 1; mc.drawImage(wc, 0, 0, CW / cam.z, CH / cam.z, 0, 0, CW * M, CH * M); mc.imageSmoothingEnabled = false;
    mc.setTransform(M, 0, 0, M, 0, 0); R(mc, 0, 0, CW, 22, '#1c120b'); R(mc, 0, 22, CW, 1, '#000'); ptext(mc, 'PIE 0', 4, 8, oT.color); ptext(mc, '1ST & 20', CW / 2, 3, PAL.glow, 1, { align: 'center' }); ptext(mc, NARROW ? 'ON 20' : 'ON 20  15:00', CW / 2, 12, PAL.w, 1, { align: 'center' }); ptext(mc, '0 GRAVY', CW - 4, 8, dT.color, 1, { align: 'right' });
    ptext(mc, `${SHARP ? 'SHARP' : 'BLURRY'} ${Math.round(cam.z * 100)}%`, 3, 26, PAL.w, 1, { outline: PAL.k });
    requestAnimationFrame(frame);
  }
  new ResizeObserver(() => { $('warn').style.bottom = $('bar').offsetHeight + 6 + 'px'; }).observe($('bar'));
  window.MOCK = { st, cam, free, CH, ui };
  ui(); requestAnimationFrame(frame);
})().catch(e => { document.title = 'Error: ' + e.message; console.error(e); });
