// Shared by the Turkey Bowl mockups. The first part is copied from play/index.html (font, palette, sprites, props), so the mockups are drawn with the game's own art.
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const hyp = Math.hypot;
const dist = (a, b) => hyp(a.x - b.x, a.y - b.y);
const STATS = ['speed', 'throwing', 'catching', 'blocking', 'coverage', 'tackling'];
const SWEATERS = [['#2f6e4a', '#22523a'], ['#e0a82e', '#b9861e'], ['#b0263a', '#861a2a'], ['#efe2bf', '#cfc09a'], ['#6a3a78', '#4e2a5a'], ['#4f8f9a', '#3a6f78'], ['#d8d2c4', '#b4ae9e'], ['#2a3f7a', '#1e2e5a'], ['#e8742a', '#b9541a'], ['#8a4a32', '#6d3826']];
const SKINS = ['#f0c090', '#a86a44', '#7a4628', '#f8d8b0'], HAIRS = ['#2a1810', '#5a3018', '#b9861e', '#8a8a8a', '#d8d2c4', '#b0263a'];
const PLAYERS = [
  ['danny', 'Cousin Danny', 1, [5, 1, 3, 1, 2, 2], [8, 3, 0, 1, 2, -1]],
  ['tasha', 'Tasha', 2, [5, 1, 2, 1, 3, 2], [5, 1, 1, 0, 2, -1]],
  ['mo', 'Little Mo', 3, [5, 2, 2, 1, 2, 2], [1, 7, 2, 0, 0, -1]],
  ['linda', 'Aunt Linda', 4, [2, 1, 5, 2, 2, 2], [2, 3, 0, 2, 0, 0]],
  ['priya', 'Priya', 5, [3, 1, 5, 1, 3, 1], [4, 1, 1, 0, 2, -1]],
  ['ray', 'Uncle Ray', 6, [1, 2, 5, 3, 1, 2], [9, 3, 0, 3, 1, 1]],
  ['joe', 'Grandpa Joe', 7, [1, 5, 2, 3, 1, 2], [3, 2, 3, 4, 1, 0]],
  ['becca', 'Cousin Becca', 8, [2, 5, 2, 1, 2, 2], [7, 1, 0, 2, 2, -1]],
  ['kowalski', 'Mr. Kowalski', 9, [1, 5, 1, 3, 2, 2], [0, 3, 3, 3, 1, 1]],
  ['dad', 'Dad', 10, [3, 4, 2, 2, 1, 2], [2, 6, 0, 1, 1, 0]],
  ['stan', 'Uncle Stan', 11, [1, 1, 2, 5, 1, 4], [6, 7, 0, 0, 0, 1]],
  ['tony', 'Big Tony', 13, [1, 2, 1, 5, 2, 3], [8, 0, 1, 0, 1, 1]],
  ['carol', 'Aunt Carol', 14, [2, 1, 2, 5, 2, 2], [4, 3, 3, 5, 0, 1]],
  ['mia', 'Cousin Mia', 15, [3, 1, 3, 1, 5, 1], [1, 2, 1, 0, 2, -1]],
  ['rose', 'Nana Rose', 17, [1, 2, 3, 1, 5, 2], [3, 4, 3, 4, 0, 0]],
  ['jamal', 'Jamal', 18, [4, 1, 1, 1, 5, 2], [7, 8, 2, 0, 0, -1]],
  ['butch', 'Cousin Butch', 19, [2, 1, 1, 3, 2, 5], [9, 1, 0, 1, 1, 1]],
  ['dot', 'Aunt Dot', 20, [2, 1, 2, 2, 2, 5], [5, 3, 0, 3, 0, 0]],
  ['pat', 'Officer Pat', 22, [3, 1, 1, 2, 2, 5], [7, 6, 1, 1, 1, 0]],
  ['mom', 'Mom', 23, [2, 3, 2, 2, 3, 2], [0, 1, 0, 1, 2, 0]],
  ['alex', 'Cousin Alex', 25, [3, 2, 3, 2, 2, 2], [6, 2, 1, 0, 0, 0]],
  ['sam', 'Sam', 26, [2, 2, 2, 3, 2, 3], [3, 7, 2, 0, 1, 0]],
  ['kim', 'Kim', 27, [3, 2, 2, 2, 3, 2], [1, 4, 3, 0, 2, -1]],
  ['tyler', 'Tyler', 28, [4, 4, 1, 1, 2, 2], [2, 1, 0, 2, 0, -1]],
  ['zoe', 'Zoe', 29, [4, 1, 4, 1, 3, 1], [8, 6, 2, 0, 2, -1]],
  ['greg', 'Cousin Greg', 30, [2, 1, 4, 4, 1, 2], [4, 6, 0, 1, 0, 1]],
  ['carmen', 'Abuela Carmen', 31, [2, 1, 2, 1, 4, 4], [2, 1, 1, 4, 0, 0]],
  ['rocket', 'Kid Rocket', 32, [4, 1, 1, 2, 2, 4], [5, 2, 3, 2, 0, -1]],
  ['dave', 'Pastor Dave', 33, [1, 4, 2, 4, 1, 2], [7, 3, 0, 3, 1, 1]],
  ['phil', 'Uncle Phil', 35, [2, 2, 4, 3, 1, 2], [0, 8, 2, 3, 1, 0]],
  ['nina', 'Nina', 36, [4, 1, 2, 1, 4, 2], [9, 5, 1, 0, 2, -1]],
  ['brenda', 'Coach Brenda', 37, [2, 2, 1, 3, 3, 3], [6, 0, 3, 2, 1, 0]],
].map(([id, name, num, st, lk]) => ({ id, name, num, stats: Object.fromEntries(STATS.map((k, i) => [k, st[i]])),
  look: { sw: SWEATERS[lk[0]][0], swD: SWEATERS[lk[0]][1], trim: SWEATERS[lk[1]][0], num: lk[0] === 1 || lk[0] === 3 || lk[0] === 6 ? '#2a1810' : '#fff6d8', skin: SKINS[lk[2]], hair: HAIRS[lk[3]], hat: lk[4], build: lk[5] } }));
const PLAYER = Object.fromEntries(PLAYERS.map(p => [p.id, p]));
const SQUADS = [['pie', 'PIE', '#f0a040', '#e8742a', '#e0a82e'], ['gravy', 'GRAVY', '#9fc0ff', '#2a3f7a', '#fff6d8'], ['stuffing', 'STUFFING', '#e8d8b0', '#8a4a32', '#efe2bf'], ['yams', 'YAMS', '#ff9a5a', '#c9571e', '#fff6d8'],
  ['cranberry', 'CRANBERRY', '#ff7a8a', '#b0263a', '#efe2bf'], ['rolls', 'ROLLS', '#f6d060', '#b9861e', '#2a1810'], ['beans', 'GREEN BEANS', '#8fd0a0', '#2f6e4a', '#efe2bf'], ['corn', 'CORN', '#fff2c0', '#e0a82e', '#2f6e4a']]
  .map(([id, name, color, beanie, brim]) => ({ id, name, color, beanie, brim }));
const shirt = (look, sq, away) => { const S = SQUADS[sq], col = away || S.color, dk = col.replace(/[0-9a-f]{2}/gi, h => Math.round(parseInt(h, 16) * 0.78).toString(16).padStart(2, '0')); return Object.assign({}, look, { sw: col, swD: dk, trim: S.beanie, num: '#2a1810' }); };
const TEAM_NAMES = [['The Cousins', 'COUSINS'], ["Aunt Peg's Crew", "PEG'S CREW"], ['The In-Laws', 'IN-LAWS'], ["Uncle Bob's Bunch", "BOB'S BUNCH"], ['The Dish Crew', 'DISH CREW'], ["Grandpa's Gang", "GRANDPA'S"],
  ['The Kids Table', 'KIDS TABLE'], ['The Nappers', 'NAPPERS'], ['The Leftovers', 'LEFTOVERS'], ['The Second Cousins', '2ND COUSINS'], ['The Drumsticks', 'DRUMSTICKS'], ['The Pie Eaters', 'PIE EATERS']];
const PAL = { k: '#2a1810', w: '#fff6d8', dim: '#cfc09a', glow: '#ffd76a', red: '#e03a2a', blue: '#8fe0ff', rush: '#ff6a4a',
  g1: '#7da33c', g2: '#6f9636', g3: '#567c2c', gl: '#a6c452', dirt: '#b58a4e', dirt2: '#96703c', roof: '#8a4a32', roof2: '#6d3826', side: '#e8d8b0', side2: '#cdbb90',
  door: '#8a2a2e', wood: '#a87848', wood2: '#86603a', must: '#e0a82e', cran: '#b0263a', cran2: '#861a2a', forest: '#2f6e4a', forest2: '#22523a', navy: '#2a3f7a',
  cream: '#efe2bf', or: '#e8742a', jeans: '#4a6aa0', jeans2: '#34508a', sh: 'rgba(42,24,10,.34)' };
const LEAF = [PAL.or, PAL.cran, PAL.must, '#c9571e', '#f0c040'];
const F5 = {A:'.###./#...#/#...#/#####/#...#/#...#/#...#',B:'####./#...#/#...#/####./#...#/#...#/####.',C:'.###./#...#/#..../#..../#..../#...#/.###.',D:'####./#...#/#...#/#...#/#...#/#...#/####.',E:'#####/#..../#..../####./#..../#..../#####',F:'#####/#..../#..../####./#..../#..../#....',G:'.###./#...#/#..../#.###/#...#/#...#/.###.',H:'#...#/#...#/#...#/#####/#...#/#...#/#...#',I:'#####/..#../..#../..#../..#../..#../#####',J:'..###/...#./...#./...#./...#./#..#./.##..',K:'#...#/#..#./#.#../##.../#.#../#..#./#...#',L:'#..../#..../#..../#..../#..../#..../#####',M:'#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#',N:'#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',O:'.###./#...#/#...#/#...#/#...#/#...#/.###.',P:'####./#...#/#...#/####./#..../#..../#....',Q:'.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',R:'####./#...#/#...#/####./#.#../#..#./#...#',S:'.####/#..../#..../.###./....#/....#/####.',T:'#####/..#../..#../..#../..#../..#../..#..',U:'#...#/#...#/#...#/#...#/#...#/#...#/.###.',V:'#...#/#...#/#...#/#...#/#...#/.#.#./..#..',W:'#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',X:'#...#/#...#/.#.#./..#../.#.#./#...#/#...#',Y:'#...#/#...#/.#.#./..#../..#../..#../..#..',Z:'#####/....#/...#./..#../.#.../#..../#####',
'0':'.###./#...#/#..##/#.#.#/##..#/#...#/.###.','1':'..#../.##../..#../..#../..#../..#../.###.','2':'.###./#...#/....#/...#./..#../.#.../#####','3':'####./....#/....#/.###./....#/....#/####.','4':'...#./..##./.#.#./#..#./#####/...#./...#.','5':'#####/#..../####./....#/....#/#...#/.###.','6':'.###./#..../#..../####./#...#/#...#/.###.','7':'#####/....#/...#./..#../..#../..#../..#..','8':'.###./#...#/#...#/.###./#...#/#...#/.###.','9':'.###./#...#/#...#/.####/....#/....#/.###.',
'.':'...../...../...../...../...../.##../.##..',',':'...../...../...../...../.##../.##../.#...','!':'..#../..#../..#../..#../..#../...../..#..','?':'.###./#...#/....#/...#./..#../...../..#..',':':'...../.##../.##../...../.##../.##../.....','-':'...../...../...../.###./...../...../.....',"'":'..#../..#../.#.../...../...../...../.....','&':'.##../#..#./#.#../.#.../#.#.#/#..#./.##.#','/':'....#/....#/...#./..#../.#.../#..../#....','>':'#..../##.../###../####./###../##.../#....','<':'....#/...##/..###/.####/..###/...##/....#','+':'...../..#../..#../#####/..#../..#../.....','(':'...#./..#../.#.../.#.../.#.../..#../...#.',')':'.#.../..#../...#./...#./...#./..#../.#...','~':'...../...../.##../.##../...../...../.....','@':'.###./#####/#####/#####/#####/#####/.###.','=':'...../...../#####/...../#####/...../.....','"':'.#.#./.#.#./...../...../...../...../.....','#':'.#.#./.#.#./#####/.#.#./#####/.#.#./.#.#.','%':'##..#/##..#/...#./..#../.#.../#..##/#..##','|':'.##../.##../.##../.##../.##../.##../.##..'};
const F3 = {'0':'###/#.#/#.#/#.#/###','1':'.#./##./.#./.#./###','2':'###/..#/###/#../###','3':'###/..#/###/..#/###','4':'#.#/#.#/###/..#/..#','5':'###/#../###/..#/###','6':'###/#../###/#.#/###','7':'###/..#/..#/..#/..#','8':'###/#.#/###/#.#/###','9':'###/#.#/###/..#/###',
  S:'###/#../###/..#/###',P:'###/#.#/###/#../#..',D:'##./#.#/#.#/#.#/##.',T:'###/.#./.#./.#./.#.',H:'#.#/#.#/###/#.#/#.#',R:'##./#.#/##./#.#/#.#',C:'###/#../#../#../###',A:'###/#.#/###/#.#/#.#',K:'#.#/#.#/##./#.#/#.#',L:'#../#../#../#../###',O:'###/#.#/#.#/#.#/###',V:'#.#/#.#/#.#/#.#/.#.'};      // digits, and the letters of the stat labels
for (const k in F5) F5[k] = F5[k].split('/'); for (const k in F3) F3[k] = F3[k].split('/');
const norm = s => String(s).toUpperCase().replace(/[—–]/g, '-').replace(/[’‘]/g, "'").replace(/…/g, '...').replace(/[▶→]/g, '>').replace(/[◀←]/g, '<').replace(/·/g, '~');
const tw = (s, sc = 1) => String(s).length * 6 * sc - sc;
function ptext(c, s, x, y, col, sc = 1, o = {}) {
  s = norm(s); const w = tw(s, sc);
  if (o.align === 'center') x -= w >> 1; else if (o.align === 'right') x -= w;
  const put = (dx, dy, cl) => { c.fillStyle = cl; for (let i = 0; i < s.length; i++) { const g = F5[s[i]]; if (!g) continue; for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (g[r][k] === '#') c.fillRect(x + dx + (i * 6 + k) * sc, y + dy + r * sc, sc, sc); } };
  if (o.outline) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) { if (o.shadow) put(a + (o.sx ?? sc), b + (o.sy ?? sc), o.outline); put(a, b, o.outline); }
  if (o.shadow) put(o.sx ?? sc, o.sy ?? sc, o.shadow);
  put(0, 0, col); return w;
}
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function ell(c, cx, cy, rx, ry, col) { c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy); for (let y = -ry; y <= ry; y++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.5) * (ry + 0.5)))) + 0.5); c.fillRect(cx - w, cy + y, 2 * w + 1, 1); } }
const circ = (c, cx, cy, r, col) => ell(c, cx, cy, r, r, col);
function pline(c, x0, y0, x1, y1, col, on, off, w = 1, st) {      // Bresenham with an optional dash pattern; st carries the dash phase across segments
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); c.fillStyle = col; st = st || { n: 0 };
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy;
  for (let g = 0; g < 4000; g++) { if (!on || st.n % (on + off) < on) c.fillRect(x0, y0, w, w); st.n++; if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
}
function rngOf(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function G(w, h) { const g = []; for (let y = 0; y < h; y++) g.push(new Array(w).fill(null)); g.w = w; g.h = h; return g; }
function gr(g, x, y, w, h, col) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (j >= 0 && j < g.h && i >= 0 && i < g.w) g[j][i] = col; }
function stamp(c, g, x, y, outline) {
  if (outline) { c.fillStyle = outline; const at = (a, b) => b >= 0 && b < g.h && a >= 0 && a < g.w && g[b][a]; for (let j = -1; j <= g.h; j++) for (let i = -1; i <= g.w; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) c.fillRect(x + i, y + j, 1, 1); }
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g[j][i]) { c.fillStyle = g[j][i]; c.fillRect(x + i, y + j, 1, 1); }
}
function playerGrid(pl, team, face, step, pose, mir) {
  const g = G(16, 28), L = pl.look, s = step ? 1 : 0, k = PAL.k, num = String(pl.num);
  gr(g, 4, 18, 4, 8 - s, PAL.jeans); gr(g, 8, 18, 4, 7 + s, PAL.jeans); gr(g, 7, 18, 1, 7, PAL.jeans2); gr(g, 11, 18, 1, 7, PAL.jeans2); gr(g, 4, 26 - s, 4, 1, PAL.w); gr(g, 8, 25 + s, 4, 1, PAL.w);
  if (pose === 1) { gr(g, 13, 2, 2, 7, L.sw); gr(g, 13, 1, 2, 1, L.skin); gr(g, 1, 9, 2, 6, L.sw); gr(g, 1, 15, 2, 1, L.skin); }
  else if (pose === 2) { gr(g, 1, 2, 2, 7, L.sw); gr(g, 1, 1, 2, 1, L.skin); gr(g, 13, 2, 2, 7, L.swD); gr(g, 13, 1, 2, 1, L.skin); }
  else if (pose === 3) { gr(g, 2, 6, 2, 4, L.sw); gr(g, 3, 3, 2, 3, L.skin); gr(g, 12, 6, 2, 4, L.swD); gr(g, 11, 3, 2, 3, L.skin); }
  else { gr(g, 1, 9, 2, 6 + s, L.sw); gr(g, 1, 15 + s, 2, 1, L.skin); gr(g, 13, 9, 2, 7 - s, L.swD); gr(g, 13, 16 - s, 2, 1, L.skin); }
  gr(g, 3, 8, 10, 10, L.sw); gr(g, 11, 8, 2, 10, L.swD); gr(g, 3, 8, 10, 1, L.trim); gr(g, 3, 16, 10, 2, L.trim);
  gr(g, 5, 4, 6, 4, face ? L.skin : L.hair); if (face) { g[5][6] = k; g[5][9] = k; }
  if (L.build === 1) { gr(g, 2, 9, 1, 8, L.sw); gr(g, 13, 9, 1, 8, L.swD); } else if (L.build === -1) { gr(g, 3, 9, 1, 9, null); gr(g, 12, 9, 1, 9, null); gr(g, 2, 9, 1, 6 + s, L.sw); gr(g, 12, 9, 1, 7 - s, L.swD); }      // big: a wider sweater. slim: a narrower one, arms tucked in
  if (L.hat === 1) { gr(g, 5, 2, 6, 2, team.beanie); gr(g, face ? 4 : 5, 3, face ? 8 : 6, 1, team.brim); }      // ball cap
  else if (L.hat === 2) { gr(g, 5, 2, 6, 2, L.hair); gr(g, 5, 3, 6, 1, team.beanie); }                       // headband
  else { gr(g, 5, 1, 6, 3, team.beanie); gr(g, 5, 3, 6, 1, team.brim); gr(g, 7, 0, 2, 1, PAL.w); }
  if (mir) for (const line of g) line.reverse();      // mirrored pose, but the number still reads the right way round
  const nx = num.length > 1 ? 4 : 6;
  for (let n = 0; n < num.length; n++) { const gl = F3[num[n]]; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (gl[r][q] === '#') gr(g, nx + n * 4 + q, 10 + r, 1, 1, L.num); }
  return g;
}
function tree(c, cx, cy, r, cols) {
  const lobes = [[0, 0, r], [-r * .55, -r * .3, r * .62], [r * .5, -r * .4, r * .6], [r * .2, r * .5, r * .6], [-r * .5, r * .45, r * .5]];
  for (const [a, b, q] of lobes) circ(c, cx + a, cy + b, Math.round(q) + 1, PAL.k);
  for (const [a, b, q] of lobes) circ(c, cx + a, cy + b, Math.round(q), cols[0]);
  for (const [a, b, q] of lobes) circ(c, cx + a - q * .25, cy + b - q * .25, Math.round(q * .6), cols[1]);
  circ(c, cx - r * .3, cy - r * .45, Math.round(r * .28), cols[2]); R(c, cx + r * .3, cy + r * .1, 2, 2, cols[2]); R(c, cx - r * .1, cy + r * .5, 2, 2, cols[2]);
}
function leaves(c, r, x, y, w, h, n, cols) { for (let i = 0; i < n; i++) { const px = Math.round(x + r() * w), py = Math.round(y + r() * h), t = r(); c.fillStyle = cols[Math.floor(r() * cols.length)];
  if (t < .4) { c.fillRect(px, py, 2, 1); c.fillRect(px + 1, py + 1, 1, 1); } else if (t < .75) { c.fillRect(px, py, 1, 2); c.fillRect(px + 1, py, 1, 1); } else { c.fillRect(px + 1, py, 1, 3); c.fillRect(px, py + 1, 3, 1); } } }
function drawBall(c, x, y, outline) { if (outline) ell(c, x, y, 4, 3, PAL.k); ell(c, x, y, 3, 2, '#8a4a22'); R(c, x - 1, y - 1, 3, 1, PAL.w); }
function cooler(c, x, y, body) { R(c, x - 1, y - 1, 15, 12, PAL.k); R(c, x, y, 13, 4, PAL.w); R(c, x, y + 4, 13, 6, body); R(c, x + 4, y + 1, 5, 1, PAL.k); R(c, x, y + 4, 13, 1, PAL.k); R(c, x + 1, y + 6, 2, 2, PAL.w); }
function chair(c, x, y, b, napper) { const a = PAL.cream, k = PAL.k; R(c, x - 1, y - 1, 16, 19, k); R(c, x, y, 14, 9, a); for (let i = 1; i < 14; i += 4) R(c, x + i, y, 2, 9, b); R(c, x, y + 9, 14, 6, a); for (let j = 10; j < 15; j += 2) R(c, x, y + j, 14, 1, b); R(c, x, y, 1, 17, PAL.dim); R(c, x + 13, y, 1, 17, PAL.dim); R(c, x, y + 15, 14, 1, PAL.dim);
  if (napper) { circ(c, x + 7, y + 4, 3, '#f0c090'); R(c, x + 4, y, 7, 3, PAL.navy); R(c, x + 3, y + 8, 8, 7, PAL.must); R(c, x + 5, y + 15, 2, 4, PAL.jeans); R(c, x + 8, y + 15, 2, 4, PAL.jeans); ptext(c, 'Z', x - 6, y - 10, PAL.w, 1, { shadow: '#000', sx: 1, sy: 1 }); } }
function shadowOf(c, x, y, l) { c.fillStyle = PAL.sh; for (let i = 0; i < l; i++) c.fillRect(Math.round(x) - 4 + i, Math.round(y) + Math.round(i * .45), 9 - Math.round(i * .3), 1); }
function house(c, x, y, wd) {          // back of the house, seen from the yard: roof, siding, lit windows, door
  for (let j = 0; j < 22; j++) R(c, x, y + j, wd, 1, j % 5 === 4 ? PAL.roof2 : PAL.roof);
  R(c, x, y + 22, wd, 2, PAL.k); R(c, x, y + 24, wd, 20, PAL.side); for (let j = 27; j < 44; j += 4) R(c, x, y + j, wd, 1, PAL.side2);
  const m = x + (wd >> 1);
  for (const wx of [x + 22, x + wd - 42]) { R(c, wx - 1, y + 27, 22, 13, PAL.k); R(c, wx, y + 28, 20, 11, PAL.glow); R(c, wx + 9, y + 28, 2, 11, PAL.k); }
  R(c, m - 10, y + 25, 20, 19, PAL.k); R(c, m - 9, y + 26, 18, 18, PAL.door); circ(c, m, y + 33, 3, PAL.or); circ(c, m, y + 33, 1, PAL.door); R(c, m + 6, y + 36, 2, 2, PAL.must);
  R(c, x, y + 44, wd, 9, PAL.wood); for (let i = x; i < x + wd; i += 9) R(c, i, y + 44, 1, 9, PAL.wood2); R(c, x, y + 53, wd, 1, PAL.k);
}
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function grandmaImg(step, wave) {
  const key = (step ? 1 : 0) + (wave ? 'w' : ''); let cv = GRAN.get(key); if (cv) return cv;
  const g = G(14, 28), sk = '#f8d8b0', hair = '#d8d2c4', dr = '#6a3a78', s = step ? 1 : 0;
  gr(g, 5, 0, 4, 3, hair); gr(g, 4, 3, 6, 2, hair); gr(g, 4, 5, 6, 4, sk); gr(g, 4, 6, 2, 1, PAL.k); gr(g, 8, 6, 2, 1, PAL.k);      // bun, hair, face, glasses
  gr(g, 3, 9, 8, 13, dr); gr(g, 5, 11, 4, 10, PAL.w); gr(g, 3, 12, 8, 1, PAL.w);                                                 // dress and apron
  gr(g, 1, 10, 2, 7, dr); gr(g, 1, 17, 2, 1, sk);
  if (wave) { gr(g, 11, 4, 2, 6, dr); gr(g, 11, 3, 2, 1, sk); gr(g, 12, 0, 1, 3, PAL.wood); } else { gr(g, 11, 10, 2, 7, dr); gr(g, 11, 17, 2, 1, sk); }
  gr(g, 4, 22, 2, 4 - s, sk); gr(g, 8, 22, 2, 3 + s, sk); gr(g, 4, 26 - s, 2, 1, PAL.k); gr(g, 8, 25 + s, 2, 1, PAL.k);
  cv = mkCanvas(16, 30); stamp(cv.getContext('2d'), g, 1, 1, PAL.k); GRAN.set(key, cv); return cv;
}
const TROPHY = { easy: ['#d08a4a', '#9a5a2a'], medium: ['#dfe6ee', '#9aa4b2'], hard: ['#ffd76a', '#c9961e'] };
function trophyCanvas(lv, on) {
  const g = G(22, 28), [a, b] = on ? TROPHY[lv] : ['#2a1c10', '#2a1c10'];
  gr(g, 8, 0, 6, 3, on ? '#8a4a22' : a); if (on) gr(g, 10, 1, 2, 1, PAL.w);                       // the football on top
  for (let y = 3; y < 13; y++) { const h = 9 - Math.floor((y - 3) * 0.45); gr(g, 11 - h, y, 2 * h, 1, a); if (on) gr(g, 11 + h - 3, y, 2, 1, b); }      // the bowl
  gr(g, 0, 4, 2, 6, a); gr(g, 20, 4, 2, 6, a); gr(g, 0, 4, 3, 1, a); gr(g, 19, 4, 3, 1, a); gr(g, 0, 9, 3, 1, a); gr(g, 19, 9, 3, 1, a);      // handles
  gr(g, 9, 13, 4, 5, b); gr(g, 5, 18, 12, 3, a); gr(g, 3, 21, 16, 6, on ? PAL.wood2 : a); if (on) gr(g, 6, 23, 10, 2, a);      // stem, base, plaque
  const c = mkCanvas(24, 30); stamp(c.getContext('2d'), g, 1, 1, on ? PAL.k : '#6a5038'); return c;
}
const STAB = { speed: 'SPD', throwing: 'THR', catching: 'CAT', blocking: 'STR', coverage: 'COV', tackling: 'TKL' };
const GRAN = new Map();
