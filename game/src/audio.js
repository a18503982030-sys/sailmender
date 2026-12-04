// EMBERLIGHT SURVEY — audio.js: original synthesized sound.
// No audio files, no samples: every blip is an oscillator the game builds
// itself, so the game stays offline and under the size cap.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ensureAudio();
  if (!c) return;
  const t0 = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.08, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t0); o.stop(t0 + dur);
}

export const sfx = {
  thrust() { tone(90, 0.09, 'sawtooth', 0.03); },
  scan() { tone(420, 0.5, 'sine', 0.07, 980); },
  discovery() { tone(523, 0.18, 'triangle', 0.09); setTimeout(() => tone(784, 0.3, 'triangle', 0.09), 140); },
  sale() { tone(880, 0.12, 'square', 0.05); setTimeout(() => tone(1174, 0.2, 'square', 0.05), 110); },
  pickup() { tone(660, 0.08, 'sine', 0.05, 880); },
  alarm() { tone(220, 0.25, 'square', 0.06, 160); },
  mission() { tone(392, 0.15, 'triangle', 0.08); setTimeout(() => tone(523, 0.15, 'triangle', 0.08), 130); setTimeout(() => tone(659, 0.3, 'triangle', 0.08), 260); },
  dock() { tone(330, 0.2, 'sine', 0.07, 494); },
};
