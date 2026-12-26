/* Finds out whether a position can still be won, by playing ahead with every card known.
   Answers: 'win' (found a complete line), 'dead' (tried everything, no line exists) or 'unsure' (ran out of budget).
   Written as one self-contained function so the page can also run it in a background worker. */
function makeSolver() {
  // Cards become single characters so whole piles are cheap strings to copy and compare.
  const ch = c => String.fromCharCode(48 + c), id = s => s.charCodeAt(0) - 48;
  const suitOf = c => Math.floor(c / 13), rankOf = c => (c % 13) + 1;
  const fits = (c, on) => suitOf(c) % 2 !== suitOf(on) % 2 && rankOf(c) === rankOf(on) - 1;

  function solve(game, budget) {
    const d = game.drawCount;
    const start = {
      down: game.tab.map(t => t.down.map(ch).join('')), up: game.tab.map(t => t.up.map(ch).join('')),
      found: [0, 0, 0, 0], talon: [...game.waste, ...[...game.stock].reverse()].map(ch).join(''), at: game.waste.length,
      parent: null, step: null,
    };
    for (const f of game.found) if (f.length) start.found[suitOf(f[0])] = f.length;

    const seen = new Set(), buckets = [];
    let lowest = 0, looked = 0;
    const keyOf = s => s.down.map((x, i) => x + '|' + s.up[i]).sort().join('/') + s.found.join() + s.talon + (d === 1 ? '' : ':' + s.at);
    const add = s => {
      const key = keyOf(s);
      if (seen.has(key)) return;
      seen.add(key);
      let hidden = 0, blocked = 0;
      for (let i = 0; i < 7; i++) {
        hidden += s.down[i].length;
        // A low card sitting under its own suit's higher cards holds the game up.
        const pile = s.down[i] + s.up[i];
        for (let a = 0; a < pile.length; a++) for (let b = a + 1; b < pile.length; b++) {
          const x = id(pile[a]), y = id(pile[b]);
          if (suitOf(x) === suitOf(y) && x < y) { blocked++; break; }
        }
      }
      const cost = 6 * hidden + 2 * s.talon.length + 3 * blocked + 2 * (52 - s.found[0] - s.found[1] - s.found[2] - s.found[3]);
      (buckets[cost] || (buckets[cost] = [])).push(s);
      if (cost < lowest) lowest = cost;
    };
    const next = (s, change, step) => {
      const n = { down: s.down, up: s.up, found: s.found, talon: s.talon, at: s.at, parent: s, step };
      change(n);
      return n;
    };
    const setCol = (n, i, up) => {
      n.up = n.up.slice(); n.up[i] = up;
      if (!up && n.down[i]) { n.down = n.down.slice(); n.up[i] = n.down[i].slice(-1); n.down[i] = n.down[i].slice(0, -1); }
    };
    const raise = (n, c) => { n.found = n.found.slice(); n.found[suitOf(c)]++; };
    // Nothing left on the table could ever need this card, so sending it up is always right.
    const safeUp = (s, c) => {
      const r = rankOf(c), k = suitOf(c);
      return s.found[k] === r - 1 && s.found[(k + 1) % 4] >= r - 1 && s.found[(k + 3) % 4] >= r - 1 && s.found[(k + 2) % 4] >= r - 2;
    };

    add(start);
    for (;;) {
      while (lowest < buckets.length && !(buckets[lowest] && buckets[lowest].length)) lowest++;
      if (lowest >= buckets.length) return { result: 'dead', looked };
      if (looked++ >= budget) return { result: 'unsure', looked };
      const s = buckets[lowest].pop();

      if (!s.talon && s.down.every(x => !x)) {
        const path = [];
        for (let p = s; p.step; p = p.parent) path.push(p.step);
        return { result: 'win', looked, path: path.reverse() };
      }

      const forced = s.up.findIndex(u => u && safeUp(s, id(u.slice(-1))));
      if (forced >= 0) {
        const c = id(s.up[forced].slice(-1));
        add(next(s, n => { setCol(n, forced, s.up[forced].slice(0, -1)); raise(n, c); }, { from: forced, count: 1, to: 'f' }));
        continue;
      }

      const empty = s.up.findIndex(u => !u);
      // Every column that would take card c. Empty columns are all alike, so one is enough.
      const homes = (c, skip) => {
        const out = [];
        for (let i = 0; i < 7; i++) if (i !== skip && s.up[i] && fits(c, id(s.up[i].slice(-1)))) out.push(i);
        if (empty >= 0 && rankOf(c) === 13) out.push(empty);
        return out;
      };

      // Back down from the foundations: rarely useful, but needed before calling a position dead.
      for (let k = 0; k < 4; k++) if (s.found[k] > 1) {
        const c = k * 13 + s.found[k] - 1;
        for (const t of homes(c, -1)) add(next(s, n => { n.found = n.found.slice(); n.found[k]--; setCol(n, t, s.up[t] + ch(c)); }, { card: c, from: 'f', to: t }));
      }

      // The stock and waste: every card some number of draws can bring to the top.
      const size = s.talon.length, tops = new Set();
      if (s.at) tops.add(s.at);
      for (let w = s.at; w < size;) { w = Math.min(size, w + d); tops.add(w); }
      for (let w = 0; w < size;) { w = Math.min(size, w + d); tops.add(w); }
      for (const w of tops) {
        const c = id(s.talon[w - 1]), rest = n => { n.talon = s.talon.slice(0, w - 1) + s.talon.slice(w); n.at = w - 1; };
        for (const t of homes(c, -1)) add(next(s, n => { rest(n); setCol(n, t, s.up[t] + ch(c)); }, { card: c, from: 'waste', to: t }));
        if (s.found[suitOf(c)] === rankOf(c) - 1) add(next(s, n => { rest(n); raise(n, c); }, { card: c, from: 'waste', to: 'f' }));
      }

      for (let i = 0; i < 7; i++) {
        const u = s.up[i];
        if (!u) continue;
        for (let a = 0; a < u.length; a++) {
          const c = id(u[a]);
          if (a === 0 && !s.down[i] && rankOf(c) === 13) continue; // a king that already has its own column
          for (const t of homes(c, i)) add(next(s, n => { setCol(n, i, u.slice(0, a)); setCol(n, t, s.up[t] + u.slice(a)); }, { from: i, count: u.length - a, to: t }));
        }
        const c = id(u.slice(-1));
        if (s.found[suitOf(c)] === rankOf(c) - 1) add(next(s, n => { setCol(n, i, u.slice(0, -1)); raise(n, c); }, { from: i, count: 1, to: 'f' }));
      }
    }
  }
  return solve;
}
if (typeof module !== 'undefined') module.exports = makeSolver;
