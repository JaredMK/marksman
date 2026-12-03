// Turkey Bowl mockups: static pictures of screen ideas, drawn with the game's own art (kit.js). Nothing here is wired up.
// Each page names a screen in <body data-screen>; every option for it is drawn on its own 195-pixel-wide canvas, as on a phone.
'use strict';
const W = 195, K = PAL.k, GOLD = PAL.glow, CREAM = PAL.cream, INK = '#2a1810';
const ME = { name: 'SMITHS', sq: 4, ids: ['becca', 'danny', 'priya', 'stan'] }, OPP = { name: 'COUSINS', sq: 1, ids: ['kowalski', 'mo', 'mia', 'butch'] };
const TEAMS8 = [['SMITHS', 4], ['COUSINS', 1], ['IN-LAWS', 6], ['CARPOOL', 0], ["PEG'S CREW", 5], ['NEIGHBORS', 3], ['KIDS TABLE', 2], ['LEFTOVERS', 7]];
const POOL = ['danny', 'linda', 'joe', 'stan', 'mia', 'dot', 'alex', 'zoe'], NEXT = ['tasha', 'ray', 'carol'];
const AREAS = [['ARM', 4], ['SPD', 5], ['CAT', 3], ['STR', 2], ['COV', 3], ['TKL', 1]];

/* ---------- sprites and small parts ---------- */
const SPRC = new Map();
function spr(id, sq, o = {}) {
  const key = [id, sq, o.face === false ? 0 : 1, o.pose || 0, o.qb || ''].join(); let cv = SPRC.get(key); if (cv) return cv;
  const p = PLAYER[id], S = sq != null ? SQUADS[sq] : { beanie: '#8a7a5c', brim: '#cfc09a' }, look = sq != null ? shirt(p.look, sq) : p.look;
  const g = playerGrid(Object.assign({}, p, { look }), S, o.face !== false, false, o.pose || 0, false);
  if (o.qb === 'hat') { gr(g, 5, 1, 6, 3, '#fff6d8'); gr(g, 5, 3, 6, 1, GOLD); gr(g, 7, 0, 2, 1, GOLD); }                                  // a white hat with a gold band
  if (o.qb === 'trim') { gr(g, 3, 8, 10, 1, GOLD); gr(g, 3, 16, 10, 2, GOLD); gr(g, 1, 11, 2, 2, GOLD); gr(g, 13, 11, 2, 2, GOLD); }      // gold collar, hem and armbands
  cv = mkCanvas(18, 30); stamp(cv.getContext('2d'), g, 1, 1, K); SPRC.set(key, cv); return cv;
}
function put(c, id, sq, x, feet, o = {}) { const s = o.s || 1; if (o.shadow !== false) shadowOf(c, x + 2 * s, feet - 6 * s, 12 * s); c.globalAlpha = o.alpha || 1; c.drawImage(spr(id, sq, o), 0, 0, 18, 30, Math.round(x - 9 * s), Math.round(feet - 30 * s), 18 * s, 30 * s); c.globalAlpha = 1; }
const text = (c, s, x, y, col, sc = 1, al) => ptext(c, s, Math.round(x), Math.round(y), col, sc, al ? { align: al } : {});
const outl = (c, s, x, y, col, sc = 1, al) => ptext(c, s, Math.round(x), Math.round(y), col, sc, { align: al, outline: K });
function button(c, x, y, w, h, label, kind) { R(c, x + 2, y + 2, w, h, '#000'); R(c, x, y, w, h, kind === 'go' ? GOLD : kind === 'on' ? PAL.w : PAL.dim); R(c, x + 1, y + 1, w - 2, h - 2, kind === 'go' ? GOLD : kind === 'on' ? PAL.w : '#2e1e12'); text(c, label, x + w / 2, y + ((h - 7) >> 1), kind ? K : PAL.w, 1, 'center'); }
const bar = (c, H, label, menu = true) => { R(c, 0, H - 30, W, 30, '#1c120b'); R(c, 0, H - 30, W, 1, '#000'); if (menu) button(c, 4, H - 25, 38, 20, 'MENU'); button(c, menu ? 46 : 4, H - 25, menu ? 143 : 185, 20, label, 'go'); };
const topBar = (c, s, col) => { R(c, 0, 0, W, 15, '#1c120b'); R(c, 0, 15, W, 1, '#000'); if (s) text(c, s, W / 2, 4, col || GOLD, 1, 'center'); };
const hat = (c, x, y, sq, on) => { const S = SQUADS[sq]; if (on) R(c, x - 2, y - 3, 14, 13, GOLD); R(c, x - 1, y - 1, 12, 10, K); R(c, x, y + 1, 10, 5, S.beanie); R(c, x, y + 6, 10, 2, S.brim); R(c, x + 4, y - 1, 2, 2, PAL.w); };
const pips = (c, x, y, v, on = PAL.w, off = '#3a2a18', pw = 4, ph = 6) => { for (let n = 0; n < 5; n++) R(c, x + n * (pw + 1), y, pw, ph, n < v ? on : off); };
const brackets = (c, X, Y, col = GOLD, g = 0) => { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = X + sx * (11 + g), y = Y + sy * (17 + g); R(c, x - (sx > 0 ? 3 : 0), y, 4, 1, col); R(c, x, y - (sy > 0 ? 3 : 0), 1, 4, col); } };
function dots(c, x0, y0, x1, y1, col, lift = 0) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4); for (let i = 0; i <= n; i++) { const t = i / n; R(c, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * lift, 2, 2, i % 2 ? col : K); } }
const finger = (c, x, y) => { circ(c, x, y, 6, K); circ(c, x, y, 5, PAL.w); circ(c, x, y, 2, GOLD); };
/* ---------- places ---------- */
function room(c, y0, wall, h) {      // Grandma's living room: wallpaper, wainscot, shag carpet
  R(c, 0, y0, W, wall, '#e8d4a8'); for (let x = 3; x < W; x += 8) R(c, x, y0, 2, wall, '#dfc898'); for (let y = 6; y < wall - 6; y += 12) for (let x = (y / 12 % 2) * 4; x < W; x += 8) R(c, x + 1, y0 + y, 2, 2, '#c0485a');
  R(c, 0, y0 + wall - 8, W, 8, '#8a5a34'); R(c, 0, y0 + wall - 8, W, 2, '#a87848');
  const r = rngOf(7); R(c, 0, y0 + wall, W, h - wall, '#8a6a3a'); for (let i = 0; i < W * (h - wall) / 14; i++) R(c, r() * W, y0 + wall + r() * (h - wall), 1, 2, '#7a5a2c');
}
const rug = (c, cx, cy, rx, ry = 9) => { ell(c, cx, cy, rx, ry, '#8a2a2e'); ell(c, cx, cy, rx - 6, ry - 3, CREAM); ell(c, cx, cy, rx - 12, ry - 5, '#2f6e4a'); };
const win = (c, x, y) => { R(c, x + 4, y + 2, 34, 26, K); R(c, x + 5, y + 3, 32, 24, '#9fc8e8'); R(c, x + 20, y + 3, 2, 24, K); R(c, x + 5, y + 14, 32, 2, K); R(c, x, y, 8, 32, '#b0263a'); R(c, x + 34, y, 8, 32, '#b0263a'); R(c, x, y - 1, 42, 3, PAL.wood2); };
function door(c, x, y, ids) { R(c, x - 3, y - 3, 32, 51, K); R(c, x - 2, y - 2, 30, 50, PAL.wood2); R(c, x, y, 26, 48, '#3a2414'); R(c, x, y, 26, 30, '#4e3420'); c.save(); c.beginPath(); c.rect(x, y, 26, 48); c.clip(); ids.forEach((id, i) => c.drawImage(spr(id, null), x - 3 + i * 9, y + 19 + (i % 2) * 3)); c.restore(); }
const banner = (c, x, y, s) => { const w = tw(s) + 6; R(c, x - w / 2 - 1, y - 1, w + 2, 13, K); R(c, x - w / 2, y, w, 11, CREAM); text(c, s, x, y + 2, K, 1, 'center'); R(c, x - w / 2 + 5, y - 5, 1, 4, K); R(c, x + w / 2 - 6, y - 5, 1, 4, K); };
function grass(c, y0, h, seed = 3) { const r = rngOf(seed); for (let y = 0; y < h; y += 30) R(c, 0, y0 + y, W, Math.min(30, h - y), (y / 30) % 2 ? PAL.g1 : PAL.g2); for (let i = 0; i < W * h / 200; i++) R(c, r() * W, y0 + r() * h, 1, 2, PAL.g3); leaves(c, r, 0, y0, W, h, W * h / 320, LEAF); }
const fence = (c, y) => { R(c, 0, y + 6, W, 2, PAL.wood2); for (let x = 0; x < W; x += 7) { R(c, x, y, 6, 12, K); R(c, x + 1, y, 4, 11, CREAM); } };
const line = (c, y, col = GOLD) => pline(c, 0, y, W, y, col, 5, 3);
const paper = (c, x, y, w, h, col = '#fff6d8') => { R(c, x + 2, y + 2, w, h, 'rgba(0,0,0,.3)'); R(c, x, y, w, h, col); };
/* ---------- a player's card: picture, name, six stats (dark ink on cream) ---------- */
function pcard(c, x, y, w, id, sq) {
  const p = PLAYER[id], h = 66; R(c, x + 2, y + 2, w, h, '#000'); R(c, x, y, w, h, K); R(c, x + 1, y + 1, w - 2, h - 2, CREAM); R(c, x + 3, y + 3, 40, h - 6, '#dfc898');
  put(c, id, sq, x + 23, y + 63, { s: 2, shadow: false }); text(c, p.name, x + 48, y + 5, INK);
  STATS.forEach((k, i) => { const X = x + 48 + Math.floor(i / 3) * 70, Y = y + 20 + (i % 3) * 14; text(c, STAB[k], X, Y, INK); pips(c, X + 21, Y, p.stats[k], INK, '#cfc09a', 6, 7); });
  return h;
}
const hats = (c, x, y, on) => TEAMS8.forEach(([, sq], i) => hat(c, x + i * 13, y + (i === on ? -1 : 0), sq, i === on));

/* =====================================================================
   The screens. Each: { title, options: [{ name, note, h, draw }] }
   ===================================================================== */
const SCREENS = {};

/* ---------- 1. the draft ---------- */
SCREENS.draft = { title: 'Draft', options: [
  { name: 'A. Living room, one card', h: 332, note: 'Tap a relative and he steps forward; his card slides in under the room. Your team bars show, in gold, what he would add. Hats along the top are the eight teams in draft order. The doorway holds the next rounds.',
    draw(c, H) {
      topBar(c); hats(c, 4, 4, 0); text(c, 'YOUR PICK', 150, 4, GOLD, 1, 'center');
      room(c, 16, 62, 120); win(c, 6, 22); banner(c, 100, 27, 'ROUND 2 OF 4'); door(c, 160, 28, NEXT); rug(c, 97, 108, 92, 12);
      POOL.forEach((id, i) => { const x = 13 + i * 24.2, sel = i === 0, f = sel ? 122 : 108; put(c, id, null, x, f); if (sel) brackets(c, Math.round(x), f - 15); });
      pcard(c, 4, 140, 187, 'danny', null);
      STATS.forEach((k, i) => button(c, 4 + i * 31.4, 212, 29, 18, STAB[k], i === 0 ? 'on' : null));
      R(c, 0, 236, W, 66, '#1c120b'); ME.ids.forEach((id, i) => { const x = 16 + i * 20; if (i < 2) put(c, id, ME.sq, x, 284, { shadow: false }); else { for (let q = 0; q < 28; q += 3) { R(c, x - 8, 256 + q, 1, 2, PAL.dim); R(c, x + 8, 256 + q, 1, 2, PAL.dim); } R(c, x - 8, 255, 17, 1, PAL.dim); R(c, x - 8, 284, 17, 1, PAL.dim); } });
      AREAS.forEach(([l], i) => { const y = 241 + i * 10, base = [2, 1, 2, 3, 1, 1][i], add = i === 1 ? 2 : i === 2 ? 1 : 0; text(c, l, 92, y, add ? GOLD : PAL.w); for (let n = 0; n < 5; n++) R(c, 114 + n * 15, y, 14, 7, n < base ? PAL.w : n < base + add ? GOLD : '#3a2a18'); });
      bar(c, H, 'DRAFT COUSIN DANNY');
    } },
  { name: 'B. Picking teams in the yard', h: 332, note: 'The way kids pick teams: this round stands along the fence, the eight teams line up below, each pick jogs over and joins his column. Tap someone and he steps out with his card. Tap a stat on the card to sort the fence by it.',
    draw(c, H) {
      topBar(c, 'YOUR PICK'); grass(c, 16, 214); fence(c, 16);
      POOL.forEach((id, i) => { const x = 13 + i * 24.2, sel = i === 0, f = sel ? 78 : 62; put(c, id, null, x, f); if (sel) brackets(c, Math.round(x), f - 15); });
      const got = [2, 1, 1, 1, 1, 1, 1, 1], picks = [['becca', 'priya'], ['kowalski'], ['tyler'], ['jamal'], ['nina'], ['dad'], ['rocket'], ['greg']];
      TEAMS8.forEach(([, sq], i) => { const x = 13 + i * 24.2; if (i === 0) { R(c, x - 11, 118, 23, 112, 'rgba(255,215,106,.25)'); R(c, x - 11, 228, 23, 2, GOLD); }
        for (let k = got[i] - 1; k >= 0; k--) put(c, picks[i][k], sq, x, 222 - (got[i] - 1 - k) * 0 - k * 26, { face: false }); hat(c, x - 5, 219 + 0, sq); });
      TEAMS8.forEach(([, sq], i) => hat(c, 8 + i * 24.2, 220, sq, i === 0));
      dots(c, 13, 84, 13, 140, GOLD);
      pcard(c, 4, 234, 187, 'danny', null);
      bar(c, H, 'DRAFT COUSIN DANNY');
    } },
  { name: 'C. Cards on Grandma\'s table', h: 332, note: 'Eight cards dealt on the tablecloth each round; sorting slides them into a new order. Tap one to lift it. Your hand sits at the bottom and the face-down stack is the next round (tap to peek).',
    draw(c, H) {
      topBar(c); hats(c, 4, 4, 0); text(c, 'YOUR PICK', 150, 4, GOLD, 1, 'center');
      R(c, 0, 16, W, H - 46, '#efe2bf'); for (let y = 16; y < H - 30; y += 12) for (let x = 0; x < W; x += 12) if (((x + y - 16) / 12) % 2 === 0) R(c, x, y, 12, 12, '#d98a8a'); for (let y = 16; y < H - 30; y += 12) R(c, 0, y, W, 1, '#c0485a');
      POOL.forEach((id, i) => { const p = PLAYER[id], sel = i === 0, x = 3 + (i % 4) * 48, y = 21 + Math.floor(i / 4) * 100 - (sel ? 3 : 0), w = 45, h = 95;
        R(c, x + (sel ? 4 : 2), y + (sel ? 5 : 2), w, h, 'rgba(0,0,0,.35)'); R(c, x, y, w, h, sel ? GOLD : K); R(c, x + 1, y + 1, w - 2, h - 2, CREAM); R(c, x + 1, y + 1, w - 2, 10, sel ? GOLD : '#8a4a32'); text(c, p.name.split(' ').pop(), x + w / 2, y + 3, sel ? K : PAL.w, 1, 'center');
        c.drawImage(spr(id, null), x + 13, y + 12);
        STATS.forEach((k, r) => { text(c, STAB[k], x + 3, y + 44 + r * 8, INK); pips(c, x + 22, y + 44 + r * 8, p.stats[k], INK, '#cfc09a', 3, 7); }); });
      R(c, 0, 222, W, 80, 'rgba(42,24,16,.82)');
      ['becca', 'priya'].forEach((id, i) => { const x = 6 + i * 34; R(c, x, 230, 30, 46, K); R(c, x + 1, 231, 28, 44, CREAM); R(c, x + 1, 231, 28, 9, SQUADS[ME.sq].beanie); c.drawImage(spr(id, ME.sq), x + 6, 242); });
      for (let i = 2; i < 4; i++) { const x = 6 + i * 34; for (let q = 0; q < 46; q += 3) { R(c, x, 230 + q, 1, 2, PAL.dim); R(c, x + 29, 230 + q, 1, 2, PAL.dim); } R(c, x, 230, 30, 1, PAL.dim); R(c, x, 275, 30, 1, PAL.dim); }
      for (let i = 3; i >= 0; i--) { const x = 152 - i * 2, y = 230 - i * 2; R(c, x, y, 30, 46, K); R(c, x + 1, y + 1, 28, 44, '#8a2a2e'); R(c, x + 4, y + 4, 22, 38, '#b0263a'); if (!i) { circ(c, x + 15, y + 23, 7, CREAM); circ(c, x + 15, y + 23, 4, '#b0263a'); } }
      STATS.forEach((k, i) => button(c, 4 + i * 31.4, 282, 29, 16, STAB[k], i === 0 ? 'on' : null));
      bar(c, H, 'DRAFT DANNY');
    } },
] };

/* ---------- 2. the bracket ---------- */
const order = [0, 7, 3, 4, 1, 6, 2, 5];      // bracket slots -> TEAMS8
SCREENS.bracket = { title: 'Bracket', options: [
  { name: 'A. On the fridge', h: 332, note: 'The bracket is a sheet of paper on Grandma\'s fridge. Your game is the one circled in crayon, and the button names who you play. Winners get written into the next column; a tap on any name opens that team.',
    draw(c, H) {
      R(c, 0, 0, W, H, '#d8d2c4'); R(c, 0, 0, W, 3, '#b4ae9e'); R(c, 178, 20, 6, 250, '#9a947f'); R(c, 179, 20, 2, 250, '#efe8d8'); R(c, 0, 282, W, 2, '#9a947f');
      paper(c, 6, 10, 164, 264); R(c, 70, 6, 36, 9, '#e0a82e'); text(c, "TURKEY BOWL '94", 88, 22, INK, 1, 'center'); R(c, 14, 33, 148, 1, '#cfc09a');
      [0, 1, 2, 3].forEach(m => { const y = 40 + m * 56; [0, 1].forEach(k => { const [n, sq] = TEAMS8[order[m * 2 + k]]; hat(c, 12, y + k * 22 + 2, sq); text(c, n, 28, y + k * 22, INK, 2); });
        R(c, 150, y + 7, 8, 1, INK); R(c, 150, y + 29, 8, 1, INK); R(c, 158, y + 7, 1, 23, INK); R(c, 158, y + 18, 6, 1, INK); });
      for (let a = 0; a < 6.3; a += 0.02) { const x = 82 + Math.cos(a) * 76 + Math.sin(a * 3) * 1.5, y = 60 + Math.sin(a) * 25; R(c, x, y, 2, 2, '#c0263a'); }      // crayon ring round your game
      circ(c, 170, 58, 6, K); circ(c, 170, 58, 5, GOLD); circ(c, 170, 114, 5, '#9a947f'); circ(c, 170, 170, 5, '#9a947f'); circ(c, 170, 226, 5, '#9a947f');
      c.drawImage(trophyCanvas('hard', true), 148, 244);
      bar(c, H, 'PLAY THE LEFTOVERS');
    } },
  { name: 'B. The matchup, and a bracket of hats', h: 332, note: 'The top half is your next game: them facing you across the line, names big. Below it the whole bracket in hats, no words: a hat moves along as its team wins, a beaten one fades. Tap a hat for that team.',
    draw(c, H) {
      grass(c, 0, 168); outl(c, 'LEFTOVERS', W / 2, 8, SQUADS[7].color, 2, 'center');
      ['joe', 'zoe', 'pat', 'tony'].forEach((id, i) => put(c, id, 7, 40 + i * 38, 66)); line(c, 84);
      ME.ids.forEach((id, i) => put(c, id, ME.sq, 40 + i * 38, 128, { face: false })); outl(c, 'SMITHS', W / 2, 142, SQUADS[ME.sq].color, 2, 'center');
      R(c, 0, 168, W, H - 198, '#1c120b'); R(c, 0, 168, W, 1, '#000');
      const ys = i => 180 + i * 15 + Math.floor(i / 2) * 2;
      order.forEach((t, i) => { hat(c, 16, ys(i), TEAMS8[t][1], t === 0); R(c, 30, ys(i) + 4, 22, 1, PAL.dim); });
      [0, 1, 2, 3].forEach(m => { const y0 = ys(m * 2) + 4, y1 = ys(m * 2 + 1) + 4, ym = (y0 + y1) >> 1; R(c, 52, y0, 1, y1 - y0 + 1, PAL.dim); R(c, 52, ym, 26, 1, PAL.dim); for (let q = 0; q < 10; q += 3) R(c, 80 + q, ym - 4, 2, 1, PAL.dim), R(c, 80 + q, ym + 5, 2, 1, PAL.dim); R(c, 92, ym, 20, 1, PAL.dim); });
      [0, 1].forEach(s => { const a = (ys(s * 4) + ys(s * 4 + 1)) / 2 + 4, b = (ys(s * 4 + 2) + ys(s * 4 + 3)) / 2 + 4, ym = Math.round((a + b) / 2); R(c, 112, a, 1, b - a + 1, PAL.dim); R(c, 112, ym, 22, 1, PAL.dim); for (let q = 0; q < 10; q += 3) R(c, 136 + q, ym - 4, 2, 1, PAL.dim), R(c, 136 + q, ym + 5, 2, 1, PAL.dim); R(c, 148, ym, 12, 1, PAL.dim); });
      R(c, 160, 205, 1, 62, PAL.dim); c.drawImage(trophyCanvas('hard', true), 164, 220);
      bar(c, H, 'KICK OFF');
    } },
  { name: 'C. The climb to the mantel', h: 332, note: 'Three rungs up to the trophy on Grandma\'s mantel. The rung you are on is big and gold: you against them. The rungs above wait with a question mark, and the other games sit small underneath.',
    draw(c, H) {
      R(c, 0, 0, W, H, '#e8d4a8'); for (let x = 3; x < W; x += 8) R(c, x, 0, 2, H, '#dfc898');
      R(c, 30, 44, 135, 8, K); R(c, 31, 45, 133, 6, PAL.wood); c.drawImage(trophyCanvas('hard', true), 85, 14);
      const plank = (y, h, on) => { R(c, 10, y, 175, h, K); R(c, 11, y + 1, 173, h - 2, on ? '#2a200c' : PAL.wood2); if (on) { R(c, 11, y + 1, 173, 2, GOLD); R(c, 11, y + h - 3, 173, 2, GOLD); R(c, 11, y + 1, 2, h - 2, GOLD); R(c, 182, y + 1, 2, h - 2, GOLD); } };
      plank(62, 26); text(c, 'FINAL', 18, 72, CREAM); hat(c, 120, 70, ME.sq); text(c, 'V', 138, 72, CREAM); text(c, '?', 152, 72, CREAM);
      plank(96, 26); text(c, 'SEMIFINAL', 18, 106, CREAM); hat(c, 120, 104, ME.sq); text(c, 'V', 138, 106, CREAM); text(c, '?', 152, 106, CREAM);
      plank(130, 76, true); text(c, 'QUARTERFINAL', W / 2, 138, GOLD, 1, 'center'); outl(c, 'SMITHS', W / 2, 152, SQUADS[ME.sq].color, 2, 'center'); text(c, 'V', W / 2, 170, CREAM, 1, 'center'); outl(c, 'LEFTOVERS', W / 2, 182, SQUADS[7].color, 2, 'center');
      dots(c, 97, 128, 97, 52, GOLD);
      [[3, 4], [1, 6], [2, 5]].forEach(([a, b], i) => { const y = 218 + i * 26; R(c, 10, y, 175, 22, K); R(c, 11, y + 1, 173, 20, '#1c120b'); text(c, TEAMS8[a][0], 16, y + 8, SQUADS[TEAMS8[a][1]].color); text(c, 'V', 94, y + 8, CREAM); text(c, TEAMS8[b][0], 180, y + 8, SQUADS[TEAMS8[b][1]].color, 1, 'right'); });
      bar(c, H, 'PLAY THE LEFTOVERS');
    } },
] };

/* ---------- 3. a team ---------- */
const lineUp = (c, T, y, o = {}) => T.ids.forEach((id, i) => put(c, id, T.sq, 34 + i * 42, y, Object.assign({ s: 2 }, o)));
SCREENS.team = { title: 'Team overview', options: [
  { name: 'A. Family photo and a report card', h: 300, note: 'The team poses in a frame on the wall; under it, a school report card with a grade for each area. A gold star marks the best grade and a crayon ring the worst. Hold anyone for his card.',
    draw(c, H) {
      R(c, 0, 0, W, H, '#e8d4a8'); for (let x = 3; x < W; x += 8) R(c, x, 0, 2, H, '#dfc898');
      R(c, 8, 8, 179, 96, K); R(c, 9, 9, 177, 94, '#c9961e'); R(c, 14, 14, 167, 84, K); c.save(); c.beginPath(); c.rect(15, 15, 165, 82); c.clip(); c.translate(0, 15); room(c, 0, 40, 82); rug(c, 97, 66, 80, 10); c.restore(); lineUp(c, OPP, 92);
      outl(c, 'THE COUSINS', W / 2, 110, SQUADS[OPP.sq].color, 2, 'center');
      paper(c, 22, 132, 151, 160); R(c, 34, 132, 1, 160, '#d98a8a'); text(c, 'REPORT CARD', 98, 138, INK, 1, 'center'); R(c, 22, 149, 151, 1, '#9fc8e8');
      const G = ['A', 'B', 'C', 'B', 'A+', 'D'], L = ['ARM', 'SPEED', 'HANDS', 'STRENGTH', 'COVERAGE', 'TACKLING'];
      L.forEach((l, i) => { const y = 155 + i * 22; text(c, l, 42, y + 5, INK); text(c, G[i], 140, y, i === 5 ? '#c0263a' : INK, 2); R(c, 22, y + 19, 151, 1, '#9fc8e8'); });
      { const y = 155 + 4 * 22; for (const [dx, dy] of [[0, -4], [0, 4], [-4, 0], [4, 0], [0, 0], [-2, -2], [2, -2], [-2, 2], [2, 2]]) R(c, 126 + dx, y + 6 + dy, 2, 2, '#e0a82e'); }
      for (let a = 0; a < 6.3; a += 0.03) R(c, 146 + Math.cos(a) * 14, 155 + 5 * 22 + 7 + Math.sin(a) * 10, 2, 2, '#c0263a');
    } },
  { name: 'B. Line-up with six bars', h: 300, note: 'The team stands in the living room; six bars underneath show how it rates in each area. The tallest wears a blue ribbon and the shortest a sticking plaster. Hold anyone for his card.',
    draw(c, H) {
      topBar(c, 'THE COUSINS', SQUADS[OPP.sq].color); room(c, 16, 62, 130); win(c, 6, 22); rug(c, 97, 124, 92, 12); lineUp(c, OPP, 128);
      R(c, 0, 146, W, H - 146, '#1c120b'); const V = [4, 3, 2, 3, 5, 1];
      AREAS.forEach(([l], i) => { const x = 12 + i * 30, h = V[i] * 20; R(c, x, 170, 22, 100, '#2e1e12'); R(c, x, 270 - h, 22, h, i === 4 ? GOLD : PAL.w); for (let q = 1; q < 5; q++) R(c, x, 270 - q * 20, 22, 1, '#1c120b'); text(c, l, x + 11, 276, i === 4 ? GOLD : PAL.w, 1, 'center'); });
      { const x = 12 + 4 * 30 + 11; circ(c, x, 160, 8, K); circ(c, x, 160, 7, '#4f8fd0'); circ(c, x, 160, 3, PAL.w); R(c, x - 6, 166, 4, 9, '#4f8fd0'); R(c, x + 2, 166, 4, 9, '#4f8fd0'); }
      { const x = 12 + 5 * 30 + 11, y = 242; R(c, x - 9, y - 3, 18, 7, K); R(c, x - 8, y - 2, 16, 5, '#f0c090'); R(c, x - 3, y - 2, 6, 5, PAL.w); }
    } },
  { name: 'C. Two yard signs', h: 300, note: 'The least on screen: the team on Grandma\'s couch and two signs, thumbs up for what they do best and thumbs down for where to attack them. Hold anyone for his card.',
    draw(c, H) {
      topBar(c, 'THE COUSINS', SQUADS[OPP.sq].color); room(c, 16, 70, 284); win(c, 76, 24);
      R(c, 14, 92, 167, 44, K); R(c, 15, 93, 165, 42, '#b8485a'); for (let i = 0; i < 20; i++) R(c, 20 + (i * 37) % 155, 97 + (i * 11) % 30, 2, 2, CREAM);
      lineUp(c, OPP, 150, { shadow: false }); R(c, 8, 136, 179, 26, K); R(c, 9, 137, 177, 24, '#9a3a4a'); R(c, 4, 116, 14, 48, K); R(c, 5, 117, 12, 46, '#9a3a4a'); R(c, 177, 116, 14, 48, K); R(c, 178, 117, 12, 46, '#9a3a4a');
      const sign = (x, up, word) => { R(c, x + 34, 232, 4, 44, K); R(c, x + 35, 232, 2, 44, PAL.wood); R(c, x, 186, 72, 48, K); R(c, x + 1, 187, 70, 46, CREAM); const col = up ? '#2f6e4a' : '#b0263a', cx = x + 36, cy = up ? 204 : 200;
        R(c, cx - 7, cy - 4, 12, 10, col); R(c, cx - 11, cy - 4, 3, 10, col); R(c, cx - 2, up ? cy - 11 : cy + 6, 4, 8, col); text(c, word, cx, 221, col, 1, 'center'); };
      sign(14, true, 'COVERAGE'); sign(109, false, 'TACKLING');
    } },
] };

/* ---------- 4. choosing the quarterback ---------- */
const glowBall = (c, x, y) => { circ(c, x, y, 8, 'rgba(255,215,106,.45)'); drawBall(c, x, y, true); };
SCREENS.qb = { title: 'Choosing the QB', options: [
  { name: 'A. Toss him the ball', h: 250, note: 'The ball floats over the quarterback. Tap anyone else and it is lobbed to him; nobody changes places. The only stat shown is the arm, since that is the choice. Hold a player for his full card.',
    draw(c, H) {
      topBar(c, 'SMITHS', SQUADS[ME.sq].color); room(c, 16, 62, 150); win(c, 6, 22); rug(c, 97, 136, 92, 12); lineUp(c, ME, 140);
      glowBall(c, 34, 72); dots(c, 44, 70, 106, 72, GOLD, 22); c.globalAlpha = 0.5; drawBall(c, 78, 50, true); c.globalAlpha = 1; brackets(c, 118, 110, GOLD, 14);
      R(c, 0, 166, W, 54, '#1c120b'); text(c, 'THR', 4, 188, PAL.w); ME.ids.forEach((id, i) => pips(c, 22 + i * 42, 186, PLAYER[id].stats.throwing, i === 0 ? GOLD : PAL.w, '#3a2a18', 5, 10));
      bar(c, H, 'KICK OFF', false);
    } },
  { name: 'B. The huddle', h: 250, note: 'Your four in a huddle in the yard. The quarterback is the one holding the ball, standing on a gold ring. Tap another player and the ball is handed across the huddle.',
    draw(c, H) {
      topBar(c, 'SMITHS', SQUADS[ME.sq].color); grass(c, 16, 204, 5);
      ell(c, 62, 150, 22, 7, K); ell(c, 62, 150, 21, 6, GOLD); ell(c, 62, 150, 17, 4, PAL.g2);
      put(c, ME.ids[1], ME.sq, 74, 92, { s: 2 }); put(c, ME.ids[2], ME.sq, 124, 92, { s: 2 });
      put(c, ME.ids[0], ME.sq, 60, 150, { s: 2, face: false }); put(c, ME.ids[3], ME.sq, 138, 150, { s: 2, face: false });
      c.save(); c.translate(84, 126); c.scale(2, 2); drawBall(c, 0, 0, true); c.restore();
      dots(c, 92, 122, 126, 104, GOLD, 8); finger(c, 128, 78);
      bar(c, H, 'KICK OFF', false);
    } },
  { name: 'C. Drag the ball', h: 250, note: 'Same gesture as swapping spots: the team stands in formation and you drag the ball from the quarterback onto whoever should take over. The two trade places.',
    draw(c, H) {
      topBar(c, 'SMITHS', SQUADS[ME.sq].color); grass(c, 16, 204, 9); line(c, 70);
      const P = [[97, 170], [30, 96], [97, 96], [164, 96]]; ell(c, 97, 172, 16, 5, K); ell(c, 97, 172, 15, 4, GOLD); ell(c, 97, 172, 11, 2, PAL.g1);
      P.forEach(([x, y], i) => put(c, ME.ids[i], ME.sq, x, y, { s: 2, face: false }));
      dots(c, 112, 150, 150, 84, GOLD, 10); c.save(); c.translate(136, 106); c.scale(2, 2); drawBall(c, 0, 0, true); c.restore(); finger(c, 144, 112); brackets(c, 164, 66, GOLD, 14);
      bar(c, H, 'KICK OFF', false);
    } },
] };

/* ---------- 5. the quarterback during a play ---------- */
function playScene(c, H, qb) {
  grass(c, 0, H, 11); line(c, 108); pline(c, 0, 40, W, 40, PAL.blue, 2, 3);
  [[40, 70], [86, 60], [130, 74], [166, 52]].forEach(([x, y], i) => put(c, OPP.ids[i], OPP.sq, x, y));
  const P = [[97, 176], [30, 126], [84, 128], [160, 124]];
  P.forEach(([x, y], i) => put(c, ME.ids[i], ME.sq, x, y, { face: false, qb: i === 0 ? qb : null }));
  drawBall(c, 105, 164, true);
  if (qb === 'ball') { ell(c, 97, 177, 13, 4, K); ell(c, 97, 177, 12, 3, GOLD); ell(c, 97, 177, 8, 1, PAL.g1); put(c, ME.ids[0], ME.sq, 97, 176, { face: false, shadow: false }); drawBall(c, 105, 164, true);
    R(c, 91, 132, 13, 9, K); R(c, 92, 133, 11, 7, GOLD); drawBall(c, 97, 136, false); R(c, 96, 141, 3, 2, K); R(c, 97, 141, 1, 1, GOLD); }  // close-up, bottom right, so the difference can be judged
  R(c, 146, 126, 46, 70, K); R(c, 147, 127, 44, 68, PAL.g1); if (qb === 'ball') { ell(c, 169, 189, 17, 4, GOLD); ell(c, 169, 189, 12, 2, PAL.g1); R(c, 162, 128, 15, 10, K); R(c, 163, 129, 13, 8, GOLD); drawBall(c, 169, 133, false); }
  put(c, ME.ids[0], ME.sq, 169, qb === 'ball' ? 194 : 190, { s: 2, face: false, qb, shadow: false });
}
SCREENS.qbplay = { title: 'The QB during play', options: [
  { name: 'A. A hat of his own', h: 200, note: 'The quarterback swaps the team hat for a white one with a gold band. Visible from any distance and when he runs.', draw: (c, H) => playScene(c, H, 'hat') },
  { name: 'B. Gold trim', h: 200, note: 'Same hat as his team, but gold collar, hem and armbands on the shirt. Quieter; keeps team colours whole.', draw: (c, H) => playScene(c, H, 'trim') },
  { name: 'C. A marker over his head', h: 200, note: 'Nothing changes on the player. A small gold ball marker rides above him and a gold ring sits under his feet until the ball is thrown or handed off.', draw: (c, H) => playScene(c, H, 'ball') },
] };

/* ---------- 6. the compact-panel toggle ---------- */
// the planning panel, full or compact, with the toggle drawn by `tog(c, y, compact)`; the playbook row shows saved plays (thumbnails, or A B C when compact)
const PCAP = '#0f0906', PNL = '#1c120b', GRN = '#8fd0a0';
function chipsRow(c, y, h, cp) { [['21', 'GO'], ['80', 'SLANT'], ['34', '?']].forEach(([n, j], i) => { const x = 4 + i * 63, on = i === 0; button(c, x, y, 60, h, '', on ? 'on' : null); text(c, cp ? n + ' ' + j : n, x + 30, y + (cp ? (h - 7) / 2 : 4), on ? K : PAL.w, 1, 'center'); if (!cp) text(c, j, x + 30, y + 13, on ? K : j === '?' ? GOLD : PAL.dim, 1, 'center'); }); }
function bookRowM(c, y, cp) { button(c, 4, y, 38, cp ? 16 : 34, 'NEW'); if (cp) ['A', 'B', 'C'].forEach((l, i) => button(c, 46 + i * 22, y, 20, 16, l, i === 1 ? 'go' : null));
  else ['GO/SLANT', 'DIVE', 'MESH'].forEach((l, i) => { const x = 46 + i * 50; button(c, x, y, 38, 34, '', i === 1 ? 'go' : null); R(c, x + 3, y + 3, 32, 18, PAL.g2); R(c, x + 3, y + 3, 32, 4, PAL.g1); dots(c, x + 10, y + 18, x + 14, y + 6, PAL.w); text(c, l.slice(0, 5), x + 19, y + 24, i === 1 ? K : PAL.w, 1, 'center'); button(c, x + 39, y, 8, 34, ''); R(c, x + 42, y + 13, 2, 2, PAL.dim); R(c, x + 42, y + 18, 2, 2, PAL.dim); }); }
function panelM(c, y, cp, tog) {
  R(c, 0, y, W, 2, '#000'); R(c, 0, y + 2, W, cp ? 108 : 178, PNL); let q = y + (tog.top ? tog.top(c, y, cp) : 4);
  bookRowM(c, q, cp); q += cp ? 19 : 37;
  chipsRow(c, q, cp ? 14 : 24, cp); q += cp ? 17 : 27;
  R(c, 3, q, W - 6, cp ? 36 : 66, GRN); R(c, 4, q + 1, W - 8, cp ? 34 : 64, '#12241a'); const P = ['DRAWN', 'GO', 'SLANT', 'OUT', 'POST', 'CURL', 'FLAT', 'BLOCK'];
  if (cp) { ['DRW', 'GO', 'SLN', 'OUT', 'PST', 'CRL', 'FLT', 'BLK'].forEach((l, i) => button(c, 6 + i * 23, q + 3, 21, 13, l, i === 1 ? 'on' : null)); button(c, 6, q + 19, 183, 13, 'NEXT PLAYER', 'go'); q += 39; }
  else { P.forEach((l, i) => button(c, 6 + (i % 4) * 46, q + 3 + Math.floor(i / 4) * 21, 43, 18, l, i === 1 ? 'on' : null)); button(c, 6, q + 45, 183, 17, 'NEXT PLAYER', 'go'); q += 69; }
  button(c, 4, q, 44, cp ? 14 : 18, 'PREVIEW', 'go'); R(c, 54, q + (cp ? 6 : 8), 120, 3, '#5a4630'); R(c, 54, q + (cp ? 2 : 3), 5, cp ? 11 : 14, PAL.w); q += cp ? 17 : 22;
  button(c, 4, q, 18, cp ? 14 : 18, ''); text(c, '<', 13, q + (cp ? 4 : 6), PAL.w, 1, 'center'); button(c, 26, q, 54, cp ? 14 : 18, 'CLEAR ALL'); button(c, (tog.act ? 106 : 84), q, tog.act ? 85 : 107, cp ? 14 : 18, 'LOCK IN', 'go');
  if (tog.act) tog.act(c, 84, q, cp ? 14 : 18, cp);
  if (tog.over) tog.over(c, y, cp);
}
const capBar = (c, y, s) => { R(c, 0, y, W, 16, PCAP); text(c, s, W / 2, y + 5, GOLD, 1, 'center'); };
function compactScene(c, H, tog) { grass(c, 0, 40, 4); capBar(c, 40, 'ROUTES'); panelM(c, 56, false, tog); grass(c, 238, 22, 6); R(c, 0, 238, W, 22, 'rgba(0,0,0,.25)'); capBar(c, 260, 'ROUTES'); panelM(c, 276, true, tog); }
const icon = (c, x, y, rows, col) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') R(c, x + i, y + j, 1, 1, col); });
SCREENS.compact = { title: 'Compact panel toggle', options: [
  { name: 'A. A drawer pull', h: 392, note: 'A tab sticks up from the top edge of the panel, like the pull on a drawer, with three grip lines. Tap it (or drag it down) to fold the panel to half; tap or drag up to open it. Top: full. Bottom: compact.',
    draw: (c, H) => compactScene(c, H, { top: (c, y, cp) => { const x = W / 2 - 20, ty = y - 2; R(c, x - 1, ty - 1, 42, 10, '#000'); R(c, x, ty, 40, 9, '#5a4630'); R(c, x, ty, 40, 1, '#7a6040'); for (let i = 0; i < 3; i++) R(c, x + 10, ty + 2 + i * 2, 20, 1, PAL.dim); return 10; } }) },
  { name: 'B. A button with the Lock in row', h: 392, note: 'A square button beside Clear all with a panel icon: two bars pressed together when the panel is full (tap to shrink), pulled apart when it is compact (tap to grow). Always at the same spot as the other panel controls.',
    draw: (c, H) => compactScene(c, H, { act: (c, x, y, h, cp) => { button(c, x, y, 18, h, ''); const cx = x + 9, cy = y + (h >> 1); R(c, cx - 5, cy - 3, 11, 2, PAL.w); R(c, cx - 5, cy + 2, 11, 2, PAL.w); if (cp) { icon(c, cx - 2, cy - 7, ['.#.', '###'], GOLD); icon(c, cx - 2, cy + 5, ['###', '.#.'], GOLD); } else { icon(c, cx - 2, cy - 6, ['###', '.#.'], GOLD); icon(c, cx - 2, cy + 5, ['.#.', '###'], GOLD); } } }) },
  { name: 'C. Big and small in the caption bar', h: 392, note: 'The bar above the panel gets a small switch at its right end: a tall and a short rectangle, the one in use lit. Reads as a view setting, like the zoom buttons on the field.',
    draw: (c, H) => compactScene(c, H, { over: (c, y, cp) => { const by = y - 15, x = W - 30; R(c, x - 1, by - 1, 28, 14, '#000'); R(c, x, by, 26, 12, '#2e1e12'); R(c, x + (cp ? 13 : 0), by, 13, 12, PAL.w); R(c, x + 4, by + 2, 5, 8, cp ? PAL.dim : K); R(c, x + 17, by + 5, 5, 5, cp ? K : PAL.dim); } }) },
] };

/* ---------- page ---------- */
(function () {
  const key = document.body.dataset.screen, S = SCREENS[key]; if (!S) return;
  const main = document.getElementById('main');
  document.title = S.title + ' mockups'; document.getElementById('h').textContent = S.title;
  for (const o of S.options) {
    const sec = document.createElement('section'), h = document.createElement('h2'), p = document.createElement('p'), cv = mkCanvas(W, o.h); h.textContent = o.name; p.textContent = o.note;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; o.draw(c, o.h);
    c.fillStyle = 'rgba(255,176,70,.08)'; c.fillRect(0, 0, W, o.h);
    sec.append(h, p, cv); main.append(sec);
  }
})();
