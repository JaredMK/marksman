// Monkey test: seeded random taps on whatever buttons are showing, plus random taps and drags on the field, then a check that the page threw
// nothing and still draws. Live online is left out (it needs PeerJS and a second phone), and so is Sign in with Apple (it leaves the page).   Run: node tools/tests/monkey.js [seed=7] [taps=600]
const L = require('./lib.js');
const seed = +process.argv[2] || 7, taps = +process.argv[3] || 600, SKIP = /^(net|friend|rejoin|onApple)/;
let s = seed >>> 0; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };      // the same seed always makes the same taps
(async () => {
  const t = await L.open(), { page } = t; let ok = true, msg = '', n = 0; const phases = new Set();
  try {
    for (; n < taps && !t.errors.length; n++) {
      phases.add(await t.phase());
      const b = (await L.buttons(page)).map(x => x.replace('*', '')).filter(x => !SKIP.test(x));
      if (rnd() < 0.75 && b.length) {
        const [action, ...value] = b[Math.floor(rnd() * b.length)].split(':');
        await L.act(page, action, value.length ? value.join(':') : undefined);
      } else {      // a tap or a short drag on the field
        const box = await page.locator('#cv').boundingBox(); if (!box) continue;
        const x = box.x + rnd() * box.width, y = box.y + rnd() * box.height;
        if (rnd() < 0.5) await page.mouse.click(x, y); else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + (rnd() - 0.5) * 120, y + (rnd() - 0.5) * 120, { steps: 5 }); await page.mouse.up(); }
      }
      await L.sleep(rnd() < 0.1 ? 600 : 60);
    }
    const alive = await page.evaluate(() => new Promise(r => { const a = BB.ui.phase; requestAnimationFrame(() => requestAnimationFrame(() => r(typeof a === 'string'))); }));
    if (!alive) { ok = false; msg = ' the page stopped drawing;'; }
  } catch (e) { ok = false; msg = ' ' + e.message; }
  L.done(t.errors, t.browser, ok, `monkey seed ${seed}: ${n} taps, phases ${[...phases].join(' ')}${msg}`);
})();
