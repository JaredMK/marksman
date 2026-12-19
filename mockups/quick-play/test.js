const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

(async () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tb-quick-preview-'));
  const file = path.join(temp, 'preview.html');
  execFileSync(process.execPath, [path.join(__dirname, 'build.js'), file]);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const remote = [];
    await context.route(/^https?:/, route => { remote.push(route.request().url()); return route.abort(); });
    const page = await context.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const action = (a, v) => page.locator(`[data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`).filter({ visible: true }).first();
    const waitPhase = phase => page.waitForFunction(name => BB.ui.phase === name, phase);
    await page.goto(pathToFileURL(file).href);
    await action('quickPreview', 'short').click();
    await action('lockForm').click();
    await waitPhase('planOff');
    for (const call of ['deepShot', 'qbSweep', 'slants']) {
      await action('previewCall', call).click();
      assert.equal(await page.evaluate(() => BB.ui.offPlan.call), call);
    }
    if (process.env.TURKEY_PREVIEW_SCREENSHOT) {
      await page.waitForTimeout(400);
      await page.screenshot({ path: process.env.TURKEY_PREVIEW_SCREENSHOT });
    }
    await action('previewEdit').click();
    const changed = await page.evaluate(() => BB.ui.sel);
    assert.equal(await page.evaluate(i => BB.ui.offPlan.players[i].assign.preset, changed), 'slant');
    await action('preset', 'out').click();
    assert.equal(await page.evaluate(i => BB.ui.offPlan.players[i].assign.preset, changed), 'out');
    let down = 0, coached = false, sawDefense = false;
    while (await page.evaluate(() => BB.ui.phase !== 'over') && down++ < 18) {
      const phase = await page.evaluate(() => BB.ui.phase);
      if (phase === 'walk') await action('walkSkip').click();
      if (await page.evaluate(() => /form(Off|Def)/.test(BB.ui.phase))) await action('lockForm').click();
      if (await page.evaluate(() => BB.ui.phase === 'planDef')) {
        sawDefense = true;
        await action('previewCall', 'cover2').click();
        assert.ok(await page.evaluate(() => BB.ui.defPlan.players.every(p => p.assign.type === 'zone')));
      }
      await action('lock').click();
      await waitPhase('play');
      await page.locator('#cv').click();
      await waitPhase('result');
      if (await page.locator('.previewCoach').count()) {
        coached = true;
        await action('keyMoment').click();
        assert.equal(await page.evaluate(() => BB.ui.pb.key && !BB.ui.pb.playing), true);
        assert.equal(await page.locator('.previewCoach').count(), 1);
      }
      await action('next').click();
    }
    await waitPhase('over');
    assert.equal(await page.evaluate(() => BB.ui.quickPreview.possessions), 2);
    assert.ok(sawDefense);
    assert.ok(coached);
    await action('again').click();
    await waitPhase('formOff');
    assert.equal(await page.evaluate(() => BB.ui.quickPreview.possessions), 0);
    await action('pause').click();
    await action('quit').click();
    await action('quitYes').click();
    await action('quickPreview', 'full').click();
    assert.ok(await page.evaluate(() => BB.timed() && !BB.ui.quickPreview.short));
    assert.deepEqual(remote, []);
    assert.deepEqual(errors, []);
    console.log('PASS offline Quick Play preview, starter edits, both possessions, coaching, rematch, and full match');
  } finally {
    await browser.close();
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
