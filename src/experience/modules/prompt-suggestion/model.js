// PLATFORM · Prompt Suggestion Popup, pure data logic (no React).
// normalize() accepts a Lab pack or an arena payload ({ payload: { data } } or flat);
// outputOf() builds the output object.

export const EVIDENCE = {
  ok: { label: 'sudah dicek', fog: 0 },
  partial: { label: 'baru sebagian dicek', fog: 0.45 },
  missing: { label: 'belum dicek', fog: 1 },
};

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalize(raw = {}) {
  const p = raw?.payload?.data ?? raw?.payload ?? raw ?? {};
  const h = p.host ?? {};
  const metrics = (h.metrics ?? [{ id: 'risk', label: 'Risiko', unit: '%', better: 'low' }]).slice(0, 2).map((m, i) => ({
    id: m.id ?? `m${i}`,
    label: m.label ?? `Ukuran ${i + 1}`,
    unit: m.unit ?? '',
    better: m.better === 'high' ? 'high' : 'low',
  }));
  const options = (h.options ?? []).slice(0, 4).map((o, i) => ({
    id: o.id ?? `opt-${i + 1}`,
    label: o.label ?? `Opsi ${String.fromCharCode(65 + i)}`,
    sub: o.sub ?? '',
    values: o.values ?? {},
    evidence: EVIDENCE[o.evidence] ? o.evidence : 'ok',
  }));
  // a suggestion belongs to one option; without `for`, to the least checked one
  const target = p.target?.id ?? options.find((o) => o.evidence === 'missing')?.id ?? options[0]?.id;
  const suggestions = [].concat(p.suggestions ?? p.suggestion ?? []).map((s, i) => {
    const o = typeof s === 'string' ? { suggestion: s } : s;
    return {
      id: o.id ?? `s${i + 1}`,
      for: o.for ?? target,
      suggestion: o.suggestion ?? o.label ?? `Saran ${i + 1}`,
      converted_action: o.converted_action ?? o.id ?? 'custom_action',
      effect: o.effect ?? {},
    };
  });
  const doubts = Object.fromEntries(suggestions.map((s) => [s.for, p.doubts?.[s.for] ?? 'Ini belum ada yang mengecek. Mau dipastikan dulu?']));
  return {
    title: p.title ?? '',
    prompt: p.prompt ?? '',
    origin: { label: h.origin?.label ?? 'Sekarang', sub: h.origin?.sub ?? '' },
    destination: { label: h.destination?.label ?? 'Tujuan', sub: h.destination?.sub ?? '' },
    metrics,
    options,
    commitLabel: h.commit_label ?? '',
    trigger_context: p.trigger_context ?? 'missing_evidence',
    suggestions: suggestions.filter((s, i, all) => all.filter((x) => x.for === s.for).indexOf(s) < 2),
    doubts,
  };
}

/** Values of one option once an accepted suggestion's effect is applied. */
export function applyEffect(option, effect) {
  if (!option) return option;
  if (!effect?.values && !effect?.evidence) return option;
  const values = { ...option.values };
  Object.entries(effect.values ?? {}).forEach(([k, d]) => {
    values[k] = Math.max(0, Math.round((num(values[k]) + num(d)) * 10) / 10);
  });
  return { ...option, values, evidence: effect.evidence && EVIDENCE[effect.evidence] ? effect.evidence : option.evidence };
}

/** Is the delta an improvement for this metric? */
export const isBetter = (metric, d) => (metric.better === 'low' ? d < 0 : d > 0);

/** `user_response`: accepted, ignored (offered, not taken) or not_shown (nothing to doubt). */
export function outputOf(model, { choice, suggestion, offered, confirmed = true }) {
  const s = model.suggestions.find((x) => x.id === suggestion) ?? null;
  return {
    module_type: 'prompt_suggestion_popup',
    feature_type: 'experimental_candidate',
    action_data: {
      trigger_context: model.trigger_context,
      target_id: choice ?? null,
      suggestion_id: s?.id ?? null,
      user_response: s ? 'accepted' : offered.length ? 'ignored' : 'not_shown',
      converted_action: s?.converted_action ?? null,
      offered,
      host: { kind: 'decision', choice: choice ?? null },
      confirmed,
    },
    captured_at: new Date().toISOString(),
  };
}
