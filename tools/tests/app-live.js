// The iOS app's shell (app/src/app.js) in headless Chromium: the app's files are built into a temp folder and served under a fake
// origin, and the website's page is whatever each step says it is. Checks that the app starts on the copy it was built with, picks up
// a newer page from the website on the next start, and falls back when that page is broken, not the game, or needs a newer app.
// Also fails if play/index.html stops being something the shell can run (app/scripts/build.js checkPage).
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), { build } = require(path.join(ROOT, 'app/scripts/build.js'));
const APP = 'http://app.test', WEB = 'https://jaredmk.github.io/marksman/play/index.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tbapp-')), out = path.join(tmp, 'www'), peer = path.join(tmp, 'peer.js'); fs.writeFileSync(peer, '/* PeerJS stub */');
  const page0 = fs.readFileSync(path.join(ROOT, 'play/index.html'), 'utf8'); build({ out, peer });
  const marked = n => page0.replace("<script>\n'use strict';", `<script>\n'use strict'; window.TB_MARK = ${n};`);
  if (marked(2) === page0) throw new Error('could not mark the page');
  let web = null, fetched = 0;      // null: no network
  const fails = [], check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) fails.push(what); };

  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.route(/supabase\.co/, r => r.fulfill({ status: /\/events/.test(r.request().url()) ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await ctx.route(WEB, r => { fetched++; web == null ? r.abort() : r.fulfill({ status: 200, body: web, headers: { 'content-type': 'text/html', 'access-control-allow-origin': '*' } }); });
  await ctx.route(APP + '/**', r => {
    let p = new URL(r.request().url()).pathname; if (p === '/') p = '/index.html';
    const f = path.join(out, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  // one start of the app; then wait for its look at the website to finish (a real app looks 4 s after starting)
  const launch = async () => {
    const before = fetched; errors.length = 0;
    await page.goto(APP + '/'); await page.waitForFunction(() => window.TB_APP && window.BB && BB.ui && document.getElementById('app'), null, { timeout: 15000 });
    await page.waitForFunction(n => n, fetched > before || await page.waitForTimeout(4600).then(() => fetched > before || true));
    await page.waitForTimeout(700);
    return page.evaluate(() => ({ page: TB_APP.page, mark: window.TB_MARK || 0, phase: BB.ui.phase, platform: window.TB_PLATFORM, buttons: document.querySelectorAll('#app button').length, css: [...document.styleSheets].length, canvas: !!document.querySelector('canvas'), bad: localStorage.getItem('tbapp.bad') }));
  };

  let s = await launch();
  check(s.page === 'bundle' && s.phase === 'title' && s.platform === 'ios' && s.canvas && s.buttons > 0 && s.css >= 2 && !errors.length, 'offline first start: the built-in game runs, title screen up' + (errors.length ? ' (' + errors[0] + ')' : ''));
  const inv = await page.evaluate(() => window.TB_INVITE_BASE);
  check(inv === 'https://jaredmk.github.io/marksman/play/', 'invite links point at the website');

  web = page0; s = await launch(); s = await launch();
  check(s.page === 'bundle', 'website same as the built-in game: nothing swapped');

  web = marked(2); s = await launch();
  check(s.page === 'bundle' && s.mark === 0, 'a newer page is downloaded but not swapped in mid-session');
  s = await launch();
  check(s.page !== 'bundle' && s.mark === 2 && s.phase === 'title' && !errors.length, 'next start runs the newer page');
  web = null; s = await launch();
  check(s.mark === 2, 'and keeps running it offline');

  web = '<html><body>Sign in to this Wi-Fi network</body></html>'; s = await launch(); s = await launch();
  check(s.mark === 2, 'a page that is not the game is ignored');
  web = marked(3).replace('name="tb-shell" content="1"', 'name="tb-shell" content="99"'); s = await launch(); s = await launch();
  check(s.mark === 2, 'a page that needs a newer app is ignored');

  web = page0.replace("<script>\n'use strict';", "<script>\n'use strict'; window.TB_MARK = 4; throw new Error('broken push');"); s = await launch();
  check(s.mark === 2, 'a broken page is downloaded...');
  s = await launch();
  check(s.page === 'bundle' && s.mark === 0 && s.phase === 'title' && !!s.bad, '...fails to start, and the app restarts on the built-in game');
  s = await launch();
  check(s.page === 'bundle' && s.mark === 0, 'the broken page is not tried again');

  web = marked(5); s = await launch(); s = await launch();
  check(s.mark === 5, 'the next good push is picked up');

  await page.evaluate(() => localStorage.setItem('turkeybowl.cfg', JSON.stringify({ profile: 'live', version: 9, settings: { appLive: 0 } })));
  await ctx.route(/supabase\.co\/rest\/v1\/game_config/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ profile: 'live', version: 9, settings: { appLive: 0 } }]) }));
  s = await launch();
  check(s.page === 'bundle' && s.mark === 0, 'admin switch off: the built-in game runs');
  await ctx.unroute(/supabase\.co\/rest\/v1\/game_config/); await page.evaluate(() => localStorage.removeItem('turkeybowl.cfg'));

  // a new App Store build (a different built-in page) drops what the old build downloaded
  fs.writeFileSync(path.join(tmp, 'page6.html'), marked(6)); build({ out, peer, page: path.join(tmp, 'page6.html') }); web = null;
  s = await launch();
  check(s.page === 'bundle' && s.mark === 6, 'after an app update the new built-in game runs, not the old download');

  await browser.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log((fails.length ? 'FAIL ' : 'PASS ') + 'app live updates' + (fails.length ? ': ' + fails.join('; ') : '')); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL app live updates'); process.exit(1); });
