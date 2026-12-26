/* The view from the terrace. The hour follows the game: dawn at the deal, noon halfway, stars when all 52 cards are home.
   Also draws the sparks over the table and the fireworks. */
(function (root) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const view = document.getElementById('scene'), g = view.getContext('2d');
  const top = document.getElementById('fx'), f = top.getContext('2d');

  // One column per hour: dawn, morning, noon, sunset, dusk, night.
  const HOURS = [0, .2, .46, .7, .86, 1];
  const PAINT = {
    sky1: ['#6fa9cf', '#3d9fd4', '#1c8bcb', '#2c6596', '#17315a', '#071831'],
    sky2: ['#f7bfa8', '#93d3ea', '#6cc6e8', '#f28a5c', '#a9525a', '#10305a'],
    sky3: ['#ffe3b5', '#e9f5e2', '#d5f0ec', '#ffcf70', '#f4a066', '#265a80'],
    sun: ['#fff1c9', '#fff6d2', '#fffbe0', '#fff0b0', '#ffd08a', '#ffd08a'],
    cloud: ['#fff3e4', '#ffffff', '#ffffff', '#ffd3a6', '#b87a7c', '#1d436c'],
    far: ['#d9a9a5', '#8fc3d1', '#7bbfd3', '#c06f62', '#5c4a62', '#12365a'],
    near: ['#7a9f9c', '#55a596', '#3f9d8b', '#7d5a5c', '#30405c', '#0c2745'],
    wall: ['#ffe9d8', '#fff7ea', '#fffdf6', '#ffd3a4', '#93879b', '#3a5475'],
    shade: ['#eac3b0', '#e3dccb', '#dfe3dc', '#dd9b76', '#6d6680', '#27405f'],
    roof: ['#d9785c', '#e07a50', '#e4794a', '#c2553f', '#6a4152', '#1f3450'],
    leaf: ['#3f7d66', '#2f8a5c', '#28905a', '#3f5f4b', '#1d3b42', '#09222f'],
    sea1: ['#f4c1a4', '#6cc8d4', '#46c3d0', '#f5aa62', '#b5686a', '#1f5278'],
    sea2: ['#4a92ae', '#1b88aa', '#0c7da4', '#27698e', '#17395e', '#061a34'],
    rail: ['#fff1e4', '#ffffff', '#ffffff', '#ffdfba', '#aaa2b6', '#4b668c'],
    railShade: ['#e5bfae', '#c9dfe2', '#c3dde3', '#dc9f7c', '#71708c', '#2b456a'],
    glow: ['#ffffff', '#ffffff', '#ffffff', '#ffd27a', '#ffcb6b', '#ffcf73'],
  };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (const k in PAINT) PAINT[k] = PAINT[k].map(rgb);

  // h is where the terrace ends, above any controls; full is the whole window.
  let w = 0, h = 0, full = 0, ground = 0, now = 0, hour = 0, goal = 0, party = false, last = 0, wake = true;
  const P = {};
  const mix = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const seeded = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  function palette(t) {
    let i = 0;
    while (i < HOURS.length - 2 && t > HOURS[i + 1]) i++;
    const k = clamp((t - HOURS[i]) / (HOURS[i + 1] - HOURS[i]), 0, 1);
    for (const name in PAINT) { const a = PAINT[name][i], b = PAINT[name][i + 1]; P[name] = `rgb(${a.map((v, n) => Math.round(mix(v, b[n], k))).join()})`; }
  }
  const poly = (fill, pts) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
  const disc = (fill, x, y, r) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  function ridge(fill, base, tall, seed, step) {
    g.fillStyle = fill; g.beginPath(); g.moveTo(0, base);
    for (let x = 0; x <= w + step; x += step) {
      const n = x / step, peak = base - tall * (.35 + .65 * seeded(seed + Math.round(n)));
      g.quadraticCurveTo(x - step * .5, peak - tall * .12, x, peak);
    }
    g.lineTo(w, base); g.fill();
  }

  function cypress(x, y, s) {
    g.fillStyle = P.leaf; g.beginPath(); g.moveTo(x, y - s);
    g.bezierCurveTo(x + s * .2, y - s * .5, x + s * .15, y, x, y); g.bezierCurveTo(x - s * .15, y, x - s * .2, y - s * .5, x, y - s); g.fill();
  }

  // White houses stepping down a headland to the water; windows light up as evening comes.
  function village(hy, u, lamps) {
    const x0 = w - u * 7.4;
    g.fillStyle = P.near; g.beginPath(); g.moveTo(x0 - u * 1.6, hy);
    g.bezierCurveTo(x0, hy - u * .5, x0 + u * 1.6, hy - u * 3.2, x0 + u * 4.6, hy - u * 4.1);
    g.bezierCurveTo(x0 + u * 6, hy - u * 4.6, w, hy - u * 4.9, w + 4, hy - u * 4.8); g.lineTo(w + 4, hy + 2); g.fill();
    const homes = [[6.5, 4.3, 1, 1.5], [5.4, 4, .95, 1.2], [4.3, 3.5, 1, 1.25], [6, 3, 1.15, 1.2], [4.8, 2.6, 1.1, 1.15], [3.5, 2.6, .9, 1], [6.8, 1.8, 1, 1.2], [5.7, 1.6, 1.1, 1.1], [4.4, 1.4, 1.1, 1], [3.2, 1.4, 1, .95], [2.2, .9, .9, .8]];
    homes.forEach(([a, b, bw, bh], i) => {
      const x = x0 + a * u - u * .3, y = hy - b * u + u * .5, W = bw * u, H = bh * u;
      g.fillStyle = P.wall; g.fillRect(x, y - H, W, H + u * .35);
      g.fillStyle = P.shade; g.fillRect(x + W * .72, y - H, W * .28, H + u * .35);
      poly(P.roof, [[x - u * .08, y - H], [x + W * .5, y - H - u * .32], [x + W + u * .08, y - H]]);
      for (let k = 0; k < 2; k++) {
        const lit = lamps > .12 + seeded(i * 3 + k) * .6;
        g.fillStyle = lit ? P.glow : P.shade; g.fillRect(x + W * (.14 + k * .3), y - H * .68, W * .16, H * .3);
      }
      if (i % 3 === 1) cypress(x - u * .12, y + u * .3, u * 1.5);
    });
    cypress(x0 + u * .9, hy - u * .3, u * 1.5); cypress(x0 + u * 1.4, hy - u * .6, u * 1.9);
  }

  function boat(x, y, s) {
    poly(P.wall, [[x, y - s * 1.5], [x, y - s * .15], [x + s * .8, y - s * .15]]);
    poly(P.roof, [[x - s * .08, y - s * 1.2], [x - s * .08, y - s * .15], [x - s * .55, y - s * .15]]);
    poly(P.near, [[x - s * .7, y], [x + s * .9, y], [x + s * .6, y + s * .24], [x - s * .5, y + s * .24]]);
  }

  function branch(x, y, s, dir) {
    g.save(); g.translate(x, y); g.scale(dir * s, s);
    g.strokeStyle = P.leaf; g.lineWidth = .05; g.beginPath(); g.moveTo(-.2, .2); g.quadraticCurveTo(1, -.7, 2.2, -.9); g.stroke();
    const sway = Math.sin(now * .0007) * .05;
    [[.35, -.12, .5], [.7, -.4, -.9], [1, -.5, .8], [1.35, -.68, -.5], [1.7, -.78, .9], [2.1, -.88, .1], [.5, -.3, -1.4], [1.5, -.7, 1.5]].forEach(([a, b, r]) => {
      g.save(); g.translate(a, b); g.rotate(r + sway); g.fillStyle = P.leaf; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.3, -.24, .72, 0); g.quadraticCurveTo(.3, .24, 0, 0); g.fill(); g.restore();
    });
    [[.72, -.05], [1.32, -.32], [1.95, -.5]].forEach(([a, b]) => {
      g.save(); g.translate(a, b); g.rotate(sway * 2); g.fillStyle = '#f5b82e'; g.beginPath(); g.ellipse(0, .1, .2, .26, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd966'; g.beginPath(); g.ellipse(-.06, .03, .07, .12, .3, 0, 7); g.fill(); g.restore();
    });
    g.restore();
  }

  function paint() {
    palette(hour);
    const t = hour, tallScreen = h > w, hy = h * (tallScreen ? .66 : .64), u = Math.max(20, Math.min(w, h) * .052);
    const night = ease(.74, 1, t), lamps = ease(.62, .92, t);
    let s = g.createLinearGradient(0, 0, 0, hy);
    s.addColorStop(0, P.sky1); s.addColorStop(.62, P.sky2); s.addColorStop(1, P.sky3);
    g.fillStyle = s; g.fillRect(0, 0, w, hy + 2);

    if (night > 0) for (let i = 0; i < 130; i++) {
      const tw = .55 + .45 * Math.sin(now * .0016 + i * 2.4);
      g.globalAlpha = night * tw; g.fillStyle = '#fff8e0'; const r = .7 + seeded(i + 9) * 1.5;
      g.fillRect(seeded(i) * w, seeded(i + 400) * hy * .92, r, r);
    }
    g.globalAlpha = 1;

    // The sun climbs from the left, sets on the right at dusk; then the moon comes up.
    const along = clamp(t / .84, 0, 1.15), sx = mix(w * .07, w * .76, along), sy = hy - Math.sin(Math.min(along, 1.15) * Math.PI) * hy * .8 - (1 - along) * hy * .12, r = u * 1.5;
    if (along < 1.12) { g.globalAlpha = .16; disc(P.sun, sx, sy, r * 2.5); g.globalAlpha = .26; disc(P.sun, sx, sy, r * 1.7); g.globalAlpha = 1; disc(P.sun, sx, sy, r); }
    if (night > .2) {
      const my = mix(hy, h * .2, ease(.8, 1, t)), mx = w * .385;
      g.globalAlpha = .1 * night; disc('#fff4cf', mx, my, u * 2.6); g.globalAlpha = night; disc('#fff4cf', mx, my, u * 1.1);
      g.globalAlpha = night * .5; disc('#e8d7a6', mx - u * .3, my - u * .2, u * .22); disc('#e8d7a6', mx + u * .35, my + u * .3, u * .15); g.globalAlpha = 1;
    }
    for (let i = 0; i < 6; i++) {
      const k = u * (1.1 + seeded(i + 20) * 1.1), span = w + k * 8, x = (seeded(i + 30) * span + now * .004 * (1 + seeded(i))) % span - k * 4, y = hy * (.12 + .62 * seeded(i + 41));
      g.globalAlpha = .82; g.fillStyle = P.cloud; g.beginPath();
      g.roundRect(x - k * 1.9, y, k * 3.8, k * .42, k * .21); g.roundRect(x - k * 1.1, y - k * .34, k * 2, k * .5, k * .25); g.roundRect(x - k * .2, y - k * .62, k * .9, k * .6, k * .3); g.fill();
    }
    g.globalAlpha = 1;
    ridge(P.far, hy, u * 3.6, 3, u * 4.2);

    s = g.createLinearGradient(0, hy, 0, h);
    s.addColorStop(0, P.sea1); s.addColorStop(.55, P.sea2); s.addColorStop(1, P.sea2);
    g.fillStyle = s; g.fillRect(0, hy, w, h - hy);
    const gx = night > .5 ? w * .385 : sx, shine = night > .5 ? night : 1 - ease(.8, .86, t);
    for (let i = 0; i < 46; i++) {
      const d = seeded(i + 70), y = hy + 4 + d * d * (h - hy), len = u * (.3 + d * 2.1) * (.7 + .3 * Math.sin(now * .0012 + i * 1.7));
      const mid = i % 3 ? gx + (seeded(i + 90) - .5) * u * (1.2 + d * 5) : seeded(i + 50) * w;
      g.globalAlpha = (i % 3 ? .5 * shine : .2) * (.6 + .4 * Math.sin(now * .001 + i)); g.fillStyle = i % 3 ? P.sun : '#ffffff';
      g.beginPath(); g.roundRect(mid - len / 2, y, len, 1.5 + d * 2.5, 2); g.fill();
    }
    g.globalAlpha = 1;
    village(hy, u, lamps);
    boat(w * .16 + (now * .003) % (w * .42), hy + u * .75 + Math.sin(now * .0011) * 1.5, u * .85);

    // Terrace railing, with lanterns strung above it.
    const ry = h - Math.max(58, u * 2), gap = u * 1.05;
    g.fillStyle = P.railShade;
    for (let x = gap * .5; x < w; x += gap) { g.beginPath(); g.ellipse(x, ry + u * .95, u * .2, u * .42, 0, 0, 7); g.rect(x - u * .1, ry + 4, u * .2, h - ry); g.fill(); }
    g.fillStyle = P.rail; g.fillRect(0, ry - u * .1, w, u * .34); g.fillRect(0, ry + u * 1.42, w, h);
    g.fillStyle = P.railShade; g.fillRect(0, ry + u * .24, w, u * .08);
    const poles = Math.max(2, Math.round(w / (u * 9))), pw = w / poles;
    for (let i = 0; i < poles; i++) {
      const at = k => [i * pw + k * pw, ry - u * 2.1 + Math.sin(k * Math.PI) * u * .9];
      g.strokeStyle = P.leaf; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 1.01; k += .1) g.lineTo(...at(k)); g.stroke();
      for (let k = .1; k < 1; k += .2) {
        const [x, y] = at(k), sway = Math.sin(now * .001 + i + k * 9) * 1.5;
        if (lamps > 0) { g.globalAlpha = .2 * lamps; disc(P.glow, x + sway, y + u * .22, u * .75); g.globalAlpha = 1; }
        disc(lamps > .3 ? P.glow : P.rail, x + sway, y + u * .22, u * .2);
      }
    }
    branch(-u * .3, h - u * 1.1, u * 1.75, 1); branch(w + u * .3, h - u * 1.1, u * 1.75, -1);
    document.documentElement.style.setProperty('--night', night.toFixed(2));
  }

  /* ---- sparks and fireworks, over everything ---- */
  const bits = [], rockets = [];
  const FIRE = ['#ffd34f', '#ff7a4a', '#7fe0e6', '#ffffff', '#ff5a66'];
  function spray(x, y, n, speed, colours, life) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .65);
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, age: 0, c: colours[i % colours.length], r: 1.4 + Math.random() * 2.4 });
    }
  }
  let used = false, nextRocket = 0;
  function sparks(dt) {
    if (party && now > nextRocket) { nextRocket = now + 380 + Math.random() * 520; rockets.push({ x: w * (.1 + Math.random() * .8), y: h * .8, to: h * (.12 + Math.random() * .34), c: FIRE[Math.floor(Math.random() * 5)] }); }
    if (!bits.length && !rockets.length) { if (used) { f.clearRect(0, 0, w, full); used = false; } return; }
    used = true; f.clearRect(0, 0, w, full);
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i]; r.y -= dt * .62;
      f.fillStyle = r.c; f.fillRect(r.x - 1.5, r.y, 3, 16);
      if (r.y <= r.to) { rockets.splice(i, 1); spray(r.x, r.y, 70, .3, [r.c, r.c, '#ffffff'], 1500); if (!document.querySelector('dialog[open]')) Sound.play('burst'); }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.age += dt;
      if (b.age > b.life) { bits.splice(i, 1); continue; }
      b.vx *= .985; b.vy = b.vy * .985 + dt * .00022; b.x += b.vx * dt; b.y += b.vy * dt;
      f.globalAlpha = 1 - (b.age / b.life) ** 2; f.fillStyle = b.c; f.beginPath(); f.arc(b.x, b.y, b.r, 0, 7); f.fill();
    }
    f.globalAlpha = 1;
  }

  let painted = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(50, ts - last || 16); last = ts;
    if (!calm.matches) now = ts;
    const moving = Math.abs(goal - hour) > .0005;
    if (moving) { hour = calm.matches ? goal : hour + (goal - hour) * Math.min(1, dt * .0022); wake = true; }
    else hour = goal;
    // The view drifts slowly, so 30 pictures a second is plenty; with reduced motion it only changes with the hour.
    if (wake || (!calm.matches && ts - painted > 32)) { if (ts - painted > 15) { painted = ts; wake = false; paint(); } }
    sparks(dt);
  }
  function resize() {
    w = innerWidth; full = innerHeight; h = ground || full;
    view.width = w; view.height = full;
    const d = Math.min(devicePixelRatio || 1, 2);
    top.width = w * d; top.height = full * d; f.setTransform(d, 0, 0, d, 0, 0);
    wake = true; paint();
  }
  addEventListener('resize', resize);
  root.Scene = {
    floor(y) { ground = Math.round(y); if (ground !== h) { h = ground; wake = true; } },
    set(t, jump) { goal = t; if (jump) hour = t; wake = true; },
    celebrate(on) { party = on && !calm.matches; if (!on) rockets.length = 0; },
    burst(x, y, big) { spray(x, y, big ? 90 : 22, big ? .55 : .26, ['#ffd34f', '#ffffff', '#f5b82e', '#7fe0e6'], big ? 1100 : 620); },
  };
  resize(); requestAnimationFrame(frame);
})(self);
