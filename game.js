/* Klondike rules. No screen code in here, so it can be tested on its own.
   A card is a number 0-51: suit = floor(card / 13), rank = card % 13 + 1 (ace 1, king 13).
   Piles are named 'stock', 'waste', 'f0'-'f3' (foundations) and 't0'-'t6' (columns). */
(function (root) {
  const SUITS = ['spades', 'hearts', 'clubs', 'diamonds'];
  const suit = c => Math.floor(c / 13);
  const rank = c => (c % 13) + 1;
  const isRed = c => suit(c) % 2 === 1;
  const last = a => a[a.length - 1];

  function randomInt(n) {
    // Rejection sampling keeps every shuffle equally likely.
    const limit = Math.floor(2 ** 32 / n) * n;
    const buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  }

  function newGame(drawCount, pick = randomInt) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) {
      const j = pick(i + 1);
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const tab = [];
    for (let i = 0; i < 7; i++) tab.push({ down: deck.splice(-i, i), up: [deck.pop()] });
    return { drawCount, stock: deck, waste: [], fan: 0, found: [[], [], [], []], tab, score: 0, moves: 0, recycles: 0 };
  }

  // Shuffles honestly, then keeps only a deal the solver has already played through to a win.
  function dealWinnable(drawCount, solve) {
    for (;;) {
      const s = newGame(drawCount);
      if (solve(s, 2000).result === 'win') return s;
    }
  }

  const addScore = (s, n) => { s.score = Math.max(0, s.score + n); };

  // The cards that would travel together, or null if that isn't a legal pick-up.
  function lift(s, from, count) {
    if (count < 1) return null;
    if (from[0] === 't') {
      const up = s.tab[from[1]].up;
      return count <= up.length ? up.slice(-count) : null;
    }
    const pile = from === 'waste' ? s.waste : from[0] === 'f' ? s.found[from[1]] : null;
    return pile && count === 1 && pile.length ? [last(pile)] : null;
  }

  function canMove(s, from, count, to) {
    if (from === to) return false;
    const cards = lift(s, from, count);
    if (!cards) return false;
    const c = cards[0];
    if (to[0] === 'f') {
      if (count !== 1) return false;
      const top = last(s.found[to[1]]);
      return top === undefined ? rank(c) === 1 : c === top + 1 && suit(c) === suit(top);
    }
    if (to[0] === 't') {
      const top = last(s.tab[to[1]].up);
      return top === undefined ? rank(c) === 13 : isRed(c) !== isRed(top) && rank(c) === rank(top) - 1;
    }
    return false;
  }

  function move(s, from, count, to) {
    if (!canMove(s, from, count, to)) return false;
    const cards = lift(s, from, count);
    if (from === 'waste') {
      s.waste.pop();
      s.fan = Math.min(Math.max(1, s.fan - 1), s.waste.length);
    } else if (from[0] === 'f') s.found[from[1]].pop();
    else s.tab[from[1]].up.splice(-count);

    if (to[0] === 'f') s.found[to[1]].push(cards[0]);
    else s.tab[to[1]].up.push(...cards);

    if (to[0] === 'f' && from[0] !== 'f') addScore(s, 10);
    else if (from === 'waste') addScore(s, 5);
    else if (from[0] === 'f' && to[0] === 't') addScore(s, -15);

    if (from[0] === 't') {
      const t = s.tab[from[1]];
      if (!t.up.length && t.down.length) { t.up.push(t.down.pop()); addScore(s, 5); }
    }
    s.moves++;
    return true;
  }

  // Turn cards from the stock, or turn the waste back over when the stock is empty.
  function draw(s) {
    if (s.stock.length) {
      const n = Math.min(s.drawCount, s.stock.length);
      for (let i = 0; i < n; i++) s.waste.push(s.stock.pop());
      s.fan = n;
    } else if (s.waste.length) {
      s.stock = s.waste.reverse();
      s.waste = [];
      s.fan = 0;
      s.recycles++;
      if (s.drawCount === 1) addScore(s, -100);
      else if (s.recycles >= 3) addScore(s, -20);
    } else return false;
    s.moves++;
    return true;
  }

  function foundationFor(s, from) {
    for (let i = 0; i < 4; i++) if (from[0] !== 'f' && canMove(s, from, 1, 'f' + i)) return 'f' + i;
    return null;
  }

  function placeFor(s, from) {
    const f = foundationFor(s, from);
    if (f) return f;
    for (let i = 0; i < 7; i++) if (canMove(s, from, 1, 't' + i)) return 't' + i;
    return null;
  }

  const isWon = s => s.found.every(f => f.length === 13);
  const canFinish = s => !isWon(s) && !s.stock.length && !s.waste.length && s.tab.every(t => !t.down.length);
  const timeBonus = seconds => (seconds >= 30 ? Math.floor(700000 / seconds) : 0);

  const api = { SUITS, suit, rank, isRed, newGame, dealWinnable, lift, canMove, move, draw, foundationFor, placeFor, isWon, canFinish, timeBonus, addScore };
  if (typeof module !== 'undefined') module.exports = api; else root.Klondike = api;
})(typeof self !== 'undefined' ? self : this);
