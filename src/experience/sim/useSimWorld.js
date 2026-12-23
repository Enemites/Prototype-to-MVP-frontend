// Demo world: drives one realm (sim/engine.js) and hands the stage the same
// world shape the live adapter does.
//
//   deciding → committing → outcome → deciding … → ended
//
// A live beat opens with `situation` first: the news, then the controls.
// Nothing here is random. The clock only starts at the first touch on the
// choices, a choice left unmade says beforehand what it will count as, and the
// run is saved after every decision so leaving costs nothing.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { computePressure, pressureTier, uid } from '../model';
import { scenarioById } from './scenarios';
import * as sim from './engine';
import { clearRun, prefs, recordDone, saveRun } from './store';

const COMMIT_MS = 240;

export function useSimWorld(scenarioId, { from = null } = {}) {
  const scenario = scenarioById(scenarioId);
  const [run, setRun] = useState(() => from ?? sim.start(scenario));
  const opens = useCallback((r) => (scenario.beats[r.beatId]?.live ? 'situation' : 'deciding'), [scenario]);
  const [phase, setPhase] = useState(() => opens(run));
  const [pending, setPending] = useState(null); // the decided run, shown as an outcome before it becomes the present
  const [countdown, setCountdown] = useState(null);
  const [noTimer, setNoTimer] = useState(prefs.noTimer);
  const [events, setEvents] = useState([]);
  const [feed, setFeed] = useState([]);
  const [ending, setEnding] = useState(null);
  const ref = useRef(null);
  const draft = useRef(null);
  const openedAt = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const beatId = phase === 'outcome' || phase === 'ended' ? run.log.at(-1)?.beatId ?? run.beatId : run.beatId;
  const beat = scenario.beats[beatId];
  const module = useMemo(() => (phase === 'outcome' || phase === 'ended' ? null : sim.moduleOf(scenario, run)), [scenario, run, phase]);
  ref.current = { run, phase, beat, module };

  // a new decision on the table: nothing chosen, no clock yet
  useEffect(() => {
    if (phase !== 'deciding') return;
    draft.current = null;
    openedAt.current = Date.now();
  }, [phase, beatId]);

  const begin = useCallback(() => {
    if (ref.current.phase === 'situation') setPhase('deciding');
  }, []);

  /** Reading is free. The clock of an urgent decision starts when a hand is on it. */
  const touch = useCallback(() => {
    const s = ref.current;
    if (s.phase !== 'deciding' || !s.beat.timer || s.beat.decision.kind === 'choice' || prefs.noTimer) return;
    setCountdown((c) => {
      if (c) return c;
      const secs = sim.secondsFor(s.beat, s.module);
      return { expiresAt: Date.now() + secs * 1000, total: secs, fallback: s.beat.decision.fallbackLabel };
    });
  }, []);

  const commit = useCallback(
    (list, { guess = null, timedOut = false } = {}) => {
      const s = ref.current;
      if (s.phase !== 'deciding') return;
      const output = Array.isArray(list) ? list[0]?.output : list;
      const latency = (Date.now() - openedAt.current) / 1000;
      const done = sim.decide(scenario, s.run, output, { guess, timedOut, latency });
      setCountdown(null);
      setPhase('committing');
      timer.current = setTimeout(() => {
        setRun(done.run);
        setPending(done.outcome);
        setPhase('outcome');
        if (done.run.over) clearRun(scenario.id);
        else saveRun(scenario.id, done.run);
      }, COMMIT_MS);
    },
    [scenario]
  );

  const advance = useCallback(() => {
    const s = ref.current;
    if (s.phase !== 'outcome') return;
    if (!s.run.over) {
      setPhase(opens(s.run));
      return;
    }
    const v = sim.verdict(scenario, s.run);
    const record = recordDone(scenario.id, { met: v.goals.filter((g) => g.met).length, of: v.goals.length, hit: v.guesses.hit, guessed: v.guesses.total });
    setEnding({ ...v, record });
    setPhase('ended');
  }, [scenario, opens]);

  // when the time runs out, what is on the table is what happens
  useEffect(() => {
    if (phase !== 'deciding' || !countdown) return undefined;
    const t = setTimeout(() => commit(draft.current, { timedOut: true }), Math.max(0, countdown.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [phase, countdown, commit]);

  const setDraft = useCallback((d) => {
    draft.current = d ? Object.values(d).find(Boolean) ?? null : null;
  }, []);
  const guess = useCallback((output) => sim.guessable(scenario, ref.current.run, output), [scenario]);
  const setTimer = useCallback((on) => {
    prefs.noTimer = !on;
    setNoTimer(!on);
    if (!on) setCountdown(null);
  }, []);
  const pushFeed = useCallback((e) => setFeed((f) => [{ id: uid('f'), ...e }, ...f].slice(0, 30)), []);
  const pushExperience = useCallback((e) => setEvents((x) => [...x, { id: uid('ex'), ...e }]), []);
  const dismissExperience = useCallback((id) => setEvents((x) => x.filter((e) => e.id !== id)), []);
  const actions = useMemo(
    () => ({ begin, touch, commit, advance, setDraft, guess, setTimer, pushFeed, pushExperience, dismissExperience }),
    [begin, touch, commit, advance, setDraft, guess, setTimer, pushFeed, pushExperience, dismissExperience]
  );

  const goals = useMemo(() => Object.fromEntries(scenario.goals.map((g) => [g.vital, g])), [scenario]);
  const history = useMemo(() => {
    const by = {};
    for (const e of run.log) for (const r of e.outcome.rows) (by[r.vital] ??= []).push({ ...r, step: e.step, clock: e.clock });
    return by;
  }, [run.log]);
  const stamp = phase === 'outcome' ? run.log.length : 0;
  const vitals = useMemo(
    () => scenario.vitals.map((s) => ({ ...s, start: s.value, ...run.vitals.find((v) => v.id === s.id), goal: goals[s.id] ?? null, changedAt: stamp, causes: history[s.id] ?? [] })),
    [scenario, run.vitals, goals, history, stamp]
  );
  const pressure = computePressure(vitals, null);
  const total = useMemo(() => longest(scenario), [scenario]);
  const step = phase === 'outcome' || phase === 'ended' ? run.log.length : run.step;

  return {
    mode: 'sim',
    scenario: { ...scenario, beats: undefined },
    phase,
    step,
    steps: Math.max(total, step),
    first: run.log.length === 0,
    clock: beat.clock,
    beat: { id: beatId, ...beat, decision: undefined, live: !!beat.live, kind: beat.decision.kind },
    screen: module ? { screen_id: beatId, title: beat.question, dispatch: beat.story, modules: [module] } : { screen_id: beatId, title: beat.question, modules: [] },
    vitals,
    stakeholders: scenario.stakeholders.map((s) => ({ ...s, mood: run.moods[s.id], prevMood: run.prevMoods[s.id] })),
    threads: run.threads,
    log: run.log,
    feed,
    experience: events,
    pressure,
    tier: pressureTier(pressure),
    outcome: phase === 'outcome' ? pending : null,
    nextClock: phase === 'outcome' && pending?.next ? scenario.beats[pending.next].clock : null,
    ending,
    countdown,
    timerOff: noTimer,
    timer: beat.timer ? { on: !noTimer, seconds: module ? sim.secondsFor(beat, module) : 0, fallback: beat.decision.fallbackLabel } : null,
    actions,
  };
}

/** Decisions on the longest way through a realm (for "2 dari 6"). */
function longest(scenario) {
  const seen = {};
  const walk = (id) => {
    if (!id) return 0;
    if (seen[id] != null) return seen[id];
    seen[id] = 0;
    const d = scenario.beats[id].decision;
    const outs = d.neighbours ? [{ output: null }, ...d.neighbours(null)] : [{ output: null }];
    const w = sim.worldOf(scenario, sim.start(scenario));
    let n = 0;
    if (d.kind !== 'reckon') for (const o of outs) n = Math.max(n, walk(d.resolve(o.output, w).next));
    return (seen[id] = 1 + n);
  };
  return walk(scenario.start);
}
