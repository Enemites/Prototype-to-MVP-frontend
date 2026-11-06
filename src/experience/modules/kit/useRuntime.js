// PLATFORM · runtime for any live interaction module.
//
// A module engine is two pure functions over a serialisable state:
//   tick(state)            → next state (one world step), with state.events[]
//   apply(state, action)   → next state after a player instruction
// The runtime owns real time: active pause, 1×/2×/4×, and the "assist" rule
// (a warning drops the clock to 1×, a critical event pauses it), so the player
// always gets a beat to respond however fast they were running the world.
//
// In the live product this hook is the seam where a world-model socket plugs
// in: server snapshots replace tick(), instructions are sent instead of
// apply(). The surfaces never know which one they are talking to.

import { useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../../sound';

export const BASE_MS = 700; // one world step at 1×

export function useRuntime({ init, tick, apply, onEvent, onState, baseMs = BASE_MS }) {
  const [state, setState] = useState(init);
  const [paused, setPaused] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [started, setStarted] = useState(false);
  const [notice, setNotice] = useState(null);
  const ref = useRef(state);
  const lastCrisis = useRef(null);
  const cb = useRef({ onEvent, onState, tick, apply });
  cb.current = { onEvent, onState, tick, apply };

  const publish = useCallback((s) => {
    ref.current = s;
    setState(s);
    cb.current.onState?.(s);
    let assist = null;
    for (const e of s.events ?? []) {
      cb.current.onEvent?.(e, s);
      if (e.critical) assist = { kind: 'pause', ...e };
      else if (e.warn && !assist) assist = { kind: 'slow', ...e };
      if (e.sound && sfx[e.sound]) sfx[e.sound]();
    }
    // a crisis (world-model interrupt) stops the world until the player answers
    if (s.crisis && s.crisis.key !== lastCrisis.current) {
      lastCrisis.current = s.crisis.key;
      setPaused(true);
      setSpeed(1);
      setNotice(null);
      return;
    }
    if (assist && !s.ended) {
      if (assist.kind === 'pause') setPaused(true);
      setSpeed(1);
      setNotice({ ...assist, id: `${s.t}-${assist.text}` });
    }
  }, []);

  useEffect(() => {
    if (paused || state.ended) return undefined;
    const iv = setInterval(() => publish(cb.current.tick(ref.current)), baseMs / speed);
    return () => clearInterval(iv);
  }, [paused, speed, state.ended, publish, baseMs]);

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
  }, [togglePause]);

  /** Answer the open crisis: an option id applies its orders and resumes; null leaves the world paused for hand control. */
  const choose = useCallback(
    (option) => {
      if (!ref.current.crisis) return;
      act({ type: 'crisis', option });
      if (option) setPaused(false);
      sfx.commit();
    },
    [act]
  );

  return {
    state,
    interrupt: state.crisis ?? null,
    choose,
    paused,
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
