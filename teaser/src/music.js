// The music bed: the game's own tunes, played by the game's own sound engine and rendered offline.
// title1 = the title theme once through (8 bars at 138); final1 = the championship arrangement (a step up, brass, marching snare) once through at the same tempo.
const { Take, H } = require('./lib/take.js'), fs = require('fs');
const PATCH = [["  let cur = null, name = '', pos = 0, nextT = 0, tg = null, lvl = 1, duckT = 0;",
  "  TUNES.title1 = Object.assign({}, TUNES.title, { once: true }); TUNES.final1 = Object.assign({}, TUNES.final, { once: true, bpm: 138 }); TUNES.win1 = Object.assign({}, TUNES.win, { up: 2 }); TUNES.plan1 = Object.assign({}, TUNES.plan, { once: true });\n  let cur = null, name = '', pos = 0, nextT = 0, tg = null, lvl = 1, duckT = 0;"]];
(async () => {
  for (const [tune, sec] of [['title1', 17], ['final1', 17], ['win1', 5], ['title', 30]]) {
    const h = await H.open({ width: 300, height: 400, dsf: 1, clock: true, audio: true, maxSec: 40, patch: PATCH, storage: { turkeybowl: JSON.stringify({ tutDone: true, played: true, music: true, sound: true }) } });
    const T = new Take(h, 'out/music-' + tune, { shoot: false }); await T.init();
    await T.f(3);
    await h.page.evaluate(t => { BB.sfx.play = () => {}; BB.ui.devTune = [t, 1]; }, tune);
    await h.page.mouse.click(5, 5);      // the first tap starts the sound engine
    T.mark('start');
    await T.f(sec * 30);
    const r = await T.end(); console.log(tune, JSON.stringify(r));
  }
})();
