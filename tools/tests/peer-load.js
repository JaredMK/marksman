// PeerJS (live rooms) is fetched only when a live room is wanted: not at the title, once from Play a friend, again after a failed try,
// from inside the iPhone app when the app runs the page, and never into a room that was given up while it loaded.   Run: node tools/tests/peer-load.js
const { open, fire, sleep, done } = require('./lib.js');
const STUB = `window.Peer = class { constructor(id) { (window.PEERS = window.PEERS || []).push(id); this.h = {}; setTimeout(() => this.h.open && this.h.open(), 20); } on(e, f) { this.h[e] = f; } connect() { return { on() {} }; } destroy() {} };`;
async function start(answer, app) {
  const g = await open(), asked = [];
  await g.page.context().route(/peerjs\.min\.js/, async r => { asked.push(r.request().url()); await answer(r, asked.length); });
  if (app) await g.page.addInitScript(() => { window.TB_APP = { shell: 1, page: 'bundle' }; });
  await g.page.reload(); await g.page.waitForFunction(() => window.BB && BB.ui); await sleep(500);
  return { ...g, asked, net: () => g.page.evaluate(() => ({ view: BB.ui.net && BB.ui.net.view, code: BB.ui.net && BB.ui.net.code, peers: (window.PEERS || []).length })) };
}
const js = { status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: STUB };
(async () => {
  const bad = [], errors = [], ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad.push(m); };
  const end = async g => { errors.push(...g.errors); await g.browser.close(); };
  const cases = [async () => {
    const g = await start(r => r.fulfill(js)); ok(g.asked.length === 0, 'the title screen does not fetch PeerJS');
    await fire(g.page, 'friend'); await sleep(300); ok(g.asked.length === 1 && /^https:\/\/unpkg\.com\//.test(g.asked[0]), 'Play a friend fetches it from unpkg');
    await fire(g.page, 'netHost'); await sleep(300); const n = await g.net(); ok(n.peers === 1 && /^[A-Z]{4}$/.test(n.code || ''), 'Create game opens a room with a code'); ok(g.asked.length === 1, 'it is fetched once'); await end(g);
  }, async () => {
    const g = await start((r, n) => n < 3 ? r.abort() : r.fulfill(js)); await fire(g.page, 'friend'); await sleep(300);
    await fire(g.page, 'netHost'); await sleep(300); ok((await g.net()).view === 'error' && (await g.net()).peers === 0, 'no connection: no room, and the game says so');
    await fire(g.page, 'netHost'); await sleep(300); ok((await g.net()).peers === 1, 'trying again once the connection is back works'); await end(g);
  }, async () => {
    const g = await start(async r => { await sleep(700); await r.fulfill(js); }); await fire(g.page, 'netHost'); await sleep(100); await fire(g.page, 'netMenu'); await sleep(1200);
    ok((await g.net()).peers === 0, 'a room given up while PeerJS loads never opens'); await end(g);
  }, async () => {
    const g = await start(r => r.fulfill(js), true); await fire(g.page, 'friend'); await sleep(300);
    ok(g.asked.length === 1 && /\/play\/vendor\/peerjs\.min\.js$/.test(g.asked[0]), 'in the iPhone app it comes from inside the app'); await end(g);
  }];
  await Promise.all(cases.map(c => c()));
  done(errors, { close() {} }, !bad.length, 'PeerJS loads when a live room needs it');
})();
