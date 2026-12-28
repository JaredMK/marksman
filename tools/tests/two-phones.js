// A live room between two phones, over the real PeerJS and WebRTC. The matchmaking server is a stand-in written here (same messages as
// PeerServer), so nothing leaves this machine, and a phone can be "put away" the way iOS does it: its line to the server is cut while the page stays.
// Run: node tools/tests/two-phones.js      (SHOTS=dir also writes screenshots)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { open, act, fire, autoPlay, sleep } = require('./lib.js');
const ROOT = path.resolve(__dirname, '../..');
async function peerJS() {      // the library: from app/node_modules or PEERJS=file, or the address the game itself uses
  for (const f of [process.env.PEERJS, path.join(ROOT, 'app/node_modules/peerjs/dist/peerjs.min.js')]) if (f && fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  const url = fs.readFileSync(path.join(ROOT, 'play/index.html'), 'utf8').match(/https:\/\/unpkg\.com\/peerjs[^']+/)[0], r = await fetch(url);
  if (!r.ok) throw new Error('could not fetch ' + url); return r.text();
}
function matchmaker() {
  const on = new Map(), wait = [];      // peer id -> { ws, token }; offers for someone who is not there are kept 5 s, then answered EXPIRE
  const S = { on, away: new Set(), deaf: new Set(),
    async attach(page, name) {
      await page.context().route(/0\.peerjs\.com/, r => r.fulfill({ status: 200, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'guest-' + Math.random().toString(36).slice(2) }));
      await page.context().routeWebSocket(/0\.peerjs\.com/, ws => {
        const q = new URL(ws.url()).searchParams, id = q.get('id'), token = q.get('token'), tell = m => ws.send(JSON.stringify(m));
        if (S.away.has(name)) return void ws.close();
        const was = on.get(id); if (was && was.token !== token) { tell({ type: 'ID-TAKEN', payload: { msg: 'ID is taken' } }); return void ws.close(); }
        const me = { ws, token, name, tell }; on.set(id, me); tell({ type: 'OPEN' });
        for (const w of wait.filter(w => w.m.dst === id)) { wait.splice(wait.indexOf(w), 1); clearTimeout(w.t); tell(w.m); }
        ws.onMessage(raw => { const m = JSON.parse(raw); if (m.type === 'HEARTBEAT' || !m.dst) return; m.src = id; const to = on.get(m.dst); if (to) return S.deaf.has(to.name) ? undefined : to.tell(m);
          if (m.type === 'LEAVE' || m.type === 'EXPIRE') return;
          const w = { m, t: setTimeout(() => { wait.splice(wait.indexOf(w), 1); const s = on.get(id); if (s) s.tell({ type: 'EXPIRE', src: m.dst, dst: id }); }, 5000) }; wait.push(w); });
        ws.onClose(() => { if (on.get(id) === me) on.delete(id); });
      });
    },
    async putAway(page, name, quiet) {      // the person switches to Messages. quiet: the server has not noticed yet, so what it is sent for this phone is lost
      S.away.add(name); if (quiet) S.deaf.add(name); await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      if (!quiet) for (const [id, c] of [...on]) if (c.name === name) { on.delete(id); await c.ws.close(); } },
    async back(page, name) { S.away.delete(name); S.deaf.delete(name); await page.evaluate(() => { delete document.visibilityState; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); }); } };
  return S;
}
(async () => {
  const lib = await peerJS(), bad = [], errors = [], ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad.push(m); };
  async function phones(opts = {}) {
    const S = matchmaker(), P = {};
    for (const n of ['host', 'guest']) { const g = await open(); P[n] = g; await S.attach(g.page, n);
      await g.page.context().route(/unpkg\.com/, r => r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: lib }));
      await g.page.addInitScript(s => { window.SHARED = []; navigator.share = s ? d => { window.SHARED.push(d); return Promise.resolve(); } : undefined; }, !opts.noShare);
      await g.page.reload(); await g.page.waitForFunction(() => window.BB && BB.ui); }
    const h = P.host.page, u = P.guest.page;
    await fire(h, 'friend'); await act(h, 'netHost'); const code = await h.waitForFunction(() => BB.ui.net && BB.ui.net.code).then(x => x.jsonValue());
    return { S, h, u, code, errs: [P.host.errors, P.guest.errors], end: async () => { errors.push(...P.host.errors, ...P.guest.errors); await P.host.browser.close(); await P.guest.browser.close(); } };
  }
  const link = (u, code) => u.goto(`http://tb.test/marksman/play/?room=${code}`).then(() => u.waitForFunction(() => window.BB && BB.ui));
  const began = (p, ms = 20000) => p.waitForFunction(() => BB.game.mode === 'net' && BB.ui.phase !== 'net', null, { timeout: ms }).then(() => true, () => false);
  const say = p => p.evaluate(() => JSON.stringify({ phase: BB.ui.phase, net: BB.ui.net }));
  const shot = (p, n) => process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }) : null;
  const cases = {
    async 'both phones stay on the game'() { const g = await phones(); await link(g.u, g.code); await act(g.u, 'netJoin'); ok(await began(g.h) && await began(g.u), 'the link starts a game on both phones'); await g.end(); },
    async 'the host goes to Messages to send the link'() {
      const g = await phones(); await g.S.putAway(g.h, 'host'); await sleep(800); await link(g.u, g.code); await act(g.u, 'netJoin'); await sleep(7000);
      const t = await say(g.u); ok(/"view":"joining"/.test(t), 'the friend is told to wait, not turned away: ' + t); await shot(g.u, 'guest-waiting');
      await g.S.back(g.h, 'host'); ok(await began(g.h) && await began(g.u), 'the game starts when the host comes back, with the same code'); await g.end(); },
    async 'the matchmaking line drops mid-game'() {
      const g = await phones(); await link(g.u, g.code); await act(g.u, 'netJoin'); await began(g.h); await began(g.u); await g.S.putAway(g.h, 'host'); await g.S.back(g.h, 'host'); await sleep(1500);
      ok(await g.h.evaluate(() => BB.ui.paused !== 'lost' && BB.ui.phase !== 'netmsg'), 'the game between the two phones carries on'); await g.end(); },
    async 'the server has not noticed the host is away'() {
      const g = await phones(); await g.S.putAway(g.h, 'host', true); await link(g.u, g.code); await act(g.u, 'netJoin'); await g.u.waitForFunction(() => /Still trying/.test(BB.ui.net && BB.ui.net.msg), null, { timeout: 25000 });
      await g.S.back(g.h, 'host'); ok(await began(g.h) && await began(g.u), 'the friend keeps trying and gets in'); await g.end(); },
    async 'a code typed by hand, a down played, and a phone that comes back'() {
      const g = await phones(); await fire(g.u, 'friend'); await act(g.u, 'netJoinView'); await g.u.fill('#code', g.code.toLowerCase()); await act(g.u, 'netJoin'); ok(await began(g.h) && await began(g.u), 'a typed code joins');
      const res = () => BB.ui.phase === 'result'; await Promise.all([g.h, g.u].map(p => autoPlay(p, res))); const score = p => p.evaluate(() => JSON.stringify([BB.game.score, BB.game.down, BB.game.los])); ok(await score(g.h) === await score(g.u), 'both see the same result of the first play');
      const third = await open(); await g.S.attach(third.page, 'third'); await third.page.context().route(/unpkg\.com/, r => r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: lib }));
      await link(third.page, g.code); await act(third.page, 'netJoin'); ok(await third.page.waitForFunction(() => /already has two/.test(BB.ui.net && BB.ui.net.msg), null, { timeout: 15000 }).then(() => true, () => false), 'a third phone is told the game is full'); await third.browser.close();
      await g.S.putAway(g.h, 'host'); await g.S.back(g.h, 'host'); await g.u.goto('http://tb.test/marksman/play/'); await g.u.waitForSelector('[data-a="rejoin"]', { timeout: 15000 }); await act(g.u, 'rejoin');
      ok(await began(g.u) && await g.h.evaluate(() => BB.ui.paused !== 'lost'), 'after a reload the friend can rejoin, even if the host had switched apps'); await g.end(); },
    async 'sending the invite'() {
      const g = await phones(); await act(g.h, 'netSend'); const s = await g.h.evaluate(() => SHARED[0]); ok(s && s.url.endsWith('/play/?room=' + g.code) && s.text.includes(g.code), 'Send invite opens the share sheet with the link and the code: ' + JSON.stringify(s)); await shot(g.h, 'host-room');
      await act(g.h, 'netCopy'); ok(await g.h.waitForSelector('text=/./').then(() => g.h.waitForFunction(() => BB.ui.net.copied)).then(() => true), 'Copy link copies it'); await g.end();
      const d = await phones({ noShare: true }); ok(await d.h.evaluate(() => !document.querySelector('[data-a="netSend"]') && !!document.querySelector('[data-a="netCopy"]')), 'without a share sheet there is only Copy'); await d.end(); },
    async 'a wrong code, then Cancel'() {
      const g = await phones(); await link(g.u, 'ZZZZ'); await act(g.u, 'netJoin'); await g.u.waitForFunction(() => /Check the code/.test(BB.ui.net && BB.ui.net.msg), null, { timeout: 15000 }); await shot(g.u, 'guest-wrong-code'); await act(g.u, 'netCancel'); await sleep(3000);
      ok(await g.u.evaluate(() => BB.ui.net.view === 'menu'), 'Cancel stops the search'); ok(![...g.S.on.values()].some(c => c.name === 'guest'), 'and closes its line'); await g.end(); },
  };
  const only = process.argv[2]; const names = Object.keys(cases).filter(n => !only || n.includes(only)); await Promise.all([0, 1, 2].map(async () => { for (let n; (n = names.shift());) try { await cases[n](); } catch (e) { ok(false, n + ': ' + String(e.stack || e).slice(0, 400)); } }));
  if (errors.length) console.error('Page errors:\n' + errors.slice(0, 10).join('\n'));
  const pass = !bad.length && !errors.length; console.log((pass ? 'PASS ' : 'FAIL ') + 'two phones find each other and stay together'); process.exit(pass ? 0 : 1);
})();
