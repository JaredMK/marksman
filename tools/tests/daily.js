// Quick start, sharing and the daily drive.
// A first visit reaches a real play in two taps (Play, Hike!) with Coach's play drawn, and the tutorial is still there.
// The daily drive starts at midfield with four downs and no first downs, is the same for two different players, is saved after every play,
// can be played once a day, leaves a saved Quick Play game alone, and shares a result with a link. The admin switch hides it.
// `SHOTS=dir` also writes screenshots.   Run: node tools/tests/daily.js
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const L = require('./lib'), SHOTS = process.env.SHOTS;
const shot = async (page, n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, n + '.png') }); } };
const tip = page => page.evaluate(() => [...document.querySelectorAll('#tip.show img')].map(i => i.alt).join(' '));
const known = { turkeybowl: '{"tutDone":true,"seenWish":true}' };
const down1 = page => page.evaluate(() => ({ off: BB.ui.offForms.map(f => f.name), def: BB.ui.defForms.map(f => f.name) }));
const defense = page => page.evaluate(() => JSON.stringify([BB.ui.defForms[BB.ui.defPick].name, BB.ui.defPlan.players.map(p => p.assign)]));
const stubShare = page => page.evaluate(() => { window.__shared = []; navigator.share = d => { window.__shared.push(d); return Promise.resolve(); }; });
const all = [];

(async () => {
  // ---- a first visit: Play, then Hike!
  { const events = [], t = await L.open({ events: r => { try { events.push(...JSON.parse(r.request().postData() || '[]')); } catch (e) {} r.fulfill({ status: 201, body: '' }); } }), { page } = t; all.push(t);
    await L.sleep(500); await shot(page, 'first-title');
    assert.deepEqual((await L.buttons(page)).filter(b => b !== 'pause'), ['quickStart*', 'daily', 'how'], 'first visit: Play, the daily drive and How to play');
    await L.act(page, 'quickStart'); await L.sleep(700); await shot(page, 'first-play');
    assert.equal(await t.phase(), 'planOff', 'one tap: on the field with a play to run');
    assert.match(await tip(page), /COACH DREW THIS PLAY/);
    assert.equal(await page.evaluate(() => BB.game.offense), 0, 'the newcomer has the ball');
    await L.act(page, 'lock'); assert.equal(await t.phase(), 'play', 'second tap: the play runs');
    await page.waitForFunction(() => BB.ui.phase === 'result' && !BB.ui.pb.playing, null, { timeout: 30000 });
    assert.match(await tip(page), /DOWNS TO REACH THE YELLOW LINE/);
    assert.equal(await page.evaluate(() => BB.set.played), true);
    await L.act(page, 'next'); await page.waitForFunction(() => /^(form|plan)/.test(BB.ui.phase), null, { timeout: 20000 });
    if (await t.phase() === 'formOff') {      // the second down of yours: you pick, with a tip, and Coach will still draw it if asked
      assert.match(await tip(page), /PICK ONE OF THE THREE LINEUPS/);
      await L.act(page, 'lockForm'); await L.sleep(400); assert.match(await tip(page), /GIVE #\d+ A JOB/);
      await L.act(page, 'coachPlay'); await L.sleep(300); assert.match(await tip(page), /TAP HIKE!/); assert.equal((await L.buttons(page)).includes('lock*'), true);
    }
    await page.evaluate(() => BB.act.quitYes()); await page.reload(); await page.waitForFunction(() => window.BB && BB.ui); await L.sleep(400);
    assert.ok((await L.buttons(page)).includes('levels*') || (await L.buttons(page)).includes('saveGo*'), 'after a real play the full menu is there');
    await page.evaluate(() => new Promise(r => setTimeout(r, 100))); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    const gs = events.find(e => e.type === 'game_start'); assert.ok(gs && gs.data.coach === true, 'the first game says it had Coach');
    assert.ok(events.every(e => ['session_start', 'game_start', 'play', 'game_end'].includes(e.type)), 'no event type the database would refuse');
    assert.deepEqual(t.errors, []); }

  // ---- the first time on defense Coach sets that too
  { const t = await L.open({}), { page } = t; all.push(t); await L.sleep(300); await L.act(page, 'quickStart'); await L.sleep(500);
    await page.evaluate(() => { BB.game.down = 4; });      // fourth down: whatever happens short of a first down or a score, the ball changes hands
    for (let i = 0; i < 12 && await t.phase() !== 'planDef'; i++) { await L.autoPlay(page, () => BB.ui.phase === 'result' || BB.ui.phase === 'planDef' || BB.ui.phase === 'over'); if (await t.phase() === 'result') { await L.act(page, 'next'); await page.waitForFunction(() => /^(form|plan)|over/.test(BB.ui.phase), null, { timeout: 20000 }); await L.sleep(300); } }
    assert.equal(await t.phase(), 'planDef'); assert.equal(await page.evaluate(() => BB.game.coach.def), 1); await shot(page, 'first-defense');
    assert.match(await tip(page), /COACH SET YOUR DEFENSE/); assert.ok((await L.buttons(page)).includes('lock*'), 'Lock in is the one thing to tap');
    await L.act(page, 'lock'); await page.waitForFunction(() => BB.ui.phase === 'result', null, { timeout: 40000 }); assert.deepEqual(t.errors, []); }

  // ---- the tutorial is still one tap away on a first visit
  { const t = await L.open({}), { page } = t; all.push(t); await L.sleep(300); await L.act(page, 'how'); await L.sleep(300);
    assert.equal(await page.evaluate(() => !!BB.ui.tut), true); assert.deepEqual(t.errors, []); }

  // ---- the daily drive
  const saved = JSON.stringify({ v: 1, mode: 'cpu', gid: 'savedgame1', downs: 3, game: { deal: 5, score: [1, 0], offense: 0, down: 2, los: 22, teams: ['pie', 'gravy'], cpu: { side: 1, level: 'easy' }, win: 'tds' } });
  const A = await L.open({ seedStorage: { ...known, 'turkeybowl.game': saved } }), B = await L.open({ seedStorage: known }); all.push(A, B);
  await stubShare(A.page);
  for (const t of [A, B]) { await L.sleep(300); await L.act(t.page, 'daily'); await L.sleep(200); }
  await shot(A.page, 'daily-intro');
  for (const t of [A, B]) { await L.act(t.page, 'dailyGo'); await L.sleep(600); }
  assert.deepEqual(await A.page.evaluate(() => [BB.game.los, BB.game.down, BB.game.noFirst, BB.game.offense, BB.CONFIG.rules.downs, BB.lineToGain(BB.game.los)]), [30, 1, true, 0, 4, 60], 'midfield, four downs, no first-down line');
  assert.deepEqual(await down1(A.page), await down1(B.page), 'two players are dealt the same lineups');
  await shot(A.page, 'daily-down1');
  for (const t of [A, B]) { await L.act(t.page, 'form', 1); await L.act(t.page, 'lockForm'); await L.sleep(400); }
  assert.equal(await defense(A.page), await defense(B.page), 'and meet the same defense');
  // one play, then leave: the drive is kept and picked up on the next down
  await L.autoPlay(A.page, () => BB.ui.phase === 'result' || BB.ui.phase === 'daily');
  const after1 = await A.page.evaluate(() => JSON.parse(localStorage.getItem('turkeybowl.daily')).cur);
  assert.equal(after1.downs.length, 1);
  if (!after1.done) {
    await A.page.reload(); await A.page.waitForFunction(() => window.BB && BB.ui); await stubShare(A.page); await L.sleep(400);
    assert.ok((await L.buttons(A.page)).includes('daily*'), 'the menu offers the drive under way');
    await shot(A.page, 'daily-menu-mid');
    await L.act(A.page, 'daily'); await L.sleep(200); await L.act(A.page, 'dailyGo'); await L.sleep(600);
    assert.deepEqual(await A.page.evaluate(() => [BB.game.down, BB.game.los]), [2, after1.los], 'picked up on 2nd down where the ball was');
  }
  await L.autoPlay(A.page, () => BB.ui.phase === 'daily' && !!BB.daily.cur().done); await L.sleep(300); await shot(A.page, 'daily-result');
  const rec = await A.page.evaluate(() => BB.daily.cur()), stats = await A.page.evaluate(() => BB.daily.stats);
  assert.ok(rec.done && rec.downs.length >= 1 && rec.downs.length <= 4, 'over within four downs');
  assert.equal(rec.td ? rec.downs[rec.downs.length - 1].t : 'no', rec.td ? 'td' : 'no');
  assert.ok(rec.td || rec.downs.length === 4 || rec.downs.some(d => d.t === 'int'), 'ended by a score, an interception or the fourth down');
  assert.deepEqual([stats.n, stats.streak, stats.td], [1, 1, rec.td ? 1 : 0]);
  assert.equal(await A.page.evaluate(() => BB.set.unlocked), 1, 'a daily drive does not open Quick Play levels');
  assert.equal(await A.page.evaluate(() => JSON.parse(localStorage.getItem('turkeybowl.game')).gid), 'savedgame1', 'the saved Quick Play game is untouched');
  assert.equal((await L.buttons(A.page)).includes('dailyGo*'), false, 'one try a day');
  await L.act(A.page, 'dailyShare'); await L.sleep(100);
  const sh = (await A.page.evaluate(() => window.__shared))[0];
  assert.match(sh.text, new RegExp(`^Turkey Bowl '94 Daily Drive #${rec.day}\\n`)); assert.equal(sh.text.split('\n').length, 3); assert.equal(sh.url, L.ORIGIN + '/marksman/daily/');
  assert.equal([...sh.text.split('\n')[1].split(' ')[0]].length, rec.downs.length, 'one square a down');
  console.log('  shared:\n    ' + sh.text.split('\n').join('\n    ') + '\n    ' + sh.url);
  await L.act(A.page, 'menu'); await L.sleep(300); await shot(A.page, 'daily-menu-done');
  assert.deepEqual(await A.page.evaluate(() => [BB.game.daily, BB.game.noFirst]), [null, false], 'back on the menu no rule of the drive is left behind');
  const menu = await L.buttons(A.page); assert.ok(menu.includes('daily') && menu.includes('dailyShare') && menu.includes('saveGo*'));
  await L.act(A.page, 'daily'); await L.sleep(200); assert.equal((await L.buttons(A.page)).includes('dailyGo*'), false, 'still one try after coming back');
  // tomorrow: a new drive, dealt differently, and the streak goes on
  assert.notEqual(await A.page.evaluate(() => BB.daily.seed(1, 1, 0)), await A.page.evaluate(() => BB.daily.seed(2, 1, 0)));
  await A.page.evaluate(() => { const D = Date; window.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.now() + 864e5])); } }; }); await L.act(A.page, 'menu'); await L.sleep(200); await L.act(A.page, 'daily'); await L.sleep(200);
  assert.ok((await L.buttons(A.page)).includes('dailyGo*'), 'the next day there is a new drive');
  assert.deepEqual([A.errors, B.errors], [[], []]);

  // ---- a finished Quick Play game can be shared too
  { const t = await L.open({ seedStorage: known }), { page } = t; all.push(t); await stubShare(page); await L.sleep(300);
    await L.act(page, 'levels'); await L.act(page, 'quickGo'); await L.sleep(200); await L.act(page, 'wishSkip').catch(() => {}); await page.waitForFunction(() => /^form/.test(BB.ui.phase), null, { timeout: 20000 });
    await page.evaluate(() => { BB.game.score = [3, 1]; BB.game.winner = 0; BB.ui.phase = 'over'; BB.planChanged(true); }); await L.sleep(200); await shot(page, 'over-share');
    await L.act(page, 'share'); await L.sleep(100); const s = (await page.evaluate(() => window.__shared))[0];
    assert.equal(s.text, "Turkey Bowl '94: I beat the computer 3-1 on Easy. I get the last slice of pie."); assert.equal(s.url, L.ORIGIN + '/marksman/play/?ref=share');
    // no share sheet: the words and the link go to the clipboard
    await page.evaluate(() => { navigator.share = undefined; window.__clip = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: v => { window.__clip = v; return Promise.resolve(); } } }); });
    await L.act(page, 'share'); await L.sleep(150); assert.match(await page.evaluate(() => window.__clip), /last slice of pie\.\nhttp:\/\/tb\.test\/marksman\/play\/\?ref=share$/);
    assert.ok(await page.evaluate(() => !!document.querySelector('[data-a="share"] img[alt="COPIED!"]')), 'the button says Copied!');
    assert.equal(await page.evaluate(() => BB.set.shares), 2); assert.deepEqual(t.errors, []); }

  // ---- a shared link opens today's drive, and counts as coming from a share
  { const t = await L.open({ seedStorage: known }), { page } = t; all.push(t);
    await page.goto(L.ORIGIN + '/marksman/daily/'); await page.waitForFunction(() => window.BB && BB.ui && BB.ui.phase === 'daily', null, { timeout: 10000 });
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, '/marksman/play/'); assert.equal(await page.evaluate(() => localStorage.getItem('turkeybowl.ref')), 'daily');
    assert.deepEqual(t.errors, []); }

  // ---- the admin switch: off takes it off the menu, and a link lands on the menu
  { const t = await L.open({ seedStorage: known }), { page } = t; all.push(t);
    await page.route(/game_config/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ profile: 'live', settings: { daily: 0 }, version: 3 }]) }));
    await page.reload(); await page.waitForFunction(() => window.BB && BB.ui); await page.waitForFunction(() => !document.querySelector('[data-a="daily"]'), null, { timeout: 5000 });
    await page.goto(L.ORIGIN + '/marksman/play/?daily'); await page.waitForFunction(() => window.BB && BB.ui); await L.sleep(300);
    assert.equal(await t.phase(), 'title'); assert.equal((await L.buttons(page)).includes('daily'), false); assert.deepEqual(t.errors, []); }

  // ---- link previews
  for (const f of ['index.html', 'play/index.html', 'beta/index.html', 'daily/index.html']) {
    const h = fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), img = (h.match(/property="og:image" content="([^"]+)"/) || [])[1];
    assert.match(img || '', /^https:\/\/jaredmk\.github\.io\/marksman\/assets\/share(-daily)?\.png$/, f + ': an absolute preview picture');
    assert.ok(fs.existsSync(path.join(__dirname, '../..', 'assets', path.basename(img))), f + ': the picture exists'); assert.match(h, /name="twitter:card" content="summary_large_image"/, f);
  }
  for (const t of all) await t.browser.close();
  console.log('PASS quick start in two taps, the daily drive (same for everyone, one try, kept, shared), sharing, link previews, admin switch'); process.exit(0);
})().catch(async e => { console.error(e); for (const t of all) await t.browser.close().catch(() => {}); console.log('FAIL daily'); process.exit(1); });
