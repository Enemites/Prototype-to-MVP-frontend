// PLATFORM (demo) · the demo world model, as pure functions.
//
// A run is plain data: start() → decide() → decide() … → verdict(). The same
// decisions always give the same run. That is what makes three things honest:
//   · every change of a vital can be traced to a row with a reason;
//   · "titik balik" is measured, by replaying the run with one thing changed;
//   · a run can be saved, resumed, or picked up again from any decision.

import { clamp, inDanger } from '../model';
import { rowsOf } from './kit';

const vitalsOf = (run) => Object.fromEntries(run.vitals.map((v) => [v.id, v.value]));

export function scaleOf(scenario) {
  return Object.fromEntries(scenario.vitals.map((v) => [v.id, { span: v.max - v.min || 1, good: v.invert ? -1 : 1 }]));
}

export function start(scenario) {
  return {
    scenarioId: scenario.id,
    step: 1,
    beatId: scenario.start,
    vitals: scenario.vitals.map((v) => ({ id: v.id, value: v.value, prev: v.value, delta: 0, history: [v.value] })),
    moods: Object.fromEntries(scenario.stakeholders.map((s) => [s.id, s.mood])),
    prevMoods: Object.fromEntries(scenario.stakeholders.map((s) => [s.id, s.mood])),
    threads: scenario.threads.map((t) => ({ ...t, status: 'open', since: 0 })),
    log: [],
    over: false,
  };
}

/** What a decision may look at. */
export function worldOf(scenario, run) {
  const scale = scaleOf(scenario);
  return { v: vitalsOf(run), moods: run.moods, scale, run: { scenario, scale, log: run.log, vitals: run.vitals } };
}

export const moduleOf = (scenario, run) => {
  const d = scenario.beats[run.beatId].decision;
  return typeof d.module === 'function' ? d.module(worldOf(scenario, run).run) : d.module;
};

/** Which vital can be guessed as the one that gets worse most: all but what the table already promises. */
export function guessable(scenario, run, output) {
  const beat = scenario.beats[run.beatId];
  if (!output || beat.decision.live || beat.decision.kind === 'reckon') return null;
  const shown = new Set(beat.decision.shows(output, worldOf(scenario, run)).map((x) => x.vital));
  return scenario.vitals.filter((v) => !shown.has(v.id)).map((v) => ({ id: v.id, label: v.label, short: v.short ?? v.label }));
}

/** One decision: the world after it, and everything the outcome screen needs. */
export function decide(scenario, run, output, { guess = null, timedOut = false, latency = 0 } = {}) {
  const beat = scenario.beats[run.beatId];
  const scale = scaleOf(scenario);
  const world = worldOf(scenario, run);
  const res = beat.decision.resolve(output, world);

  // threads that stay open keep costing until something closes them
  const closing = new Set(res.close ?? []);
  const rows = [...res.rows];
  for (const t of run.threads) if (t.status === 'open' && t.drain && !closing.has(t.id)) rows.push(...rowsOf(t.drain, t.title, 'thread'));
  const tick = beat.tick === undefined ? scenario.tick : beat.tick;
  rows.push(...rowsOf(tick, 'Waktu berjalan', 'time'));

  const sum = {};
  for (const r of rows) sum[r.vital] = (sum[r.vital] ?? 0) + r.delta;
  const vitals = run.vitals.map((v) => {
    const spec = scenario.vitals.find((x) => x.id === v.id);
    const value = clamp(v.value + (sum[v.id] ?? 0), spec.min, spec.max);
    return { ...v, prev: v.value, value, delta: value - v.value, history: [...v.history, value].slice(-24) };
  });

  const moods = { ...run.moods };
  for (const f of res.feel ?? []) if (f.id in moods) moods[f.id] = clamp(moods[f.id] + f.delta, -1, 1);

  const threads = run.threads.map((t) => (closing.has(t.id) && t.status === 'open' ? { ...t, status: 'resolved', closedBy: res.choice } : t));
  for (const t of res.open ?? []) if (!threads.some((x) => x.id === t.id)) threads.unshift({ ...t, status: 'open', since: run.step, by: res.choice });

  // what this decision itself did to each vital, furthest first
  const own = scenario.vitals
    .map((v) => {
      const mine = rows.filter((r) => r.vital === v.id && r.kind === 'choice');
      const all = rows.filter((r) => r.vital === v.id);
      const d = mine.reduce((n, r) => n + r.delta, 0);
      return { id: v.id, own: d, w: (d * scale[v.id].good) / scale[v.id].span, rows: all.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)) };
    })
    .filter((x) => x.rows.length);
  const losses = own.filter((x) => x.w < -0.003).sort((a, b) => a.w - b.w);
  const price = losses[0] ?? null;
  const why = price?.rows.filter((r) => r.kind === 'choice' && r.delta * scale[price.id].good < 0)[0];
  const ties = price ? losses.filter((x) => x.w <= price.w * 0.88).map((x) => x.id) : [];
  const judged = guess && price ? { said: guess, actual: price.id, hit: ties.includes(guess) } : null;

  const before = Object.fromEntries(scenario.vitals.map((s) => [s.id, { ...s, value: run.vitals.find((v) => v.id === s.id).value }]));
  const after = Object.fromEntries(scenario.vitals.map((s) => [s.id, { ...s, value: vitals.find((v) => v.id === s.id).value }]));
  const crossed = scenario.vitals.filter((s) => !inDanger(before[s.id]) && inDanger(after[s.id])).map((s) => s.id);
  const recovered = scenario.vitals.filter((s) => inDanger(before[s.id]) && !inDanger(after[s.id])).map((s) => s.id);

  const net = own.reduce((n, x) => n + x.w, 0);
  const outcome = {
    headline: res.headline,
    note: res.note ?? null,
    choice: res.choice,
    rows,
    changes: own,
    price: price?.id ?? null,
    priceText: why ? `${scenario.vitals.find((v) => v.id === price.id).label}: ${why.why}.` : null,
    priceWhy: why ? `${why.why.replace(/^./, (c) => c.toLowerCase())}.` : null,
    guess: judged,
    items: res.items ?? null,
    feel: mergeFeel(res.feel),
    opened: (res.open ?? []).map((t) => t.id),
    closed: [...closing].filter((id) => run.threads.some((t) => t.id === id && t.status === 'open')),
    crossed,
    recovered,
    timedOut,
    tone: net >= 0 ? 'good' : 'bad',
  };

  const failed = scenario.failure(Object.fromEntries(vitals.map((v) => [v.id, v.value])));
  const next = failed ? null : (res.next ?? null);
  const { log, ...snapshot } = run;
  const entry = { step: run.step, beatId: run.beatId, clock: beat.clock, headline: beat.headline, kind: beat.decision.kind, choice: res.choice, choiceId: res.choiceId, output: beat.decision.kind === 'reckon' ? { assume: res.mask } : output, guess, timedOut, latency, outcome, before: snapshot };

  return {
    run: { ...run, step: run.step + 1, beatId: next, vitals, prevMoods: run.moods, moods, threads, log: [...log, entry], over: !next },
    outcome: { ...outcome, next },
  };
}

/** One line per person: their strongest feeling about this decision. */
function mergeFeel(list = []) {
  const by = {};
  for (const f of list) {
    const cur = (by[f.id] ??= { id: f.id, delta: 0, why: f.why, top: 0 });
    cur.delta += f.delta;
    if (Math.abs(f.delta) > cur.top) Object.assign(cur, { why: f.why, top: Math.abs(f.delta) });
  }
  return Object.values(by).filter((f) => Math.abs(f.delta) > 0.02).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}

/* ── goals ─────────────────────────────────────────────────────────────── */

export function goalsOf(scenario, vitals) {
  return scenario.goals.map((g) => {
    const spec = scenario.vitals.find((v) => v.id === g.vital);
    const value = vitals.find((v) => v.id === g.vital).value;
    const target = g.atLeast ?? g.atMost;
    const gap = g.atLeast != null ? value - g.atLeast : g.atMost - value;
    return { vital: g.vital, label: spec.label, unit: spec.unit, decimals: spec.decimals, target, least: g.atLeast != null, value, gap, met: gap >= -1e-9, span: spec.max - spec.min };
  });
}

const scoreOf = (scenario, run) =>
  goalsOf(scenario, run.vitals).reduce((n, g) => n + (g.met ? 1 : Math.max(0, 0.5 + g.gap / g.span)), 0) - (scenario.failure(vitalsOf(run)) ? 4 : 0);

/* ── replaying with one thing changed ──────────────────────────────────── */

/** The run again, with decision `k` (index in the log) answered by `output`. */
export function replay(scenario, run, k, output) {
  let r = { ...run.log[k].before, log: run.log.slice(0, k) };
  r = decide(scenario, r, output).run;
  while (!r.over) {
    const same = run.log.find((e) => e.beatId === r.beatId);
    r = decide(scenario, r, same ? same.output : null).run;
  }
  return r;
}

/**
 * The decision that carried this run: the single change that would have moved
 * the ending most. When nothing could have been better, the one you must not
 * have changed.
 */
export function turningPoint(scenario, run) {
  const base = scoreOf(scenario, run);
  let best = null;
  let worst = null;
  for (const [k, e] of run.log.entries()) {
    const d = scenario.beats[e.beatId].decision;
    if (!d.neighbours || e.kind === 'live') continue;
    for (const n of d.neighbours(e.output)) {
      const alt = replay(scenario, run, k, n.output);
      const gain = scoreOf(scenario, alt) - base;
      const cand = { index: k, step: e.step, clock: e.clock, chose: e.choice, instead: n.label, gain, vitals: alt.vitals, goals: goalsOf(scenario, alt.vitals), failed: scenario.failure(vitalsOf(alt)) };
      if (!best || gain > best.gain + 1e-9) best = cand;
      if (!worst || gain < worst.gain - 1e-9) worst = cand;
    }
  }
  if (best && best.gain > 0.05) return { ...best, kind: 'better' };
  if (worst && worst.gain < -0.05) return { ...worst, kind: 'held' };
  return null;
}

/* ── the ending ────────────────────────────────────────────────────────── */

export function verdict(scenario, run) {
  const goals = goalsOf(scenario, run.vitals);
  const failed = scenario.failure(vitalsOf(run));
  const met = goals.filter((g) => g.met);
  const missed = goals.filter((g) => !g.met);
  const type = failed ? 'FAILURE_COLLAPSE' : missed.length ? 'TRADEOFF_RESOLUTION' : 'SUCCESS_RESOLUTION';
  const text = failed ? scenario.endings.failed(vitalsOf(run)) : missed.length ? scenario.endings.partial({ met, missed, run }) : scenario.endings.met;
  const guessed = run.log.filter((e) => e.outcome.guess);
  const misses = {};
  for (const e of guessed) if (!e.outcome.guess.hit) misses[e.outcome.guess.actual] = (misses[e.outcome.guess.actual] ?? 0) + 1;
  const blind = Object.entries(misses).sort((a, b) => b[1] - a[1])[0];
  return {
    type,
    title: text.title,
    reason: text.reason,
    goals,
    turning: turningPoint(scenario, run),
    guesses: { total: guessed.length, hit: guessed.filter((e) => e.outcome.guess.hit).length, blind: blind ? { vital: blind[0], times: blind[1] } : null },
    lesson: lessonOf(scenario, run),
    resolved: run.threads.filter((t) => t.status === 'resolved'),
    unresolved: run.threads.filter((t) => t.status !== 'resolved'),
  };
}

/** The principle this run shows best, with this run's own evidence. */
function lessonOf(scenario, run) {
  const ctx = {
    run,
    v: vitalsOf(run),
    entry: (beatId) => run.log.find((e) => e.beatId === beatId),
    rows: run.log.flatMap((e) => e.outcome.rows.map((r) => ({ ...r, step: e.step, clock: e.clock }))),
  };
  for (const l of scenario.lessons) {
    const evidence = l.evidence(ctx);
    if (evidence) return { text: l.text, evidence, use: l.use };
  }
  return null;
}

/* ── time to decide ────────────────────────────────────────────────────── */

const wordsIn = (x) => String(x ?? '').split(/\s+/).filter(Boolean).length;

/** Enough to read what is on the decision screen at an easy pace (180 words a minute), then to think. */
export function secondsFor(beat, module) {
  const p = module?.payload ?? {};
  let n = wordsIn(beat.question);
  for (const o of p.options ?? []) n += wordsIn(o.label) + wordsIn(o.description) + wordsIn(o.meta);
  for (const i of p.items ?? []) n += wordsIn(i.label) + wordsIn(i.meta) + wordsIn(i.description);
  for (const z of p.zones ?? []) n += wordsIn(z.label) + wordsIn(z.hint);
  return Math.round((n / 3 + 30) / 5) * 5;
}
