// Draws the two link-preview pictures (1200 x 630) that a shared link shows on X, iMessage, Slack and the rest:
// assets/share.png (the game) and assets/share-daily.png (the daily drive).   Run: node tools/make-share.js
// The words are set in the game's own pixel font, so this opens the game headless (no server, nothing sent to production).
const fs = require('fs'), path = require('path'), L = require('./tests/lib');
const ROOT = path.resolve(__dirname, '..'), hero = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets', 'hero.png')).toString('base64');
(async () => {
  const t = await L.open({ width: 1200, height: 630, seedStorage: { turkeybowl: '{"tutDone":true}' } }), { page } = t;
  for (const [file, daily] of [['share.png', false], ['share-daily.png', true]]) {
    await page.evaluate(([hero, daily]) => {
      const T = BB.T, gold = '#ffd76a', w = '#fff6d8', dim = '#cfc09a', line = (s, o, gap) => `<div style="margin-top:${gap || 0}px;line-height:0">${T(s, o)}</div>`;
      const tile = (k, a, b) => `<div class="dd ${k}" style="zoom:2">${T(a, { s: 1, c: k === 'td' ? '#2a1810' : w })}${T(b, { c: k === 'td' ? '#2a1810' : w })}</div>`;
      let el = document.getElementById('shareCard'); if (el) el.remove();
      el = document.createElement('div'); el.id = 'shareCard';
      el.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:630px;z-index:99999;background:#1c120b;display:flex;overflow:hidden';
      el.innerHTML = `<img src="${hero}" style="height:630px;width:585px;image-rendering:pixelated;flex:none;border-right:6px solid #000">`
        + `<div style="flex:1;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:0 44px;background:repeating-linear-gradient(#1c120b 0 4px,#21150d 4px 8px)">`
        + (daily ? line('Daily drive', { s: 7, c: gold, sh: '#000' }) + line('One drive. Four downs.', { s: 3, c: w }, 30) + line('The same defense for everyone today.', { s: 2, c: dim }, 20)
            + `<div class="dds" style="margin:34px 0 0;gap:14px;justify-content:flex-start">${tile('ok', '1st', '+7') + tile('nil', '2nd', 'INC') + tile('ok', '3rd', '+12') + tile('td', '4th', 'TD')}</div>` + line('Can you score?', { s: 4, c: gold }, 34)
          : line('Call the plays.', { s: 5, c: gold, sh: '#000' }) + line('Out-guess your cousin.', { s: 3, c: w }, 30) + line('Win the Turkey Bowl.', { s: 3, c: w }, 18)
            + line('A retro backyard football strategy game.', { s: 2, c: dim }, 40) + line('Free. Play in your browser.', { s: 3, c: gold }, 30))
        + `</div>`;
      document.body.appendChild(el);
    }, [hero, daily]);
    await L.sleep(300);
    await page.screenshot({ path: path.join(ROOT, 'assets', file), clip: { x: 0, y: 0, width: 1200, height: 630 } });
    console.log('assets/' + file);
  }
  await t.browser.close();
})().catch(e => { console.error(e); process.exit(1); });
