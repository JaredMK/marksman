// The iOS app's notification hooks in the game: a tapped notification opens Play by turns from the title screen, waits while a game
// is being played, and the "Turn alerts on" button asks the phone (not the browser) when the app's handler is there.
const { open, act, autoPlay, sleep, done } = require('./lib');
(async () => {
  const { browser, page, errors } = await open(); const fails = [], check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) fails.push(what); };
  await page.evaluate(() => window.turkeyBowlOpenGames()); await sleep(200);
  check(await page.evaluate(() => BB.ui.phase) === 'on', 'tap at the title screen: Play by turns opens');
  await page.evaluate(() => window.turkeyBowlPushStatus('Notifications are off. You can enable them in iPhone Settings.')); await sleep(100);
  check(await page.evaluate(() => document.getElementById('app').textContent.length > 0 && BB.ui.on.msg.startsWith('Notifications are off')), 'the phone\'s answer is shown there');
  await page.evaluate(() => window.turkeyBowlPushToken('ab'.repeat(32))); await sleep(200);
  check(await page.evaluate(() => BB.ui.phase) === 'on', 'a push token with nobody signed in changes nothing');
  await act(page, 'onBack'); await sleep(200); await act(page, 'netMenu'); await sleep(200);      // Play human, then the title
  await autoPlay(page, () => BB.ui.phase === 'planOff');      // the tutorial: a game in hand
  await page.evaluate(() => window.turkeyBowlOpenGames()); await sleep(200);
  check(await page.evaluate(() => BB.ui.phase) === 'planOff', 'tap during a game: the game stays up');
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'menu'; b.style.display = 'none'; document.body.appendChild(b); b.click(); b.remove(); }); await sleep(300);
  check(await page.evaluate(() => BB.ui.phase) === 'on', 'back at the title: Play by turns opens then');
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../play/index.html'), 'utf8');
  check(/pushOn\(\) \{ const n = nativePush\(\); if \(n\) \{ n\.postMessage\(\{\}\); return; \}/.test(src) && /nativePush\(\) \|\| ON\.pushOk\(\)/.test(src), 'Turn alerts on goes to the app when its handler is there');
  done(errors, browser, !fails.length, 'app notification hooks' + (fails.length ? ': ' + fails.join('; ') : ''));
})().catch(e => { console.error(e); console.log('FAIL app notification hooks'); process.exit(1); });
