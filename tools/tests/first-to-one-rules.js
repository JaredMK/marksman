const assert = require('node:assert/strict');
const { B, C } = require('../../analysis/lib');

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

console.log('PASS First to 1 drive rules');
