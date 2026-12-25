// Play by turns: "Report name" on a game or a friend asks "Send report?" first, then sends that player's id (never a name) to the server.
// And the sign-in screen's button is Apple's own look (white, its logo), not a game button.
const assert = require('node:assert/strict');
const L = require('./lib');

(async () => {
  const game = { id: 'game-a', me: 0, status: 'active', rated: true, sent: true, rules: { hours: 24, downs: 20 }, state: { score: [0, 0], used: [0, 0], offense: 0, down: 1, los: 15 }, turn: 1, turn_at: new Date().toISOString(), winner: null, opp: { id: 'u-opp', username: 'Alpha', colors: 1, rating: 1000 } };
  const friends = { friends: [{ id: 'u-fr', username: 'Bravo', colors: 2, rating: 990, status: 'pending', incoming: true }], blocked: [] }, sent = [];
  const t = await L.open({ seedStorage: { turkeybowl: '{"tutDone":true}' } }), { page } = t;
  const say = (re, body) => page.context().route(re, r => { if (/report_username/.test(r.request().url())) sent.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }); });

  await L.act(page, 'friend'); await L.act(page, 'hChal'); await page.waitForSelector('[data-a="onApple"]');      // signed out: the sign-in screen
  const apl = await page.evaluate(() => { const b = document.querySelector('[data-a="onApple"]'), c = getComputedStyle(b), r = b.getBoundingClientRect(); return { bg: c.backgroundColor, svg: !!b.querySelector('svg path'), text: b.textContent, h: r.height, px: !!b.querySelector('img.px') }; });
  assert.deepEqual(apl, { bg: 'rgb(255, 255, 255)', svg: true, text: 'Sign in with Apple', h: apl.h, px: false }); assert.ok(apl.h >= 44, 'the Apple button is at least 44 px tall');
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/sign-in.png' });

  await say(/rest\/v1\/profiles/, [{ id: 'u1', username: 'Me', colors: 0, rating: 1000, wins: 0, games: 0 }]); await say(/rpc\/my_games/, { games: [game] }); await say(/rpc\/my_friends/, friends); await say(/rpc\/report_username/, null);
  await page.evaluate(s => localStorage.setItem('turkeybowl.acct', s), JSON.stringify({ at: 'x', rt: 'x', exp: Date.now() + 9e6, id: 'u1' }));
  await page.goto(L.ORIGIN + '/marksman/play/?games'); await page.waitForSelector('[data-a="onReport"]');
  await L.act(page, 'onReport', 'u-opp'); await L.sleep(200);                       // first tap only arms it
  assert.deepEqual(sent, []); assert.match(await page.evaluate(() => document.querySelector('[data-a="onReport"]').innerHTML), /alt="SEND"/i);
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/report-games.png' });
  await L.act(page, 'onReport', 'u-opp'); await L.sleep(400);
  assert.deepEqual(sent, [{ p_user: 'u-opp' }]);
  await L.act(page, 'onView', 'friends'); await page.waitForSelector('[data-a="onReport"][data-v="u-fr"]');      // a stranger's friend request can be reported too
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/report-friends.png' });
  await L.act(page, 'onReport', 'u-fr'); await L.act(page, 'onReport', 'u-fr'); await L.sleep(400);
  assert.deepEqual(sent, [{ p_user: 'u-opp' }, { p_user: 'u-fr' }]);
  L.done(t.errors, t.browser, true, 'report name: asks first, sends the player id; Apple-style sign-in button');
})().catch(e => { console.error(e); process.exit(1); });
