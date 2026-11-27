// audio.js — synthesized sounds only, WebAudio, no audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, vol) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(g); g.connect(c.destination); src.start();
  }
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; return muted; },
    unlock() { ac(); },
    jump() { tone(280, 0.16, 'sine', 0.14, 620); },
    flap() { tone(420, 0.1, 'sine', 0.1, 760); noise(0.08, 0.05); },
    slide() { noise(0.14, 0.08); },
    pickup() { tone(660, 0.09, 'sine', 0.12); setTimeout(() => tone(880, 0.12, 'sine', 0.12), 70); },
    egg() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'sine', 0.13), i * 70)); },
    hit() { noise(0.22, 0.28); tone(140, 0.25, 'sawtooth', 0.16, 60); },
    nearMiss() { tone(980, 0.08, 'triangle', 0.1, 1400); },
    gobble() {
      if (muted) return;
      const c = ac(); if (!c) return;
      [0, 90, 180, 300].forEach((t, i) => setTimeout(() => tone(i === 3 ? 420 : 300, 0.09, 'square', 0.09, 180), t));
    },
    zone() { tone(392, 0.12, 'triangle', 0.12); setTimeout(() => tone(523, 0.16, 'triangle', 0.12), 110); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.13), i * 120)); },
    lose() { [400, 350, 300, 220].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.1), i * 140)); },
  };
}
