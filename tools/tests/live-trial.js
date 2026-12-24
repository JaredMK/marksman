// The computer's trial runs of a Live throw skip the "how open is he" rings, which only the screen needs. This checks that skipping them changes nothing:
// 300 Live plays (every lineup, coverage, moment and man, the new Live-thrower coverages included) must end the same way, event for event, with and without them.
//   node tools/tests/live-trial.js      (about 10 s, no browser)
'use strict';
const fs = require('fs'), path = require('path');
new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'play', 'index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)[1])();
const B = globalThis.BB, A = B.AI, rng = B.rngMake(11), RT = ['go', 'slant', 'out', 'post', 'curl', 'flat'], pick = n => Math.floor(rng() * n);
let bad = 0, rings = 0; const N = 300;
for (let k = 0; k < N; k++) {
  const los = 5 + pick(50), of = B.placeForm(B.OFF_FORMS[pick(B.OFF_FORMS.length)], los, rng() < 0.5), df = B.placeForm(B.DEF_FORMS[pick(B.DEF_FORMS.length)], los, rng() < 0.5);
  const op = B.makeOffPlan(of), d = pick(A.DEF_PLAYS.length + A.LIVE_PLAYS.length), dp = d < A.DEF_PLAYS.length ? A.defPlan(d, df, of.pts, los) : A.livePlan(d - A.DEF_PLAYS.length, df, of.pts, los);
  [1, 2, 3].forEach(i => op.players[i].assign = B.presetRoute(RT[pick(RT.length)], op.players[i], los));
  op.playType = 'pass'; op.reads = [1, 2, 3]; op.live = { cmd: rng() < 0.1 ? null : { step: 30 + pick(120), to: rng() < 0.1 ? 'run' : 1 + pick(3) } };
  const seed = pick(1e9), [a, b] = [true, false].map(lite => B.runPlay(op, dp, los, { seed, lite })), key = r => JSON.stringify([r.result, r.events.map(e => [e.type, Math.round(e.t * 1000)])]);
  if (key(a) !== key(b)) bad++; if (b.open && b.open.length && !a.open) rings++;
}
const ok = !bad && rings === N;
console.log(`${N} Live plays: ${bad} end differently in a trial run; the screen's runs kept their rings in ${rings}`);
console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
