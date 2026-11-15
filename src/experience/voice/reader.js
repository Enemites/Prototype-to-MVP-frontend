// PLATFORM · read-aloud ("Bacakan layar").
//
// A second, separate voice: the device's own text-to-speech reads the text a
// screen needs (the situation, the question, the consequence, the brief) for a
// player who would rather listen than read. Off by default; one toggle.
//
// It is not the voice-over (engine.js). The voice-over speaks at the seams of
// the flow in the cast's voices; the reader reads what is on screen, in the
// device voice, and gives way: it never starts a sentence while the voice-over
// has something to say, and the voice-over waits for the sentence being read
// to end, so neither is ever cut mid-sentence. Hosts register what a screen
// needs read (useReadAloud); text the voice-over says word for word is skipped.

import { voice } from './engine';
import { canon } from './key';

const store = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
  return null;
};

const ss = () => (typeof window !== 'undefined' ? window.speechSynthesis ?? null : null);

const S = {
  on: typeof window !== 'undefined' && store('xp-read') === '1',
  ready: false, // voices listed
  voice: null, // the chosen id-ID SpeechSynthesisVoice
  queue: [], // [{ text, sec }] sentences still to read, in screen order
  speaking: null, // { text, sec, token }
  sections: new Map(), // sec → texts: what the screen in front needs read, in mount order
  wait: 0,
};
let token = 0;
let snapshot = null;
const listeners = new Set();
function emit() {
  snapshot = null;
  listeners.forEach((fn) => fn());
}

// ── the device voice ──────────────────────────────────────────────────────
// Natural / network voices first (Edge "Online (Natural)", Chrome "Google"),
// then any Indonesian voice the device has (Apple Damayanti, Android, …).
const RANK = [/natural|online/i, /google/i, /damayanti|gadis|ardi|andika/i, /./];
function pickVoice() {
  const s = ss();
  if (!s) return null;
  const all = s.getVoices().filter((v) => /^id([-_]|$)/i.test(v.lang) || /^in([-_]|$)/i.test(v.lang));
  for (const rx of RANK) {
    const v = all.find((x) => rx.test(x.name));
    if (v) return v;
  }
  return null;
}
function refreshVoices() {
  const s = ss();
  if (!s) return;
  S.voice = pickVoice();
  S.ready = s.getVoices().length > 0;
  emit();
}
if (typeof window !== 'undefined' && ss()) {
  refreshVoices();
  ss().addEventListener?.('voiceschanged', refreshVoices);
}

// ── reading ───────────────────────────────────────────────────────────────
/** Sentences (a very long one split at its commas: long utterances stall in some browsers). */
function sentences(texts) {
  const out = [];
  for (const raw of texts) {
    const t = String(raw ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!t) continue;
    for (const s of t.split(/(?<=[.!?…])\s+(?=[A-Z0-9“"(])/)) {
      if (s.length <= 170) out.push(s);
      else out.push(...s.split(/(?<=[,;:—])\s+/));
    }
  }
  return out.filter(Boolean);
}

function stopUtterance() {
  token++;
  const was = S.speaking;
  S.speaking = null;
  try {
    ss()?.cancel();
  } catch {
    /* ignore */
  }
  if (was) voice.poke(); // a voice-over line held for it goes now
}

/** Read the next sentence when the voice-over is silent. */
function pump() {
  clearTimeout(S.wait);
  if (!S.on || S.speaking || !S.queue.length) return emit();
  if (voice.busy()) return emit(); // the voice-over has the floor; we come back when it ends
  const s = ss();
  if (!s || !S.voice) {
    S.queue = [];
    return emit();
  }
  const { text, sec } = S.queue.shift();
  const mine = ++token;
  let u;
  try {
    u = new SpeechSynthesisUtterance(text);
    u.voice = S.voice;
    u.lang = S.voice.lang;
    u.rate = 1.05;
  } catch {
    S.queue = []; // the device voice is unusable: reading stops quietly
    return emit();
  }
  const next = () => {
    if (mine !== token) return;
    S.speaking = null;
    voice.poke(); // a voice-over line waiting for this sentence to end goes now
    S.wait = setTimeout(pump, 120);
  };
  u.onend = next;
  u.onerror = next;
  S.speaking = { text, sec, token: mine };
  emit();
  try {
    s.speak(u);
  } catch {
    next();
  }
  return undefined;
}

/**
 * The sentences of one section, minus any text the voice-over says word for
 * word (a mentor's line on its card): nothing is heard twice. A voice-over
 * line that only speaks *about* a text (its own words) leaves the text to read.
 */
function lines(sec, texts) {
  const spoken = (t) => voice.level !== 'off' && voice.speaks(t) === canon(t);
  return sentences(texts.filter((t) => t && !spoken(t))).map((text) => ({ text, sec }));
}

/** Forget a section's sentences still to read (one being read finishes: never cut mid-sentence). */
function drop(sec) {
  S.queue = S.queue.filter((q) => q.sec !== sec);
}

// the voice-over has the floor while it speaks or has a line waiting: no new
// sentence starts then (the one being read finishes; the voice-over waits for
// it, see voice.holdWhile). Silence again: carry on.
if (typeof window !== 'undefined') {
  voice.holdWhile(() => S.speaking != null);
  let was = false;
  voice.subscribe(() => {
    const busy = voice.busy();
    if (busy === was) return;
    was = busy;
    if (!busy) {
      clearTimeout(S.wait);
      S.wait = setTimeout(pump, 450);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reader.stop();
  });
}

export const reader = {
  get on() {
    return S.on;
  },
  /** The device has an Indonesian voice (false until the list is known). */
  get available() {
    return Boolean(S.voice);
  },
  setOn(on) {
    S.on = Boolean(on);
    store('xp-read', S.on ? '1' : '0');
    stopUtterance();
    clearTimeout(S.wait);
    S.queue = [];
    // switched on: the screen in front is read, section by section
    if (S.on) for (const [sec, texts] of S.sections) S.queue.push(...lines(sec, texts));
    pump();
  },
  toggle() {
    reader.setOn(!S.on);
  },

  /**
   * A part of the screen in front says what it needs read (`sec`: any stable
   * object). Read after what is already queued, a beat after it appears so the
   * screen's own voice-over line goes first; the same part with new texts (the
   * next card) replaces its old sentences. Remembered while shown, so
   * switching the reader on reads the screen in front.
   */
  show(sec, texts) {
    S.sections.set(sec, texts);
    if (!S.on) return;
    drop(sec); // the same part with new texts (the next card): its old sentences go
    S.queue.push(...lines(sec, texts));
    if (!S.speaking) {
      clearTimeout(S.wait);
      S.wait = setTimeout(pump, 700);
    }
    emit();
  },
  /** That part left the screen: its sentences still to read go (one being read finishes). */
  hide(sec) {
    S.sections.delete(sec);
    drop(sec);
    emit();
  },

  /** A new page: nothing more is read, the sentence being read finishes. */
  release() {
    clearTimeout(S.wait);
    S.queue = [];
    emit();
  },

  /** Off now (the player switched it off, the tab hid): the device voice stops at once. */
  stop() {
    clearTimeout(S.wait);
    S.queue = [];
    stopUtterance();
    emit();
  },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  snapshot() {
    if (!snapshot) snapshot = { on: S.on, available: Boolean(S.voice), ready: S.ready, speaking: S.speaking?.text ?? null };
    return snapshot;
  },
};

if (typeof window !== 'undefined' && import.meta.env?.DEV) window.__reader = reader;
