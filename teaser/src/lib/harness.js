// Teaser capture harness: opens the game headless from the repo on disk (never touches production),
// with a seeded Math.random, an optional stepped clock, and the game's own audio rendered offline in step with the frames.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
// The repository to serve: TB_REPO, or the checkout this folder sits in (teaser/src/lib is three levels down).
const ROOT = process.env.TB_REPO || path.resolve(__dirname, '../../..'), ORIGIN = 'http://tb.test';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function open({ width = 443, height = 960, dsf = 2, query = '', storage = {}, seed = 7, clock = false, audio = false, maxSec = 150, pg = 'play', t0 = '2026-11-26T15:10:00', insets = null, patch = [] } = {}) {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dsf, hasTouch: true });
  await ctx.route('**/rest/v1/events**', r => r.fulfill({ status: 201, body: '' }));
  await ctx.route(/supabase\.co\/(?!rest\/v1\/events)/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.route(/unpkg\.com/, r => r.abort());
  await ctx.route(ORIGIN + '/**', r => {
    let p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/marksman/, ''); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' });
    let body = fs.readFileSync(f);
    if (patch.length && p.endsWith('play/index.html')) { let t = body.toString('utf8'); for (const [a, b] of patch) { if (!t.includes(a)) throw new Error('patch target not found: ' + a.slice(0, 60)); t = t.replace(a, b); } body = Buffer.from(t); }
    if (insets && p.endsWith('index.html')) body = Buffer.from(body.toString('utf8').replace(/env\(safe-area-inset-top\)/g, insets.top + 'px').replace(/env\(safe-area-inset-bottom\)/g, insets.bottom + 'px'));
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  });
  // seeded randomness + saved settings + (optional) offline audio, all before the game's own script runs
  await ctx.addInitScript(([storage, seed, audio, maxSec]) => {
    let a = seed >>> 0; Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__reseed = s => { a = s >>> 0; };
    if (!sessionStorage.getItem('tb.seeded')) { for (const k in storage) localStorage.setItem(k, storage[k]); sessionStorage.setItem('tb.seeded', '1'); }
    if (audio) {
      const SR = 48000, Real = window.OfflineAudioContext; let oac = null, started = false, done = null;
      const make = () => { oac = new Real(2, SR * maxSec, SR);
        return new Proxy(oac, { get(o, k) { if (k === 'state') return 'running'; if (k === 'resume' || k === 'suspend' || k === 'close') return () => Promise.resolve(); const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }, set(o, k, v) { o[k] = v; return true; } }); };
      const fac = make();
      window.AudioContext = window.webkitAudioContext = function () { return fac; };
      window.__audioStep = async tNext => { const p = oac.suspend(tNext); if (!started) { started = true; done = oac.startRendering(); } else oac.resume(); await p; return oac.currentTime; };
      window.__audioEnd = async tEnd => {      // render out, return 16-bit stereo PCM (base64) up to tEnd
        if (!started) { started = true; done = oac.startRendering(); } else oac.resume();
        const buf = await done, n = Math.min(buf.length, Math.round(tEnd * SR)), L = buf.getChannelData(0), Rr = buf.getChannelData(1), out = new Int16Array(n * 2);
        let peak = 0; for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); out[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; out[2 * i + 1] = Math.max(-1, Math.min(1, Rr[i])) * 32767; }
        const u8 = new Uint8Array(out.buffer); let s = ''; const CH = 0x8000; for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
        window.__pcm = btoa(s); return { n, peak, len: window.__pcm.length };
      };
    }
  }, [storage, seed, audio, maxSec]);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e))); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  const T0 = new Date(t0).getTime();
  if (clock) await page.clock.install({ time: T0 });
  await page.goto(`${ORIGIN}/marksman/${pg}/${query}`); await page.waitForFunction(() => window.BB && BB.ui);
  if (clock) await page.clock.pauseAt(T0 + 1000);
  // log every sound the game plays, with the frame it happened on
  await page.evaluate(() => { window.__sfx = []; window.__frame = 0; const o = BB.sfx.play; BB.sfx.play = function (n) { window.__sfx.push([window.__frame, n]); return o.call(this, n); }; });
  return { browser, ctx, page, errors, T0 };
}
const act = async (page, a, v) => { const sel = `[data-a="${a}"]` + (v != null ? `[data-v="${v}"]` : '');
  const ok = await page.evaluate(s => { const b = [...document.querySelectorAll(s)].find(b => b.offsetParent && !b.disabled); if (!b) return false; b.click(); return true; }, sel); if (!ok) throw new Error('no button ' + sel); };
const fire = (page, a, v) => page.evaluate(([a, v]) => { const b = document.createElement('button'); b.dataset.a = a; if (v != null) b.dataset.v = v; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); }, [a, v]);
const buttons = page => page.evaluate(() => [...document.querySelectorAll('[data-a]')].filter(b => b.offsetParent && !b.disabled).map(b => b.dataset.a + (b.dataset.v != null ? ':' + b.dataset.v : '') + (b.classList.contains('go') ? '*' : '')));
module.exports = { open, act, fire, buttons, sleep, ROOT, ORIGIN };
