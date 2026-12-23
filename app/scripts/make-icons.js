'use strict';
// The app icon and launch screen, drawn with the game's own pixel art (rendered in Playwright's Chromium):
//   icon:   the turkey (with his football) at golden hour, from the game's turkey(), tree() and palette, on a 64x64 pixel grid
//           shown at 16x -> ios/.../AppIcon.appiconset/AppIcon-512@2x.png (1024x1024, no alpha; Xcode's single-size slot
//           makes every other size from it) and app/art/icon-1024.png
//   splash: the title screen itself, without its menu, at 1290x2796 (the 3x iPhone size; the launch storyboard scales it
//           to fill) -> ios/.../Splash.imageset/splash-2732x2732*.png (Capacitor's slot names) and app/art/splash.png
// Needs: npm i --no-save playwright (its Chromium), python3 with Pillow (strips the alpha channel Apple rejects on icons).
//   node scripts/make-icons.js      (npm run icons; run scripts/build.js first)
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const APP = path.join(__dirname, '..'), ROOT = path.join(APP, '..'), WWW = path.join(APP, 'www'), ART = path.join(APP, 'art');
const XC = path.join(APP, 'ios', 'App', 'App', 'Assets.xcassets');

// pull named top-level statements out of the game's script (balanced brackets from the line that starts them)
const src = fs.readFileSync(path.join(ROOT, 'play', 'index.html'), 'utf8').split('\n');
function grab(name) {
  const i = src.findIndex(l => l.startsWith(`const ${name} =`) || l.startsWith(`function ${name}(`) || (name.includes(" ") && l.startsWith(name)));
  if (i < 0) throw new Error(`${name} not found in play/index.html`);
  let depth = 0, out = [];
  for (let j = i; j < src.length; j++) {
    out.push(src[j]); for (const ch of src[j]) depth += '{(['.includes(ch) ? 1 : ')}]'.includes(ch) ? -1 : 0;
    if (depth <= 0) break;
  }
  return out.join('\n');
}
const LIB = ['PAL', 'LEAF', 'F5', 'F3', 'for (const k in F5)', 'norm', 'tw', 'ptext', 'R', 'ell', 'circ', 'pline', 'rngOf', 'tree', 'leaves', 'drawBall', 'shadowOf', 'turkey'].map(grab).join('\n');

// a big, clear football in the turkey's wing (icon only): pointed ends, white laces and end stripes, outlined
const BALL = `
function bigBall(c, x0, y0, A, H) {   // x0,y0: centre cell; A: half length; H: half height (cells)
  const K = PAL.k, lens = (u, v, a, h) => Math.abs(u) <= a && Math.abs(v) <= h * (1 - (u / a) ** 2);
  for (let v = -H - 2; v <= H + 2; v++) for (let u = -A - 2; u <= A + 2; u++) {
    let col = null;
    if (lens(u, v, A, H)) {
      col = v <= -Math.ceil(H / 2) ? '#c8743c' : v >= Math.ceil(H / 2) ? '#6a3416' : '#a0522d';
      if (Math.abs(u) === Math.round(A * .6) && Math.abs(v) < H - 1) col = PAL.w;                // end stripes
      if (v === -1 && Math.abs(u) <= 3) col = PAL.w;                                              // lace seam
      if ((v === -2 || v === 0) && Math.abs(u) <= 3 && (u + 3) % 2 === 0) col = PAL.w;            // stitches
    } else if (lens(u, v, A + 1.5, H + .9)) col = K;
    if (col) R(c, x0 + u, y0 + v, 1, 1, col);
  }
}
`;

// the icon, on a 64x64 grid (the same sky, sun, trees, grass and leaves as the title card)
const ICON = `
const c = document.getElementById('c').getContext('2d'), K = PAL.k, r = rngOf(94), N = 64;
const sky = ['#f9e2a8', '#f8d893', '#f8cc84', '#f6bd76', '#f2a765', '#ee9a5e', '#ec9058'];
sky.forEach((b, i) => R(c, 0, i * 6, N, 6, b));
circ(c, 50, 13, 7, '#fff2c0');
tree(c, -2, 36, 11, [PAL.or, PAL.must, '#f6d060']); tree(c, 66, 38, 10, [PAL.cran, PAL.or, PAL.must]);
R(c, 0, 41, N, 2, PAL.g3); for (let i = 0; 43 + i * 6 < N; i++) R(c, 0, 43 + i * 6, N, 6, i % 2 ? PAL.g1 : PAL.g2);
leaves(c, r, 0, 44, N, 20, 14, LEAF);
shadowOf(c, 36, 59, 14); turkey(c, 33, 60);
// a bigger, clearer football than the game's 7-pixel one, tucked against his belly: wipe the wing and its ball, draw the ball
// on the body, then the wing over its outer end with its tip wrapped under it
ell(c, 22, 47, 6, 8, K); ell(c, 22, 47, 5, 7, '#5a3018'); bigBall(c, 29, 48, 10, 6);
ell(c, 18, 48, 6, 8, K); ell(c, 18, 48, 5, 7, '#5a3018'); R(c, 19, 53, 8, 3, K); R(c, 18, 54, 8, 1, '#5a3018');
c.fillStyle = 'rgba(255,176,70,.10)'; c.fillRect(0, 0, N, N);
`;

(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed: npm i --no-save playwright'); process.exit(1); }
  if (!fs.existsSync(path.join(WWW, 'game.js'))) throw new Error('run node scripts/build.js first');
  fs.mkdirSync(ART, { recursive: true });
  const browser = await chromium.launch();

  // icon: 64x64 canvas shown at 16x, nearest-neighbour, with the title card's scanlines at the art's own pixel rows
  const ip = await browser.newPage({ viewport: { width: 1024, height: 1024 } });
  await ip.setContent(`<style>html,body{margin:0;background:#000}canvas{width:1024px;height:1024px;image-rendering:pixelated;display:block}
    #s{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 8px,transparent 8px 16px)}</style>
    <canvas id="c" width="64" height="64"></canvas><div id="s"></div><script>${LIB}\n${BALL}\n${ICON}</script>`);
  const icon = path.join(ART, 'icon-1024.png');
  await ip.screenshot({ path: icon });

  // splash: the real title screen at 430x932 @3x, menu hidden (kept in the layout so the art sits where the title puts it),
  // with the clock pinned so neither the tape glitch nor the blinking PLAY > is drawn. No network: no analytics from this.
  const sp = await browser.newPage({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3 });
  await sp.route(/^https?:/, r => r.abort());
  await sp.addInitScript(() => { window.requestAnimationFrame = cb => setTimeout(() => cb(0), 16); });
  await sp.goto('file://' + path.join(WWW, 'index.html'));
  await sp.waitForFunction(() => window.BB && window.BB.ui && window.BB.ui.phase === 'title');
  await sp.addStyleTag({ content: '#menu{visibility:hidden}' });
  await sp.waitForTimeout(400);
  const splash = path.join(ART, 'splash.png');
  await sp.screenshot({ path: splash });
  await browser.close();

  // no alpha channel (App Store Connect rejects an icon with one), then into the Xcode asset catalog
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfor p in sys.argv[1:]: Image.open(p).convert("RGB").save(p)', icon, splash]);
  fs.copyFileSync(icon, path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'));
  for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.copyFileSync(splash, path.join(XC, 'Splash.imageset', f));
  console.log('art/icon-1024.png, art/splash.png written and copied into the Xcode asset catalog');
})().catch(e => { console.error(e); process.exit(1); });
