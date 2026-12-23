// The goal line: a catch in the end zone is a touchdown even when the tackle lands on the same step.
// Plays resolved by the server's pinned sim (play by turns) replay with the old ruling (legacyGoalLine), so the replay matches the result on record.
const assert = require('node:assert/strict');
const L = require('../../analysis/lib');
const { B, C } = L;

const los = C.field.length - 1, spread = L.offForm('Spread', los), box = L.defForm('Box', los);
const slants = L.offPlay('slants', spread, box, los), prevent = L.defPlay('prevent', box, spread, los), teams = { offTeam: L.OT, defTeam: L.DT };
const old = B.runPlay(slants, prevent, los, { ...teams, legacyGoalLine: true });
assert.equal(old.result.type, 'tackle', 'the old ruling: down where he caught it');
const now = B.runPlay(slants, prevent, los, teams);
assert.equal(now.result.type, 'td');
assert.deepEqual(now.events.slice(-2).map(e => e.type), ['catch', 'td']);
assert.equal(now.events.at(-2).t, now.events.at(-1).t, 'scored on the step of the catch');
console.log('PASS goal line: an end-zone catch scores before the tackle; server-resolved plays keep the old ruling');
