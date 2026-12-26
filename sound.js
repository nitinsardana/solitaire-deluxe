/* Every sound is made on the spot, so there are no audio files. Silent until the first tap, as browsers require. */
(function (root) {
  const KEY = 'solitaire-sound';
  let on = true, ctx = null, out, hiss;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* storage blocked: sound stays on for this visit */ }

  let touched = false;
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touched = true; }, { capture: true, once: true });

  function ready() {
    if (!on || !touched) return false;
    const Audio = root.AudioContext || root.webkitAudioContext;
    if (!Audio) return false;
    if (!ctx) {
      ctx = new Audio(); out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx.state === 'running' || ctx.state === 'suspended';
  }
  function paper(at, pitch, len, loud) {
    const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at;
    s.buffer = hiss; band.type = 'bandpass'; band.frequency.value = pitch; band.Q.value = .9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(band).connect(g).connect(out); s.start(t, Math.random() * .7, len + .05);
  }
  function note(at, hz, len, loud, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
  }
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
  const SOUNDS = {
    draw: () => { paper(0, 3200, .09, .5); paper(.05, 2100, .06, .25); },
    place: () => { paper(0, 1500, .07, .6); note(0, 150, .09, .25); },
    // Each card sent home in quick succession rings one note higher.
    score: n => { const hz = SCALE[Math.min(n, 8)]; paper(0, 1700, .05, .3); note(0, hz, .5, .22); note(0, hz * 2.01, .22, .06); },
    deal: () => { for (let i = 0; i < 28; i++) paper(i * .034, 2300 + Math.random() * 1400, .05, .28); },
    no: () => { note(0, 170, .12, .3, 'triangle'); note(.08, 130, .14, .3, 'triangle'); },
    undo: () => paper(0, 1100, .13, .4),
    hint: () => { note(0, 880, .3, .12); note(.09, 1318.5, .4, .12); },
    suit: () => [0, 2, 3, 5].forEach((k, i) => note(i * .08, SCALE[k], .7, .2)),
    win: () => [0, 2, 3, 5, 3, 5, 7, 8].forEach((k, i) => { note(i * .13, SCALE[k], .9, .2); note(i * .13, SCALE[k] / 2, .9, .1, 'triangle'); }),
    burst: () => { paper(0, 260, .5, .4); paper(.08, 2600, .5, .07); },
  };
  root.Sound = {
    play(name, n = 0) { try { if (ready()) SOUNDS[name](n); } catch { /* a sound is never worth stopping the game */ } },
    get on() { return on; },
    toggle(value) { on = value; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* as above */ } },
  };
})(self);
