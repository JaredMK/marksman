// Hash the results, event times, and frame counts for the standard plan pairs.
// Run: node analysis/fingerprint.js [--check] [checkout]
'use strict';

const { createHash } = require('node:crypto');
const path = require('node:path');

const args = process.argv.slice(2);
const check = args[0] === '--check';
const checkout = args[check ? 1 : 0];
if (args.length > (check ? 2 : 1) || checkout?.startsWith('--')) {
  console.error('Usage: node analysis/fingerprint.js [--check] [checkout]');
  process.exit(1);
}

const root = checkout ? path.resolve(checkout) : path.resolve(__dirname, '..');
const L = require(path.join(root, 'analysis', 'lib.js'));
const { A, B } = L;
const hash = createHash('sha1');
let plays = 0;

for (const offense of B.OFF_FORMS) {
  for (const defense of B.DEF_FORMS) {
    const off = L.offForm(offense.name);
    const def = L.defForm(defense.name);
    for (const [offIndex] of A.OFF_PLAYS.entries()) {
      const offPlan = A.offPlan(offIndex, off, def.pts, L.LOS, L.ON);
      if (!offPlan) continue;
      for (const [defIndex] of A.DEF_PLAYS.entries()) {
        const defPlan = A.defPlan(defIndex, def, off.pts, L.LOS, L.DN);
        const run = L.run(offPlan, defPlan, 1, L.LOS, false);
        const events = run.events.map(event => [event.type, Math.round(event.t * 1000)]);
        hash.update(JSON.stringify([run.result, events, run.frames.length]));
        plays++;
      }
    }
  }
}

const result = `${plays} plays ${hash.digest('hex')}`;
const expected = '12800 plays 27f0a385a0e1364e8f3011813e7eadbd9c37af73';
console.log(result);
if (check && result !== expected) {
  console.error(`Expected ${expected}`);
  process.exitCode = 1;
}
