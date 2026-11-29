// CRASHYARD — tiny synthesized sound effects (WebAudio, no audio files).
// One clear job: turn game events into short bleeps. Silent until the first
// user gesture creates the AudioContext, so headless screenshots stay quiet.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (AC) ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  try {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

function noiseBurst(dur, gain, cutoff) {
  if (!ctx || muted) return;
  try {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start();
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

export const sfx = {
  thud() { noiseBurst(0.09, 0.25, 320); },
  crack() { noiseBurst(0.12, 0.4, 2400); tone(180, 0.08, 'square', 0.12, 70); },
  pop() { tone(520, 0.09, 'sine', 0.18, 880); },
  quake() { noiseBurst(0.5, 0.5, 180); tone(55, 0.5, 'sawtooth', 0.2, 38); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, 0.22, 'triangle', 0.22), i * 110);
    });
  },
  lose() { tone(220, 0.4, 'sawtooth', 0.16, 110); },
  click() { tone(700, 0.05, 'square', 0.08); },
};
