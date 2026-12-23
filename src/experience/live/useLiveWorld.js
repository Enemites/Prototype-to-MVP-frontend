// Live adapter: maps the modular-arena backend (useArena) into the same
// world shape the stage renders. It never invents scores or consequences:
// anything the server does not send simply does not appear.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useArena } from '../../arena/useArena';
import { computePressure, pressureTier, moduleId } from '../model';

const humanize = (k) => k.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function toVitals(vector, history) {
  if (!vector || typeof vector !== 'object') return [];
  return Object.entries(vector)
    .map(([id, raw]) => {
      const spec = raw && typeof raw === 'object' ? raw : { value: raw };
      const value = Number(spec.value ?? spec.current);
      if (!Number.isFinite(value)) return null;
      const max = spec.max ?? (value <= 1 ? 1 : value <= 100 ? 100 : Math.ceil(value * 2));
      const prev = history.current[id]?.at(-1) ?? value;
      const h = [...(history.current[id] ?? []), value].slice(-24);
      if (prev !== value || !history.current[id]) history.current[id] = h;
      return {
        id,
        label: spec.label ?? humanize(id),
        unit: spec.unit ?? '',
        value,
        min: spec.min ?? 0,
        max,
        decimals: spec.decimals ?? (max <= 1 ? 2 : Number.isInteger(value) ? 0 : 1),
        danger: spec.danger ?? (spec.danger_below != null ? { below: spec.danger_below } : spec.danger_above != null ? { above: spec.danger_above } : undefined),
        invert: spec.invert ?? false,
        prev,
        delta: value - prev,
        changedAt: prev !== value ? Date.now() : 0,
        history: history.current[id],
      };
    })
    .filter(Boolean);
}

export function useLiveWorld(arenaId) {
  const arena = useArena(arenaId);
  const { arenaState, currentScreen, busy, error, lastResult } = arena;
  const history = useRef({});
  const [transition, setTransition] = useState(false);
  const [arc, setArc] = useState([]);
  const [dismissed, setDismissed] = useState(() => new Set());
  const presentedAt = useRef(Date.now());
  const said = useRef(null); // the vital the player expected to pay with
  const screenId = currentScreen?.screen_id;

  const vector = arenaState?.current_state_vector ?? arenaState?.state_vector ?? arenaState?.measurement_state?.state_vector;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const vitals = useMemo(() => toVitals(vector, history), [JSON.stringify(vector ?? {})]);
  const ctx = currentScreen?.screen_context ?? {};
  const direction = ctx.structural_direction ?? ctx.direction ?? null;
  const pressure = vitals.length ? computePressure(vitals, direction) : 0.3;

  useEffect(() => {
    if (!screenId) return;
    if (!currentScreen.completed_at) arena.presented(currentScreen);
    presentedAt.current = Date.now();
    setTransition(true);
    setArc((a) => (a.some((x) => x.id === screenId) ? a : [...a, { id: screenId, cycle: a.length + 1, pressure, direction, label: ctx.headline ?? ctx.title ?? `Layar ${a.length + 1}` }]));
    const t = setTimeout(() => setTransition(false), 1700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screenId]);

  const countdown = useMemo(() => {
    const c = arenaState?.measurement_state?.countdown;
    if (!c || c.screen_id !== screenId || c.resolved_status !== 'PENDING' || !Number.isFinite(Date.parse(c.expires_at))) return null;
    const total = c.duration_seconds ?? Math.max(10, (Date.parse(c.expires_at) - presentedAt.current) / 1000);
    return { expiresAt: c.expires_at, total };
  }, [arenaState?.measurement_state?.countdown, screenId]);

  const applied = lastResult?.status === 'applied';
  const ended = arenaState && arenaState.status !== 'active';
  const phase = !arenaState ? 'loading' : ended ? 'ended' : transition ? 'transition' : busy && !applied ? 'committing' : applied ? 'outcome' : 'deciding';

  // the price is read off the server's own numbers: the vital that got worse most, for its scale
  const losses = vitals.map((v) => ({ id: v.id, w: ((v.invert ? v.delta : -v.delta) || 0) / Math.max(1e-9, v.max - v.min) })).filter((x) => x.w > 1e-6);
  const price = losses.sort((a, b) => b.w - a.w)[0]?.id ?? null;
  const outcome = applied
    ? {
        headline: lastResult.implication?.title ?? lastResult.headline ?? 'Keputusan diterapkan.',
        why: lastResult.implication?.explanation ?? lastResult.reason,
        chain: lastResult.chain ?? [],
        deltas: Object.fromEntries(vitals.filter((v) => Math.abs(v.delta) > 1e-9).map((v) => [v.id, v.delta])),
        moodDeltas: {},
        price,
        guess: price && said.current ? { said: said.current, actual: price, hit: said.current === price } : null,
        next: true,
        tone: 'neutral',
      }
    : null;

  const relevant = (e) =>
    e &&
    e.arena_instance_id === arenaState?.arena_instance_id &&
    (!e.screen_id || e.screen_id === screenId) &&
    (!e.context_version || String(e.context_version) === String(arenaState?.runtime_version)) &&
    (!e.relevance?.expires_at || Date.parse(e.relevance.expires_at) > Date.now()) &&
    !dismissed.has(e.event_id);

  const TIERS = ['CRITICAL', 'RAMPAGE', 'SAVAGE', 'COMEBACK', 'FIRST BLOOD', 'FLAWLESS', 'GODLIKE'];
  const experience = (arena.events ?? []).filter(relevant).map((e) => {
    const tier = String(e.type ?? '').toUpperCase().replace(/_/g, ' ');
    if (TIERS.includes(tier)) return { ...e, id: e.event_id, kind: 'stamp', tier, tone: tier === 'CRITICAL' ? 'bad' : 'good' };
    if (e.service === 'social_comparison') return { ...e, id: e.event_id, kind: 'comparison' };
    if (e.service === 'support') return { ...e, id: e.event_id, kind: 'support', who: e.persona ?? 'Mentor', role: e.persona_role ?? 'Experience Layer' };
    return { ...e, id: e.event_id };
  });

  const commit = useCallback(
    (list, { guess = null } = {}) => {
      said.current = guess;
      arena.submitScreen(
        list.map(({ module, output }) => ({
          request_id: crypto.randomUUID(),
          module_instance_id: moduleId(module),
          module_id: moduleId(module),
          value: output,
          content_presented_at: new Date(presentedAt.current).toISOString(),
          decision_latency: (Date.now() - presentedAt.current) / 1000,
        }))
      );
    },
    [arena]
  );

  const preview = useCallback(
    (output) => {
      // Only the server's own forecasts are shown; nothing is computed here.
      const m = currentScreen?.modules?.find((x) => (x.module_type ?? x.type) === 'selection');
      const opts = (m?.payload?.data ?? m?.payload)?.options ?? [];
      const o = opts.find((x) => output?.selected_option_ids?.includes(x.action_id ?? x.id));
      return o?.forecast ? { vitals: o.forecast, moods: o.moods ?? {} } : null;
    },
    [currentScreen]
  );

  const screen = currentScreen
    ? { screen_id: screenId, title: ctx.title, dispatch: ctx.description, modules: currentScreen.modules ?? [] }
    : null;

  return {
    mode: 'live',
    scenario: { title: ctx.arena_title ?? arenaState?.title ?? 'Realm', codename: arenaState?.domain_tag?.toUpperCase?.() ?? 'LIVE', domainLabel: arenaState?.domain_tag },
    phase,
    busy,
    error,
    cycle: arc.length,
    clock: currentScreen?.screen_number != null ? `Layar ${currentScreen.screen_number}` : null,
    direction,
    beat: { headline: ctx.headline ?? ctx.title, subline: ctx.subline ?? null },
    screen,
    vitals,
    stakeholders: arenaState?.stakeholders ?? [],
    threads: (arenaState?.challenge_threads ?? arenaState?.open_threads ?? []).map((t) => ({ id: t.thread_id ?? t.id, title: t.title, status: t.status, pressure: t.pressure_level ?? 'MEDIUM', isNew: false })),
    pressure,
    tier: pressureTier(pressure),
    arc,
    feed: [],
    experience,
    outcome,
    ending: ended ? { type: arenaState.ending?.ending_type ?? (arenaState.status === 'completed' ? 'ASSESSMENT_COMPLETE' : 'ABANDONED'), title: arenaState.ending?.title ?? (arenaState.status === 'completed' ? 'Arena selesai.' : 'Arena berakhir.'), reason: arenaState.ending?.reason } : null,
    medals: [],
    log: [],
    countdown,
    actions: {
      begin: () => {},
      preview,
      guess: () => (vitals.length > 1 ? vitals.map(({ id, label }) => ({ id, label })) : null),
      commit,
      advance: arena.completeScreen,
      complete: arena.completeScreen,
      touch: () => {},
      setDraft: () => {},
      dismissExperience: (id) => setDismissed((s) => new Set([...s, id])),
      ackExperience: (e) => {
        sessionStorage.setItem(`experience-rendered:${e.event_id ?? e.id}`, 'true');
        arena.acknowledgeExperience({ event_id: e.event_id ?? e.id });
      },
      retry: () => arena.refresh(),
    },
    presented: arena.presented,
    connection: arena.connection,
  };
}
