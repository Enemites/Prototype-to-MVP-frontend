// Runtime for the live-ops world: a real clock with active pause and speed.
// In live mode this hook would be replaced by a socket that streams server
// tick snapshots and accepts instructions; the surface API stays the same.

import { useCallback, useEffect, useRef, useState } from 'react';
import { tick, applyAction, summarize, clockOf } from './opsModel';
import { sfx } from '../sound';

const BASE_MS = 650; // one game minute at 1×

export function useOpsSim({ setup, timeline = [], interrupts = {}, onFeed, onExperience, onLive }) {
  const [state, setState] = useState(setup);
  const [paused, setPaused] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [interrupt, setInterrupt] = useState(null);
  const [pins, setPins] = useState([]);
  const [started, setStarted] = useState(false);
  const [notice, setNotice] = useState(null);
  const ref = useRef(state);
  const flags = useRef({ critical: false, comeback: false, highTicks: 0, stamps: new Set() });
  const cb = useRef({ onFeed, onExperience, onLive });
  cb.current = { onFeed, onExperience, onLive };

  const publish = useCallback((s) => {
    ref.current = s;
    setState(s);
    cb.current.onLive?.({ freq: s.freq, reserve: s.reserve, trust: s.trust, cost: s.cost, clock: clockOf(s) });
    const clock = clockOf(s);
    const newPins = [];
    let assist = null;
    for (const e of s.events ?? []) {
      cb.current.onFeed?.({ text: e.text, tone: e.tone, t: `Pukul ${clock}` });
      if (e.critical) assist = { kind: 'pause', text: e.text };
      else if (e.warn && !assist) assist = { kind: 'slow', text: e.text };
      if (e.pin && e.node) newPins.push({ id: `${e.node}-${s.t}-${Math.random().toString(36).slice(2, 6)}`, node: e.node, text: e.text, tone: e.tone, until: s.t + 25 });
      if (e.critical) sfx.thud();
      else if (e.strike) sfx.spark();
      else if (e.tone === 'good' && /online|memulihkan|tersambung|disetujui/.test(e.text)) sfx.power();
    }
    setPins((ps) => [...ps.filter((p) => p.until > s.t), ...newPins]);
    // Assist: danger slows time down, a failure pauses it — the player always
    // gets a beat to respond, however fast they were running the clock.
    if (assist && !s.ended) {
      if (assist.kind === 'pause') setPaused(true);
      setSpeed(1);
      setNotice({ ...assist, at: clock, id: s.t });
    }
  }, []);

  useEffect(() => {
    cb.current.onLive?.({ freq: setup.freq, trust: setup.trust, cost: setup.cost });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const step = useCallback(() => {
    let s = tick(ref.current);
    for (const ev of timeline) {
      if (ev.t !== s.t) continue;
      if (ev.kind === 'heatwave') s.heatwave = ev.value;
      if (ev.kind === 'storm_warning') s.stormWarned = true;
      if (ev.kind === 'storm') {
        s.storm = { x: -160, y: 330, r: 150, vx: 22, vy: -0.8 };
        s.events.push({ kind: 'feed', text: 'Badai masuk dari barat.', tone: 'bad', warn: true });
      }
      if (ev.kind === 'pin' || ev.kind === 'heatwave' || ev.kind === 'storm_warning') s.events.push({ kind: 'feed', text: ev.text, tone: ev.tone, node: ev.node, pin: true });
      if (ev.kind === 'interrupt' && interrupts[ev.id]) {
        interrupts[ev.id].apply?.(s);
        setInterrupt({ ...interrupts[ev.id], key: ev.id, opened: Date.now() });
        sfx.stamp();
      }
    }
    // Earned Experience Layer moments, from the system's own state.
    const f = flags.current;
    if (s.freq < 49.7 && !f.critical) {
      f.critical = true;
      cb.current.onExperience?.({ kind: 'stamp', tier: 'CRITICAL', tone: 'bad', message: `Frekuensi menembus ${s.freq.toFixed(2).replace('.', ',')} Hz.` });
    }
    if (f.critical && !f.comeback) {
      f.highTicks = s.freq > 49.95 ? f.highTicks + 1 : 0;
      if (f.highTicks >= 6) {
        f.comeback = true;
        cb.current.onExperience?.({ kind: 'stamp', tier: 'COMEBACK', tone: 'good', message: 'Frekuensi kembali stabil di 50 Hz.' });
      }
    }
    publish(s);
  }, [timeline, interrupts, publish]);

  useEffect(() => {
    if (paused || interrupt || state.ended) return;
    const iv = setInterval(step, BASE_MS / speed);
    return () => clearInterval(iv);
  }, [paused, speed, interrupt, state.ended, step]);

  const act = useCallback(
    (a) => {
      if (ref.current.ended) return;
      publish(applyAction(ref.current, a));
      sfx.tick();
    },
    [publish]
  );

  const choose = useCallback(
    (optionId) => {
      const opt = interrupt?.options?.find((o) => o.id === optionId);
      let s = ref.current;
      for (const a of opt?.actions ?? []) s = applyAction(s, a);
      if (opt) s.events = [{ kind: 'feed', text: `Perintah: ${opt.label}.`, tone: 'info' }, ...s.events];
      publish(s);
      setInterrupt(null);
      setPaused(false);
    },
    [interrupt, publish]
  );

  const start = useCallback(() => {
    setStarted(true);
    setPaused(false);
    sfx.up();
  }, []);

  return {
    state,
    paused: paused || !!interrupt,
    userPaused: paused,
    started,
    start,
    togglePause: () => {
      if (!started) return start();
      setPaused((p) => !p);
      setNotice(null);
      sfx.tick();
    },
    notice,
    clearNotice: () => setNotice(null),
    speed,
    setSpeed,
    act,
    interrupt,
    choose,
    pins,
    summary: state.ended ? summarize(state) : null,
  };
}
