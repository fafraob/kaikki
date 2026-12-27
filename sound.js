/* Sound effects: real dice, coins and a cheering crowd, with bells and brass made in the browser. */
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
      if (clip(c, to, at, count === 1 ? 'die' : `dice-${1 + Math.floor(Math.random() * 3)}`)) return;
      for (let i = 0; i < 5; i++) knock(c, to, at + i * 0.045, 2300 + Math.random() * 1400, 0.5); // the shake
      for (let i = 0; i < count; i++) { // every die lands and bounces once
        const t = at + 0.24 + i * 0.035 + Math.random() * 0.03;
        knock(c, to, t, 900 + Math.random() * 700, 1.6);
        knock(c, to, t + 0.07 + Math.random() * 0.04, 1500 + Math.random() * 900, 0.7);
      }
    },
    // A slot machine: its bell rings, the tune climbs and the coins pour out
    jackpot(c, to, at) {
      for (let i = 0; i < 24; i++) bell(c, to, at + i * 0.07, i % 2 ? 1865 : 1975, 0.22, 0.1);
      [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => tone(c, to, at + i * 0.11, f, 0.2, 0.1, 'square'));
      [1047, 1319, 1568, 2093].forEach((f) => tone(c, to, at + 0.95, f, 1.1, 0.1));
      for (let i = 0; i < 13; i++) coins(c, to, at + 0.45 + i * 0.13 + Math.random() * 0.05, 0.75);
    },
    // "Cha": the lever and the drawer. "Ching": the bell of the till, and coins
    cash(c, to, at) {
      for (let i = 0; i < 4; i++) knock(c, to, at + i * 0.028, 1800 + i * 350, 0.9);
      knock(c, to, at + 0.13, 420, 2.4);
      knock(c, to, at + 0.15, 180, 2.4);
      bell(c, to, at + 0.17, 2350, 1.3, 0.34);
      bell(c, to, at + 0.26, 2350, 1.1, 0.24);
      coins(c, to, at + 0.34, 0.8);
      clip(c, to, at + 0.5, 'coin', 0.45);
    },
    // The sad trombone
    fail(c, to, at) {
      [[233, 0.3], [220, 0.3], [208, 0.3], [196, 1.1]].forEach(([f, length], i) => brass(c, to, at + i * 0.34, f, length, 0.2, i === 3));
    },
    // A fanfare, and the crowd goes wild
    win(c, to, at) {
      [[0, 392, 0.13], [0.15, 392, 0.13], [0.3, 392, 0.13], [0.45, 523, 0.4], [0.9, 466, 0.25], [1.18, 523, 1.2]].forEach(([t, f, length]) => {
        brass(c, to, at + t, f, length, 0.2);
        brass(c, to, at + t, f * 1.26, length, 0.14);
        brass(c, to, at + t, f * 1.5, length, 0.14);
      });
      clip(c, to, at + 0.5, 'cheer', 0.8);
    },
  };

  // Northern Lights: a tune of our own. One bar for every roll; each level adds instruments and raises the key.
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function kick(c, to, at, loud) {
    const osc = c.createOscillator(), gain = c.createGain();
    osc.frequency.setValueAtTime(130, at);
    osc.frequency.exponentialRampToValueAtTime(46, at + 0.11);
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(gain).connect(to);
    osc.start(at);
    osc.stop(at + 0.22);
  }
  const KEYS = [60, 60, 62, 63, 65, 67];
  function bar(c, to, at, level, chord, length) {
    const [step, minor] = [[0, 0], [-3, 1], [5, 0], [7, 0]][chord % 4], root = KEYS[level] + step, third = minor ? 3 : 4, s = length / 16;
    const chime = [0, third, 7, 12, 7, third, 7, 12];
    for (let i = 0; i < 16; i++) tone(c, to, at + i * s, hz(root + 12 + chime[i % 8]), s * 1.6, 0.04 + level * 0.003, level > 2 ? 'square' : 'triangle');
    for (let i = 0; i < 8; i++) tone(c, to, at + i * s * 2, hz(root - 24 + (i % 2 ? 12 : 0)), s * 1.9, 0.17, 'triangle');
    for (let i = 0; i < 4; i++) {
      knock(c, to, at + (i * 4 + 2) * s, 7000, 0.25);
      if (level > 0) kick(c, to, at + i * 4 * s, 0.4);
      if (level > 1 && i % 2) knock(c, to, at + i * 4 * s, 2000, 1);
      if (level > 3) { knock(c, to, at + (i * 4 + 1) * s, 8000, 0.25); knock(c, to, at + (i * 4 + 3) * s, 8000, 0.25); }
    }
    if (level > 1) {
      for (const [i, n] of [[0, 12], [3, 7], [6, 12], [8, 12 + third], [11, 12], [14, 19]]) {
        tone(c, to, at + i * s, hz(root + 12 + n), s * 2.6, 0.08);
        if (level > 2) tone(c, to, at + i * s, hz(root + 24 + n), s * 2, 0.03, 'square');
        if (level > 3) brass(c, to, at + i * s, hz(root + n), s * 2, 0.06);
      }
    }
    if (level > 4) for (let i = 0; i < 8; i++) bell(c, to, at + i * 2 * s, hz(root + 36 + chime[(i * 3) % 8]), 0.25, 0.05);
  }
  voices.tune = (c, to, at, { level, next, roll, bar: length, bars, hits }) => {
    const music = c.createGain(), stop = length / 1.3;
    music.gain.setValueAtTime(0.8, at);
    if (bars > 1) { // step back for the jackpot
      music.gain.setValueAtTime(0.8, at + length * 0.7);
      music.gain.linearRampToValueAtTime(0.4, at + length * 0.8);
      music.gain.linearRampToValueAtTime(0.8, at + length * bars);
    }
    music.connect(to);
    for (let i = 0; i < bars; i++) bar(c, music, at + i * length, i ? next : level, roll - 1, length);
    hits.forEach((reel, i) => bell(c, to, at + (0.36 + reel * 0.095) * stop, hz(KEYS[level] + 24 + [0, 4, 7, 12, 16, 19][i]), 0.5, 0.1)); // a reel that scores
    if (next > level && bars === 1) for (let i = 0; i < 6; i++) tone(c, to, at + length * (0.7 + i * 0.05), hz(KEYS[next] + 12 + [0, 4, 7, 12, 16, 19][i]), 0.2, 0.08, 'square'); // one level up
  };
  voices.finale = (c, to, at, level) => {
    const root = KEYS[level];
    [-12, 0, 4, 7, 12, 16, 24].forEach((n, i) => tone(c, to, at + i * 0.05, hz(root + n), 1.4 + level * 0.2, 0.1));
    if (level > 2) [0, 4, 7].forEach((n) => brass(c, to, at + 0.35, hz(root + n), 1.1, 0.13));
    if (level > 3) clip(c, to, at + 0.4, 'cheer', 0.6);
  };

  // A struck metal bell: its overtones are not in tune with each other, and the high ones fade first
  function bell(c, to, at, pitch, length, loud) {
    [[1, 1, 1], [2.02, 0.75, 0.5], [2.76, 0.6, 0.45], [4.1, 0.35, 0.25], [5.4, 0.2, 0.2]].forEach(([ratio, hold, level]) => tone(c, to, at, pitch * ratio, length * hold, loud * level, 'sine'));
  }
  // Trombones and trumpets: a buzz that opens up like lips and bell do. sad: wobbles and sinks
  function brass(c, to, at, pitch, length, loud, sad) {
    const filter = c.createBiquadFilter(), gain = c.createGain();
    filter.type = 'lowpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(pitch * 1.5, at);
    filter.frequency.linearRampToValueAtTime(pitch * 7, at + 0.07);
    filter.frequency.linearRampToValueAtTime(pitch * 3, at + length);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(loud, at + 0.035);
    gain.gain.setValueAtTime(loud * 0.85, at + length * 0.75);
    gain.gain.linearRampToValueAtTime(0.0001, at + length);
    filter.connect(gain).connect(to);
    for (const cents of [-6, 5]) {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.detune.value = cents;
      osc.frequency.setValueAtTime(pitch * 0.96, at); // slides into the note
      osc.frequency.linearRampToValueAtTime(pitch, at + 0.05);
      if (sad) {
        for (let t = 0.2, up = true; t < length; t += 0.085, up = !up) osc.frequency.linearRampToValueAtTime(pitch * (1 - t * 0.05) * (up ? 1.025 : 0.975), at + t);
      }
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + length + 0.02);
    }
  }

  // Real recordings, see sounds/CREDITS.md. Until they are loaded, dice and coins are generated.
  const clips = {};
  let loading = false;
  function load(c) {
    if (loading) return;
    loading = true;
    for (const name of ['dice-1', 'dice-2', 'dice-3', 'die', 'coins', 'coin', 'cheer']) {
      fetch(`sounds/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name))))
        .then((data) => new Promise((done, failed) => { c.decodeAudioData(data, done, failed); }))
        .then((buffer) => { clips[name] = buffer; }, () => { /* opened as a file, or offline */ });
    }
  }
  function clip(c, to, at, name, loud = 1, speed = 1) {
    if (!clips[name]) return false;
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = clips[name];
    source.playbackRate.value = speed;
    gain.gain.value = loud;
    source.connect(gain).connect(to);
    source.start(at);
    return true;
  }
  function coins(c, to, at, loud) {
    if (clip(c, to, at, 'coins', loud, 0.85 + Math.random() * 0.4)) return;
    for (let i = 0; i < 3; i++) tone(c, to, at + i * 0.04, 2500 + Math.random() * 1500, 0.1, 0.07, 'sine');
  }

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
      load(ctx);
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
    fail: (delay) => play('fail', delay),
    win: (delay) => play('win', delay),
    jackpot: (delay) => play('jackpot', delay),
    tune: (what) => play('tune', 0, what),
    finale: (level, delay) => play('finale', delay, level),
  };
})();
