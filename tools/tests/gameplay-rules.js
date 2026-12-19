const assert = require('node:assert/strict');
const L = require('../../analysis/lib');
const { B, C } = L;

const los = C.field.length - 1;
const spread = L.offForm('Spread', los), box = L.defForm('Box', los);
const slants = L.offPlay('slants', spread, box, los), prevent = L.defPlay('prevent', box, spread, los);
const options = { offTeam: L.OT, defTeam: L.DT };
const old = B.runPlay(slants, prevent, los, { ...options, legacyGoalLine: true });
assert.equal(old.result.type, 'tackle');
assert.equal(B.advance(los, C.rules.downs, old.result).downs, true);
const corrected = B.runPlay(slants, prevent, los, options);
assert.equal(corrected.result.type, 'td');
assert.deepEqual(corrected.events.slice(-2).map(e => e.type), ['catch', 'td']);
assert.equal(corrected.events.at(-2).t, corrected.events.at(-1).t);

B.newGame({ offense: 0, los: 39, down: 2 });
B.applyResult({ type: 'tackle', y: 41 });
assert.equal(B.game.down, 1);
assert.equal(B.game.firstDownEarned, true);
B.applyResult({ type: 'sack', y: 36 });
assert.equal(B.lineToGain(B.game.los, B.game.firstDownEarned), C.field.length);
B.applyResult({ type: 'tackle', y: 41 });
assert.equal(B.game.down, 3);
B.applyResult({ type: 'int' });
assert.equal(B.game.firstDownEarned, false);
assert.equal(B.game.offense, 1);

B.newGame({ win: 'clock', clock: 8, score: [0, 1], los: 59, warn2: true });
B.applyResult({ type: 'tackle', y: 59, t: 1 });
assert.equal(B.game.clock, 0);
assert.equal(B.game.winner, 1);
assert.equal(B.game.pend, false);

B.newGame({ win: 'clock', clock: 8, score: [0, 1], los: 59, pend: true, warn2: true });
B.applyResult({ type: 'td', t: 1 });
assert.deepEqual(B.game.score, [0, 1]);
assert.equal(B.game.winner, 1);

B.newGame({ win: 'clock', clock: 8, score: [1, 1], los: 59, warn2: true });
B.applyResult({ type: 'tackle', y: 59, t: 1 });
assert.equal(B.game.sudden, true);
assert.equal(B.game.winner, null);
B.applyResult({ type: 'td', t: 3 });
assert.equal(B.game.winner, 0);

B.newGame({ win: 'clock', clock: 8, score: [0, 1], los: 59, warn2: true });
B.applyResult({ type: 'incomplete', t: 1 });
assert.equal(B.game.clock, 7);
assert.equal(B.game.winner, null);
B.applyResult({ type: 'td', t: 9 });
assert.deepEqual(B.game.score, [1, 1], 'a legal snap may finish after the clock expires');
assert.equal(B.game.sudden, true);

const touchdown = { type: 'td' };
const interception = { type: 'int' };
B.newGame({ win: 'one', offense: 1 });
B.applyResult(touchdown);
assert.deepEqual(B.game.score, [0, 1]);
assert.equal(B.game.offense, 0);
assert.equal(B.game.onePhase, 'answer');
assert.equal(B.game.winner, null);
B.applyResult({ type: 'tackle', y: C.rules.firstDownAt + 1 });
assert.equal(B.game.down, 1);
assert.equal(B.game.onePhase, 'answer', 'the reply lasts for the whole drive');
B.applyResult(interception);
assert.equal(B.game.winner, 1, 'a failed reply gives the opener the win');

B.newGame({ win: 'one', offense: 0 });
B.applyResult(touchdown);
B.applyResult(touchdown);
assert.deepEqual(B.game.score, [1, 1]);
assert.equal(B.game.onePhase, 'sudden');
assert.equal(B.game.winner, null);
B.applyResult(touchdown);
assert.equal(B.game.winner, 0, 'the next touchdown breaks the tie');

B.newGame({ win: 'one', offense: 0, down: C.rules.downs });
B.applyResult({ type: 'incomplete' });
assert.equal(B.game.offense, 1);
B.applyResult(touchdown);
assert.equal(B.game.winner, 1, 'the second team wins by scoring after an opening stop');

B.newGame({ win: 'one', offense: 0 });
B.applyResult(interception);
B.applyResult(interception);
assert.equal(B.game.winner, null, 'two scoreless opening drives keep the game going');
B.applyResult(touchdown);
assert.equal(B.game.winner, 0);

for (const f of B.DEF_FORMS) {
  const formation = L.defForm(f.name);
  const offense = L.offForm('Spread');
  for (const { id } of L.A.DEF_PLAYS) for (const d of L.defPlay(id, formation, offense).players) {
    if (d.assign.type === 'zone') assert.ok(d.assign.r <= C.zone.max, id);
  }
}
console.log('PASS goal line, clock, first downs, First to 1 and legal AI zones');
