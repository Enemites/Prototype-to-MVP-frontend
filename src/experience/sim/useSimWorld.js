// Demo world model. Runs the authored scenario as a living simulation:
//  - outcomes = forecast ± uncertainty (the world is not a lookup table)
//  - the world keeps talking while you think (ambient feed with small drifts)
//  - time advances every cycle (tick effects)
//  - Experience Layer events are earned from state changes, never random
// The UI consumes the same world shape from the live adapter.

import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  computePressure,
  inDanger,
  pick,
  rand,
  uid,
  clamp,
  pressureTier,
} from '../model';
import { scenarioById } from './scenarios';

const TRANSITION_MS = 2100;
const COMMIT_MS = 720;

function initial(scenario) {
  return {
    scenario,
    phase: 'briefing',
    cycle: 0,
    beatId: null,
    vitals: scenario.vitals.map((v) => ({ ...v, prev: v.value, history: [v.value], delta: 0, changedAt: 0 })),
    moods: Object.fromEntries(scenario.stakeholders.map((s) => [s.id, s.mood])),
    prevMoods: Object.fromEntries(scenario.stakeholders.map((s) => [s.id, s.mood])),
    threads: scenario.threads.map((t) => ({ ...t, status: 'open', isNew: false, openedAt: 0 })),
    arc: [],
    feed: [],
    experience: [],
    outcome: null,
    ending: null,
    medals: [],
    log: [],
    countdown: null,
    everDanger: [],
    beatStartedAt: 0,
    startedAt: Date.now(),
  };
}

function clockLabel(scenario, cycle, beatId) {
  const own = beatId && scenario.beats[beatId]?.clock;
  if (own) return own;
  const c = scenario.clock;
  if (!c) return `Siklus ${cycle}`;
  const n = c.start + Math.max(0, cycle - 1) * c.step;
  return c.format ? `${c.unit} ${c.format(n)}` : `${c.unit} ${n}`;
}

function reducer(state, action) {
  switch (action.type) {
    case 'BEAT': {
      const beat = state.scenario.beats[action.id];
      const cycle = state.cycle + 1;
      const pressure = computePressure(state.vitals, beat.direction);
      return {
        ...state,
        phase: 'transition',
        beatId: action.id,
        cycle,
        outcome: null,
        countdown: null,
        experience: state.experience.filter((e) => e.kind === 'stamp'),
        threads: state.threads.map((t) => ({ ...t, isNew: false })),
        arc: [...state.arc, { cycle, pressure, direction: beat.direction, label: beat.headline }],
      };
    }
    case 'DECIDE':
      return { ...state, phase: 'deciding', countdown: action.countdown, beatStartedAt: Date.now() };
    case 'COMMITTING':
      return { ...state, phase: 'committing', countdown: null };
    case 'APPLY': {
      const { vitals, moods, threads, outcome, feed, experience, logEntry, everDanger } = action;
      const arc = state.arc.slice();
      const last = arc.at(-1);
      if (last) arc[arc.length - 1] = { ...last, after: computePressure(vitals, null), decisive: Math.abs(logEntry.net) > 1.2, choice: logEntry.choice };
      return {
        ...state,
        phase: 'outcome',
        vitals,
        prevMoods: state.moods,
        moods,
        threads,
        outcome,
        arc,
        feed: [...feed, ...state.feed].slice(0, 40),
        experience: [...state.experience, ...experience],
        medals: [
          ...state.medals,
          ...experience.filter((e) => e.kind === 'stamp' && e.tier !== 'CRITICAL').map((e) => ({ id: e.id, tier: e.tier, cycle: state.cycle })),
        ],
        log: [...state.log, logEntry],
        everDanger,
      };
    }
    case 'DRIFT': {
      const vitals = state.vitals.map((v) => {
        const d = action.drift?.[v.id];
        if (!d) return v;
        const value = clamp(v.value + d, v.min, v.max);
        return { ...v, prev: v.value, value, delta: value - v.value, changedAt: Date.now(), history: [...v.history, value].slice(-24) };
      });
      return { ...state, vitals, feed: [action.entry, ...state.feed].slice(0, 40) };
    }
    case 'FEED':
      return { ...state, feed: [action.entry, ...state.feed].slice(0, 40) };
    case 'EXPERIENCE':
      return { ...state, experience: [...state.experience, action.event] };
    case 'EXPERIENCE_DONE':
      return { ...state, experience: state.experience.filter((e) => e.id !== action.id) };
    case 'END':
      return { ...state, phase: 'ended', ending: action.ending, medals: action.medals ?? state.medals };
    case 'RESET':
      return initial(state.scenario);
    default:
      return state;
  }
}

const netScore = (vitals, effects, moods) => {
  let n = 0;
  for (const v of vitals) {
    const d = effects[v.id];
    if (!d) continue;
    n += (d / (v.max - v.min || 1)) * (v.invert ? -1 : 1) * 10;
  }
  for (const m of Object.values(moods ?? {})) n += m * 2;
  return n;
};

export function useSimWorld(scenarioId) {
  const scenario = scenarioById(scenarioId);
  const [state, dispatch] = useReducer(reducer, scenario, initial);
  const ref = useRef(state);
  ref.current = state;
  const timers = useRef(new Set());
  const lastTouch = useRef(Date.now());
  const advisorShown = useRef(new Set());

  const later = useCallback((fn, ms) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
    return t;
  }, []);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const beat = state.beatId ? scenario.beats[state.beatId] : null;
  const values = useMemo(() => Object.fromEntries(state.vitals.map((v) => [v.id, v.value])), [state.vitals]);

  const loadBeat = useCallback(
    (id) => {
      dispatch({ type: 'BEAT', id });
      const b = scenario.beats[id];
      later(() => {
        lastTouch.current = Date.now();
        dispatch({
          type: 'DECIDE',
          countdown: b.countdown ? { expiresAt: Date.now() + b.countdown * 1000, total: b.countdown, screenId: id } : null,
        });
      }, TRANSITION_MS);
    },
    [scenario, later]
  );

  const begin = useCallback(() => {
    if (ref.current.phase !== 'briefing') return;
    loadBeat(scenario.start);
  }, [loadBeat, scenario]);

  const preview = useCallback(
    (output) => {
      const s = ref.current;
      const b = s.beatId && scenario.beats[s.beatId];
      if (!b?.decision?.forecast || !output) return null;
      try {
        return b.decision.forecast(output, { v: Object.fromEntries(s.vitals.map((v) => [v.id, v.value])), moods: s.moods });
      } catch {
        return null;
      }
    },
    [scenario]
  );

  const touch = useCallback(() => {
    lastTouch.current = Date.now();
  }, []);

  const commit = useCallback(
    (arg, { timedOut = false } = {}) => {
      const output = Array.isArray(arg) ? arg[0]?.output : arg;
      const s = ref.current;
      if (s.phase !== 'deciding') return;
      const b = scenario.beats[s.beatId];
      dispatch({ type: 'COMMITTING' });
      const world = { v: Object.fromEntries(s.vitals.map((v) => [v.id, v.value])), moods: s.moods };
      const res = b.decision.resolve(output ?? {}, world) ?? {};
      const latency = (Date.now() - s.beatStartedAt) / 1000;

      // Uncertainty: the world model never returns exactly the forecast.
      const effects = {};
      const notes = [];
      // Live phases already ran the world model; their results are exact.
      for (const [k, v] of Object.entries(res.effects ?? {})) effects[k] = res.exact ? v : v * (1 + rand(-0.18, 0.18));
      const keys = Object.keys(effects).filter((k) => Math.abs(effects[k]) > 0.01);
      if (!res.exact && keys.length && Math.random() < 0.28) {
        const k = pick(keys);
        effects[k] *= 1.45;
        const label = s.vitals.find((v) => v.id === k)?.label;
        if (label) notes.push({ text: `Tidak terduga: efek pada ${label} lebih besar dari perkiraan.`, tone: 'caution' });
      }
      if (!res.exact) for (const [k, v] of Object.entries(scenario.tick ?? {})) effects[k] = (effects[k] ?? 0) + v;
      let headline = res.headline;
      let why = res.why;
      if (timedOut) {
        effects.heat = (effects.heat ?? 0) + 4;
        effects.morale = (effects.morale ?? 0) - 2;
        effects.trust = (effects.trust ?? 0) - 3;
        headline = 'Waktu habis. Dunia tidak menunggu.';
        why = `Saat kamu ragu, keadaan memilih untukmu. ${res.why ?? ''}`.trim();
      }

      const now = Date.now();
      const vitals = s.vitals.map((v) => {
        const d = effects[v.id];
        if (d == null) return { ...v, prev: v.value, delta: 0 };
        const value = clamp(v.value + d, v.min, v.max);
        return { ...v, prev: v.value, value, delta: value - v.value, changedAt: now, history: [...v.history, value].slice(-24) };
      });
      const moods = { ...s.moods };
      for (const [k, d] of Object.entries(res.moods ?? {})) if (k in moods) moods[k] = clamp(moods[k] + d * (res.exact ? 1 : 1 + rand(-0.2, 0.2)), -1, 1);

      // Threads: structure made visible.
      let threads = s.threads.map((t) => (res.close?.includes(t.id) && t.status !== 'resolved' ? { ...t, status: 'resolved', isNew: false } : { ...t, isNew: false }));
      for (const t of res.open ?? []) {
        if (!threads.some((x) => x.id === t.id)) threads = [{ ...t, status: 'open', isNew: true, openedAt: s.cycle }, ...threads];
      }

      // Experience Layer: earned events only.
      const experience = [];
      const net = netScore(s.vitals, effects, res.moods);
      const everDanger = [...s.everDanger];
      let critical = null;
      let comeback = null;
      for (const v of vitals) {
        const before = s.vitals.find((x) => x.id === v.id);
        if (!inDanger(before) && inDanger(v) && !critical) critical = v;
        if (inDanger(before) && !inDanger(v) && !comeback) comeback = v;
        if (inDanger(v) && !everDanger.includes(v.id)) everDanger.push(v.id);
      }
      // Live phases emit their own earned moments while they run.
      if (res.exact) critical = comeback = null;
      if (critical) experience.push({ id: uid('ex'), kind: 'stamp', tier: 'CRITICAL', tone: 'bad', message: `${critical.label} masuk zona merah.` });
      if (comeback) experience.push({ id: uid('ex'), kind: 'stamp', tier: 'COMEBACK', tone: 'good', message: `${comeback.label} keluar dari zona merah.` });
      if (!s.log.length && net > 0.4 && !timedOut) experience.push({ id: uid('ex'), kind: 'stamp', tier: 'FIRST BLOOD', tone: 'good', message: 'Langkah pertama yang menggeser dunia ke arahmu.' });
      const streak = [...s.log.slice(-2), { net, latency }];
      if (streak.length === 3 && streak.every((x) => x.net > 0.3 && x.latency < 30) && !s.medals.some((m) => m.tier === 'RAMPAGE'))
        experience.push({ id: uid('ex'), kind: 'stamp', tier: 'RAMPAGE', tone: 'good', message: 'Tiga keputusan beruntun, semuanya menggeser dunia ke arahmu.' });
      if (b.comparison)
        experience.push({ id: uid('ex'), kind: 'comparison', message: `Keputusanmu lebih berimbang daripada ${Math.round(rand(58, 86))}% operator di realm ini.`, demo: true });
      else if (!timedOut && latency < 14 && Math.random() < 0.45)
        experience.push({ id: uid('ex'), kind: 'comparison', message: `Kamu memutuskan lebih cepat dari ${Math.round(rand(62, 91))}% operator pada situasi ini.`, demo: true });
      // `cue` tells the voice layer how urgent the mentor's line is (good/bad answer the player; idle is ambient)
      const adv = scenario.advisor;
      if (adv && net < -0.6 && Math.random() < 0.6) experience.push({ id: uid('ex'), kind: 'support', cue: 'bad', who: adv.name, role: adv.role, message: pick(adv.bad) });
      else if (adv && net > 1.4 && Math.random() < 0.4) experience.push({ id: uid('ex'), kind: 'support', cue: 'good', who: adv.name, role: adv.role, message: pick(adv.good) });

      const t = clockLabel(scenario, s.cycle, s.beatId);
      const feed = [
        ...notes.map((n) => ({ id: uid('f'), t, ...n })),
        ...(res.feed ?? []).map((n) => ({ id: uid('f'), t, ...n })),
        ...(threads.filter((x) => x.isNew).map((x) => ({ id: uid('f'), t, text: `Benang baru: ${x.title}`, tone: 'bad' }))),
      ];

      const deltas = Object.fromEntries(vitals.filter((v) => Math.abs(v.delta) > 1e-6).map((v) => [v.id, v.delta]));
      const moodDeltas = Object.fromEntries(Object.keys(moods).map((k) => [k, moods[k] - s.moods[k]]).filter(([, d]) => Math.abs(d) > 0.01));
      const outcome = {
        headline,
        why,
        whyBase: res.why, // the pack's own why (baked); `why` adds a runtime sentence on a timeout
        chain: res.chain ?? [],
        choice: res.choice,
        deltas,
        moodDeltas,
        timedOut,
        next: res.next ?? null,
        tone: net >= 0 ? 'good' : 'bad',
      };
      const logEntry = { cycle: s.cycle, beatId: s.beatId, direction: b.direction, headline: b.headline, choice: timedOut ? `${res.choice ?? 'Keputusan'} (waktu habis)` : res.choice, choiceId: timedOut ? 'timeout' : res.choiceId, outcome: headline, net, latency, deltas, live: !!b.live };

      later(() => {
        dispatch({ type: 'APPLY', vitals, moods, threads, outcome, feed, experience, logEntry, everDanger });
      }, COMMIT_MS);
    },
    [scenario, later]
  );

  const finish = useCallback(() => {
    const s = ref.current;
    const v = Object.fromEntries(s.vitals.map((x) => [x.id, x.value]));
    const end = scenario.ending(v);
    const medals = [...s.medals];
    if (!s.everDanger.length && end.type !== 'FAILURE_COLLAPSE') medals.push({ id: uid('m'), tier: 'FLAWLESS', cycle: s.cycle });
    const decisive = [...s.log].sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, 3).sort((a, b) => a.cycle - b.cycle);
    const base = { SUCCESS_RESOLUTION: 140, TRADEOFF_RESOLUTION: 90, FAILURE_COLLAPSE: 40 }[end.type] ?? 60;
    dispatch({
      type: 'END',
      medals,
      ending: {
        ...end,
        initial: scenario.vitals.map((x) => ({ id: x.id, value: x.value })),
        resolved: s.threads.filter((t) => t.status === 'resolved'),
        unresolved: s.threads.filter((t) => t.status !== 'resolved'),
        decisive,
        exp: base + scenario.heat * 20 + medals.length * 25,
        demo: true,
        durationSec: Math.round((Date.now() - s.startedAt) / 1000),
        avgLatency: s.log.length ? s.log.reduce((a, b) => a + b.latency, 0) / s.log.length : 0,
      },
    });
  }, [scenario]);

  const advance = useCallback(() => {
    const s = ref.current;
    if (s.phase !== 'outcome') return;
    const v = Object.fromEntries(s.vitals.map((x) => [x.id, x.value]));
    if (scenario.failure?.(v) || !s.outcome?.next) finish();
    else loadBeat(s.outcome.next);
  }, [scenario, finish, loadBeat]);

  const dismissExperience = useCallback((id) => dispatch({ type: 'EXPERIENCE_DONE', id }), []);
  const pushFeed = useCallback((entry) => dispatch({ type: 'FEED', entry: { id: uid('f'), ...entry } }), []);
  const pushExperience = useCallback((event) => dispatch({ type: 'EXPERIENCE', event: { id: uid('ex'), ...event } }), []);

  const restart = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    advisorShown.current.clear();
    dispatch({ type: 'RESET' });
  }, []);

  // Countdown (Control): when the fuse burns out, the world decides.
  useEffect(() => {
    if (state.phase !== 'deciding' || !state.countdown) return;
    const ms = state.countdown.expiresAt - Date.now();
    const t = setTimeout(() => {
      if (ref.current.phase === 'deciding') commitRef.current?.(draftRef.current, { timedOut: true });
    }, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [state.phase, state.countdown]);

  // Ambient world: chatter + small causal drifts while the player thinks.
  useEffect(() => {
    if (state.phase !== 'deciding' || beat?.live) return;
    let t;
    const loop = () => {
      t = setTimeout(() => {
        const s = ref.current;
        if (s.phase !== 'deciding') return;
        const c = pick(scenario.chatter ?? []);
        if (c) dispatch({ type: 'DRIFT', drift: c.drift, entry: { id: uid('f'), t: clockLabel(scenario, s.cycle, s.beatId), text: c.text, tone: c.tone, drift: c.drift } });
        loop();
      }, rand(6500, 11000));
    };
    loop();
    return () => clearTimeout(t);
  }, [state.phase, state.beatId, scenario]);

  // Support (Experience Layer): the mentor notices long silences.
  useEffect(() => {
    if (state.phase !== 'deciding' || !scenario.advisor || beat?.live) return;
    const iv = setInterval(() => {
      const s = ref.current;
      if (s.phase !== 'deciding' || advisorShown.current.has(s.beatId)) return;
      if (Date.now() - lastTouch.current > 16000) {
        advisorShown.current.add(s.beatId);
        dispatch({ type: 'EXPERIENCE', event: { id: uid('ex'), kind: 'support', cue: 'idle', who: scenario.advisor.name, role: scenario.advisor.role, message: pick(scenario.advisor.idle) } });
      }
    }, 2000);
    return () => clearInterval(iv);
  }, [state.phase, state.beatId, scenario]);

  // The stage reports its live draft so a burnt fuse can commit what exists.
  const draftRef = useRef(null);
  const commitRef = useRef(commit);
  commitRef.current = commit;
  const setDraft = useCallback((d) => {
    // The stage sends {moduleId: output}; this demo has one decision per beat.
    draftRef.current = d ? Object.values(d).find(Boolean) ?? null : null;
  }, []);
  useEffect(() => {
    draftRef.current = null;
  }, [state.beatId]);

  const pressure = computePressure(state.vitals, beat?.direction);

  const screen = beat
    ? {
        screen_id: state.beatId,
        title: beat.title,
        dispatch: beat.dispatch,
        modules: [...(beat.instruments ?? []), beat.decision.module],
      }
    : null;

  return {
    mode: 'sim',
    scenario: {
      id: scenario.id,
      title: scenario.title,
      codename: scenario.codename,
      domainLabel: scenario.domainLabel,
      tension: scenario.tension,
      role: scenario.role,
      brief: scenario.brief,
      skills: scenario.skills,
      heat: scenario.heat,
      minutes: scenario.minutes,
      advisor: scenario.advisor ?? null, // the mentor's voice and mouth key
      stakeholders: scenario.stakeholders, // as they start: the dossier's cast, the debrief's "before"
      scene: scenario.scene ?? null, // the realm's big picture (dossier, debrief)
    },
    phase: state.phase,
    cycle: state.cycle,
    clock: clockLabel(scenario, state.cycle, state.beatId),
    direction: beat?.direction ?? null,
    beat: beat ? { id: state.beatId, headline: beat.headline, subline: beat.subline, live: !!beat.live, scene: beat.scene ?? null } : null,
    screen,
    vitals: state.vitals,
    stakeholders: scenario.stakeholders.map((s) => ({ ...s, mood: state.moods[s.id], prevMood: state.prevMoods[s.id] })),
    threads: state.threads,
    pressure,
    tier: pressureTier(pressure),
    arc: state.arc,
    feed: state.feed,
    experience: state.experience,
    outcome: state.outcome,
    ending: state.ending,
    medals: state.medals,
    log: state.log,
    countdown: state.countdown,
    actions: { begin, preview, commit, advance, touch, setDraft, dismissExperience, restart, pushFeed, pushExperience },
  };
}
