/* Sound effects, made in the browser: rolling dice and a casino-style jackpot. No audio files. */
const Sound = (() => {
  'use strict';
  const KEY = 'kaikki.sound';
  let on = true, ctx = null, out = null;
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
  };

  // Browsers only allow sound after a tap
  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!on || !Context) return;
    if (!ctx) {
      ctx = new Context();
      out = ctx.createDynamicsCompressor();
      out.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  for (const type of ['pointerup', 'click', 'keydown']) addEventListener(type, unlock, true);

  function play(name, delay = 0, ...more) {
    if (!on || !ctx || document.hidden) return;
    const asked = performance.now();
    const go = () => { if (on && performance.now() - asked < 400) voices[name](ctx, out, ctx.currentTime + 0.01 + delay, ...more); };
    if (ctx.state === 'running') go(); else ctx.resume().then(go, () => {});
  }

  return {
    voices,
    isOn: () => on,
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* same */ }
      if (on) { unlock(); play('dice', 0, 2); } else if (ctx) { ctx.close(); ctx = null; } // silent at once
    },
    dice: (count) => play('dice', 0, count),
    jackpot: (delay) => play('jackpot', delay),
  };
})();
