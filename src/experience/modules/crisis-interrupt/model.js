// PLATFORM · Crisis Interrupt (Sirene) — pure model.
//
// Normalises a content pack (or an arena payload / a kit crisis entry) into
// one shape and computes everything the scene previews before the commit:
// cost against what is left, immediate effect, deferred effect, the urgency
// level that the clock has reached and what hesitation has already cost.
// No rendering here.

export const LEVELS = [
  { id: 'low', label: 'Rendah' },
  { id: 'medium', label: 'Sedang' },
  { id: 'high', label: 'Tinggi' },
  { id: 'critical', label: 'Kritis' },
];
export const levelIndex = (id) => Math.max(0, LEVELS.findIndex((l) => l.id === id));
export const levelLabel = (id) => LEVELS[levelIndex(id)].label;

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const payloadOf = (raw) => raw?.payload?.data ?? raw?.payload ?? raw ?? {};

function numMap(src) {
  const out = {};
  if (src && typeof src === 'object') for (const [k, v] of Object.entries(src)) if (Number.isFinite(Number(v)) && Number(v) !== 0) out[k] = Number(v);
  return out;
}

export function normalize(raw, vitalsProp) {
  const p = payloadOf(raw);
  const u = p.urgency ?? {};
  const seconds = Math.max(4, num(u.seconds ?? p.seconds, 20));
  const level = LEVELS.some((l) => l.id === u.level) ? u.level : 'high';
  const escalations = (u.escalations ?? [])
    .map((e) => ({ after: clamp(num(e.after, seconds / 2), 0.5, seconds - 0.5), level: LEVELS.some((l) => l.id === e.level) ? e.level : level, cue: e.cue ?? '', bleed: numMap(e.bleed) }))
    .sort((a, b) => a.after - b.after);

  const vitals = (vitalsProp ?? p.vitals ?? []).map((v) => ({
    id: String(v.id),
    label: v.label ?? v.id,
    unit: v.unit ?? '',
    value: num(v.value),
    min: num(v.min, 0),
    max: num(v.max, 100),
    invert: !!v.invert,
    danger: v.danger ?? null,
    decimals: num(v.decimals, 0),
  }));
  const resources = (p.resources ?? []).map((r) => ({ id: String(r.id), label: r.label ?? r.id, have: Math.max(0, Math.round(num(r.have))), glyph: r.glyph ?? 'dot' }));
  const resOf = (id) => resources.find((r) => r.id === id);

  const stations = p.mission?.stations?.length ? p.mission.stations : ['1', '2', '3', '4', '5'];
  const at = clamp(num(p.mission?.at, 0), 0, stations.length - 2);
  const ev = p.interrupt_event ?? {};
  const event = {
    id: String(ev.id ?? p.event_id ?? 'interrupt'),
    kicker: ev.kicker ?? p.kicker ?? 'Interupsi',
    tag: ev.tag ?? ev.title ?? 'Interupsi',
    title: ev.title ?? p.title ?? 'Sesuatu berubah',
    body: ev.body ?? p.body ?? '',
    at_station: clamp(num(ev.at_station, at + 1), at + 1, stations.length - 1),
    glyph: ev.glyph ?? 'siren',
  };

  // accept Confluence names (response_options) and the kit crisis shape (options)
  const list = p.response_options ?? p.options ?? [];
  const options = list.map((o, i) => {
    const id = String(o.id ?? `resp_${i + 1}`);
    const cost = numMap(p.response_cost?.[id] ?? o.cost);
    const short = Object.entries(cost)
      .map(([k, n]) => ({ r: resOf(k), n }))
      .filter(({ r, n }) => r && n > r.have);
    const reason = p.disabled_state?.[id] ?? o.disabled_state ?? (short.length ? short.map(({ r, n }) => `${r.label} tidak cukup (butuh ${n}, ada ${r.have})`).join(' · ') : null);
    const d = p.deferred_effect?.[id] ?? o.deferred_effect ?? null;
    const effect = numMap(p.immediate_effect?.[id] ?? o.immediate_effect ?? o.effects);
    const oc = p.outcome?.[id] ?? (o.after ? { text: o.after, tone: o.tone } : null);
    return {
      id,
      index: i,
      kicker: o.kicker ?? `Respons ${String.fromCharCode(65 + i)}`,
      label: o.label ?? id,
      description: o.description ?? '',
      hint: o.hint ?? null,
      risk: o.risk ?? null,
      glyph: o.glyph ?? null,
      cost,
      effect,
      deferred: d
        ? {
            id: String(d.id ?? `${id}-later`),
            label: d.label ?? 'Akibat tertunda',
            text: d.text ?? '',
            at_station: clamp(num(d.at_station, stations.length - 2), 0, stations.length - 1),
            effect: numMap(d.effect),
          }
        : null,
      outcome: { tone: oc?.tone ?? null, text: oc?.text ?? '' },
      disabled: typeof reason === 'string' ? reason : reason ? 'Belum bisa dipilih.' : null,
    };
  });
  for (const o of options) {
    o.outcome.tone ??= toneOfEffect(vitals, o.effect);
    if (o.deferred) o.deferred.tone = d0(p, o) ?? toneOfEffect(vitals, o.deferred.effect);
  }
  const def = options.find((o) => o.id === String(p.default_response_id ?? ''));
  return {
    kicker: p.kicker,
    title: p.title,
    prompt: p.prompt,
    level,
    seconds,
    escalations,
    injectAfter: clamp(num(p.inject_after, 2.6), 0, 10),
    defaultId: def && !def.disabled ? def.id : null,
    mission: { label: p.mission?.label ?? 'Misi berjalan', objective: p.mission?.objective ?? '', stations, at },
    vitals,
    resources,
    event,
    options,
  };
}
const d0 = (p, o) => p.deferred_effect?.[o.id]?.tone ?? null;

/** Is a delta on this vital good news? */
export const isGood = (v, d) => (v?.invert ? d < 0 : d > 0);

/** 'good' | 'warn' | 'bad' for a whole effect map, from the vitals' own sense. */
export function toneOfEffect(vitals, eff) {
  let s = 0;
  for (const [k, d] of Object.entries(eff ?? {})) {
    const v = vitals.find((x) => x.id === k);
    if (!v) continue;
    const span = Math.max(1, v.max - v.min);
    s += (isGood(v, d) ? 1 : -1) * (Math.abs(d) / span);
  }
  return s > 0.04 ? 'good' : s < -0.04 ? 'bad' : 'warn';
}

export const fmtDelta = (v, d) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(v?.decimals ?? 0)}`;
export const fmtVal = (v, x) => Number(x).toFixed(v?.decimals ?? 0);
export const clampV = (v, x) => clamp(x, v.min, v.max);

export function inDanger(v, x) {
  const d = v.danger;
  if (!d) return false;
  return (d.below != null && x < d.below) || (d.above != null && x > d.above);
}

/** Escalation state at `elapsed` seconds: current level, passed steps, summed bleed. */
export function pressureAt(m, elapsed) {
  const passed = m.escalations.filter((e) => elapsed >= e.after);
  const bleed = {};
  for (const e of passed) for (const [k, d] of Object.entries(e.bleed)) bleed[k] = (bleed[k] ?? 0) + d;
  return { level: passed.length ? passed.at(-1).level : m.level, passed, bleed, cue: passed.at(-1)?.cue ?? '' };
}

/** Vital values after hesitation (bleed) and, optionally, one response. */
export function valuesWith(m, bleed, opt) {
  const out = {};
  for (const v of m.vitals) out[v.id] = clampV(v, v.value + (bleed[v.id] ?? 0) + (opt?.effect?.[v.id] ?? 0));
  return out;
}

/** Resources left after one response. */
export function leftWith(m, opt) {
  const out = {};
  for (const r of m.resources) out[r.id] = Math.max(0, r.have - (opt?.cost?.[r.id] ?? 0));
  return out;
}

/** The Confluence action_data for one committed (or previewed) reaction. */
export function actionData(m, opt, ctx) {
  const pr = pressureAt(m, ctx.elapsed);
  return {
    event_id: m.event.id,
    selected_response_id: opt?.id ?? null,
    response_label: opt?.label ?? null,
    urgency_level: pr.level,
    immediate_effect: { ...(opt?.effect ?? {}) },
    response_cost: { ...(opt?.cost ?? {}) },
    deferred_effect: opt?.deferred ? { id: opt.deferred.id, label: opt.deferred.label, at_station: m.mission.stations[opt.deferred.at_station] ?? null, effect: { ...opt.deferred.effect } } : null,
    outcome_tone: opt?.outcome?.tone ?? null,
    timed_out: !!ctx.timedOut,
    response_time_ms: Math.round(ctx.elapsed * 1000),
    window_seconds: m.seconds,
    escalation_count: pr.passed.length,
    escalation_effect: pr.bleed,
    changed_before_commit: ctx.changes > 0,
    considered_response_ids: ctx.considered,
  };
}
