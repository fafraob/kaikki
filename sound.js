/* Sound effects, made in the browser: rolling dice, a casino-style jackpot and a cash register. No audio files. */
const Sound = (() => {
  'use strict';
  const KEY = 'kaikki.sound';
  let on = true, ctx = null, out = null, changed = () => {};
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private mode */ }

  // One short, fading noise: a die hitting the table or its neighbour
  function knock(c, to, at, pitch, loud) {
    const length = 0.05, buffer = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.008));
    const source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 2.5;
    gain.gain.value = loud;
    source.connect(filter).connect(gain).connect(to);
    source.start(at);
  }
  function tone(c, to, at, pitch, length, loud, type = 'triangle') {
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type;
    osc.frequency.value = pitch;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  const voices = {
    dice(c, to, at, count = 6) {
      for (let i = 0; i < 5; i++) knock(c, to, at + i * 0.045, 2300 + Math.random() * 1400, 0.5); // the shake
      for (let i = 0; i < count; i++) { // every die lands and bounces once
        const t = at + 0.24 + i * 0.035 + Math.random() * 0.03;
        knock(c, to, t, 900 + Math.random() * 700, 1.6);
        knock(c, to, t + 0.07 + Math.random() * 0.04, 1500 + Math.random() * 900, 0.7);
      }
    },
    jackpot(c, to, at) {
      const run = [523, 659, 784, 1047, 1319, 1568]; // up the C major chord, three times, each time higher
      for (let round = 0; round < 3; round++) run.forEach((f, i) => tone(c, to, at + round * 0.3 + i * 0.048, f * [1, 1.122, 1.26][round], 0.16, 0.16, 'square'));
      [1047, 1319, 1568, 2093].forEach((f) => tone(c, to, at + 0.95, f, 1.2, 0.17));
      for (let i = 0; i < 20; i++) { // coins falling into the tray
        const t = at + 0.55 + i * 0.075 + Math.random() * 0.03, f = 2500 + Math.random() * 1500;
        tone(c, to, t, f, 0.12, 0.08, 'sine');
        tone(c, to, t, f * 1.51, 0.08, 0.05, 'sine');
      }
    },
    cash(c, to, at) { // "cha": the lever and the drawer, "ching": the bell
      for (let i = 0; i < 4; i++) knock(c, to, at + i * 0.028, 1800 + i * 350, 1);
      knock(c, to, at + 0.13, 420, 2.4);
      const ching = at + 0.17;
      [[2093, 1.1, 0.2], [2637, 1.2, 0.2], [4186, 0.7, 0.09], [5588, 0.45, 0.06], [7040, 0.25, 0.04]].forEach(([f, length, loud]) => tone(c, to, ching, f, length, loud, 'sine'));
      [[2637, 0.9, 0.12], [3520, 0.8, 0.1]].forEach(([f, length, loud]) => tone(c, to, ching + 0.09, f, length, loud, 'sine')); // it rings twice
      for (let i = 0; i < 6; i++) tone(c, to, ching + 0.2 + i * 0.05 + Math.random() * 0.02, 3000 + Math.random() * 1800, 0.09, 0.05, 'sine'); // coins
    },
  };

  // Browsers only allow sound after a tap on the page, and may stop it again while the phone is locked
  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!on || !Context) return;
    if (!ctx) {
      // iPhones: play even if the silent switch is on, since the game has its own mute button
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPhones */ }
      ctx = new Context();
      ctx.onstatechange = () => changed();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  for (const type of ['pointerup', 'click', 'keydown']) addEventListener(type, unlock, true);

  function play(name, delay = 0, ...more) {
    if (!on || document.hidden) return;
    unlock();
    if (!ctx) return;
    const asked = performance.now();
    const go = () => { if (on && performance.now() - asked < 400) voices[name](ctx, out, ctx.currentTime + 0.01 + delay, ...more); };
    if (ctx.state === 'running') go(); else ctx.resume().then(go, () => {});
  }

  return {
    voices,
    isOn: () => on,
    // Sound is wanted, but the browser still waits for a tap
    isBlocked() { unlock(); return Boolean(on && ctx && ctx.state !== 'running'); },
    onChange(f) { changed = f; },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* same */ }
      if (on) { unlock(); play('dice', 0, 2); } else if (ctx) { ctx.close(); ctx = null; } // silent at once
    },
    dice: (count) => play('dice', 0, count),
    cash: () => play('cash'),
    jackpot: (delay) => play('jackpot', delay),
  };
})();
