// The Turkey Bowl draft: no computer pick while anyone is still walking to his place, and the whole round's stats on screen at once.
const assert = require('node:assert/strict');
const { open, act, sleep, done } = require('./lib');

(async () => {
  const { browser, page, errors } = await open({ seedStorage: { turkeybowl: '{"tutDone":true}' } });
  await act(page, 'tour'); await act(page, 'tStart');
  await page.evaluate(() => {      // before every pick, note whether each player in the room stands on his spot
    window.picks = []; const pick = BB.TOUR.pick;
    BB.TOUR.pick = (t, id) => { const D = BB.ui.ds, room = BB.TOUR.pool(t);
      picks.push({ n: t.pick, human: t.teams[BB.TOUR.onClock(t)].human, skip: BB.ui.tSkip, still: !!D && D.order.length === room.length && D.order.every((q, i) => Math.abs(D.x[q] - (i + 0.5) * D.colW) <= 0.5) }); return pick(t, id); };
  });
  await act(page, 'tRevX');
  const mine = () => page.waitForFunction(() => { const t = BB.ui.tour, on = BB.TOUR.onClock(t); return on < 0 || t.teams[on].human; }, null, { timeout: 40000 });
  for (let r = 0; r < 4; r++) {
    await mine();
    const v = await page.evaluate(() => { const t = BB.ui.tour, rows = [...document.querySelectorAll('.dtab>div:not(.th)')];
      return { rows: rows.length, free: rows.filter(x => x.dataset.a).map(x => x.dataset.v).sort(), pool: BB.TOUR.pool(t).slice().sort(), ok: rows.every(x => { const p = BB.PLAYER[x.dataset.hold.split('.')[0]]; return [...x.querySelectorAll('b img')].map(i => +i.alt).join() === BB.STATS.map(k => p.stats[k]).join(); }) }; });
    assert.equal(v.rows, 8); assert.deepEqual(v.free, v.pool); assert.ok(v.ok, 'every stat matches');
    await act(page, 'tSort', 'speed');
    const sp = await page.evaluate(() => [...document.querySelectorAll('.dtab>div:not(.th)')].map(x => +x.querySelector('b img').alt));
    assert.deepEqual(sp, sp.slice().sort((a, b) => b - a)); await act(page, 'tSort', 'speed');
    const last = v.pool[v.pool.length - 1]; await act(page, 'tRow', last); assert.equal(await page.evaluate(() => BB.ui.tSel), last);
    if (r === 0) {      // the doorway: a later round's player shows his own card, and can't be drafted yet
const b = await page.locator('#dstage').boundingBox(), k = await page.evaluate(() => BB.ui.ds.k), D = await page.evaluate(() => BB.ui.ds.door), door = [b.x + (D.x + D.w / 2) * k, b.y + (D.y + D.h / 2) * k];
      await page.mouse.click(...door); await sleep(300); await page.mouse.click(b.x + b.width / 2 + 20, b.y + (112 + 35) * k); await sleep(100);
      assert.equal(await page.locator('.dcard').count(), 1); assert.equal(await page.locator('[data-a="tPick"]').isDisabled(), true);
      await page.mouse.click(...door); await sleep(100); await act(page, 'tRow', last);
    }
    await act(page, 'tPick'); await sleep(50);
    if (r === 2) await act(page, 'tSkipPicks').catch(() => {});      // the last stretch skipped: no waiting
  }
  await page.waitForFunction(() => BB.TOUR.onClock(BB.ui.tour) < 0, null, { timeout: 40000 });
  const picks = await page.evaluate(() => picks), ai = picks.filter(p => !p.human && !p.skip);
  assert.equal(picks.length, 32); assert.ok(ai.length > 8);
  assert.deepEqual(ai.filter(p => !p.still).map(p => p.n), [], 'picks made while someone was walking');
  done(errors, browser, true, `draft: ${ai.length} computer picks, all with the room settled`);
})().catch(e => { console.error(e); process.exit(1); });
