// Tiny synthesized sound palette. No assets, no network.
// Every sound is a physical metaphor: lift = paper, commit = weight,
// ripple = consequence, stamp = event. Quiet by default.

let ctx = null;
let sfxOut = null;
let enabled = (() => {
  try {
    return localStorage.getItem('xp-sound') !== 'off';
  } catch {
    return true;
  }
})();

/**
 * The one AudioContext of the app (SFX and voice share it). Created lazily;
 * browsers keep it suspended until a user gesture resumes it.
 */
export function audioContext() {
  if (!ctx) {
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** The SFX bus: every effect goes through it, so the voice layer can duck it. */
export function sfxBus() {
  const a = audioContext();
  if (!a) return null;
  if (!sfxOut) {
    sfxOut = a.createGain();
    sfxOut.connect(a.destination);
  }
  return sfxOut;
}

function audio() {
  if (!enabled) return null;
  const a = audioContext();
  if (!a) return null;
  if (a.state === 'suspended') a.resume();
  return a;
}

function tone({ freq = 440, to, type = 'sine', dur = 0.12, gain = 0.05, delay = 0 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus());
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise({ dur = 0.08, gain = 0.04, delay = 0, filter = 2000 }) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const buffer = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filter;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(sfxBus());
  src.start(t);
}

export const sfx = {
  get enabled() {
    return enabled;
  },
  setEnabled(next) {
    enabled = next;
    try {
      localStorage.setItem('xp-sound', next ? 'on' : 'off');
    } catch {
      /* storage unavailable */
    }
  },
  tick: () => tone({ freq: 1800, type: 'square', dur: 0.025, gain: 0.012 }),
  lift: () => {
    noise({ dur: 0.06, gain: 0.05, filter: 3200 });
    tone({ freq: 520, to: 680, dur: 0.09, gain: 0.025 });
  },
  drop: () => noise({ dur: 0.05, gain: 0.04, filter: 1400 }),
  swipe: () => noise({ dur: 0.12, gain: 0.05, filter: 2400 }),
  charge: () => tone({ freq: 140, to: 420, type: 'triangle', dur: 0.6, gain: 0.03 }),
  commit: () => {
    tone({ freq: 110, to: 52, type: 'sine', dur: 0.28, gain: 0.14 });
    noise({ dur: 0.07, gain: 0.06, filter: 900 });
  },
  up: () => {
    tone({ freq: 523, dur: 0.12, gain: 0.03 });
    tone({ freq: 784, dur: 0.18, gain: 0.03, delay: 0.07 });
  },
  down: () => {
    tone({ freq: 330, to: 220, dur: 0.26, gain: 0.04, type: 'triangle' });
  },
  stamp: () => {
    tone({ freq: 90, to: 40, dur: 0.4, gain: 0.18 });
    noise({ dur: 0.18, gain: 0.09, filter: 600 });
    tone({ freq: 1046, dur: 0.5, gain: 0.02, delay: 0.05, type: 'triangle' });
  },
  whoosh: () => noise({ dur: 0.35, gain: 0.03, filter: 700 }),
  spark: () => {
    noise({ dur: 0.05, gain: 0.07, filter: 5200 });
    noise({ dur: 0.04, gain: 0.05, filter: 3800, delay: 0.07 });
  },
  thud: () => {
    tone({ freq: 70, to: 35, dur: 0.5, gain: 0.2 });
    noise({ dur: 0.25, gain: 0.06, filter: 300 });
  },
  lights: () => {
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.22, gain: 0.018, delay: i * 0.06, type: 'triangle' }));
  },
  /** Something became yours. Each one in a row starts a step higher. */
  take: (streak = 0) => {
    const base = 392 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(5, Math.max(0, streak))] / 12);
    tone({ freq: 98, to: 60, dur: 0.22, gain: 0.12 });
    [1, 1.25, 1.5, 2].forEach((k, i) => tone({ freq: base * k, dur: 0.26, gain: 0.03, delay: 0.03 + i * 0.055, type: 'triangle' }));
  },
  /** A meter goes your way: a bright knock, one step higher each time. */
  gain: (i = 0) => {
    const f = 523 * 2 ** ([0, 4, 7, 12][Math.min(3, i)] / 12);
    tone({ freq: f, dur: 0.16, gain: 0.04, type: 'triangle' });
    tone({ freq: f * 2, dur: 0.12, gain: 0.014, delay: 0.02 });
  },
  /** …and against you: a dull knock; the heaviest one shakes the table. */
  loss: (heavy = false) => {
    tone({ freq: heavy ? 120 : 175, to: heavy ? 46 : 110, dur: heavy ? 0.34 : 0.18, gain: heavy ? 0.16 : 0.07 });
    noise({ dur: heavy ? 0.12 : 0.05, gain: heavy ? 0.07 : 0.035, filter: heavy ? 420 : 800 });
  },
  power: () => tone({ freq: 90, to: 330, dur: 0.9, gain: 0.05, type: 'sawtooth' }),
  alarm: () => {
    tone({ freq: 880, dur: 0.08, gain: 0.025, type: 'square' });
    tone({ freq: 880, dur: 0.08, gain: 0.025, type: 'square', delay: 0.16 });
  },
};

export const haptic = (pattern = 8) => {
  try {
    if (navigator.userActivation?.hasBeenActive === false) return; // browsers refuse it before the first touch
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported */
  }
};
