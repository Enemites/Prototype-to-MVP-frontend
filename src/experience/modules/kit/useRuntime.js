// PLATFORM · runtime for any live interaction module.
//
// A module engine is two pure functions over a serialisable state:
//   tick(state)            → next state (one world step), with state.events[]
//   apply(state, action)   → next state after a player instruction
// The runtime owns real time: active pause and 1×/2×/4×. Only a decision stops
// the clock: news passes by as a line that leaves on its own.
//
// In the live product this hook is the seam where a world-model socket plugs
// in: server snapshots replace tick(), instructions are sent instead of
// apply(). The surfaces never know which one they are talking to.

import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../../sound';
import { voice } from '../../voice/engine';

export const BASE_MS = 600; // one world step at 1×

/**
 * The world talking (platform voice plan, live modules). An engine marks an
 * event whose text is a pack line, verbatim, with `voice`:
 *   lead   — a script entry announced ahead (text / warnText)
 *   after  — a script entry happens
 *   answer — the world carries out a crisis order (option.after), after the commit thud
 * Engine templates with runtime names or numbers carry no mark: they stay text.
 */
const WORLD_VOICE = {
  lead: { by: 'radio', pri: 2 },
  after: { by: 'radio', pri: 2 },
  answer: { by: 'radio', pri: 1, delay: 300 },
};

export function useRuntime({ init, tick, apply, onEvent, onState, hush, hold = false, baseMs = BASE_MS, keys = true, captioned = false }) {
  const [state, setState] = useState(init);
  const [paused, setPaused] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [started, setStarted] = useState(false);
  const [notice, setNotice] = useState(null);
  const ref = useRef(state);
  const lastCrisis = useRef(null);
  const cb = useRef({});
  cb.current = { onEvent, onState, tick, apply, hush, captioned };

  const publish = useCallback((s) => {
    ref.current = s;
    setState(s);
    cb.current.onState?.(s);
    let assist = null;
    let line = null;
    for (const e of s.events ?? []) {
      cb.current.onEvent?.(e, s);
      if (e.critical) assist = { kind: 'pause', ...e };
      else if (e.warn && !assist) assist = { kind: 'slow', ...e };
      if (e.sound && sfx[e.sound]) sfx[e.sound]();
      const v = e.text && WORLD_VOICE[e.voice];
      if (v && (!line || v.pri < line.opts.pri)) line = { text: e.text, opts: v };
    }
    const opening = s.crisis && s.crisis.key !== lastCrisis.current;
    // one line per world step (the most urgent); framing waits while the
    // player's hands are busy (`hush`: mid-drag, holding) — the text still shows.
    // Only the notice puts a line on screen at every width (the news log is a
    // wide-screen rail), so any other line carries its words in the speaker chip.
    if (line && !(line.opts.pri >= 2 && cb.current.hush?.())) {
      const shown = assist && !s.ended && !opening && assist.text === line.text;
      voice.say(line.text, { ...line.opts, caption: cb.current.captioned ? false : shown ? true : 'full' });
    }
    // a crisis (world-model interrupt) stops the world until the player answers
    if (opening) {
      lastCrisis.current = s.crisis.key;
      setPaused(true);
      setNotice(null);
      return;
    }
    if (assist && !s.ended) {
      setNotice({ ...assist, id: `${s.t}-${assist.text}` });
    }
  }, []);

  useEffect(() => {
    if (paused || hold || state.ended) return undefined;
    const iv = setInterval(() => publish(cb.current.tick(ref.current)), baseMs / speed);
    return () => clearInterval(iv);
  }, [paused, hold, speed, state.ended, publish, baseMs]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(null), 5500);
    return () => clearTimeout(id);
  }, [notice]);

  const act = useCallback(
    (action) => {
      if (ref.current.ended) return ref.current;
      const next = cb.current.apply(ref.current, action);
      publish(next);
      return next;
    },
    [publish]
  );

  const start = useCallback(() => {
    setStarted(true);
    setPaused(false);
    sfx.up();
  }, []);

  const togglePause = useCallback(() => {
    if (ref.current.crisis) return undefined; // answer the crisis first
    if (!started) return start();
    setPaused((p) => !p);
    setNotice(null);
    sfx.tick();
    return undefined;
  }, [started, start]);

  // Keyboard: space = pause, 1/2/3 = speed. Ignored inside text fields.
  useEffect(() => {
    if (!keys) return undefined;
    const onKey = (e) => {
      if (e.target?.closest?.('input, textarea, [contenteditable="true"]')) return;
      if (ref.current.crisis) return; // the crisis dock owns the keyboard
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        togglePause();
      } else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        setSpeed([1, 2, 4][Number(e.code.slice(-1)) - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePause, keys]);

  /** Answer the open crisis: an option id applies its orders; null is what happens when nobody answers. Time goes on either way. */
  const choose = useCallback(
    (option) => {
      if (!ref.current.crisis) return;
      act({ type: 'crisis', option });
      setPaused(false);
      sfx.commit();
    },
    [act]
  );

  return {
    state,
    interrupt: state.crisis ?? null,
    choose,
    paused,
    held: Boolean(hold && !paused && started && !state.ended),
    started,
    speed,
    setSpeed,
    start,
    togglePause,
    act,
    notice,
    clearNotice: () => setNotice(null),
    /** Peek at the future without touching the world: run tick() n times on a copy. */
    project: (n, mutate) => {
      let s = mutate ? mutate(ref.current) : ref.current;
      const out = [];
      for (let i = 0; i < n && !s.ended; i++) {
        s = cb.current.tick(s, { quiet: true });
        out.push(s);
      }
      return out;
    },
  };
}
