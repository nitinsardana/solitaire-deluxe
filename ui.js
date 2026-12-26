(function () {
  const K = window.Klondike, Art = window.CardArt, Player = window.Player, Scene = window.Scene, Sound = window.Sound;
  const $ = id => document.getElementById(id);
  const board = $('board'), canvas = $('cascade');
  const SAVE = 'solitaire-game', DRAW = 'solitaire-draw', RECORD = 'solitaire-record';
  const PILES = ['stock', 'waste', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];
  const NAMES = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
  const cardName = c => `${NAMES[K.rank(c) - 1]} of ${K.SUITS[K.suit(c)]}`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  let game, history, seconds, drag = null, busy = false, lastPlay = { at: -1000, x: 0, y: 0 }, small = null;
  // safe: how many moves deep the last position known to be winnable is (null if none is known).
  let safe = 0, lost = false, idle = 0;
  let W = 100, H = 140, slotPos = {}, pendingDraw = null;
  const where = [];
  // plan: the rest of a winning line, for hints. combo: cards sent home in quick succession.
  let plan = null, planned = 0, combo = 0, lastHome = 0, delays = null;

  /* ---- table elements ---- */
  const slots = {}, cards = [];
  for (const p of PILES) {
    const el = document.createElement('div');
    el.className = 'slot'; el.dataset.pile = p; el.setAttribute('role', 'button');
    el.setAttribute('aria-label', p === 'stock' ? 'Empty stock, turn the waste over' : p === 'waste' ? 'Empty waste' : p[0] === 'f' ? `Empty foundation ${+p[1] + 1}` : `Empty column ${+p[1] + 1}`);
    if (p === 'stock') el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.5-5.8M20 2v5h-5"/></svg>';
    if (p[0] === 'f') el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="20" text-anchor="middle" font-size="22" font-weight="700" fill="#ffffff" font-family="League Spartan, sans-serif">A</text></svg>';
    board.append(el); slots[p] = el;
  }
  for (let c = 0; c < 52; c++) {
    const el = document.createElement('div');
    el.className = 'card'; el.dataset.card = c; el.setAttribute('role', 'button');
    el.innerHTML = `<div class="lift"><div class="inner"><div class="side">${Art.back()}</div><div class="side front"></div></div></div>`;
    board.append(el); cards.push(el);
  }

  /* ---- layout ---- */
  // On short, wide screens the top row moves to the sides so the columns get the full height.
  let side = false, person = { x: 0, w: 0, h: 0 }, edge = 20;
  const isSmall = () => W < (Math.min(board.clientWidth, board.clientHeight) < 480 ? 72 : 60);
  const minUp = () => H * (isSmall() ? .23 : .19), minDown = () => H * .045;

  function measure(cap) {
    const bw = board.clientWidth, bh = board.clientHeight;
    side = bh < 480 && bw > bh * 1.6;
    const cols = side ? 10 : 7, narrow = bw < 600;
    const pad = narrow ? 6 : side ? 12 : 24, top = side ? 8 : narrow ? 12 : 24;
    W = Math.floor(Math.min(cap, (bw - pad * 2) / (cols * (narrow ? 1.07 : 1.17)), side ? bh / 4.8 : bh / 4.6));
    H = Math.round(W * 1.4);
    const gap = Math.min(W * .24, (bw - pad * 2 - W * cols) / (cols - 1));
    const left = (bw - W * cols - gap * (cols - 1)) / 2, col = i => left + i * (W + gap);
    slotPos = side ? { stock: [col(0), top], waste: [col(0), top + H + 12] } : { stock: [col(0), top], waste: [col(1), top] };
    for (let i = 0; i < 4; i++) slotPos['f' + i] = side ? [col(8 + i % 2), top + (i > 1 ? H + 12 : 0)] : [col(3 + i), top];
    for (let i = 0; i < 7; i++) slotPos['t' + i] = side ? [col(1 + i), top] : [col(i), top + H + Math.max(14, H * .16)];
  }
  // The player sits at the bottom. Columns that would touch them stop above their head; the rest run to the table edge.
  function seat(size = 1) {
    const bw = board.clientWidth, bh = board.clientHeight;
    edge = side ? 9 : 20;
    if (side) {
      const x = slotPos.f0[0], w = slotPos.f1[0] + W - x;
      person = { x, w, h: Math.min(w * .69, bh - edge - slotPos.f2[1] - H - 6) };
    } else {
      const h = Math.max(84, Math.min(156, bh * .19) * size);
      person = { x: bw / 2 - h, w: h * 2, h };
    }
  }
  function room(n) {
    const x = slotPos['t' + n][0], blocked = !side && x < person.x + person.w * .9 && x + W > person.x + person.w * .1;
    return board.clientHeight - edge - (blocked ? person.h : 0) - slotPos.t0[1] - H - 6;
  }

  // Use the largest cards that keep every rank readable, even in a very long column.
  function fit() {
    const tight = () => game.tab.some((t, n) => t.down.length * minDown() + (t.up.length - 1) * minUp() > room(n));
    measure(132);
    let size = 1;
    for (seat(size); size > .55 && tight(); seat(size)) size -= .05;
    while (W > 34 && tight()) { measure(W - 1); seat(size); }
    Object.assign($('player').style, { left: person.x + 'px', width: person.w + 'px', height: person.h + 'px', bottom: edge + 'px' });
    Scene.floor(board.getBoundingClientRect().bottom - edge + 4);
    $('player').classList.toggle('tucked', side || person.x < 60);
    $('edge').style.height = edge + 'px';
    // The sign covers the player's sweater, never a card.
    const sw = person.w * .8, sh = Math.min(68, person.h * .5 + edge);
    Object.assign($('sign').style, { left: person.x + person.w * .1 + 'px', width: sw + 'px', height: sh + 'px', bottom: '4px' });
    board.style.setProperty('--w', W + 'px');
    board.style.setProperty('--h', H + 'px');
    for (const p of PILES) slots[p].style.transform = `translate(${slotPos[p][0]}px, ${slotPos[p][1]}px)`;
    // Finish only appears once the stock and waste are used up, so it takes their empty spot.
    const [fx, fy] = slotPos.stock, fw = side ? W : slotPos.waste[0] + W - fx, fh = Math.min(H, side ? H : 56);
    Object.assign($('finish').style, { left: fx + 'px', top: fy + (H - fh) / 2 + 'px', width: fw + 'px', height: fh + 'px' });
    if (small !== isSmall()) {
      small = isSmall();
      cards.forEach((el, c) => { el.querySelector('.front').innerHTML = Art.face(c, small); });
    }
  }

  function place(c, pile, index, x, y, up, playable, tab, buried) {
    const el = cards[c], z = index + 1, was = where[c], delay = delays ? delays[c] || 0 : 0;
    const moved = was && (was.x !== x || was.y !== y);
    where[c] = { pile, index, x, y, z, up, playable };
    if (delays || !(el.until > performance.now())) el.style.setProperty('--delay', delay + 'ms');
    el.classList.toggle('up', up);
    el.classList.toggle('flat', !!buried);
    el.style.transform = `translate(${x}px, ${y}px)`;
    // A travelling card stays above the table until it lands.
    // It also ignores clicks until then, so fast clicks on the stock can't play it by accident.
    const flying = !moved && el.until > performance.now();
    if (!flying) {
      clearTimeout(el.landing);
      el.style.zIndex = moved ? 1000 + z : z;
      el.style.pointerEvents = moved ? 'none' : '';
    }
    if (moved) {
      el.until = performance.now() + delay + 230;
      el.landing = setTimeout(() => { el.style.zIndex = where[c].z; el.style.pointerEvents = ''; }, delay + 230);
      // It rises off the table and leans into the direction it is going.
      if (!calm.matches && !board.classList.contains('still') && Number.isFinite(was.x)) {
        const lean = Math.max(-7, Math.min(7, (x - was.x) / 45));
        el.firstChild.animate([{ transform: 'none' }, { transform: `scale(1.09) rotate(${lean}deg)`, offset: .4 }, { transform: 'none' }], { duration: 300, delay, easing: 'ease-out' });
      }
    }
    el.tabIndex = playable ? tab : -1;
    el.setAttribute('aria-hidden', String(!playable));
    el.setAttribute('aria-label', pile === 'stock' ? `Stock, ${game.stock.length} cards. Draw` : up ? cardName(c) : 'Face-down card');
  }

  function render() {
    const g = game;
    fit();
    g.stock.forEach((c, i) => place(c, 'stock', i, ...slotPos.stock, false, i === g.stock.length - 1, 1, i > 1));
    const fanStart = g.waste.length - g.fan;
    g.waste.forEach((c, i) => place(c, 'waste', i, slotPos.waste[0] + (side ? 0 : Math.max(0, i - fanStart) * W * .32), slotPos.waste[1] + (side ? Math.max(0, i - fanStart) * H * .25 : 0), true, i === g.waste.length - 1, 2, i < fanStart - 1));
    g.found.forEach((f, n) => f.forEach((c, i) => place(c, 'f' + n, i, ...slotPos['f' + n], true, i === f.length - 1, 3 + n, i < f.length - 2)));
    g.tab.forEach((t, n) => {
      const [x, top] = slotPos['t' + n];
      let down = H * .11, up = H * (small ? .36 : .235);
      // When a column gets long, squeeze the face-down cards first, then the face-up ones.
      const ups = Math.max(0, t.up.length - 1);
      if (t.down.length * down + ups * up > room(n)) {
        if (t.down.length) down = Math.max(minDown(), (room(n) - ups * up) / t.down.length);
        if (ups) up = Math.min(up, (room(n) - t.down.length * down) / ups);
      }
      t.down.forEach((c, i) => place(c, 't' + n, i, x, top + i * down, false, false, -1));
      t.up.forEach((c, i) => place(c, 't' + n, t.down.length + i, x, top + t.down.length * down + i * up, true, true, 10 + n * 20 + i));
    });
    for (const p of PILES) {
      const empty = !pileSize(p);
      slots[p].tabIndex = empty && p !== 'waste' ? (p === 'stock' ? 1 : p[0] === 'f' ? 3 + +p[1] : 10 + p[1] * 20) : -1;
      slots[p].setAttribute('aria-hidden', String(!empty));
    }
    slots.stock.style.visibility = g.stock.length || g.waste.length ? '' : 'hidden';
    $('undo').disabled = !history.length || busy;
    $('sign').hidden = busy || !lost;
    $('finish').hidden = busy || !K.canFinish(g);
    document.querySelector(`input[name=draw][value="${g.drawCount}"]`).checked = true;
    clearHint();
    $('hint').disabled = busy;
    Scene.set(g.found.reduce((n, f) => n + f.length, 0) / 52);
    renderStats();
  }

  function renderStats() {
    $('score').textContent = game.score;
    $('moves').textContent = game.moves;
    $('time').textContent = clock(seconds);
  }
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const pileSize = p => p === 'stock' ? game.stock.length : p === 'waste' ? game.waste.length
    : p[0] === 'f' ? game.found[p[1]].length : game.tab[p[1]].up.length + game.tab[p[1]].down.length;
  const say = text => { $('status').textContent = text; };

  /* ---- game actions ---- */
  function save() {
    try {
      if (K.isWon(game)) localStorage.removeItem(SAVE);
      else localStorage.setItem(SAVE, JSON.stringify({ game, history, seconds, safe }));
    } catch { /* Storage blocked or full: the game still plays, it just won't resume. */ }
  }
  function remember() { history.push(JSON.stringify({ game, at: seconds })); }

  function after(text) {
    hinted = null;
    render(); save();
    if (text) say(text);
    if (K.isWon(game)) win(); else check();
  }

  function deal(drawCount) {
    try { localStorage.setItem(DRAW, drawCount); } catch { /* as above */ }
    game = K.dealWinnable(drawCount, solve); history = []; seconds = 0; busy = false; safe = 0; idle = 0; lost = false; plan = null; planned = 0; combo = 0;
    Scene.celebrate(false);
    // Gather the pack at the stock, then deal it out one card at a time, row by row.
    fit();
    board.classList.add('still');
    const [x, y] = slotPos.stock;
    cards.forEach((el, c) => { where[c] = { x, y }; el.classList.remove('up'); el.style.transform = `translate(${x}px, ${y}px)`; });
    board.getBoundingClientRect();
    board.classList.remove('still');
    if (!calm.matches) {
      delays = {};
      let n = 0;
      for (let row = 0; row < 7; row++) for (let col = row; col < 7; col++) {
        const t = game.tab[col];
        delays[[...t.down, ...t.up][row]] = 34 * n++;
      }
    }
    after('New game dealt');
    delays = null;
    react('deal', 't3');
    Sound.play('deal');
  }

  // The player looks at the pile that changed and plays along.
  function react(what, pile) {
    Player.act(what);
    lookAt(slotPos[pile][0] + W / 2, slotPos[pile][1] + H / 2);
  }
  function lookAt(x, y) { Player.look(x - (person.x + person.w / 2), y - (board.clientHeight - person.h * .6)); }

  function doMove(from, count, to) {
    if (!K.canMove(game, from, count, to)) return false;
    const c = K.lift(game, from, count)[0];
    // Following the winning line keeps it; anything else means working out a new one.
    const p = plan && plan[0], place = x => (x === 'f' ? 'f' : x === 'waste' ? 'waste' : 't' + x), kind = x => (x[0] === 'f' ? 'f' : x);
    if (p && (p.card === undefined || p.card === c) && place(p.from) === kind(from) && (p.count || 1) === count && place(p.to) === kind(to)) plan.shift(); else plan = null;
    planned = 0;
    remember(); K.move(game, from, count, to); idle = 0;
    react(to[0] === 'f' ? 'score' : 'place', to);
    if (to[0] === 'f') home(to); else Sound.play('place');
    after(`${cardName(c)} moved to ${to[0] === 'f' ? 'foundation' : 'column'} ${+to[1] + 1}`);
    return true;
  }

  // A card reached its suit pile: a note, a few sparks, and more of both when the suit is complete.
  function home(to) {
    const now = performance.now();
    combo = now - lastHome < 3500 ? combo + 1 : 0;
    lastHome = now;
    const full = game.found[to[1]].length === 13;
    Sound.play('score', combo);
    if (full) Sound.play('suit');
    const [x, y] = slotPos[to];
    setTimeout(() => { const box = board.getBoundingClientRect(); Scene.burst(box.left + x + W / 2, box.top + y + H / 2, full); }, calm.matches ? 0 : 210);
  }

  function doDraw() {
    if (busy || drag || (!game.stock.length && !game.waste.length)) return;
    remember(); K.draw(game); idle++;
    react('draw', 'waste');
    Sound.play('draw');
    after(game.waste.length ? `Drew ${cardName(game.waste[game.waste.length - 1])}` : 'Stock turned over');
  }

  function undo() {
    if (busy || drag || !history.length) return;
    rewind(history.length - 1);
    react('undo', 'stock');
    Sound.play('undo');
    after('Move undone');
  }

  function rewind(depth) {
    const past = JSON.parse(history[depth]);
    history.length = depth;
    idle = 0;
    lost = false;
    plan = null;
    // Any position on the way to a winnable one is winnable too.
    if (safe !== null) safe = Math.min(safe, depth);
    const moves = game.moves + 1;
    game = past.game;
    game.moves = moves;
    // Time already lost still counts: 2 points for every 10 seconds.
    K.addScore(game, -2 * (Math.floor(seconds / 10) - Math.floor(past.at / 10)));
  }

  /* ---- no dead ends ----
     Every deal is winnable, but a wrong turn can still close off the win. After each move a background worker plays
     ahead; when no win is left, the player holds up a sign that leads back to the last winnable position. */
  const solve = makeSolver();
  let worker = null, working = false, asked = 0, fallback = 0;
  function startWorker() {
    const code = `const solve = (${makeSolver})(); onmessage = e => {
      const { n, game } = e.data; let r = solve(game, 60000); if (r.result === 'unsure') r = solve(game, 150000); postMessage({ n, r: r.result, path: r.path }); };`;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    worker = new Worker(url);
    URL.revokeObjectURL(url);
    worker.onmessage = e => { working = false; if (e.data.n === asked) judge(e.data.r, e.data.path); };
    worker.onerror = () => { working = false; worker = false; check(); };
  }
  function check() {
    asked++;
    clearTimeout(fallback);
    if (worker && working) { worker.terminate(); worker = null; working = false; }
    if (safe === history.length) { judge('win'); return; }
    // Browsers without workers get a shorter look on the page itself.
    if (worker === null) try { startWorker(); } catch { worker = false; }
    if (worker) { working = true; worker.postMessage({ n: asked, game }); }
    else fallback = setTimeout(() => { const r = solve(game, 8000); judge(r.result, r.path); }, 250);
  }
  function judge(result, path) {
    const was = lost;
    if (path && !plan) { plan = path; planned = idle; }
    if (result === 'win') safe = history.length;
    // If it can't be settled but the whole stock has gone round without a play, offer the way back as well.
    const round = Math.ceil((game.stock.length + game.waste.length) / game.drawCount) + 1;
    lost = result === 'dead' || (result === 'unsure' && idle > round);
    $('sign').textContent = safe === null ? (result === 'dead' ? 'Dead end!\nNew deal' : 'Stuck?\nNew deal') : result === 'dead' ? 'Dead end!\nTake me back' : 'Stuck?\nTake me back';
    $('sign').hidden = busy || !lost;
    if (lost && !was) { Player.act('no'); Sound.play('no'); say(`${result === 'dead' ? 'This position can no longer be won.' : 'This position may not be winnable.'} Press B ${safe === null ? 'for a new deal' : 'to go back to a winnable position'}.`); }
    save();
  }
  function stepBack() {
    if (busy || drag || !lost) return;
    if (safe === null) { askNew(game.drawCount); return; }
    // Quick moves can outrun the checks, so look briefly for a later winnable position and undo as little as possible.
    const stop = performance.now() + 400;
    for (let i = history.length - 1; i > safe && performance.now() < stop; i--) {
      if (solve(JSON.parse(history[i]).game, 8000).result === 'win') safe = i;
    }
    rewind(safe);
    react('undo', 'stock');
    after('Back at the last winnable position');
  }

  /* ---- hints ---- */
  let ghosts = [], hinted = null;
  function clearHint() { ghosts.forEach(g => g.remove()); ghosts = []; }
  // Shows the next step of a line that is known to win, by sending a see-through copy of the card along it.
  function hint(again) {
    if (busy || drag) return;
    if (lost) { say('No win from here. Press B to go back.'); Player.act('no'); return; }
    clearHint();
    if (K.canFinish(game)) { $('finish').focus(); return; }
    // The card a line waits for can be the rest of this pass plus a whole new pass away. Beyond that it was passed by: plan afresh.
    if (plan && idle - planned > 2 * Math.ceil((game.stock.length + game.waste.length) / game.drawCount) + 2) plan = null;
    if (!plan || !plan.length) { const r = solve(game, 20000); plan = r.result === 'win' ? r.path : null; planned = idle; }
    let from, count = 1, to;
    if (plan && plan.length) {
      const p = plan[0];
      count = p.count || 1;
      from = p.from === 'waste' ? (game.waste.at(-1) === p.card ? 'waste' : 'stock') : p.from === 'f' ? 'f' + game.found.findIndex(f => f.at(-1) === p.card) : 't' + p.from;
      if (from !== 'stock') to = p.to === 'f' ? [0, 1, 2, 3].map(i => 'f' + i).find(f => K.canMove(game, from, 1, f)) : 't' + p.to;
    } else {
      // No line found in the time allowed: any move that turns something over, else the deck.
      from = ['waste', 't0', 't1', 't2', 't3', 't4', 't5', 't6'].find(f => (count = f === 'waste' ? 1 : pileSize(f) && game.tab[f[1]].up.length) && (to = bestPlace(f, count)));
      if (!from) from = 'stock';
    }
    // A line that no longer matches the table is dropped and worked out again from here.
    if (from !== 'stock' && !(to && K.canMove(game, from, count, to))) {
      plan = null;
      if (!again) hint(true);
      return;
    }
    if (from === 'stock') to = game.stock.length ? 'waste' : 'stock';
    else hinted = { from, count, to };
    Sound.play('hint');
    const run = from === 'stock' ? game.stock.slice(-1) : K.lift(game, from, count);
    say(from === 'stock' ? 'Hint: turn the deck' : `Hint: ${cardName(run[0])} to ${to[0] === 'f' ? 'foundation' : 'column'} ${+to[1] + 1}`);
    lookAt(slotPos[to][0] + W / 2, slotPos[to][1]);
    if (!run.length) { pulse(slots.stock); return; }
    const top = to[0] === 't' ? game.tab[to[1]].up.at(-1) : undefined;
    const ex = slotPos[to][0], ey = top === undefined ? slotPos[to][1] : where[top].y + H * .24;
    run.forEach((c, i) => {
      const w = where[c], g = cards[c].cloneNode(true);
      g.className = 'card ghost' + (w.up ? ' up' : '');
      g.removeAttribute('data-card'); g.removeAttribute('tabindex'); g.setAttribute('aria-hidden', 'true');
      g.style.zIndex = 2500 + i;
      board.append(g); ghosts.push(g);
      const a = `translate(${w.x}px, ${w.y}px)`, b = `translate(${ex}px, ${ey + (w.y - where[run[0]].y)}px)`;
      const show = calm.matches ? [{ transform: b, opacity: .85 }, { transform: b, opacity: .85 }]
        : [{ transform: a, opacity: 0 }, { transform: a, opacity: .95, offset: .12 }, { transform: b, opacity: .95, offset: .62 }, { transform: b, opacity: .95, offset: .85 }, { transform: b, opacity: 0 }];
      g.animate(show, { duration: 1300, iterations: calm.matches ? 1 : 2, easing: 'cubic-bezier(.4, 0, .2, 1)' }).onfinish = () => { g.remove(); ghosts = ghosts.filter(o => o !== g); };
    });
  }
  const pulse = el => { if (!calm.matches) el.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 380, iterations: 3 }); };

  function finish() {
    if (busy || drag || !K.canFinish(game)) return;
    remember(); busy = true;
    const step = () => {
      for (let n = 0; n < 7; n++) {
        const to = game.tab[n].up.length && K.foundationFor(game, 't' + n);
        if (to) { K.move(game, 't' + n, 1, to); react('score', to); home(to); break; }
      }
      if (K.isWon(game)) { busy = false; after(); } else { render(); setTimeout(step, calm.matches ? 0 : 115); }
    };
    step();
  }

  function askNew(drawCount) {
    if (busy || drag) { render(); return; }
    if (!game.moves) return deal(drawCount);
    pendingDraw = drawCount;
    $('confirm-text').textContent = record.streak ? `A new deal replaces this one and ends your win streak of ${record.streak}.` : "A new deal replaces the one you're playing.";
    $('confirm').returnValue = 'no';
    $('confirm').showModal();
  }

  /* ---- picking cards up ---- */
  function pick(c) {
    const w = where[c];
    if (!w.playable || w.pile === 'stock') return null;
    const count = pileSize(w.pile) - w.index;
    return { from: w.pile, count, cards: K.lift(game, w.pile, count) };
  }

  // Where a tapped card should go: where the hint just pointed, then its suit, then a column with cards, then an empty column.
  function bestPlace(from, count) {
    if (hinted && hinted.from === from && hinted.count === count) return hinted.to;
    if (count === 1) { const f = K.foundationFor(game, from); if (f) return f; }
    const fits = game.tab.map((_, i) => 't' + i).filter(t => K.canMove(game, from, count, t));
    const own = from[0] === 't' && game.tab[from[1]];
    // Moving a king from one empty column to another achieves nothing.
    return fits.find(t => pileSize(t)) || (own && !own.down.length && own.up.length === count ? undefined : fits[0]);
  }

  // One click, tap or Enter: the card plays itself. Dragging lets the person choose.
  function activate(pile, c, at) {
    if (busy) return;
    if (pile === 'stock') { doDraw(); return; }
    const now = performance.now();
    // The second half of a double-click must not also play the card uncovered underneath.
    if (at && now - lastPlay.at < 420 && Math.hypot(at.x - lastPlay.x, at.y - lastPlay.y) < 24) return;
    const take = c === null ? null : pick(c);
    // Tapping a finished pile does nothing, so points aren't lost by accident; cards can still be dragged back down.
    if (!take || (at && pile[0] === 'f' && !(hinted && hinted.from === pile))) return;
    const to = bestPlace(take.from, take.count);
    if (to) { if (at) lastPlay = { at: now, ...at }; doMove(take.from, take.count, to); return; }
    Player.act('no'); Sound.play('no');
    if (!calm.matches) take.cards.forEach(k => cards[k].firstChild.animate([0, -5, 5, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280 }));
    say(`${cardName(c)} has nowhere to go`);
  }

  const hit = t => {
    const el = t.closest && t.closest('[data-card],[data-pile]');
    if (!el) return null;
    const c = el.dataset.card === undefined ? null : +el.dataset.card;
    return { c, pile: c === null ? el.dataset.pile : where[c].pile };
  };

  function dropTarget() {
    const lead = drag.take.cards[0], x = where[lead].x + drag.dx, y = where[lead].y + drag.dy;
    let best = null, most = 0;
    for (const p of PILES) {
      if (!K.canMove(game, drag.take.from, drag.take.count, p)) continue;
      const top = p[0] === 't' ? game.tab[p[1]].up.at(-1) : undefined;
      const py = top === undefined ? slotPos[p][1] : where[top].y;
      const ox = W - Math.abs(x - slotPos[p][0]), oy = Math.min(y + H, py + H) - Math.max(y, slotPos[p][1]);
      if (ox > 0 && oy > 0 && ox * oy > most) { most = ox * oy; best = p; }
    }
    return best;
  }
  function showTarget(p) {
    board.querySelectorAll('.over').forEach(e => e.classList.remove('over'));
    if (!p) return;
    const top = p[0] === 'f' ? game.found[p[1]].at(-1) : game.tab[p[1]].up.at(-1);
    (top === undefined ? slots[p] : cards[top]).classList.add('over');
  }

  board.addEventListener('pointerdown', e => {
    if (e.button || busy || drag) return;
    const h = hit(e.target);
    if (!h) return;
    clearHint();
    drag = { h, id: e.pointerId, sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, take: h.c === null ? null : pick(h.c), on: false };
    board.setPointerCapture(e.pointerId);
  });
  board.addEventListener('pointermove', e => {
    const box = board.getBoundingClientRect();
    lookAt(e.clientX - box.left, e.clientY - box.top);
    if (!drag || e.pointerId !== drag.id) return;
    drag.dx = e.clientX - drag.sx; drag.dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(drag.dx, drag.dy) < 6 || !drag.take) return;
      drag.on = true;
      drag.at = drag.take.cards.map(c => ({ x: where[c].x, y: where[c].y }));
      drag.lean = 0;
      requestAnimationFrame(follow);
    }
    showTarget(dropTarget());
  });
  // The held card stays under the pointer; the rest of the run trails after it like a real handful, leaning with the swing.
  function follow() {
    if (!drag || !drag.on) return;
    const d = drag, lead = d.at[0], before = lead.x;
    d.take.cards.forEach((c, i) => {
      const tx = where[c].x + d.dx, ty = where[c].y + d.dy, k = i === 0 || calm.matches ? 1 : Math.max(.24, .62 - i * .07);
      d.at[i].x += (tx - d.at[i].x) * k; d.at[i].y += (ty - d.at[i].y) * k;
      const el = cards[c];
      clearTimeout(el.landing);
      el.until = 0;
      el.classList.add('drag');
      el.style.zIndex = 2000 + i;
      el.style.transform = `translate(${d.at[i].x}px, ${d.at[i].y}px)`;
      if (!calm.matches) el.firstChild.style.transform = `scale(1.05) rotate(${d.lean.toFixed(2)}deg)`;
    });
    d.lean += (Math.max(-9, Math.min(9, (lead.x - before) * .7)) - d.lean) * .18;
    requestAnimationFrame(follow);
  }
  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    if (!d.on) {
      drag = null;
      if (cancelled) return;
      activate(d.h.pile, d.h.c, { x: e.clientX, y: e.clientY });
      return;
    }
    const to = cancelled ? null : dropTarget();
    drag = null; showTarget(null);
    d.take.cards.forEach(c => {
      cards[c].classList.remove('drag');
      cards[c].firstChild.style.transform = '';
      cards[c].getBoundingClientRect(); // start the glide from where the card was let go
      where[c].x = NaN;
    });
    if (!to || !doMove(d.take.from, d.take.count, to)) {
      if (!cancelled && Math.hypot(d.dx, d.dy) > W * .6) Player.act('no');
      render();
    }
  }
  board.addEventListener('pointerup', e => endDrag(e, false));
  board.addEventListener('pointercancel', e => endDrag(e, true));

  /* ---- keyboard ---- */
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || !canvas.hidden || drag) return;
    const key = e.key.toLowerCase();
    if ((e.metaKey || e.ctrlKey) && key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const h = board.contains(e.target) ? hit(e.target) : null;
    if (key === 'u') undo();
    else if (key === 'd') doDraw();
    else if (key === 'b') stepBack();
    else if (key === 'h') hint();
    else if (key === 'escape') clearHint();
    else if (h && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      activate(h.pile, h.c, null);
      if (h.pile === 'stock') (game.stock.length ? cards[game.stock.at(-1)] : slots.stock).focus();
    }
  });

  /* ---- winning ---- */
  const record = { won: 0, streak: 0, longest: 0, best: 0, fast: 0 };
  try { const r = JSON.parse(localStorage.getItem(RECORD)); for (const k in record) if (Number.isInteger(r[k]) && r[k] >= 0) record[k] = r[k]; } catch { /* no record yet */ }
  const keepRecord = () => { try { localStorage.setItem(RECORD, JSON.stringify(record)); } catch { /* as above */ } };

  function win() {
    Player.act('win'); Sound.play('win'); Scene.celebrate(true);
    game.score += K.timeBonus(seconds);
    history = [];
    const first = !record.won, news = [];
    if (!first && game.score > record.best) news.push('your best score');
    if (!first && seconds < record.fast) news.push('your fastest win');
    record.won++; record.streak++;
    record.longest = Math.max(record.longest, record.streak);
    record.best = Math.max(record.best, game.score);
    record.fast = first ? seconds : Math.min(record.fast, seconds);
    keepRecord();
    renderStats(); $('undo').disabled = true;
    $('won-text').textContent = first ? 'Your first win here. The stars are out for you.' : news.length ? `That is ${news.join(' and ')}.` : 'All 52 cards are home, and the stars are out.';
    $('w-score').textContent = game.score.toLocaleString(); $('w-time').textContent = clock(seconds);
    $('w-moves').textContent = game.moves; $('w-streak').textContent = record.streak;
    if (calm.matches) $('won').showModal();
    else { busy = true; $('hint').disabled = true; setTimeout(cascade, 700); }
  }

  // The classic ending: kings first, each card bounces off the table. Trails fade, so the fireworks show through.
  async function cascade() {
    const faces = await Promise.all(cards.map((_, c) => new Promise(done => {
      const img = new Image();
      img.onload = () => done(img); img.onerror = () => done(null);
      img.src = 'data:image/svg+xml,' + encodeURIComponent(Art.face(c, small).replace('>', `><style>${self.CARD_FONT}</style>`));
    })));
    const box = board.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), ctx = canvas.getContext('2d');
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    canvas.hidden = false;
    const queue = [];
    for (let r = 12; r >= 0; r--) for (let f = 0; f < 4; f++) queue.push([game.found[f][r], f]);
    const flying = [], floor = innerHeight - H;
    let tick = 0, stopped = false, previous = 0, owed = 0;
    const end = e => {
      if (stopped) return;
      // The key that skips the ending must not also close the message behind it.
      if (e && e.type === 'keydown') { if (e.repeat) return; e.preventDefault(); }
      stopped = true; canvas.hidden = true; canvas.onclick = null; busy = false;
      removeEventListener('keydown', end);
      removeEventListener('resize', end);
      $('won').showModal();
    };
    canvas.onclick = end;
    addEventListener('keydown', end);
    addEventListener('resize', end);
    const advance = () => {
      if (tick++ % 14 === 0 && queue.length) {
        const [c, f] = queue.shift(), [x, y] = slotPos['f' + f];
        flying.push({ img: faces[c], x: box.left + x, y: box.top + y, vx: (Math.random() < .75 ? -1 : 1) * (2 + Math.random() * 5), vy: -Math.random() * 6 });
      }
      for (let i = flying.length - 1; i >= 0; i--) {
        const p = flying[i];
        p.x += p.vx; p.y += p.vy; p.vy += .55;
        if (p.y > floor) { p.y = floor; p.vy *= -.82; }
        if (p.img) ctx.drawImage(p.img, p.x, p.y, W, H);
        if (p.x < -W || p.x > innerWidth) flying.splice(i, 1);
      }
    };
    const frame = now => {
      if (stopped) return;
      // Fixed 60-per-second steps, so fast screens don't play it faster.
      owed = Math.min(owed + (previous ? now - previous : 16.7), 100); previous = now;
      while (owed >= 16.6) {
        ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,.09)'; ctx.fillRect(0, 0, innerWidth, innerHeight);
        ctx.globalCompositeOperation = 'source-over';
        advance(); owed -= 16.6;
      }
      if (queue.length || flying.length) requestAnimationFrame(frame); else end();
    };
    requestAnimationFrame(frame);
  }

  /* ---- controls ---- */
  $('undo').onclick = undo;
  $('finish').onclick = finish;
  $('sign').onclick = stepBack;
  $('new').onclick = () => askNew(game.drawCount);
  $('hint').onclick = () => hint();
  $('more').onclick = () => {
    $('r-won').textContent = record.won; $('r-streak').textContent = record.streak; $('r-longest').textContent = record.longest;
    if (record.won) { $('r-best').textContent = record.best.toLocaleString(); $('r-fast').textContent = clock(record.fast); }
    $('sound').checked = Sound.on;
    $('menu').showModal();
  };
  $('sound').onchange = () => { Sound.toggle($('sound').checked); Sound.play('place'); };
  document.querySelectorAll('input[name=draw]').forEach(i => { i.onchange = () => { $('menu').close(); askNew(+i.value); }; });
  $('confirm').addEventListener('close', () => { if ($('confirm').returnValue === 'yes') { record.streak = 0; keepRecord(); deal(pendingDraw); } else render(); });
  $('won').addEventListener('close', () => deal(game.drawCount));

  setInterval(() => {
    // The clock starts with the first move and rests while the page is hidden or a message is open.
    if (!game.moves || busy || document.hidden || K.isWon(game) || document.querySelector('dialog[open]')) return;
    seconds++;
    if (seconds % 10 === 0) K.addScore(game, -2);
    renderStats();
    if (seconds % 5 === 0) save();
  }, 1000);
  addEventListener('pagehide', save);
  new ResizeObserver(() => {
    if (!game) return;
    board.classList.add('still'); render();
    board.getBoundingClientRect(); board.classList.remove('still');
  }).observe(board);

  /* ---- start ---- */
  function restore() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE));
      const all = [...s.game.stock, ...s.game.waste, ...s.game.found.flat(), ...s.game.tab.flatMap(t => [...t.down, ...t.up])];
      if (new Set(all).size !== 52 || all.length !== 52 || !Array.isArray(s.history) || !Number.isInteger(s.seconds)) return false;
      ({ game, history, seconds } = s);
      safe = Number.isInteger(s.safe) && s.safe >= 0 && s.safe <= history.length ? s.safe : null;
      return true;
    } catch { return false; }
  }
  if (restore()) { render(); Scene.set(game.found.reduce((n, f) => n + f.length, 0) / 52, true); check(); }
  else {
    let d = 1;
    try { d = localStorage.getItem(DRAW) === '3' ? 3 : 1; } catch { /* as above */ }
    deal(d);
  }
})();
