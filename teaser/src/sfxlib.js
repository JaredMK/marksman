// One-shot sounds from the game's own sound engine, rendered offline: each starts at a known frame in one long file.
const { Take, H } = require('./lib/take.js'), fs = require('fs');
const NAMES = ['cheer', 'whistle', 'bell', 'wish', 'lock', 'catch', 'grandma', 'td', 'int', 'tap', 'snap', 'groan', 'tackle', 'throw'];
(async () => {
  const h = await H.open({ width: 300, height: 400, dsf: 1, clock: true, audio: true, maxSec: 80, storage: { turkeybowl: JSON.stringify({ tutDone: true, played: true, music: false, sound: true }) } });
  const T = new Take(h, 'out/sfxlib', { shoot: false }); await T.init();
  await T.f(3); await h.page.mouse.click(5, 5); await T.f(57);      // the first tap starts the sound engine
  const at = {};
  for (const n of NAMES) { at[n] = T.n; await h.page.evaluate(n => BB.sfx.play(n), n); await T.f(90); }
  const r = await T.end(); fs.writeFileSync('out/sfxlib/at.json', JSON.stringify(at)); console.log(JSON.stringify(at), JSON.stringify(r.audio), r.errors.length);
})();
