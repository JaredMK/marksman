// Every play's analytics event names each receiver's route, on Live throws too.
const assert = require('node:assert/strict');
const { open, act, autoPlay, sleep, done } = require('./lib');
const config = [{ profile: 'live', version: 1, settings: { liveThrow: true } }];

(async () => {
  const t = await open({ seedStorage: { turkeybowl: '{"tutDone":true}' } }), { page } = t, plays = [];
  await page.route(/\/rest\/v1\/game_config/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(config) }));
  await page.route(/\/rest\/v1\/events/, r => { const b = JSON.parse(r.request().postData() || '[]'); plays.push(...[].concat(b).filter(e => e.type === 'play').map(e => e.data)); r.fulfill({ status: 201, body: '' }); });
  await page.reload(); await page.waitForFunction(() => window.BB && BB.ui); await sleep(500);
  await act(page, 'levels'); await act(page, 'quick', 'easy');
  await autoPlay(page, () => BB.ui.phase === 'planOff' && BB.game.offense === 0);
  // one preset, one flipped preset, one drawn route, thrown Live
  const want = await page.evaluate(() => {
    const { ui, game, CONFIG } = BB, P = ui.offPlan.players, los = ui.los;
    P[1].assign = { type: 'route', preset: 'slant', pts: BB.presetRoute('slant', P[1], los).pts };
    P[2].assign = { type: 'route', preset: 'go', flip: true, pts: BB.presetRoute('go', P[2], los, true).pts };
    const inn = P[3].x < CONFIG.field.width / 2 ? 1 : -1; P[3].assign = { type: 'route', preset: 'custom', smooth: true, pts: [{ x: P[3].x, y: los + 6 }, { x: P[3].x + inn * 5, y: los + 12 }] };
    return [[P[1].role, 'slant'], [P[2].role, 'go flipped'], [P[3].role, 'drawn 12 deep 5 in']].map(([who, route]) => ({ who, route }));
  });
  await autoPlay(page, () => BB.ui.step === 'qb');
  await page.evaluate(() => { BB.ui.offPlan.mode = 'live'; });
  await autoPlay(page, () => BB.ui.phase === 'play');
  // tap the slant man on the field while the play runs
  await page.waitForFunction(() => BB.ui.pb && BB.ui.pb.t > 0.9);
  const at = await page.evaluate(() => { for (let y = 0; y < innerHeight; y += 12) for (let x = 0; x < innerWidth; x += 12) { const cv = document.getElementById('cv'), r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + x, clientY: r.top + y, bubbles: true, pointerId: 1 })); const c = BB.ui.offPlan.live && BB.ui.offPlan.live.cmd; if (c) return c.to; } return null; });
  assert.notEqual(at, null, 'no live throw was made');
  for (let i = 0; i < 60 && !plays.some(p => p.me_off); i++) await sleep(500);
  const mine = plays.find(p => p.me_off);
  assert.ok(mine, 'no play event was sent'); assert.equal(mine.live_throw, true);
  assert.deepEqual(mine.routes, want);
  // the computer's plays name their routes too
  await autoPlay(page, () => BB.ui.phase === 'result' && BB.ui.sides.o === BB.game.teams[1], { maxSteps: 1500 });
  for (let i = 0; i < 40 && !plays.some(p => !p.me_off); i++) await sleep(500);
  const cpu = plays.find(p => !p.me_off); assert.ok(cpu, 'no computer play was sent'); assert.equal(cpu.routes.length, 3); assert.ok(cpu.routes.every(r => r.who && r.route));
  console.log('mine', JSON.stringify(mine.routes), 'target', mine.target, '| computer', JSON.stringify(cpu.routes), '| event bytes', JSON.stringify(mine).length);
  done(t.errors, t.browser, true, 'routes are named in the play log');
})().catch(e => { console.error(e); process.exit(1); });
