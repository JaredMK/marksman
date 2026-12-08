// The tutorial, start to finish, through the real buttons on a 390 px phone: Title > How to play > both tutorial downs > "That's the tutorial".
// Checks it ends on tutDone, that it was marked done, and that the page threw nothing.   Run: node tools/tests/tutorial.js
const L = require('./lib.js');
(async () => {
  const t = await L.open(), { page } = t; let ok = true, msg = '';
  try {
    await L.act(page, 'how');
    const seen = await L.autoPlay(page, () => BB.ui.phase === 'tutDone');
    const done = await page.evaluate(() => JSON.parse(localStorage.getItem('turkeybowl') || '{}').tutDone);
    for (const p of ['formOff', 'planOff', 'play', 'result', 'formDef', 'planDef']) if (!seen.includes(p)) { ok = false; msg += ` never reached ${p};`; }
    if (!done) { ok = false; msg += ' tutDone was not saved;'; }
    await L.act(page, 'menu'); if (await t.phase() !== 'title') { ok = false; msg += ' Main menu did not go to the title;'; }
    msg = ok ? 'tutorial: ' + seen.join(' > ') : 'tutorial:' + msg;
  } catch (e) { ok = false; msg = 'tutorial: ' + e.message; }
  L.done(t.errors, t.browser, ok, msg);
})();
