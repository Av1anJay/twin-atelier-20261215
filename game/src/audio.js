// All sound is synthesised with WebAudio — no audio files, nothing to load.
// Short oscillator envelopes: a bright two-note chime for a find (pitch rises
// with the streak), a low buzz for a wrong click, a soft shimmer for a hint,
// and a little arpeggio when a scene is cleared.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, delay = 0, slideTo = null } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Each consecutive find climbs a pentatonic ladder, so a streak literally
// sounds like it is going somewhere.
const LADDER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

export const sfx = {
  find(streak) {
    const base = LADDER[Math.min(streak, LADDER.length - 1)];
    tone(base, { type: 'triangle', dur: 0.22, gain: 0.2 });
    tone(base * 1.5, { type: 'sine', dur: 0.3, gain: 0.14, delay: 0.06 });
    tone(base * 2, { type: 'sine', dur: 0.34, gain: 0.07, delay: 0.12 });
  },
  wrong() {
    tone(160, { type: 'sawtooth', dur: 0.22, gain: 0.1, slideTo: 90 });
    tone(84, { type: 'square', dur: 0.2, gain: 0.06 });
  },
  hint() {
    tone(987.77, { type: 'sine', dur: 0.4, gain: 0.1 });
    tone(1318.51, { type: 'sine', dur: 0.5, gain: 0.08, delay: 0.1 });
    tone(1760, { type: 'sine', dur: 0.55, gain: 0.05, delay: 0.2 });
  },
  tick() {
    tone(1200, { type: 'square', dur: 0.05, gain: 0.045 });
  },
  click() {
    tone(660, { type: 'triangle', dur: 0.07, gain: 0.08 });
  },
  complete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.4, gain: 0.16, delay: i * 0.11 }));
    tone(1567.98, { type: 'sine', dur: 0.7, gain: 0.1, delay: 0.46 });
  },
  timeUp() {
    [392, 329.63, 261.63].forEach((f, i) =>
      tone(f, { type: 'triangle', dur: 0.35, gain: 0.14, delay: i * 0.16 }));
  },
};
