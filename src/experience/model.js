// Shared view-model helpers. Pure functions only.
// Both the demo simulation and the live adapter produce the same "world"
// shape, so every component in the stage is source-agnostic.

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const rand = (lo, hi) => lo + Math.random() * (hi - lo);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
export const uid = (prefix = 'x') =>
  `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

/** Health of one vital in 0..1 (1 = far from danger). */
export function vitalHealth(v) {
  // Distance to the danger edge, measured against a comfort band of 35% of
  // the range: beyond that band a vital is simply "fine".
  const band = (v.max - v.min || 1) * 0.35;
  if (v.danger?.below != null) return clamp((v.value - v.danger.below) / band);
  if (v.danger?.above != null) return clamp((v.danger.above - v.value) / band);
  return null;
}

export const inDanger = (v) =>
  (v.danger?.below != null && v.value <= v.danger.below) ||
  (v.danger?.above != null && v.value >= v.danger.above);

/** World pressure 0..1, from how close the vitals are to their edges. */
export function computePressure(vitals, direction) {
  const hs = vitals.map(vitalHealth).filter((h) => h != null);
  if (!hs.length) return 0.3;
  const worst = Math.min(...hs);
  const avg = hs.reduce((a, b) => a + b, 0) / hs.length;
  const bias =
    direction === 'ESCALATE' || direction === 'COMPLICATE'
      ? 0.08
      : direction === 'STABILIZE' || direction === 'RESOLVE'
        ? -0.05
        : 0;
  return clamp(1 - (worst * 0.62 + avg * 0.38) + bias);
}

export const pressureTier = (p) =>
  p < 0.35 ? 'LOW' : p < 0.55 ? 'MEDIUM' : p < 0.75 ? 'HIGH' : 'CRITICAL';

export const TIER_LABEL = {
  LOW: 'Tenang',
  MEDIUM: 'Waspada',
  HIGH: 'Tegang',
  CRITICAL: 'Kritis',
};

export const DIRECTION = {
  REVEAL: { label: 'Terungkap', verb: 'Sesuatu terungkap' },
  ESCALATE: { label: 'Eskalasi', verb: 'Tekanan naik' },
  COMPLICATE: { label: 'Komplikasi', verb: 'Masalah bercabang' },
  BRANCH: { label: 'Cabang', verb: 'Jalur berubah' },
  STABILIZE: { label: 'Stabil', verb: 'Ruang bernapas' },
  RESOLVE: { label: 'Resolusi', verb: 'Benang ditutup' },
  END: { label: 'Akhir', verb: 'Arena berakhir' },
};

export const ENDING = {
  SUCCESS_RESOLUTION: { label: 'Resolusi sukses', tone: 'good' },
  TRADEOFF_RESOLUTION: { label: 'Resolusi kompromi', tone: 'caution' },
  FAILURE_COLLAPSE: { label: 'Runtuh', tone: 'bad' },
  ASSESSMENT_COMPLETE: { label: 'Evidence cukup', tone: 'info' },
  TIME_LIMIT_END: { label: 'Waktu habis', tone: 'caution' },
  ABANDONED: { label: 'Ditinggalkan', tone: 'neutral' },
};

export function formatValue(v, value = v.value) {
  if (value == null || Number.isNaN(value)) return '—';
  const d = v.decimals ?? 0;
  return Number(value).toLocaleString('id-ID', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

export function formatDelta(v, delta) {
  const d = v.decimals ?? 0;
  const abs = Math.abs(delta).toLocaleString('id-ID', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
  return `${delta >= 0 ? '+' : '−'}${abs}`;
}

/** Is a delta good for the player? (respects inverted vitals) */
export const deltaTone = (v, delta) => {
  if (Math.abs(delta) < 1e-9) return 'neutral';
  const good = v.invert ? delta < 0 : delta > 0;
  return good ? 'good' : 'bad';
};

export const toneColor = {
  good: 'var(--xp-stable)',
  bad: 'var(--xp-signal)',
  caution: 'var(--xp-caution)',
  info: 'var(--xp-info)',
  neutral: 'var(--xp-ink-2)',
};

/** Normalize module type across canonical and legacy names. */
export const moduleType = (m) => m?.module_type ?? m?.type;
export const moduleId = (m) => m?.module_instance_id ?? m?.module_id ?? m?.id;
export const payloadOf = (m) => m?.payload?.data ?? m?.payload ?? {};

export const INPUT_TYPES = new Set([
  'selection',
  'swipe',
  'text_input',
  'adjustable_bar',
  'drag_and_drop',
  'flow_input',
]);
export const INSTRUMENT_TYPES = new Set(['data', 'flow_output', 'flow']);
export const NARRATIVE_TYPES = new Set(['text_output', 'text', 'implication']);
export const WHISPER_TYPES = new Set(['fast_implication']);
/** Real-time, spatial / system modules: rendered as a living canvas. */
export const OPS_TYPES = new Set(['tech_pipe_operation', 'spatial_interaction', 'system_circuit_console', 'spatial_route_command']);

/**
 * Split whatever modules the AI sends into stage roles. This is what makes
 * the layout dynamic: the stage never assumes a fixed screen template.
 */
export function composeScreen(modules = []) {
  const roles = { narrative: [], instruments: [], decisions: [], whispers: [], ops: [], unknown: [] };
  for (const m of modules) {
    if (m.skipped) continue;
    const t = moduleType(m);
    if (OPS_TYPES.has(t)) roles.ops.push(m);
    else if (INPUT_TYPES.has(t)) roles.decisions.push(m);
    else if (INSTRUMENT_TYPES.has(t)) roles.instruments.push(m);
    else if (NARRATIVE_TYPES.has(t)) roles.narrative.push(m);
    else if (WHISPER_TYPES.has(t)) roles.whispers.push(m);
    else roles.unknown.push(m);
  }
  return roles;
}

/** Turn effects {id: delta} into ghost ranges {id: [lo, hi]} with uncertainty. */
export function rangesFromEffects(effects = {}, spread = 0.3) {
  const out = {};
  for (const [k, v] of Object.entries(effects)) {
    if (!v) continue;
    const a = v * (1 - spread);
    const b = v * (1 + spread);
    out[k] = [Math.min(a, b), Math.max(a, b)];
  }
  return out;
}

export function sumEffects(...list) {
  const out = {};
  for (const e of list) {
    if (!e) continue;
    for (const [k, v] of Object.entries(e)) out[k] = (out[k] ?? 0) + v;
  }
  return out;
}
