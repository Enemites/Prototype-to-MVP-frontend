// PLATFORM · the voice layer (voice-over).
//
// The platform fires an anchor at each moment of the flow (the text on screen
// at that moment: a beat headline, an outcome headline, a crisis title…); the
// voice track (scripts/voice/track.json, baked into public/voice) says what is
// heard there, and who says it. Most anchors have no line: they stay silent.
// This singleton decides what is heard, when, and how:
//   · one voice at a time, a priority queue that pre-empts, drops stale lines
//     and never plays a reaction late;
//   · a line that has started is never cut mid-sentence: whatever ends it early
//     (a new moment, a more urgent line, leaving the page) waits for the end of
//     the sentence being said and fades in the pause after it. Only the
//     player's own skip and a hidden tab stop a line at once;
//   · the channel each role is heard through (clean room, field radio, PA,
//     whisper, device), built in Web Audio, so it costs no bytes;
//   · SFX ducked under speech; a speaking store for captions and mouths.
// Text is the floor: a missing clip, a muted tab or blocked audio is silent,
// never an error, and nothing in the UI ever waits for a line to end.
// The device's own speech belongs to the read-aloud (reader.js), not here.

import { audioContext, sfxBus } from '../sound';
import { canon, voiceKey } from './key';
import { roleOf, whoKey } from './cast';

const BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/';
const MANIFEST_URL = `${BASE}voice/manifest.json`;
const clipUrl = (file) => `${BASE}voice/${file}.mp3`;

/** Levels: everything · only what matters (crisis, responses, what you asked) · off. */
export const LEVELS = ['all', 'key', 'off'];
const KEY_ONLY = new Set([0, 1, 3]);
const TTL = { 0: 1500, 1: 1500, 2: 4000, 3: 60000, 4: 0 };
const QUEUE_MAX = 2;
const GAP_MS = 280; // turn-taking gap between two lines
const COOLDOWN_MS = 20000; // the same line is not repeated within this window
const ENV_FPS = 15;
const SENTENCE_FADE = 0.06; // s: the fade after a sentence, inside its pause (inaudible)
const HARD_FADE = 0.25; // s: the player's own skip, a hidden tab, voice off

const store = (k, v) => {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
  return null;
};

function initialLevel() {
  const saved = store('xp-voice');
  if (LEVELS.includes(saved)) return saved;
  const c = typeof navigator !== 'undefined' ? navigator.connection : null;
  if (c?.saveData || /(^|-)2g$/.test(c?.effectiveType ?? '')) return 'key';
  return 'all';
}

// ── state ──────────────────────────────────────────────────────────────────
const S = {
  level: typeof window === 'undefined' ? 'off' : initialLevel(),
  rate: Number(store('xp-voice-rate')) || 1,
  unlocked: false,
  manifest: null, // { clips } | 'missing'
  loading: null,
  current: null, // the line being heard
  queue: [],
  history: [], // last 20 heard lines
  said: new Map(), // key → last time
  mouth: -1, // -1 silent, 0 closed, 1 half, 2 open
};
let seq = 0;
let snapshot = null;

const listeners = new Set();
const mouthListeners = new Set();
function emit() {
  snapshot = null;
  listeners.forEach((fn) => fn());
}
function emitMouth() {
  mouthListeners.forEach((fn) => fn());
}

// ── manifest ──────────────────────────────────────────────────────────────
// A failed fetch is tried again on a later say() (backoff 5 s … 2 min); lines
// asked for meanwhile end as 'missing', so nothing waits on it.
let manifestFails = 0;
let manifestRetryAt = 0;
function loadManifest() {
  if (S.loading || typeof fetch === 'undefined') return S.loading;
  if (S.manifest && (S.manifest !== 'missing' || Date.now() < manifestRetryAt)) return null;
  S.loading = fetch(MANIFEST_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      S.manifest = m?.clips ? m : 'missing';
      prefetch();
    })
    .catch(() => {
      S.manifest = 'missing';
    })
    .finally(() => {
      if (S.manifest === 'missing') manifestRetryAt = Date.now() + Math.min(120000, 5000 * 2 ** manifestFails++);
      S.loading = null;
      pump();
    });
  return S.loading;
}
/**
 * The track entry for a line: by its anchor's key, else the first pattern
 * that matches the anchor text (runtime numbers: "Kirimin memegang 61% pasar.").
 * { f: file, d: seconds, e: envelope, t?: words heard (when they differ from
 * the anchor), by?: role, who?: speaker name }
 */
function entryOf(key, text) {
  const m = S.manifest;
  if (!m || m === 'missing') return null;
  const hit = m.clips[key];
  if (hit) return hit;
  if (!text || !m.patterns) return null;
  for (const p of m.patterns) {
    try {
      p.rx ??= new RegExp(p.re);
      if (p.rx.test(text)) return p;
    } catch {
      /* a bad pattern never breaks the queue */
    }
  }
  return null;
}
const clipOf = (line) => entryOf(line.key, line.anchor);

// Every clip is fetched once, quietly, after the first tap: a line then starts
// the instant its moment comes, never late and never cut by a slow network.
// Fetch ahead only what can be heard here: the platform's own lines and the
// realm in play (voice.scope), each file once. A whole track is megabytes; a
// realm is a few hundred kilobytes.
let scope = null;
const fetched = new Set();
function prefetch() {
  const m = S.manifest;
  if (!S.unlocked || !m || m === 'missing' || S.level === 'off') return;
  if (typeof navigator !== 'undefined' && navigator.connection?.saveData) return;
  const all = [...Object.values(m.clips), ...(m.patterns ?? [])];
  const files = [...new Set(all.filter((c) => c.f && (!c.g || c.g === 'platform' || c.g === scope)).map((c) => c.f))].filter((f) => !fetched.has(f));
  if (!files.length) return;
  files.forEach((f) => fetched.add(f));
  let i = 0;
  const next = () => {
    if (i >= files.length || S.level === 'off') return;
    fetch(clipUrl(files[i++]), { priority: 'low' })
      .catch(() => {})
      .finally(() => setTimeout(next, 40));
  };
  setTimeout(next, 600);
}

// ── audio graph: one player element, one source, a channel per line ──────
let player = null;
let source = null;
let voiceBus = null;
let lineGain = null;
let chain = null;

function graph() {
  const a = audioContext();
  if (!a) return null;
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
    player.crossOrigin = 'anonymous';
    try {
      source = a.createMediaElementSource(player);
    } catch {
      source = null; // the element still plays, just without channel effects
    }
    voiceBus = a.createGain();
    voiceBus.connect(a.destination);
    lineGain = a.createGain();
    lineGain.connect(voiceBus);
  }
  return a;
}

function softClip(a, drive) {
  const ws = a.createWaveShaper();
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(drive * x) / Math.tanh(drive);
  }
  ws.curve = curve;
  return ws;
}

function filter(a, type, freq, q = 0.707) {
  const f = a.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

/** Build the treatment for a channel: returns { input, nodes }. */
function buildChannel(a, channel) {
  const nodes = [];
  const link = (...ns) => {
    for (let i = 0; i < ns.length - 1; i++) ns[i].connect(ns[i + 1]);
    nodes.push(...ns);
    return ns;
  };
  const input = a.createGain();
  nodes.push(input);
  if (channel === 'radio') {
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.ratio.value = 4;
    const make = a.createGain();
    make.gain.value = 1.25;
    link(input, filter(a, 'highpass', 350), filter(a, 'lowpass', 3200), softClip(a, 2.5), comp, make);
    make.connect(lineGain);
  } else if (channel === 'pa') {
    const [, , lp] = link(input, filter(a, 'highpass', 250), filter(a, 'lowpass', 4800));
    lp.connect(lineGain);
    const d = a.createDelay(0.3);
    d.delayTime.value = 0.06;
    const fb = a.createGain();
    fb.gain.value = 0.22;
    const wet = a.createGain();
    wet.gain.value = 0.16;
    lp.connect(d);
    d.connect(fb);
    fb.connect(d);
    d.connect(wet);
    wet.connect(lineGain);
    nodes.push(d, fb, wet);
  } else if (channel === 'whisper') {
    const g = a.createGain();
    g.gain.value = 0.85;
    link(input, filter(a, 'highpass', 220), filter(a, 'lowpass', 6500), g);
    g.connect(lineGain);
  } else if (channel === 'device') {
    link(input, filter(a, 'highpass', 280), filter(a, 'lowpass', 7000));
    nodes[nodes.length - 1].connect(lineGain);
  } else {
    input.connect(lineGain);
  }
  return { input, nodes };
}

/** A short band-passed noise burst: the radio squelch. */
function squelch(a, when, gain = 0.05) {
  const dur = 0.08;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = a.createBufferSource();
  src.buffer = buf;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter(a, 'bandpass', 2600, 0.9)).connect(g).connect(voiceBus);
  src.start(when);
}

function duck(on) {
  if (!S.unlocked) return; // nothing is ducked before the first gesture (and no context is made)
  const bus = sfxBus();
  const a = audioContext();
  if (!bus || !a) return;
  const t = a.currentTime;
  bus.gain.cancelScheduledValues(t);
  bus.gain.setValueAtTime(bus.gain.value, t);
  bus.gain.linearRampToValueAtTime(on ? 0.5 : 1, t + (on ? 0.06 : 0.4));
}

// ── mouth (lip-flap from the baked envelope) ─────────────────────────────
let raf = 0;
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function setMouth(m) {
  if (m === S.mouth) return;
  S.mouth = m;
  emitMouth();
}

function trackMouth(line) {
  cancelAnimationFrame(raf);
  if (reducedMotion()) return setMouth(0);
  let state = 0;
  let held = 0;
  const env = line.env || '';
  const tick = () => {
    if (S.current !== line) return;
    const t = player?.currentTime ?? 0;
    const lv = (Number(env[Math.floor(t * ENV_FPS)]) || 0) / 9;
    // three shapes with hysteresis, each held at least two frames
    const want = lv > (state === 2 ? 0.4 : 0.5) ? 2 : lv > (state === 0 ? 0.17 : 0.07) ? 1 : 0;
    if (want !== state && ++held >= 2) {
      state = want;
      held = 0;
    } else if (want === state) held = 0;
    setMouth(state);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return undefined;
}

// ── playback ──────────────────────────────────────────────────────────────
let endTimer = 0;
let startTimer = 0;
let releaseTimer = 0;
// a faded line keeps the player and its channel until its ramp ends; the next
// play() runs this teardown first, so it never touches the new line
let fadeTimer = 0;
let fadeStop = null;
function flushFade() {
  if (!fadeStop) return;
  clearTimeout(fadeTimer);
  const f = fadeStop;
  fadeStop = null;
  f();
}

/**
 * Every accepted line (say() returned an id) gets exactly one onEnd, heard or
 * not, so a chain of lines continues past one that has no clip or went stale.
 * info: { heard, reason: 'ended' | 'cut' | 'skip' | 'stale' | 'missing' | 'dropped' | 'stop' | 'level' }.
 */
function endLine(line, info) {
  if (line.closed) return;
  line.closed = true;
  if (!line.onEnd) return;
  setTimeout(() => {
    try {
      line.onEnd(info);
    } catch {
      /* a visual hook must never break the queue */
    }
  }, 0);
}

/** End the line being heard now. `fade`: seconds of fade-out (0: it ended by itself). */
function finish(line, { fade = 0, reason } = {}) {
  if (!line || S.current !== line) return;
  clearTimeout(endTimer);
  clearTimeout(startTimer);
  clearTimeout(releaseTimer);
  cancelAnimationFrame(raf);
  const a = audioContext();
  const own = chain; // this line's channel
  chain = null;
  const stop = () => {
    if (player) player.pause();
    if (own) {
      own.nodes.forEach((n) => n.disconnect());
      if (lineGain && a) {
        lineGain.gain.cancelScheduledValues(a.currentTime);
        lineGain.gain.setValueAtTime(1, a.currentTime);
      }
    }
  };
  if (fade && a && lineGain) {
    flushFade();
    lineGain.gain.setValueAtTime(lineGain.gain.value, a.currentTime);
    lineGain.gain.linearRampToValueAtTime(0, a.currentTime + fade);
    fadeStop = stop;
    fadeTimer = setTimeout(flushFade, fade * 1000 + 10);
  } else stop();
  // the radio closes its transmission, unless the player cut it off
  if (line.channel === 'radio' && a && voiceBus && fade !== HARD_FADE && line.started) squelch(a, a.currentTime + fade + 0.02);
  S.current = null;
  setMouth(-1);
  if (line.started) {
    S.history = [{ id: line.id, text: line.text, anchor: line.anchor, by: line.by, who: line.whoName, at: Date.now() }, ...S.history].slice(0, 20);
  }
  endLine(line, { heard: Boolean(line.started), reason: reason ?? line.releasing?.reason ?? 'ended' });
  if (!S.queue.length) duck(false);
  emit();
  setTimeout(pump, fade ? fade * 1000 + GAP_MS : GAP_MS);
}

/**
 * Let the line being heard end early, but only where a listener hears an
 * ending: after the sentence being said. The clip carries the times its
 * sentences end (`b`, measured from its own pauses at build time); the line
 * fades out inside that pause. In its last sentence it simply plays out. A
 * line still in its start delay (nothing heard yet) just goes.
 */
function release(line, reason) {
  if (!line || S.current !== line) return;
  if (!line.started) return finish(line, { reason });
  if (line.releasing) return;
  const t = player?.currentTime ?? 0;
  const at = (line.marks ?? []).find((m) => m > t + 0.02);
  line.releasing = { reason, at: at ?? line.dur };
  if (at != null) armRelease(line);
  emit(); // the queue's waits shorten
}
function armRelease(line) {
  clearTimeout(releaseTimer);
  const { at } = line.releasing;
  const wait = () => {
    if (S.current !== line) return;
    const t = player?.currentTime ?? at;
    // a stalled player has not reached the pause yet: wait the rest
    if (t < at - 0.03) releaseTimer = setTimeout(wait, ((at - t) / S.rate) * 1000);
    else finish(line, { fade: SENTENCE_FADE });
  };
  releaseTimer = setTimeout(wait, ((at - (player?.currentTime ?? 0)) / S.rate) * 1000);
}

function play(line) {
  const clip = clipOf(line);
  if (!clip) return false; // no line in the track for this moment: silent
  const a = graph();
  if (!a || !player) return false;
  if (a.state === 'suspended') a.resume();
  flushFade(); // a faded line gives up the player and its channel first
  // the track says who speaks and what is heard; the anchor only said when
  if (clip.by && clip.by !== line.by) {
    line.by = clip.by;
    line.channel = roleOf(clip.by).channel;
    if (!clip.who) line.whoName = roleOf(clip.by).label;
  }
  if (clip.who) line.whoName = clip.who;
  if (clip.t) {
    line.text = clip.t;
    // words that are not on screen ride in the chip (unless the host hid it)
    if (line.caption) line.caption = 'full';
  }
  line.dur = clip.d;
  line.env = clip.e;
  line.marks = clip.b ?? [];
  line.t0 = Date.now();
  S.current = line;
  chain = buildChannel(a, line.channel);
  if (source) {
    source.disconnect();
    source.connect(chain.input);
  }
  lineGain.gain.cancelScheduledValues(a.currentTime); // drop a faded line's ramp to 0
  lineGain.gain.setValueAtTime(1, a.currentTime);
  player.src = clipUrl(clip.f ?? line.key);
  player.playbackRate = S.rate;
  player.preservesPitch = true;
  duck(true);
  emit();
  startTimer = setTimeout(() => {
    if (S.current !== line) return;
    if (line.channel === 'radio' && voiceBus) squelch(a, a.currentTime);
    player.currentTime = 0;
    const p = player.play();
    line.started = true;
    try {
      line.onStart?.(line);
    } catch {
      /* visual hook */
    }
    trackMouth(line);
    emit();
    if (p?.catch) p.catch(() => finish(line));
  }, line.delay);
  // the UI never waits on 'ended': a timer closes the line whatever happens.
  // It counts from when the sound really plays (again after any stall), so a
  // slow network never cuts the end of a sentence; a clip that never plays goes.
  endTimer = setTimeout(() => finish(line), line.delay + 8000);
  player.onplaying = () => {
    if (S.current !== line) return;
    clearTimeout(endTimer);
    endTimer = setTimeout(() => finish(line), (Math.max(0, line.dur - player.currentTime) / S.rate) * 1000 + 1500);
  };
  player.onended = () => finish(line);
  player.onerror = () => finish(line);
  return true;
}

// The read-aloud ends its sentence before the voice-over speaks (never cut
// either): while it holds the floor, lines wait, and the wait does not age them.
let holdFn = null;
let heldSince = 0;
function held() {
  const h = Boolean(holdFn?.());
  if (h && !heldSince) heldSince = Date.now();
  if (!h && heldSince) {
    const dt = Date.now() - heldSince;
    heldSince = 0;
    S.queue.forEach((q) => (q.at += dt));
  }
  return h;
}

function pump() {
  if (S.current || !S.queue.length) return;
  if (S.manifest == null) {
    loadManifest();
    return;
  }
  if (held()) {
    emit();
    return;
  }
  const now = Date.now();
  while (S.queue.length) {
    const line = S.queue.shift();
    if (now - line.at > TTL[line.pri] + line.delay) {
      endLine(line, { heard: false, reason: 'stale' }); // stale: drop, never play late
      continue;
    }
    if (play(line)) return;
    endLine(line, { heard: false, reason: 'missing' });
  }
  duck(false);
  emit();
}

function enqueue(line) {
  const cur = S.current;
  const dropP3 = () => {
    S.queue = S.queue.filter((q) => {
      if (q.pri !== 3) return true;
      endLine(q, { heard: false, reason: 'dropped' });
      return false;
    });
  };
  if (cur && (line.pri < cur.pri || (line.pri === 3 && cur.pri >= 2))) {
    // more urgent (or the player asked): it goes next, the current line ends
    // with the sentence it is in
    if (line.pri === 3) dropP3();
    release(cur, 'cut');
    line.at += eta(line.pri); // it waits for that sentence to end: the wait does not age it
    S.queue.unshift(line);
    return;
  }
  if (line.pri === 3) dropP3(); // a newer tap replaces an older one
  // a line waiting behind others goes stale from when it could have started
  line.at += eta(line.pri);
  S.queue.push(line);
  S.queue.sort((x, y) => x.pri - y.pri || x.at - y.at);
  while (S.queue.length > QUEUE_MAX) {
    // drop the least important, oldest first
    let worst = 0;
    S.queue.forEach((q, i) => {
      const w = S.queue[worst];
      if (q.pri > w.pri || (q.pri === w.pri && q.at < w.at)) worst = i;
    });
    endLine(S.queue[worst], { heard: false, reason: 'dropped' });
    S.queue.splice(worst, 1);
  }
  pump();
}

/** ms until a new line of priority `pri` could start (the current line + those queued ahead). */
function eta(pri) {
  const now = Date.now();
  const cur = S.current;
  let ms = 0;
  if (cur) {
    const d = cur.dur ?? clipOf(cur)?.d ?? 2;
    if (cur.started && player) ms += (Math.max(0, (cur.releasing?.at ?? d) - player.currentTime) / S.rate) * 1000;
    else ms += Math.max(0, (cur.t0 ?? now) + cur.delay - now) + (d / S.rate) * 1000;
    ms += GAP_MS;
  }
  for (const q of S.queue) if (q.pri <= pri) ms += ((clipOf(q)?.d ?? 2) / S.rate) * 1000 + q.delay + GAP_MS;
  return ms;
}

// ── unlock & lifecycle ───────────────────────────────────────────────────
/** 50 ms of silence as a WAV data URI (to start the shared element in a gesture). */
function silentWav() {
  const n = 400;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  w(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  w(36, 'data');
  v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = '';
  b.forEach((x) => (bin += String.fromCharCode(x)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}

function unlock() {
  if (S.unlocked) return;
  S.unlocked = true;
  const a = graph();
  if (a?.state === 'suspended') a.resume();
  // iOS: the shared element must start once inside a gesture
  if (player) {
    player.src = silentWav();
    const p = player.play();
    if (p?.catch) p.catch(() => {});
  }
  loadManifest();
  prefetch();
}

if (typeof window !== 'undefined') {
  const onGesture = () => {
    if (!S.unlocked) return unlock();
    const a = audioContext();
    if (a && a.state !== 'running') a.resume(); // iOS interruptions, background tabs
    return undefined;
  };
  window.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onGesture, { capture: true });
  // A tap on the world does not silence the voice-over: lines are short and
  // only come at the seams, and a sentence cut by a tap sounds broken. The
  // player who wants quiet has the chip's skip and the HUD control.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) voice.stop({ now: true });
  });
}

// ── public API ────────────────────────────────────────────────────────────
export const voice = {
  /**
   * Speak a line. Returns at once (never await a voice line).
   * opts: by (platform role: narrator · announcer · radio · system · whisper ·
   *       coach · mentor · character), who ({ id, name } of a character, for
   *       mouths and captions), pri (0–4, default from the role), delay (ms
   *       after the visual event, default 160), caption (default true),
   *       onStart / onEnd (visual hooks only). `text` is the anchor: the
   *       track decides whether anything is heard and in whose voice.
   *       When say() returns an id, onEnd
   *       is called exactly once — { heard, reason } — even if the line never
   *       plays (no clip, stale, dropped, stopped), so chains can continue.
   *       A null return (voice off, before the first tap, tab hidden, said
   *       < 20 s ago) means no callback will come.
   */
  say(text, opts = {}) {
    if (S.level === 'off' || typeof window === 'undefined') return null;
    if (typeof document !== 'undefined' && document.hidden) return null; // background tab: speech stays stopped
    const t = canon(text);
    const key = voiceKey(t);
    if (!key) return null;
    const role = roleOf(opts.by);
    const pri = opts.pri ?? role.pri;
    if (S.level === 'key' && !KEY_ONLY.has(pri)) return null;
    if (!S.unlocked) return null; // never before a gesture
    const now = Date.now();
    if (pri !== 3 && now - (S.said.get(key) ?? 0) < COOLDOWN_MS) return null;
    if (pri === 4 && (S.current || S.queue.length)) return null; // ambient only into silence
    S.said.set(key, now);
    const line = {
      id: ++seq,
      key,
      anchor: t, // what fired the moment (the track keys on it)
      text: t, // what is heard: the track's words once the line plays
      by: opts.by ?? 'narrator',
      channel: opts.channel ?? role.channel,
      who: whoKey(opts.who) || null,
      whoName: opts.who?.name ?? role.label,
      pri,
      delay: opts.delay ?? 160,
      caption: opts.caption === undefined ? true : opts.caption, // false · true (speaker chip) · 'full' (+ words)
      at: now,
      onStart: opts.onStart,
      onEnd: opts.onEnd,
    };
    loadManifest();
    enqueue(line);
    return line.id;
  },

  /** Does the track speak at this anchor? (manifest loaded) */
  has(text) {
    return Boolean(entryOf(voiceKey(text), canon(text)));
  },

  /** Seconds the line at this anchor lasts (0 when none), e.g. to hold a card on screen. */
  duration(text) {
    return entryOf(voiceKey(text), canon(text))?.d ?? 0;
  },

  /**
   * The words the voice-over says at this anchor (its line's words, or the
   * anchor itself when the line says it verbatim), or null when it is silent.
   */
  speaks(text) {
    const hit = entryOf(voiceKey(text), canon(text));
    return hit ? hit.t ?? canon(text) : null;
  },

  /** Is anything being heard or waiting? (the read-aloud waits for silence) */
  busy() {
    return Boolean(S.current || S.queue.length);
  },

  /** The realm in play (its id, the prefix of its track lines): its clips are fetched ahead. null: platform only. */
  scope(group = null) {
    scope = group || null;
    prefetch();
  },

  /** Warm the cache for lines that must start instantly (crisis calls). */
  prime(texts = []) {
    loadManifest()?.then?.(() => voice.prime(texts));
    if (!S.manifest || S.manifest === 'missing' || S.level === 'off') return;
    texts.slice(0, 24).forEach((x) => {
      const hit = entryOf(voiceKey(x), canon(x));
      if (hit) fetch(clipUrl(hit.f ?? voiceKey(x))).catch(() => {});
    });
  },

  /** The player skips the line being heard: it fades out at once. */
  skip() {
    if (S.current) finish(S.current, { fade: HARD_FADE, reason: 'skip' });
  },

  /** The player skips this line (by id): faded at once if heard, dropped if waiting. */
  cut(id) {
    if (id == null) return false;
    if (S.current?.id === id) {
      finish(S.current, { fade: S.current.started ? HARD_FADE : 0, reason: 'skip' });
      return true;
    }
    return voice.cancel(id);
  },

  /**
   * Withdraw one line by the id say() returned (its moment is over): dropped
   * if still waiting (queued or in its start delay, nothing is heard); if it
   * is being heard, it ends with the sentence it is in. Its onEnd still comes
   * once, with reason 'skip'. False when it is over.
   */
  cancel(id) {
    if (id == null) return false;
    const c = S.current;
    if (c && c.id === id) {
      release(c, 'skip');
      return true;
    }
    const i = S.queue.findIndex((q) => q.id === id);
    if (i < 0) return false;
    const [line] = S.queue.splice(i, 1);
    endLine(line, { heard: false, reason: 'skip' });
    if (!S.current && !S.queue.length) duck(false);
    emit();
    return true;
  },

  /** Is this line (an id from say()) being heard right now? */
  heard(id) {
    return id != null && S.current?.id === id && Boolean(S.current.started);
  },

  /** Is this line (an id from say()) still waiting or being heard? */
  pending(id) {
    if (id == null) return false;
    return S.current?.id === id || S.queue.some((q) => q.id === id);
  },

  /**
   * Stop everything (a new page): what waits is dropped, the line being heard
   * ends with its sentence. `{ now: true }` (hidden tab): faded at once.
   */
  stop({ now = false } = {}) {
    const q = S.queue;
    S.queue = [];
    q.forEach((l) => endLine(l, { heard: false, reason: 'stop' }));
    if (!S.current) duck(false);
    else if (now) finish(S.current, { fade: S.current.started ? HARD_FADE : 0, reason: 'stop' });
    else release(S.current, 'stop');
  },

  /**
   * The read-aloud holds the floor while `fn()` is true (it is finishing a
   * sentence); lines wait for it. `poke()` when it lets go.
   */
  holdWhile(fn) {
    holdFn = fn;
  },
  poke() {
    pump();
  },

  /** Hear a line again (from the history or by tapping a speaker). */
  replay(entry) {
    if (!entry) return;
    const anchor = entry.anchor ?? entry.text;
    S.said.delete(voiceKey(anchor));
    voice.say(anchor, { by: entry.by, who: entry.who ? { name: entry.who } : undefined, pri: 3, delay: 0 });
  },

  get level() {
    return S.level;
  },
  setLevel(level) {
    if (!LEVELS.includes(level)) return;
    S.level = level;
    store('xp-voice', level);
    if (level === 'off') voice.stop({ now: true });
    else if (level === 'key') {
      S.queue = S.queue.filter((q) => {
        if (KEY_ONLY.has(q.pri)) return true;
        endLine(q, { heard: false, reason: 'level' });
        return false;
      });
      if (S.current && !KEY_ONLY.has(S.current.pri)) release(S.current, 'level');
      else if (!S.current && !S.queue.length) duck(false);
    }
    emit();
  },
  cycleLevel() {
    voice.setLevel(LEVELS[(LEVELS.indexOf(S.level) + 1) % LEVELS.length]);
  },

  get rate() {
    return S.rate;
  },
  setRate(rate) {
    S.rate = rate;
    store('xp-voice-rate', String(rate));
    if (player) player.playbackRate = rate;
    const c = S.current;
    if (c && c.dur) {
      // the safety end timer from play() was sized for the old rate
      clearTimeout(endTimer);
      const wait = c.started ? 0 : Math.max(0, c.t0 + c.delay - Date.now());
      const left = c.started ? Math.max(0, c.dur - (player?.currentTime || 0)) : c.dur;
      endTimer = setTimeout(() => finish(c), wait + (left / rate) * 1000 + 1500);
      if (c.releasing && c.releasing.at < c.dur) armRelease(c); // the sentence ends sooner or later now
    }
    emit();
  },

  // stores (React binds them in useVoice.js)
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  snapshot() {
    if (!snapshot) {
      const c = S.current;
      snapshot = {
        level: S.level,
        rate: S.rate,
        current: c && c.started ? { id: c.id, text: c.text, by: c.by, who: c.who, name: c.whoName, caption: c.caption, pri: c.pri, dur: c.dur ?? 0 } : null,
        history: S.history,
      };
    }
    return snapshot;
  },
  subscribeMouth(fn) {
    mouthListeners.add(fn);
    return () => mouthListeners.delete(fn);
  },
  /** -1 when `who` is not speaking, else the mouth shape 0 (closed) · 1 · 2 (open). */
  mouthOf(who) {
    const c = S.current;
    return c && c.started && who && c.who === who ? Math.max(0, S.mouth) : -1;
  },
};

if (typeof window !== 'undefined' && import.meta.env?.DEV) window.__voice = voice;
