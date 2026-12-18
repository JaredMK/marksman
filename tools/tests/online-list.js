const assert = require('node:assert/strict');
const { open, act } = require('./lib.js');

const me = { id: '10000000-0000-4000-8000-000000000001', username: 'HomeTeam', colors: 0, rating: 1051, wins: 2, games: 3 };
const opponents = ['FirstTeam', 'SecondTeam'].map((username, i) => ({
  id: `20000000-0000-4000-8000-00000000000${i + 1}`, username, colors: 1, rating: 1000
}));
const games = opponents.map((opp, i) => ({
  id: `30000000-0000-4000-8000-00000000000${i + 1}`, status: 'active', me: 0, turn: 1, sent: false,
  state: { score: [0, 0] }, rules: { hours: 24 }, turn_at: new Date().toISOString(), opp
}));

(async () => {
  const t = await open({ seedStorage: { turkeybowl: '{"tutDone":true}', 'turkeybowl.acct': JSON.stringify({
    id: me.id, at: 'offline-fixture', rt: 'offline-fixture', exp: Date.now() + 3600000
  }) } });
  const { page, browser } = t;
  const writes = [];
  let lists = 0, release;
  const refresh = new Promise(resolve => { release = resolve; });
  let finishPoll;
  const pollStarted = new Promise(resolve => { finishPoll = resolve; });
  try {
    await page.route(/supabase\.co\//, async route => {
      const path = new URL(route.request().url()).pathname;
      let data;
      switch (path) {
        case '/rest/v1/profiles': data = [me]; break;
        case '/rest/v1/rpc/my_games':
          if (++lists === 2) { finishPoll(); await refresh; }
          data = { self: me, games: lists >= 2 ? [...games].reverse() : games };
          break;
        case '/rest/v1/rpc/game_forfeit':
        case '/rest/v1/rpc/report_username':
          writes.push([path.split('/').at(-1), route.request().postDataJSON()]);
          data = null;
          break;
        default: return route.fallback();
      }
      await route.fulfill({ json: data });
    });
    await act(page, 'friend');
    await act(page, 'turns');
    const forfeit = page.locator(`[data-a="gDo"][data-v="quit:${games[0].id}"]`);
    const report = page.locator(`[data-a="onReport"][data-v="${games[1].opp.id}"]`);
    await forfeit.waitFor();
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await pollStarted;
    await forfeit.click();
    release();
    await page.waitForFunction(id => document.querySelector('[data-v^="quit:"]')?.dataset.v === 'quit:' + id, games[1].id);
    await forfeit.locator('img[alt="SURE?"]').waitFor();
    await forfeit.click();
    await page.waitForFunction(() => !BB.ui.on.busy);
    await report.click();
    await report.click();
    await page.waitForFunction(() => !BB.ui.on.busy);
    assert.deepEqual(writes, [
      ['game_forfeit', { p_game: games[0].id }],
      ['report_username', { p_user: games[1].opp.id }]
    ]);
    assert.deepEqual(t.errors, []);
    console.log('PASS online list keeps forfeit confirmation with the same game and reports the selected account');
  } finally {
    release();
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
