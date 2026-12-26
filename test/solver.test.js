const test = require('node:test'), assert = require('node:assert');
const K = require('../game.js'), solve = require('../solver.js')();
const S = 0, H = 13, C = 26, D = 39;

// Plays one solver step with the real rules, drawing and turning over the stock as a person would.
function playStep(s, step) {
  if (step.from === 'waste') {
    for (let i = 0; s.waste.at(-1) !== step.card; i++) { assert(i < 120, 'card never comes up'); assert(K.draw(s)); }
  }
  const from = step.from === 'waste' ? 'waste' : step.from === 'f' ? 'f' + s.found.findIndex(f => f.at(-1) === step.card) : 't' + step.from;
  const count = step.count || 1, to = step.to === 'f' ? K.foundationFor(s, from) : 't' + step.to;
  assert(K.move(s, from, count, to), `illegal step ${JSON.stringify(step)}`);
}

for (const drawCount of [1, 3]) test(`draw ${drawCount}: every winning line replays under the real rules, and no point on it is called dead`, () => {
  let wins = 0;
  for (let i = 0; i < 80; i++) {
    const s = K.newGame(drawCount), r = solve(s, 2000);
    if (r.result !== 'win') continue;
    wins++;
    for (const step of r.path) { playStep(s, step); assert.notEqual(solve(s, 1500).result, 'dead'); }
    assert(K.canFinish(s) || K.isWon(s));
    while (!K.isWon(s)) {
      const from = [0, 1, 2, 3, 4, 5, 6].map(n => 't' + n).find(p => K.foundationFor(s, p));
      assert(from); K.move(s, from, 1, K.foundationFor(s, from));
    }
  }
  assert(wins > 15);
});

test('dealWinnable only hands out deals with a known win', () => {
  for (const d of [1, 3]) for (let i = 0; i < 25; i++) {
    const s = K.dealWinnable(d, solve);
    assert.equal(s.moves, 0); assert.equal(s.drawCount, d); assert.equal(solve(s, 2000).result, 'win');
  }
});

test('a truly blocked position is called dead', () => {
  // The ace of spades is buried under a 2 of spades that has nowhere to go.
  const found = [[], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + H), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + C), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => x + D)];
  const s = { drawCount: 1, stock: [], waste: [], fan: 0, found, tab: [[S], [S + 2], [S + 3], [S + 4], [S + 5], [S + 6], [S + 7]].map((d, i) => ({ down: i ? [] : [S], up: i ? d : [S + 1] })), score: 0, moves: 0, recycles: 0 };
  s.tab[1].down = [S + 8, S + 9, S + 10, S + 11, S + 12];
  s.found[1] = []; s.found[3] = []; // the red cards are missing, so nothing black can ever move
  assert.equal(solve(s, 5000).result, 'dead');
});
