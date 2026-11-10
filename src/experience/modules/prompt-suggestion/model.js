// PLATFORM · Prompt Suggestion Popup — pure data logic (no React).
// normalize() accepts a Lab pack or an arena payload ({ payload: { data } } or flat);
// outputOf() builds the Confluence output object.

export const TRIGGERS = {
  hesitation: { label: 'kamu tampak ragu', short: 'Ragu' },
  contradiction: { label: 'ada yang saling bertentangan', short: 'Bertentangan' },
  missing_evidence: { label: 'buktinya belum ada', short: 'Bukti kurang' },
  repeated_failure: { label: 'percobaan berulang gagal', short: 'Gagal berulang' },
  unresolved_branch: { label: 'satu cabang belum diputuskan', short: 'Cabang terbuka' },
};

export const RESPONSES = ['accepted', 'rejected', 'deferred', 'inspected'];

export const EVIDENCE = {
  ok: { label: 'terverifikasi', fog: 0 },
  partial: { label: 'sebagian', fog: 0.45 },
  missing: { label: 'belum ada bukti', fog: 1 },
};

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalize(raw = {}) {
  const p = raw?.payload?.data ?? raw?.payload ?? raw ?? {};
  const h = p.host ?? {};
  const kind = h.kind === 'text' ? 'text' : 'decision';
  const metrics = (h.metrics ?? [{ id: 'risk', label: 'Risiko', unit: '%', better: 'low' }]).slice(0, 3).map((m, i) => ({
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
  const trigger_context = TRIGGERS[p.trigger_context] ? p.trigger_context : 'hesitation';
  const rules = { max_suggestions: Math.min(3, Math.max(1, num(p.rules?.max_suggestions, 3))), repeat_after_reject: p.rules?.repeat_after_reject ?? 'context_change', user_commits: p.rules?.user_commits !== false };
  const list = [].concat(p.suggestions ?? p.suggestion ?? []);
  const suggestions = list.slice(0, rules.max_suggestions).map((s, i) => {
    const o = typeof s === 'string' ? { suggestion: s } : s;
    return {
      id: o.id ?? `s${i + 1}`,
      suggestion: o.suggestion ?? o.label ?? `Saran ${i + 1}`,
      rationale: o.rationale ?? '',
      cost: o.cost_or_tradeoff ?? o.cost ?? '',
      converted_action: o.converted_action ?? o.id ?? 'custom_action',
      effect: o.effect ?? {},
    };
  });
  const targetId = p.target?.id ?? p.target_id ?? (kind === 'decision' ? options.find((o) => o.evidence === 'missing')?.id ?? options[0]?.id : 'text-host');
  const trig = p.trigger ?? {};
  return {
    kind,
    title: p.title ?? '',
    prompt: p.prompt ?? '',
    kicker: p.kicker ?? '',
    origin: { label: h.origin?.label ?? 'Sekarang', sub: h.origin?.sub ?? '' },
    destination: { label: h.destination?.label ?? 'Tujuan', sub: h.destination?.sub ?? '' },
    metrics,
    options,
    textHost: kind === 'text' ? h : null,
    commitLabel: h.commit_label ?? (kind === 'text' ? 'Tahan untuk mengirim' : 'Tahan untuk memutuskan'),
    trigger_context,
    trigger: {
      on: [].concat(trig.on ?? (kind === 'text' ? ['idle', 'rewrite'] : ['select_target', 'idle'])),
      idle_ms: num(trig.idle_ms, kind === 'text' ? 4000 : 7000),
      delay_ms: num(trig.delay_ms, 600),
      rewrites: num(trig.rewrites, 2),
      switches: num(trig.switches, 3),
    },
    target: { id: targetId, label: p.target?.label ?? options.find((o) => o.id === targetId)?.label ?? 'Sasaran' },
    suggestions,
    rules,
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

export function fmtDelta(metric, d) {
  if (!d) return '';
  return `${d > 0 ? '+' : '−'}${Math.abs(d)}${metric.unit === '%' ? '%' : ` ${metric.unit}`}`.trim();
}

/** Is the delta an improvement for this metric? */
export const isBetter = (metric, d) => (metric.better === 'low' ? d < 0 : d > 0);

/**
 * Confluence output. user_response is the current state of the whisper:
 * accepted · rejected · deferred, or inspected (flipped, then left open),
 * ignored (shown, no answer) and not_shown (trigger never fired) as platform values.
 * `trail` keeps every response in order (extension).
 */
export function outputOf(model, { status, active, inspected, trail, shownAt, startedAt, choice, text, confirmed = true }) {
  const user_response =
    status === 'accepted' || status === 'rejected' || status === 'deferred' ? status : status === 'open' ? (inspected ? 'inspected' : 'ignored') : 'not_shown';
  const sug = status === 'watching' ? null : model.suggestions.find((s) => s.id === active) ?? null;
  return {
    module_type: 'prompt_suggestion_popup',
    feature_type: 'experimental_candidate',
    action_data: {
      trigger_context: model.trigger_context,
      target_id: model.target.id,
      suggestion_id: sug?.id ?? null,
      user_response,
      converted_action: user_response === 'accepted' ? sug?.converted_action ?? null : null,
      // extensions (platform-captured, additive)
      response_trail: trail,
      shown_after_ms: shownAt != null ? Math.round(shownAt - startedAt) : null,
      host: model.kind === 'decision' ? { kind: 'decision', choice: choice ?? null } : { kind: 'text', text: text ?? '' },
      confirmed,
    },
    captured_at: new Date().toISOString(),
  };
}
