// The second half of the bed: the game's championship arrangement (its title tune a step up, brass, marching snare) once through at 138,
// with one closing bar added so that the tune lands on its home chord instead of stopping on the pickup.
const { Take, H } = require('./lib/take.js');
const PATCH = [["  let cur = null, name = '', pos = 0, nextT = 0, tg = null, lvl = 1, duckT = 0;",
  "  { const add = (i, s) => TITLE.v[i][1].concat(parse(s)), rest8 = '. . . . . . . . | '.repeat(8);\n" +
  "    TUNES.fin2 = tune(138, [['lead', add(0, 'c5 - - - - - . .')], ['brass', add(0, 'c5 - - - - - . .'), -12], ['pad', add(1, 'e4 - - - - - . .')], ['pad', add(2, 'g4 - - - - - . .')], ['bass', add(3, 'c3 - - - - - . .')],\n" +
  "      ['drum', parse('k . s s k . s . | k . s s k . s . | k . s s k . s . | k s s s s s s s | k . s s k . s . | k . s s k . s . | k . s s k . s . | k s s s s s s s | k . . . . . . .')], ['drum', parse(rest8 + 's . . . . . . .')]], { up: 2, once: true }); }\n" +
  "  let cur = null, name = '', pos = 0, nextT = 0, tg = null, lvl = 1, duckT = 0;"]];
(async () => {
  for (const [tune, sec] of [['fin2', 19]]) {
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
