// PLATFORM · Selection (Meja Kartu) — pure model.
//
// Normalises whatever arrives — a Lab content pack, an arena payload
// ({ prompt, selection_mode, options:[{ id, forecast, disabled_state }] }) or a
// whole module instance ({ module_type, payload }) — into one shape, and
// computes the consequence preview the table shows before anything is decided.
// No rendering here.

const MODES = new Set(['single', 'multi', 'ranked']);
const RANK_WEIGHTS = [1, 0.7, 0.45, 0.3, 0.2, 0.12];

export const payloadOf = (raw) => raw?.payload?.data ?? raw?.payload ?? raw ?? {};

const mid = (r) => (Array.isArray(r) ? (Number(r[0]) + Number(r[1])) / 2 : Number(r));

/** Effects of one option as { vital_id: number }. */
function effectsOf(p, o, id) {
  const src = p.effects?.[id] ?? o.effects ?? null;
  if (src && typeof src === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(src)) if (Number.isFinite(mid(v))) out[k] = mid(v);
    return out;
  }
  // arena payloads carry a forecast as ranges
  if (o.forecast && typeof o.forecast === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(o.forecast)) if (Number.isFinite(mid(v))) out[k] = mid(v);
    return out;
  }
  return {};
}

function reasonOf(d) {
  if (!d) return null;
  if (d === true) return 'Belum bisa dipilih.';
  if (typeof d === 'string') return d;
  return d.reason ?? d.label ?? 'Belum bisa dipilih.';
}

export function normalize(raw, vitalsProp) {
  const p = payloadOf(raw);
  const mode = MODES.has(p.selection_mode) ? p.selection_mode : MODES.has(p.variant) ? p.variant : 'single';
  const options = (p.options ?? []).map((o, i) => {
    const id = String(o.action_id ?? o.id ?? `opsi_${i + 1}`);
    return {
      id,
      index: i,
      kicker: o.kicker ?? `Opsi ${String.fromCharCode(65 + i)}`,
      label: o.label ?? o.title ?? id,
      description: o.description ?? o.body ?? '',
      hint: o.hint ?? null,
      tags: Array.isArray(o.tags) ? o.tags : [],
      glyph: o.glyph ?? null,
      effects: effectsOf(p, o, id),
      disabled: reasonOf(p.disabled_state?.[id] ?? o.disabled_state ?? (o.disabled ? true : null)),
    };
  });
  const required = p.required !== false;
  const c = p.constraints ?? {};
  const live = options.filter((o) => !o.disabled).length;
  const maxDefault = mode === 'single' ? 1 : Math.max(1, live);
  const max = Math.max(1, Math.min(mode === 'single' ? 1 : c.max ?? maxDefault, Math.max(1, live)));
  const min = Math.min(max, Math.max(required ? 1 : 0, c.min ?? (required ? 1 : 0)));
  const rankWeights = Array.isArray(c.rank_weights) && c.rank_weights.length ? c.rank_weights : RANK_WEIGHTS;

  // vitals: the arena passes its own; a Lab pack carries them; otherwise derive bare meters
  let vitals = Array.isArray(vitalsProp) && vitalsProp.length ? vitalsProp : Array.isArray(p.vitals) ? p.vitals : [];
  if (!vitals.length) {
    const keys = [...new Set(options.flatMap((o) => Object.keys(o.effects)))];
    vitals = keys.map((k) => {
      const span = Math.max(1, ...options.map((o) => Math.abs(o.effects[k] ?? 0))) * 2.5;
      return { id: k, label: k, value: 0, min: -span, max: span };
    });
  }
  vitals = vitals.map((v) => ({ ...v, min: v.min ?? 0, max: v.max ?? 100, value: v.value ?? 0 }));

  return {
    prompt: p.prompt ?? null,
    title: p.title ?? null,
    mode,
    required,
    min,
    max,
    rankWeights,
    options,
    vitals,
  };
}

/** Weight of the option in slot i (only ranked mode discounts later slots). */
export const slotWeight = (m, i) => (m.mode === 'ranked' ? m.rankWeights[Math.min(i, m.rankWeights.length - 1)] ?? 0.1 : 1);

/** Summed effects of an ordered id list. */
export function effectsFor(m, ids) {
  const out = {};
  ids.forEach((id, i) => {
    const o = m.options.find((x) => x.id === id);
    if (!o) return;
    const w = slotWeight(m, i);
    for (const [k, v] of Object.entries(o.effects)) out[k] = (out[k] ?? 0) + v * w;
  });
  return out;
}

/** What the set would become if `id` were played now (for the ghost). */
export function withOption(m, ids, id) {
  if (!id) return ids;
  if (ids.includes(id)) return ids;
  if (m.mode === 'single') return [id];
  if (ids.length >= m.max) return [...ids.slice(0, m.max - 1), id];
  return [...ids, id];
}

export const clampV = (v, x) => Math.max(v.min, Math.min(v.max, x));
export const isGood = (v, d) => (v.invert ? d < 0 : d > 0);

export function fmt(v, x) {
  const d = v.decimals ?? (Math.abs(v.max - v.min) <= 20 ? 1 : 0);
  return Number(x).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
}
export function fmtDelta(v, d) {
  if (!d) return '±0';
  return `${d > 0 ? '+' : '−'}${fmt(v, Math.abs(d))}`;
}

/** Danger band of a vital in 0..1 of its range, or null. */
export function dangerBand(v) {
  const span = v.max - v.min || 1;
  if (v.danger?.below != null) return [0, (v.danger.below - v.min) / span];
  if (v.danger?.above != null) return [(v.danger.above - v.min) / span, 1];
  return null;
}
export const inDanger = (v, x) => (v.danger?.below != null && x <= v.danger.below) || (v.danger?.above != null && x >= v.danger.above);

/** The Confluence action_data. */
export const actionData = (m, ids, changes, confirmed) => ({
  selected_option_ids: ids,
  selection_mode: m.mode,
  changed_before_confirm: changes > 0,
  confirmed,
});

export const ready = (m, ids) => ids.length >= m.min && ids.length <= m.max && (ids.length > 0 || !m.required);
