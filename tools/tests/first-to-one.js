const assert = require('node:assert/strict');
const { open, act } = require('./lib');

const seed = { turkeybowl: '{"tutDone":true}' };
async function check(seedStorage, steps) {
  const t = await open({ seedStorage });
  try {
    await steps(t.page);
    assert.deepEqual(t.errors, []);
  } finally {
    await t.browser.close();
  }
}

(async () => {
  await check(seed, async page => {
    await act(page, 'levels');
    assert.equal(await page.locator('[data-a="localWin"].on').getAttribute('data-v'), 'either');
    await act(page, 'localWin', 'one');
    await act(page, 'quickGo');
    assert.equal(await page.evaluate(() => BB.game.win), 'one');
    assert.equal(await page.evaluate(() => BB.timed()), false);

    await page.reload();
    await act(page, 'friend');
    await act(page, 'ppView');
    assert.equal(await page.locator('[data-a="localWin"].on').getAttribute('data-v'), 'one');
    await act(page, 'ppGo');
    assert.equal(await page.evaluate(() => BB.game.mode), 'pvp');
    assert.equal(await page.evaluate(() => BB.game.win), 'one');
  });

  for (const [onePhase, score] of [['answer', [1, 0]], ['sudden', [1, 1]]]) {
    const game = { win: 'one', onePhase, score, teams: ['pie', 'gravy'], cpu: { side: 1, level: 'easy' },
      offense: 1, down: 2, los: 20, cfg: { settings: { tdsToWin: 1 } } };
    await check({ ...seed, 'turkeybowl.game': JSON.stringify({ v: 1, mode: 'cpu', game }) }, async page => {
      await act(page, 'saveGo');
      const restored = await page.evaluate(() => ({ win: BB.game.win, onePhase: BB.game.onePhase, score: BB.game.score }));
      assert.deepEqual(restored, { win: 'one', onePhase, score });
    });
  }

  console.log('PASS First to 1 in Quick Play, Pass & play, and saved games');
})().catch(error => { console.error(error); process.exitCode = 1; });
