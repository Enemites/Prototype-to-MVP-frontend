// PLATFORM · Constraint Switchboard — pure model (no React, no domain).
//
// A pack gives metrics (with an unconstrained base value), constraints, the
// options that make up the feasible space, and rules: toggle_state, effects
// (tradeoff when a constraint is ON), conflicts (sets that cannot all hold)
// and feasibility (which constraints darken or are needed by an option).
// evaluate() turns one switch configuration into everything the panel shows.

const STATES = ['enabled', 'disabled', 'locked', 'forced', 'unavailable'];
const FIXED = new Set(['locked', 'forced', 'unavailable']);

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const roundTo = (x, d) => {
  const k = 10 ** d;
  return Math.round(x * k) / k;
};

export function normalize(pack = {}) {
  const metrics = (pack.metrics ?? []).map((v) => ({
    unit: '',
    base: 50,
    min: 0,
    max: 100,
    good: 'up',
    decimals: 0,
    danger: null,
    ...v,
    short: v.label, // an abbreviation saves four letters and costs a guess
  }));
  const metricIds = new Set(metrics.map((v) => v.id));
  const ts = pack.toggle_state ?? {};
  const constraints = (pack.constraints ?? []).map((c, i) => {
    const t = ts[c.id] ?? {};
    let state = t.state ?? c.state ?? 'disabled';
    if (!STATES.includes(state)) state = 'disabled';
    return { kicker: `Batas ${i + 1}`, ...c, state, reason: t.reason ?? c.reason ?? null, fixed: FIXED.has(state), index: i };
  });
  const has = new Set(constraints.map((c) => c.id));
  const keep = (list) => (list ?? []).filter((x) => has.has(x));
  const effects = {};
  for (const c of constraints) {
    effects[c.id] = Object.fromEntries(Object.entries(pack.effects?.[c.id] ?? {}).filter(([k, d]) => metricIds.has(k) && Number.isFinite(d)));
  }
  const conflicts = (pack.conflicts ?? [])
    .map((k, i) => ({ id: k.id ?? `conflict_${i + 1}`, constraints: keep(k.constraints), reason: k.reason ?? '' }))
    .filter((k) => k.constraints.length >= 2);
  const feas = pack.feasibility ?? {};
  const options = (pack.options ?? []).map((o) => ({
    ...o,
    blocked_by: keep(feas[o.id]?.blocked_by ?? o.blocked_by),
    needs: keep(feas[o.id]?.needs ?? o.needs),
  }));
  const objective = pack.objective
    ? { label: pack.objective.label ?? 'Target misi', description: pack.objective.description ?? null, targets: (pack.objective.targets ?? []).filter((t) => metricIds.has(t.metric)) }
    : null;
  return {
    title: pack.title,
    prompt: pack.prompt,
    metrics,
    constraints,
    effects,
    conflicts,
    options,
    objective,
    policy: pack.conflict_policy === 'record' ? 'record' : 'block',
    maxOn: Number.isFinite(pack.max_enabled) ? pack.max_enabled : null,
    emptyReason: pack.empty_space_reason ?? 'Kombinasi batasan ini mematikan semua opsi. Tidak ada rencana yang tersisa.',
  };
}

export const byId = (m, id) => m.constraints.find((c) => c.id === id) ?? null;
export const ordered = (m, ids) => m.constraints.filter((c) => ids.includes(c.id)).map((c) => c.id);
export const initialOn = (m) => m.constraints.filter((c) => c.state === 'enabled' || c.state === 'forced').map((c) => c.id);
export const toggled = (m, on, id) => (on.includes(id) ? on.filter((x) => x !== id) : ordered(m, [...on, id]));
export const names = (m, ids) => ids.map((id) => byId(m, id)?.label ?? id);

export function evaluate(m, on) {
  const set = new Set(on);
  const delta = Object.fromEntries(m.metrics.map((v) => [v.id, 0]));
  for (const id of on) for (const [k, d] of Object.entries(m.effects[id] ?? {})) delta[k] += d;
  const values = {};
  for (const v of m.metrics) {
    delta[v.id] = roundTo(delta[v.id], v.decimals);
    values[v.id] = clamp(roundTo(v.base + delta[v.id], v.decimals), v.min, v.max);
  }
  const lit = [];
  const dark = {};
  for (const o of m.options) {
    const by = o.blocked_by.filter((x) => set.has(x));
    const missing = o.needs.filter((x) => !set.has(x));
    if (!by.length && !missing.length) lit.push(o.id);
    else dark[o.id] = { by, missing };
  }
  const conflicts = m.conflicts.filter((k) => k.constraints.every((x) => set.has(x))).map((k) => ({ ...k, kind: 'declared' }));
  const empty = m.options.length > 0 && lit.length === 0;
  if (empty) {
    const culprits = ordered(m, [...new Set(Object.values(dark).flatMap((d) => d.by))]);
    conflicts.push({ id: 'empty_feasible_space', constraints: culprits, reason: m.emptyReason, kind: 'empty_space' });
  }
  const targets = (m.objective?.targets ?? []).map((t) => {
    const value = values[t.metric];
    return { ...t, value, met: (t.min == null || value >= t.min) && (t.max == null || value <= t.max) };
  });
  return {
    on,
    delta,
    values,
    lit,
    dark,
    conflicts,
    declared: conflicts.filter((k) => k.kind === 'declared'),
    empty,
    targets,
    objectiveMet: targets.length ? targets.every((t) => t.met) : null,
  };
}

/** May the configuration be committed? Empty feasible space always trips; declared conflicts trip under 'block'. */
export const canCommit = (m, ev) => !ev.empty && (m.policy === 'record' || ev.declared.length === 0);

export function actionData(m, ev, flips) {
  return {
    enabled_constraints: ev.on,
    disabled_constraints: m.constraints.filter((c) => c.state !== 'unavailable' && !ev.on.includes(c.id)).map((c) => c.id),
    conflicts: ev.conflicts.map(({ id, constraints, reason, kind }) => ({ id, constraints, reason, kind })),
    tradeoff_delta: ev.delta,
    objective_met: ev.objectiveMet,
    feasible_options: ev.lit,
    fixed_constraints: m.constraints.filter((c) => c.fixed).map((c) => ({ id: c.id, state: c.state })),
    toggle_count: flips,
  };
}

/* ── formatting ─────────────────────────────────────────────────────── */
export const fmt = (v, x) => Number(x).toLocaleString('id-ID', { minimumFractionDigits: v.decimals, maximumFractionDigits: v.decimals });
export const fmtDelta = (v, d) => (Math.abs(d) < 1e-9 ? '±0' : `${d > 0 ? '+' : '−'}${fmt(v, Math.abs(d))}`);
export const isGood = (v, d) => (v.good === 'down' ? d < 0 : d > 0);
export const inDanger = (v, x) => !!v.danger && ((v.danger.below != null && x < v.danger.below) || (v.danger.above != null && x > v.danger.above));
export const pct = (v, x) => (v.max === v.min ? 50 : ((clamp(x, v.min, v.max) - v.min) / (v.max - v.min)) * 100);
export function targetText(v, t) {
  if (t.min != null && t.max != null) return `${v.short} ${fmt(v, t.min)}–${fmt(v, t.max)}`;
  if (t.min != null) return `${v.short} ≥ ${fmt(v, t.min)}`;
  return `${v.short} ≤ ${fmt(v, t.max)}`;
}
export const STATE_WORD = { forced: 'Wajib', locked: 'Terkunci', unavailable: 'Tidak tersedia', enabled: 'Aktif', disabled: 'Mati' };
