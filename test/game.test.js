const test = require('node:test'), assert = require('node:assert');
const K = require('../game.js');
const S = 0, H = 13, C = 26, D = 39; // add rank - 1
const blank = (o = {}) => ({ drawCount: 1, stock: [], waste: [], fan: 0, found: [[], [], [], []], tab: Array.from({ length: 7 }, () => ({ down: [], up: [] })), score: 0, moves: 0, recycles: 0, ...o });
const all = s => [...s.stock, ...s.waste, ...s.found.flat(), ...s.tab.flatMap(t => [...t.down, ...t.up])];

test('deal: 1 to 7 cards per column, only the last face up, 24 in stock', () => {
  const s = K.newGame(1);
  assert.deepEqual(s.tab.map(t => [t.down.length, t.up.length]), [0, 1, 2, 3, 4, 5, 6].map(n => [n, 1]));
  assert.equal(s.stock.length, 24); assert.equal(new Set(all(s)).size, 52);
});
test('columns: alternating colour, one lower, only a king on empty', () => {
  const s = blank(); s.tab[0].up = [S + 6]; s.tab[1].up = [H + 5]; s.tab[2].up = [C + 5]; s.tab[3].up = [S + 12]; s.tab[4].up = [H + 4];
  assert(K.canMove(s, 't1', 1, 't0')); assert(!K.canMove(s, 't2', 1, 't0')); assert(!K.canMove(s, 't4', 1, 't0'));
  assert(K.canMove(s, 't3', 1, 't5')); assert(!K.canMove(s, 't0', 1, 't5'));
});
test('foundations: ace first, then same suit upward, one card at a time', () => {
  const s = blank(); s.tab[0].up = [S]; s.tab[1].up = [S + 1]; s.tab[2].up = [H + 1]; s.tab[3].up = [S + 2, H + 1];
  assert(!K.canMove(s, 't1', 1, 'f0')); assert(K.move(s, 't0', 1, 'f2'));
  assert(!K.canMove(s, 't2', 1, 'f2')); assert(K.move(s, 't1', 1, 'f2')); assert(!K.canMove(s, 't3', 2, 'f2'));
});
test('a king never leads into the next suit', () => {
  const s = blank(); s.found[0] = Array.from({ length: 13 }, (_, i) => i); s.waste = [H];
  assert(!K.canMove(s, 'waste', 1, 'f0'));
});
test('moving a run turns the next card over and scores 5', () => {
  const s = blank(); s.tab[0] = { down: [D], up: [H + 5, S + 4] }; s.tab[1].up = [C + 6];
  assert(K.move(s, 't0', 2, 't1')); assert.deepEqual(s.tab[1].up, [C + 6, H + 5, S + 4]);
  assert.deepEqual(s.tab[0], { down: [], up: [D] }); assert.equal(s.score, 5);
});
test('scoring: waste +5 / +10, foundation back to column -15', () => {
  const s = blank({ waste: [H + 5, S] }); s.tab[0].up = [S + 6];
  K.move(s, 'waste', 1, 'f0'); assert.equal(s.score, 10); K.move(s, 'waste', 1, 't0'); assert.equal(s.score, 15);
  const b = blank({ score: 20 }); b.found[1] = [H, H + 1]; b.tab[0].up = [S + 2];
  assert(K.move(b, 'f1', 1, 't0')); assert.equal(b.score, 5);
});
test('draw three, short last draw, and the same order after turning over', () => {
  const s = blank({ drawCount: 3, stock: [1, 2, 3, 4, 5] });
  K.draw(s); assert.deepEqual(s.waste, [5, 4, 3]); assert.equal(s.fan, 3);
  K.draw(s); assert.deepEqual(s.waste, [5, 4, 3, 2, 1]); assert.equal(s.fan, 2);
  K.draw(s); assert.deepEqual(s.stock, [1, 2, 3, 4, 5]); assert.equal(s.waste.length, 0);
});
test('recycle penalties: draw 1 every time, draw 3 from the third', () => {
  const a = blank({ stock: [1], score: 250 }); K.draw(a); K.draw(a); assert.equal(a.score, 150);
  const b = blank({ drawCount: 3, stock: [1], score: 100 }); const seen = [];
  for (let i = 0; i < 4; i++) { K.draw(b); K.draw(b); seen.push(b.score); } assert.deepEqual(seen, [100, 100, 80, 60]);
});
test('the drawn card finds its place: suit first, then a column, else nowhere', () => {
  const s = blank({ waste: [H + 1] }); s.tab[3].up = [S + 2];
  assert.equal(K.placeFor(s, 'waste'), 't3'); s.found[2] = [H]; assert.equal(K.placeFor(s, 'waste'), 'f2');
  s.waste = [D + 8]; assert.equal(K.placeFor(s, 'waste'), null); s.waste = [D + 12]; assert.equal(K.placeFor(s, 'waste'), 't0');
  assert.equal(K.placeFor(blank(), 'waste'), null);
});
test('random play never loses or duplicates a card, and some games are won', () => {
  let wins = 0;
  for (let g = 0; g < 300; g++) {
    const s = K.newGame(1);
    for (let i = 0; i < 400 && !K.isWon(s); i++) {
      const opts = [];
      for (const from of ['waste', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
        const f = K.foundationFor(s, from); if (f) opts.unshift([from, 1, f]);
        const t = from[0] === 't' ? s.tab[from[1]] : null, n = t ? t.up.length : 1;
        if (t && !t.down.length && K.rank(t.up[0] ?? 0) === 13) continue;
        for (let k = 0; k < 7; k++) if (K.canMove(s, from, n, 't' + k)) opts.push([from, n, 't' + k]);
      }
      if (opts.length) K.move(s, ...opts[0]); else if (!K.draw(s)) break;
      assert.equal(new Set(all(s)).size, 52); assert.equal(all(s).length, 52);
    }
    if (K.isWon(s)) wins++;
  }
  assert(wins > 0, 'expected at least one win');
});
