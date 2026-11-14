// PLATFORM · read-aloud ("Bacakan layar").
//
// A second, separate voice: the device's own text-to-speech reads the text a
// screen needs (the situation, the question, the consequence, the brief) for a
// player who would rather listen than read. Off by default; one toggle.
//
// It is not the voice-over (engine.js). The voice-over speaks at the seams of
// the flow in the cast's voices; the reader reads what is on screen, in the
// device voice, and gives way: it waits while the voice-over is heard and picks
// the sentence up again afterwards. Hosts register what a screen needs read
// (useReadAloud), never the words the voice-over or a character already says.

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
/** Sentences of at most ~220 chars (long utterances stall in some browsers). */
function sentences(texts) {
  const out = [];
  for (const raw of texts) {
    const t = String(raw ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!t) continue;
    for (const s of t.split(/(?<=[.!?…])\s+(?=[A-Z0-9“"(])/)) {
      if (s.length <= 220) out.push(s);
      else out.push(...s.split(/(?<=[,;:—])\s+/));
    }
  }
  return out.filter(Boolean);
}

function stopUtterance() {
  token++;
  S.speaking = null;
  try {
    ss()?.cancel();
  } catch {
    /* ignore */
  }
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

/** Forget a section's queued sentences; stop it if it is being read. True when it was. */
function drop(sec) {
  S.queue = S.queue.filter((q) => q.sec !== sec);
  if (S.speaking?.sec !== sec) return false;
  stopUtterance();
  return true;
}

// the voice-over starts: the sentence being read gives way and is read again
// from its start once the voice-over is done; silence again: carry on
if (typeof window !== 'undefined') {
  let was = false;
  voice.subscribe(() => {
    const busy = voice.busy();
    if (busy === was) return;
    was = busy;
    if (busy && S.speaking) {
      S.queue.unshift({ text: S.speaking.text, sec: S.speaking.sec });
      stopUtterance();
      emit();
    } else if (!busy) {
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
    drop(sec);
    S.queue.push(...lines(sec, texts));
    if (!S.speaking) {
      clearTimeout(S.wait);
      S.wait = setTimeout(pump, 700);
    }
    emit();
  },
  /** That part left the screen: its sentences go, a sentence of it being read stops. */
  hide(sec) {
    S.sections.delete(sec);
    if (drop(sec)) {
      clearTimeout(S.wait);
      S.wait = setTimeout(pump, 120);
    }
    emit();
  },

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
