// A "take": the game filmed frame by frame on a stepped clock, with its own sound rendered in step.
const fs = require('fs'), path = require('path');
const H = require('./harness.js');
const FPS = 30, DT = 1000 / FPS;

class Take {
  constructor(h, dir, { shoot = true } = {}) { Object.assign(this, h); this.dir = dir; this.n = 0; this.marks = {}; this.shoot = shoot; this.hot = { x: -100, y: -100, a: 0, s: 1, down: false, ring: 0 }; this.pending = [];
    if (shoot) fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
  async init() {
    this.cdp = await this.ctx.newCDPSession(this.page);
    await this.page.evaluate(() => {
      const d = document.createElement('div'); d.id = '__hot'; d.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;z-index:2147483647;opacity:0;background:rgba(255,255,255,.38);box-shadow:0 0 0 2px rgba(255,255,255,.95),0 0 0 4px rgba(0,0,0,.35),0 2px 10px rgba(0,0,0,.35)';
      const r = document.createElement('div'); r.id = '__ring'; r.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;z-index:2147483646;opacity:0;box-shadow:0 0 0 3px rgba(255,255,255,.9)';
      document.body.appendChild(r); document.body.appendChild(d);
      const seen = new WeakMap();
      window.__sync = (now, hot) => {      // CSS animations follow the stepped clock too; and the touch marker is placed
        for (const a of document.getAnimations()) { if (!seen.has(a)) seen.set(a, now); try { a.pause(); a.currentTime = now - seen.get(a); } catch (e) {} }
        d.style.transform = `translate(${hot.x}px,${hot.y}px) scale(${hot.s})`; d.style.opacity = hot.a;
        r.style.transform = `translate(${hot.rx}px,${hot.ry}px) scale(${hot.rs})`; r.style.opacity = hot.ra;
      };
    });
  }
  mark(name) { this.marks[name] = this.n; return this.n; }
  // off camera: let the game run for ms with the sound off (nothing is filmed, the take's own clock does not move)
  async skip(ms) { await this.page.evaluate(() => { window.__snd = BB.set.sound; BB.set.sound = false; }); for (let t = 0; t < ms; t += 250) await this.page.clock.runFor(Math.min(250, ms - t)); await this.page.evaluate(() => { BB.set.sound = window.__snd; }); }
  async skipUntil(fn, maxMs = 60000, arg) { await this.page.evaluate(() => { window.__snd = BB.set.sound; BB.set.sound = false; }); let ok = false; for (let t = 0; t < maxMs; t += 100) { if (await this.page.evaluate(fn, arg)) { ok = true; break; } await this.page.clock.runFor(100); } await this.page.evaluate(() => { BB.set.sound = window.__snd; }); if (!ok) throw new Error('skipUntil: timed out'); }
  // advance the world by k frames, filming each
  async f(k = 1) {
    for (let i = 0; i < k; i++) {
      const t = this.n / FPS;
      if (this.audio !== false) await this.page.evaluate(([t, n]) => { window.__frame = n; return window.__audioStep && t > 0 ? window.__audioStep(t) : 0; }, [t, this.n]);
      await this.page.clock.runFor(DT);
      { const blank = await this.page.evaluate(() => { const c = document.getElementById('cv'); if (!c || !c.offsetParent || c.width < 5 || !window.BB || !/^(form|plan|play|result|think|g2|wish|walk)/.test(BB.ui.phase)) return false; try { return c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] === 0; } catch (e) { return false; } });
        if (blank && !this.wasBlank) { this.blanks = (this.blanks || 0) + 1; await this.page.clock.runFor(17); } this.wasBlank = blank; }
      const h = this.hot;      // the touch marker: eases in on a press, a ring spreads on release
      if (h.down) { h.a = Math.min(1, h.a + 0.34); h.s = Math.max(1, h.s - 0.12); } else { h.a = Math.max(0, h.a - 0.25); }
      if (h.ring > 0) { h.ring++; if (h.ring > 9) h.ring = 0; }
      const ra = h.ring ? Math.max(0, 0.9 - h.ring * 0.1) : 0, rs = h.ring ? 1 + h.ring * 0.13 : 1;
      await this.page.evaluate(([now, hot]) => window.__sync(now, hot), [this.n * DT, { x: h.x, y: h.y, a: h.a, s: h.s, rx: h.rx || 0, ry: h.ry || 0, ra, rs }]);
      if (this.shoot) fs.writeFileSync(path.join(this.dir, `f_${String(this.n).padStart(5, '0')}.png`), await this.page.screenshot({ type: 'png' }));
      this.n++;
    }
  }
  // touch helpers (real pointer events, with the marker)
  async press(x, y) { const h = this.hot; h.x = x; h.y = y; h.down = true; h.s = 1.35; await this.page.mouse.move(x, y); await this.page.mouse.down(); }
  async moveTo(x, y) { this.hot.x = x; this.hot.y = y; await this.page.mouse.move(x, y); }
  async release() { const h = this.hot; h.down = false; h.ring = 1; h.rx = h.x; h.ry = h.y; await this.page.mouse.up(); }
  async tap(x, y, hold = 3) { await this.press(x, y); await this.f(hold); await this.release(); }
  async center(sel) { const b = await this.page.evaluate(s => { const e = [...document.querySelectorAll(s)].find(b => b.offsetParent && !b.disabled); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!b) throw new Error('nothing to tap: ' + sel); return b; }
  async tapBtn(a, v, hold = 3) { const [x, y] = await this.center(`[data-a="${a}"]` + (v != null ? `[data-v="${v}"]` : '')); await this.tap(x, y, hold); }
  // a field point (yards) in page pixels
  async fieldPx(p) { return this.page.evaluate(p => { const s = BB.toScreen(p), r = document.getElementById('cv').getBoundingClientRect(); return [r.left + s.x, r.top + s.y]; }, p); }
  // drag through field points over `frames` frames (eased), filming
  async drag(pts, frames, { ease = true, hold = 2, minY = -1e9 } = {}) {      // minY: the finger stops short of the top edge (the game's camera pulls the field on under it)
    const px = []; for (const p of pts) px.push(await this.fieldPx(p));
    const seg = [0]; for (let i = 1; i < px.length; i++) seg.push(seg[i - 1] + Math.hypot(px[i][0] - px[i - 1][0], px[i][1] - px[i - 1][1]));
    const L = seg[seg.length - 1], at = u => { const d = u * L; let i = 1; while (i < seg.length - 1 && seg[i] < d) i++; const k = (d - seg[i - 1]) / Math.max(1e-6, seg[i] - seg[i - 1]); return [px[i - 1][0] + (px[i][0] - px[i - 1][0]) * k, px[i - 1][1] + (px[i][1] - px[i - 1][1]) * k]; };
    await this.press(...px[0]); await this.f(hold);
    for (let k = 1; k <= frames; k++) { let u = k / frames; if (ease) u = u * u * (3 - 2 * u); const sub = 3; for (let q = 1; q <= sub; q++) { let uu = (k - 1 + q / sub) / frames; if (ease) uu = uu * uu * (3 - 2 * uu); const c = at(uu); await this.moveTo(c[0], Math.max(minY, c[1])); } await this.f(1); }
    await this.f(1); await this.release();
  }
  async state() { return this.page.evaluate(() => ({ ph: BB.ui.phase, step: BB.ui.step, sel: BB.ui.sel })); }
  async until(fn, max = 600, arg) { for (let i = 0; i < max; i++) { if (await this.page.evaluate(fn, arg)) return true; await this.f(1); } throw new Error('until: ran out of frames'); }
  async end() {
    const dur = this.n / FPS; let info = null;
    if (this.audio !== false) {
      info = await this.page.evaluate(d => window.__audioEnd(d), dur);
      const b64 = await this.page.evaluate(() => window.__pcm), pcm = Buffer.from(b64, 'base64'), hd = Buffer.alloc(44);
      hd.write('RIFF', 0); hd.writeUInt32LE(36 + pcm.length, 4); hd.write('WAVEfmt ', 8); hd.writeUInt32LE(16, 16); hd.writeUInt16LE(1, 20); hd.writeUInt16LE(2, 22); hd.writeUInt32LE(48000, 24); hd.writeUInt32LE(48000 * 4, 28); hd.writeUInt16LE(4, 32); hd.writeUInt16LE(16, 34); hd.write('data', 36); hd.writeUInt32LE(pcm.length, 40);
      fs.writeFileSync(path.join(this.dir, 'sfx.wav'), Buffer.concat([hd, pcm]));
    }
    const sfx = await this.page.evaluate(() => window.__sfx);
    fs.writeFileSync(path.join(this.dir, 'log.json'), JSON.stringify({ frames: this.n, fps: FPS, marks: this.marks, sfx, audio: info, blanks: this.blanks || 0, errors: this.errors, notes: this.notes || {} }, null, 1));
    await this.browser.close(); return { frames: this.n, marks: this.marks, audio: info, errors: this.errors };
  }
}
module.exports = { Take, FPS, DT, H };
