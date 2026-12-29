// The menus: few choices, one gold button a screen, and a way back from each.   Run: node tools/tests/menus.js
const assert = require('node:assert/strict'), L = require('./lib');
const known = { turkeybowl: '{"tutDone":true,"seenWish":true,"ver":4}' };
const saved = mode => ({ 'turkeybowl.game': JSON.stringify({ v: 1, mode, gid: 'savedgame1', downs: 3, game: { deal: 5, score: [1, 0], offense: 0, down: 2, los: 22, teams: ['pie', 'gravy'], cpu: mode === 'cpu' ? { side: 1, level: 'easy' } : null, win: 'tds' } }) });
async function check(seedStorage, f, size) {
  const t = await L.open({ seedStorage, ...size }), { page } = t, list = async () => (await L.buttons(page)).filter(b => b !== 'pause');
  try { await L.sleep(300); await f(page, async (want, why) => { const b = await list(); assert.deepEqual(b, want, why); assert.ok(b.filter(x => x.endsWith('*')).length <= 1, 'one gold button'); }, t); assert.deepEqual(t.errors, []); } finally { await t.browser.close(); }
}
(async () => {
  await Promise.all([
    check(null, async (page, is) => {
      await is(['quickStart*', 'friend', 'how'], 'first visit'); await L.act(page, 'friend');
      await is(['netHost*', 'netJoinView', 'ppView', 'turns', 'netMenu'], 'a newcomer can type a code'); }),
    check(known, async (page, is, t) => {
      const home = ['levels*', 'friend', 'tour', 'daily', 'settings']; await is(home, 'main menu');
      for (const [a, back] of [['levels', 'menu'], ['friend', 'netMenu'], ['tour', 'menu'], ['daily', 'menu'], ['settings', 'settingsX']]) { await L.act(page, a); assert.ok((await L.buttons(page)).includes(back), a + ' has Back'); await L.act(page, back); await is(home, 'back from ' + a); }
      await L.act(page, 'friend'); await L.act(page, 'turns'); await L.act(page, 'onBack'); assert.equal(await t.phase(), 'net');
      await L.act(page, 'netMenu'); await L.act(page, 'levels'); await is(['quick:easy*', 'menu'], 'locked levels cannot be tapped');
      await L.act(page, 'quick', 'easy'); assert.deepEqual(await page.evaluate(() => [BB.game.mode, BB.game.cpu.level]), ['cpu', 'easy'], 'a level starts the game'); }),
    check({ ...known, ...saved('cpu') }, async (page, is) => {
      await is(['saveGo*', 'levels', 'friend', 'tour', 'daily', 'settings'], 'a saved Quick play game'); await L.act(page, 'levels'); await L.act(page, 'menu');
      assert.ok(await page.evaluate(() => localStorage.getItem('turkeybowl.game')), 'New, then Back, keeps the save'); await L.act(page, 'saveGo'); assert.deepEqual(await page.evaluate(() => BB.game.score), [1, 0]); }),
    check({ ...known, ...saved('pvp') }, async (page, is) => { await is(['levels', 'saveGo*', 'friend', 'tour', 'daily', 'settings'], 'a saved Pass & play game'); }),
    check(known, async page => {      // a small phone: every button is on the screen, or can be scrolled to
      for (const path of [[], ['levels'], ['friend'], ['friend', 'ppView'], ['tour'], ['settings']]) {
        for (const a of path) await L.act(page, a); await L.sleep(100);
        const off = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent && b.dataset.a !== 'pause').filter(b => { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight; }).map(b => b.dataset.a));
        assert.deepEqual(off, [], path.join(' > ')); await page.reload(); await page.waitForFunction(() => window.BB && BB.ui); await L.sleep(200); } }, { width: 320, height: 568 }),
  ]);
  console.log('PASS menus: choices, saved games, Back, and a small phone');
})().catch(e => { console.error(e); process.exit(1); });
