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
    await act(page, 'settings');
    assert.equal(await page.evaluate(() => BB.set.localWin), 'either');
    await act(page, 'localWin');
    await act(page, 'settingsX');
    await act(page, 'levels');
    await act(page, 'quick', 'easy');
    assert.equal(await page.evaluate(() => BB.game.win), 'one');
    assert.equal(await page.evaluate(() => BB.timed()), false);

    await page.reload();
    await act(page, 'friend');
    await act(page, 'ppView');
    assert.equal(await page.evaluate(() => BB.set.localWin), 'one');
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

  const pp = { sq: [0, 1], nm: ['Family', 'Friends'] };
  const game = { win: 'one', onePhase: 'answer', score: [1, 0], teams: ['pp0', 'pp1'], offense: 1, down: 2, los: 20 };
  await check({ ...seed, 'turkeybowl.game': JSON.stringify({ v: 1, mode: 'pvp', game, pp }) }, async page => {
    await act(page, 'saveGo');
    assert.deepEqual(await page.evaluate(() => [BB.game.win, BB.game.onePhase, BB.game.mode]), ['one', 'answer', 'pvp']);
  });

  console.log('PASS First to 1 in Quick Play, Pass & play, and saved games');
})().catch(error => { console.error(error); process.exitCode = 1; });
