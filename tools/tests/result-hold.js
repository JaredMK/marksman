// The result screen waits for the first tap of Next in a game, then moves on by itself as before. The board says "Last play" when the runoff will empty the clock.
// The first Live throws say how to throw.
const assert = require('node:assert/strict');
const L = require('./lib');

(async () => {
  const t = await L.open({ seedStorage: { turkeybowl: '{"tutDone":true,"seenWish":true}' } }), { page } = t, ph = () => page.evaluate(() => BB.ui.phase);
  await page.route(/game_config/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ profile: 'live', settings: { liveThrow: 1 }, version: 9 }]) }));
  await page.reload(); await page.waitForFunction(() => window.BB && BB.ui); await L.sleep(800);
  await L.act(page, 'levels'); await L.act(page, 'quick', 'easy'); await L.sleep(200); await L.act(page, 'wishSkip').catch(() => {});
  await L.autoPlay(page, () => BB.ui.phase === 'result');
  assert.equal(await page.evaluate(() => BB.ui.autoAt), null, 'no countdown before the first Next');
  await L.sleep(4200); assert.equal(await ph(), 'result', 'still on the result after 4 s with no tap');
  await L.act(page, 'next'); await L.autoPlay(page, () => BB.ui.phase === 'result');
  const t0 = Date.now(); await page.waitForFunction(() => BB.ui.phase !== 'result', null, { timeout: 6000 });
  assert.ok(Date.now() - t0 > 2500, 'moves on by itself once Next has been tapped');
  // last play: 7 seconds left with the clock running
  await page.waitForFunction(() => /^form/.test(BB.ui.phase), null, { timeout: 20000 });
  await page.evaluate(() => { BB.game.clock = 7; BB.game.pend = true; BB.game.warn2 = BB.game.warn1 = true; BB.ui.clk = null; });
  await page.waitForFunction(() => !!document.querySelector('.clk img[alt="LAST"]'), null, { timeout: 15000 });
  await page.evaluate(() => { BB.game.clock = 600; BB.game.pend = false; BB.ui.clk = null; });
  // live throw: the hint while the ball is in your hand
  for (let i = 0; i < 12 && await ph() !== 'formOff'; i++) { await L.autoPlay(page, () => BB.ui.phase === 'result'); await L.act(page, 'next'); await page.waitForFunction(() => /^form/.test(BB.ui.phase), null, { timeout: 20000 }); }
  assert.equal(await ph(), 'formOff');
  await L.act(page, 'lockForm'); await L.sleep(200);
  for (let i = 0; i < 3; i++) { await L.act(page, 'preset', 'go'); await L.sleep(80); await L.act(page, 'nextPlayer').catch(() => {}); await L.sleep(80); }
  await L.act(page, 'nextPlayer').catch(() => {}); await L.sleep(150); await L.act(page, 'mode', 'live'); await L.sleep(150); await L.act(page, 'lock');
  await page.waitForFunction(() => !!document.querySelector('#cap img[alt="RECEIVER"]'), null, { timeout: 8000 });
  await page.waitForFunction(() => BB.ui.phase === 'result', null, { timeout: 30000 });
  assert.equal(await page.evaluate(() => BB.set.liveHints), 1);
  L.done(t.errors, t.browser, true, 'result waits for the first Next; Last play on the board; Live throw hint');
})().catch(e => { console.error(e); process.exit(1); });
