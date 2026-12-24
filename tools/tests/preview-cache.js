// The planning preview is only run again when the plans change, and what it shows is always what a fresh run would show.
// Also: the throw-time handle on the timeline carries its football.   node tools/tests/preview-cache.js
const { open, act, autoPlay, sleep, done } = require('./lib.js'), assert = require('assert');
(async () => {
  const { browser, page, errors } = await open({ seedStorage: { turkeybowl: '{"tutDone":true,"seenWish":true}' } }); let ok = true, msg = 'the preview is reused until the plan changes; the throw handle has its ball';
  try {
    await autoPlay(page, () => BB.ui.phase === 'planOff', { maxSteps: 300 });      // a returning player's Quick Play (a first visit gets Coach's play already drawn)
    await act(page, 'preset', 'go'); await sleep(200);
    const fresh = () => page.evaluate(() => { const u = BB.ui, p = u.offPlan, o = { offTeam: BB.teamPlayers(BB.game.teams[BB.game.offense], 'off'), defTeam: BB.teamPlayers(BB.game.teams[1 - BB.game.offense], 'def'), preview: 'off', ghosts: u.defPlan.players.map(d => ({ x: d.x, y: d.y })) };
      return JSON.stringify(BB.runPlay(p, null, u.los, o)) === JSON.stringify(u.preview); });
    assert.equal(await fresh(), true, 'preview matches a fresh run');
    assert.equal(await page.evaluate(() => { const a = BB.ui.preview; BB.planChanged(true); BB.planChanged(false); return a === BB.ui.preview; }), true, 'no change: same preview kept');
    assert.equal(await page.evaluate(() => { const a = BB.ui.preview, q = BB.ui.offPlan.players[BB.ui.sel].assign; q.pts[q.pts.length - 1].y += 2; BB.planChanged(true); return a !== BB.ui.preview; }), true, 'a moved route: preview run again');
    assert.equal(await fresh(), true, 'preview matches a fresh run after the change');
    assert.equal(await page.evaluate(() => { const a = BB.ui.preview, v = BB.CONFIG.qb.holdAuto; BB.CONFIG.qb.holdAuto = v + 0.3; BB.planChanged(true); const b = BB.ui.preview; BB.CONFIG.qb.holdAuto = v; BB.planChanged(true); return a !== b; }), true, 'a changed setting: preview run again');
    await autoPlay(page, () => BB.ui.phase === 'planOff' && BB.ui.step === 'qb' && BB.ui.offPlan.reads.length > 0, { maxSteps: 60 });
    assert.equal(await page.evaluate(() => { const t = document.getElementById('tlThrow'); return t.offsetParent ? t.querySelectorAll('img').length : -1; }), 3, 'throw handle: arrow, ball, arrow');
  } catch (e) { ok = false; msg = e.message; }
  done(errors, browser, ok, msg);
})();
