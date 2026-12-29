const assert = require('node:assert/strict');
const { open, act, fire, sleep } = require('./lib.js');

const key = 'turkeybowl.game';
const saved = JSON.stringify({ v: 1, at: 1, mode: 'cpu', game: {
  teams: ['pie', 'gravy'], score: [3, 0], cpu: { level: 'easy' }, down: 2, los: 25, offense: 0,
  win: 'either', cfg: { settings: { tdsToWin: 5 } }
} });

(async () => {
  let posts = 0;
  const event = { type: 'game_start' };
  const t = await open({
    seedStorage: { turkeybowl: '{"tutDone":true}', [key]: saved, 'turkeybowl.q': JSON.stringify(Array(20).fill(event)) },
    events: route => route.fulfill({ status: ++posts === 1 ? 429 : 201, body: '' })
  });
  const { page, browser } = t;
  const savedGame = () => page.evaluate(k => localStorage.getItem(k), key);
  try {
    await page.locator('[data-a=saveGo]').waitFor();
    await act(page, 'settings');
    await act(page, 'how');
    assert.equal(await savedGame(), saved, 'tutorial should preserve the saved game');
    await fire(page, 'tutQuit');
    await act(page, 'friend');
    await act(page, 'ppView');
    await act(page, 'ppGo');
    assert.equal(await savedGame(), saved, 'starting Pass & play should ask before replacing the save');
    await act(page, 'ppGo');
    assert.equal(await savedGame(), null, 'confirmed replacement should clear the old save');
    const start = Date.now();
    while (!posts && Date.now() - start < 8000) await sleep(25);
    assert.equal(posts, 1, 'the initial batch should reach the analytics endpoint');
    await sleep(400);
    assert.equal(posts, 1, 'a rate-limited batch should not be retried immediately');
    while (posts < 2 && Date.now() - start < 18000) await sleep(25);
    assert.ok(posts >= 2, 'the batch should eventually retry');
    assert.deepEqual(t.errors, []);
    console.log('PASS saves and analytics backoff');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
