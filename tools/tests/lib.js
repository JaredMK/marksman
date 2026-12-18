// Shared by the UI tests: open the game in headless Chromium without a web server, and never write to production.
// The repo is served from disk under a fake origin with the GitHub Pages path (/marksman/...), and analytics are answered with a fake 201.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), ORIGIN = 'http://tb.test', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
async function open({ page: pg = 'play', width = 390, height = 844, seedStorage, offline = true, events = r => r.fulfill({ status: 201, body: '' }) } = {}) {      // offline: no Supabase, no PeerJS (the admin rules fall back to their defaults)
  const browser = await chromium.launch(), ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true });
  await ctx.route('**/rest/v1/events**', events);      // analytics: never reach the production table
  if (offline) { await ctx.route(/supabase\.co\/(?!rest\/v1\/events)/, r => r.fulfill({ status: /\/events/.test(r.request().url()) ? 201 : 200, contentType: 'application/json', body: '[]' })); await ctx.route(/unpkg\.com/, r => r.abort()); }
  await ctx.route(ORIGIN + '/**', r => {
    let p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/marksman/, ''); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  });
  if (seedStorage) await ctx.addInitScript(s => { if (!sessionStorage.getItem('tb.seeded')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('tb.seeded', '1'); } }, seedStorage);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e))); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(`${ORIGIN}/marksman/${pg}/`); await page.waitForFunction(() => window.BB && BB.ui);
  return { browser, page, errors, phase: () => page.evaluate(() => BB.ui.phase) };
}
// click a visible, enabled button by its action name (data-a), optionally its value (data-v)
async function act(page, a, v) {
  const sel = `[data-a="${a}"]` + (v != null ? `[data-v="${v}"]` : '');
  const ok = await page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(b => b.offsetParent && !b.disabled); if (!b) return false; b.click(); return true; }, sel);
  if (!ok) throw new Error('no button ' + sel); return ok;
}
// run an action that the game takes from a canvas tap (a read, a ball carrier): a throwaway button with that data-a goes through the same click handler
const fire = (page, a, v) => page.evaluate(([a, v]) => { const b = document.createElement('button'); b.dataset.a = a; if (v != null) b.dataset.v = v; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); }, [a, v]);
const buttons = page => page.evaluate(() => [...document.querySelectorAll('[data-a]')].filter(b => b.offsetParent && !b.disabled).map(b => b.dataset.a + (b.dataset.v != null ? ':' + b.dataset.v : '') + (b.classList.contains('go') ? '*' : '')));
// Press the highlighted (go) button over and over, and fill in whatever the plan still needs: a go route for each receiver, zone for each
// defender, and reads until the preview shows a catch. Stops when until() is true. Returns the phases seen, in order.
async function autoPlay(page, until, { maxSteps = 600, log = false } = {}) {
  let last = '', stuck = 0; const seen = [];
  for (let i = 0; i < maxSteps; i++) {
    const ph = await page.evaluate(() => BB.ui.phase); if (seen[seen.length - 1] !== ph) { seen.push(ph); if (log) console.log('  ' + ph); }
    if (await page.evaluate(until)) return seen;
    const b = await buttons(page), key = ph + b.join(' ');
    stuck = key === last ? stuck + 1 : 0; last = key;
    if (stuck > 40) throw new Error(`stuck in ${ph}: ${b.join(' ')}`);
    if (stuck >= 1) {
      const st = await page.evaluate(() => ({ step: BB.ui.step, n: BB.ui.offPlan ? BB.ui.offPlan.players.length : 0 }));
      if (ph === 'planOff' && st.step === 'qb') { const r = 1 + ((stuck - 1) % (st.n - 1)); await fire(page, 'read', r); if (stuck > 1) await fire(page, 'read', r); }      // try each receiver as the 1st read
      else { const o = b.filter(x => /^(preset:go|dmode:1)$/.test(x)); if (o.length) await act(page, ...o[0].split(':')); }
      await sleep(120);
    }
    const go = b.find(x => x.endsWith('*')); if (!go) { await sleep(300); continue; }
    await act(page, ...go.slice(0, -1).split(':')); await sleep(250);
  }
  throw new Error('autoPlay ran out of steps; phases: ' + seen.join(' > '));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function done(errors, browser, ok, msg) { browser.close(); if (errors.length) { console.error('Page errors:\n' + errors.slice(0, 10).join('\n')); ok = false; } console.log((ok ? 'PASS ' : 'FAIL ') + msg); process.exit(ok ? 0 : 1); }
module.exports = { open, act, fire, buttons, autoPlay, sleep, done, ORIGIN };
