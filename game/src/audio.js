// SAILMENDER — audio.js: original synthesized sound.
// No audio files, no samples: every blip is an oscillator the game builds
// itself, so the game stays offline and under the size cap. The sounds
// are loom-flavoured: shuttle clicks, thread snaps and a soft warp hum.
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

function tone(freq, dur, type, vol, slideTo, delay) {
  if (muted) return;
  const c = ensureAudio();
  if (!c) return;
  const t0 = c.currentTime + (delay || 0);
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

const SOUNDS = {
  start() { tone(262, 0.2, 'triangle', 0.08); tone(392, 0.3, 'triangle', 0.08, null, 0.12); },
  scan() { tone(420, 0.5, 'sine', 0.06, 980); },
  discover() { tone(523, 0.18, 'triangle', 0.09); tone(784, 0.3, 'triangle', 0.09, null, 0.14); },
  survey() { tone(659, 0.15, 'triangle', 0.08); tone(880, 0.25, 'triangle', 0.08, null, 0.12); },
  pickup() { tone(660, 0.08, 'sine', 0.05, 880); },
  dock() { tone(330, 0.2, 'sine', 0.07, 494); },
  buy() { tone(740, 0.1, 'square', 0.04); tone(988, 0.16, 'square', 0.04, null, 0.09); },
  sell() { tone(880, 0.12, 'square', 0.05); tone(1174, 0.2, 'square', 0.05, null, 0.11); },
  mission() { tone(392, 0.15, 'triangle', 0.08); tone(523, 0.15, 'triangle', 0.08, null, 0.13); tone(659, 0.3, 'triangle', 0.08, null, 0.26); },
  medal() { tone(587, 0.14, 'triangle', 0.08); tone(880, 0.3, 'triangle', 0.08, null, 0.12); },
  warn() { tone(220, 0.25, 'square', 0.06, 160); },
  hit() { tone(140, 0.3, 'sawtooth', 0.07, 70); },
  tide() { tone(196, 0.5, 'sine', 0.07, 98); },
  end() { tone(392, 0.3, 'triangle', 0.08); tone(330, 0.3, 'triangle', 0.08, null, 0.25); tone(262, 0.5, 'triangle', 0.08, null, 0.5); },
};

export function sfx(name) {
  const fn = SOUNDS[name];
  if (fn) fn();
}
