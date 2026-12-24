// PLATFORM · Alternate Timeline — model.
// Normalises a content pack into two (or more) worlds on one time axis,
// interpolates their metrics at any scrub position and builds the output.
// Content only fills data; every number the surface draws comes from here.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, d = 0) => {
  const k = 10 ** d;
  return Math.round(v * k) / k;
};

const CERTAINTY = {
  deterministic: { level: 0.95, label: 'Pasti', pips: 3 },
  likely: { level: 0.7, label: 'Mungkin', pips: 2 },
  speculative: { level: 0.4, label: 'Spekulatif', pips: 1 },
};

/** certainty_level: 'deterministic' | 'likely' | 'speculative' | 0..1 */
export function certaintyOf(c) {
  if (typeof c === 'number' && Number.isFinite(c)) {
    const level = clamp(c, 0, 1);
    const key = level >= 0.85 ? 'deterministic' : level >= 0.55 ? 'likely' : 'speculative';
    return { key, ...CERTAINTY[key], level };
  }
  const key = CERTAINTY[c] ? c : 'likely';
  return { key, ...CERTAINTY[key] };
}

export function normalize(pack) {
  const p = pack ?? {};
  const metrics = (p.delta_metrics ?? []).map((m) => ({
    id: m.id,
    label: m.label ?? m.id,
    unit: m.unit ?? '',
    min: m.min ?? 0,
    max: m.max ?? 100,
    invert: !!m.invert,
    decimals: m.decimals ?? 0,
  }));
  const timeline = (p.timeline ?? []).map((t, i) => ({ id: t.id ?? `t${i + 1}`, label: t.label ?? `T+${i + 1}` }));
  const N = Math.max(1, timeline.length);
  const ticks = [{ id: 'fork', label: p.fork_label ?? 'Keputusan' }, ...timeline];
  const baseline = {};
  metrics.forEach((m) => (baseline[m.id] = p.baseline?.[m.id] ?? (m.min + m.max) / 2));

  const tickIndex = (at) => {
    if (typeof at === 'number') return clamp(Math.round(at), 1, N);
    const k = timeline.findIndex((t) => t.id === at);
    return k >= 0 ? k + 1 : N;
  };

  // a path = one frame per tick (tick 0 = the shared fork), values carry forward
  const path = (choice) => {
    const segs = Array.from({ length: N }, (_, i) => choice?.segments?.[i] ?? {});
    const frames = [baseline];
    let prev = baseline;
    segs.forEach((s) => {
      const f = { ...prev, ...(s.metrics ?? {}) };
      frames.push(f);
      prev = f;
    });
    return {
      segments: segs.map((s) => ({ title: s.title ?? '', text: s.text ?? '', divergence: s.divergence ?? null })),
      frames,
    };
  };

  const committed = {
    id: p.committed_choice?.id ?? 'committed',
    kicker: p.committed_choice?.kicker ?? '',
    label: p.committed_choice?.label ?? 'Pilihanmu',
    summary: p.committed_choice?.summary ?? '',
    ...path(p.committed_choice),
  };

  const alternates = (p.alternate_choices ?? []).map((a, i) => {
    const w = path(a);
    let n = 0;
    return {
      id: a.id ?? `alt_${i + 1}`,
      kicker: a.kicker ?? '',
      label: a.label ?? `Cabang ${i + 1}`,
      summary: a.summary ?? '',
      certainty: certaintyOf(a.certainty_level),
      ...w,
      // divergence moments: content marks them with an explanation point
      splits: w.segments.map((s, k) => (s.divergence ? { at: k + 1, n: ++n, text: s.divergence } : null)).filter(Boolean),
      lessons: (a.lesson_markers ?? [])
        .map((l, j) => ({ id: l.id ?? `${a.id}-l${j + 1}`, text: l.text ?? '', at: tickIndex(l.at) }))
        .sort((x, y) => x.at - y.at),
    };
  });

  return {
    kicker: p.kicker,
    title: p.title,
    prompt: p.prompt,
    reveal: p.reveal_mode === 'forecast' ? 'forecast' : 'replay',
    requireFull: p.require_full_replay !== false,
    allowCustom: p.allow_custom_takeaway !== false,
    metrics,
    ticks,
    N,
    committed,
    alternates,
  };
}

/** Metric value of one world at a fractional tick. */
export function valueAt(frames, id, t) {
  const i = clamp(Math.floor(t), 0, frames.length - 1);
  const j = Math.min(i + 1, frames.length - 1);
  const u = clamp(t - i, 0, 1);
  const a = frames[i]?.[id] ?? 0;
  const b = frames[j]?.[id] ?? a;
  return a + (b - a) * u;
}

/** How far apart the two worlds are at tick t (0 = identical, 1 = opposite ends of every scale). */
export function spreadAt(m, alt, t) {
  if (!alt || !m.metrics.length) return 0;
  const s = m.metrics.reduce((acc, k) => acc + Math.abs(valueAt(alt.frames, k.id, t) - valueAt(m.committed.frames, k.id, t)) / Math.max(1e-9, k.max - k.min), 0);
  return s / m.metrics.length;
}

/** Uncertainty half-width of the alternate world, in metric units: fog grows with time and with low certainty. */
export function bandAt(m, alt, metric, t) {
  if (!alt) return 0;
  return (1 - alt.certainty.level) * (metric.max - metric.min) * 0.2 * clamp(t / m.N, 0, 1);
}

export const isGood = (metric, d) => (metric.invert ? d < 0 : d > 0);
export const fmt = (metric, v) => (metric.decimals ? v.toFixed(metric.decimals) : String(Math.round(v)));
export function fmtDelta(metric, d) {
  const r = round(d, metric.decimals);
  if (Math.abs(r) < 1e-9) return '±0';
  return `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(metric.decimals)}`;
}

/** delta_metric list: alternate − committed at tick t. */
export function deltasAt(m, alt, t) {
  return m.metrics.map((k) => ({ metric: k.id, value: round(valueAt(alt.frames, k.id, t) - valueAt(m.committed.frames, k.id, t), k.decimals) }));
}

/** Output action_data (Confluence field names first, platform extras after). */
export function actionData(m, { alt, reached, takeaway, lessonId, viewed }) {
  const at = clamp(Math.round(reached), 0, m.N);
  return {
    committed_choice_id: m.committed.id,
    viewed_alternate_id: alt.id,
    observed_deltas: deltasAt(m, alt, at),
    user_takeaway: takeaway,
    takeaway_source: lessonId ? 'lesson_marker' : 'custom',
    lesson_marker_id: lessonId ?? null,
    certainty_level: alt.certainty.key,
    replayed_to: m.ticks[at]?.id,
    divergence_points_seen: alt.splits.filter((s) => s.at <= at + 1e-6).length,
    alternates_viewed: viewed,
  };
}
