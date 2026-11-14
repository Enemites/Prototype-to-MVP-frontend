// PLATFORM · Bot Council — data model.
// Normalizes either a Lab content pack ({ parameters, content, rules, … }) or
// an arena payload ({ payload: { data } } / { data } / flat) into one shape,
// and builds the captured output. Visual identity (coat colour, skin, figure)
// is assigned here by the platform — content never ships colours or artwork.

export const PERSONAS = ['guardian', 'builder', 'analyst', 'steward', 'scout', 'advocate', 'strategist', 'skeptic'];

// platform palette: coat colours of the council (muted, warm, distinct in value)
const COATS = ['#9a5b40', '#4f7560', '#4d6395', '#a07b3a', '#7a5487', '#5d6f7c'];
const SKINS = ['#e3b78f', '#c08a63', '#9c6a48', '#edc8a2', '#b47b55', '#d6a57c'];
const HAIR = ['#2a201a', '#4b3427', '#191817', '#6f5a45', '#a8957a', '#3a2c22'];

export const DECISION_LABEL = {
  follow_advisor: 'Ikuti',
  synthesize: 'Gabungkan',
  reject_all: 'Tolak semua',
  defer: 'Tunda',
  challenge: 'Tantang',
  ask: 'Tanya',
};

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function trackOf(t) {
  if (Array.isArray(t)) return { right: t.filter((x) => x === true || x === 'hit' || x === 1).length, total: t.length };
  if (t && typeof t === 'object') return { right: num(t.right ?? t.hits), total: Math.max(num(t.total), num(t.right ?? t.hits) + num(t.wrong ?? t.misses)) };
  return null;
}

/** Lab pack or arena payload → one model. `vitals` can stand in for claim metrics. */
export function normalize(pack, vitals) {
  const src = pack?.payload?.data ?? pack?.payload ?? pack?.data ?? pack ?? {};
  const content = src.content ?? src;
  const params = { show_confidence: true, show_track_record: true, show_claims: true, ...(src.parameters ?? {}) };
  const rules = {
    allowed_decisions: ['follow_advisor', 'synthesize', 'reject_all', 'defer'],
    require_reason: true,
    min_inspected: 2,
    ...(src.rules ?? {}),
  };
  const rawMetrics =
    content.claim_metrics ??
    content.metrics ??
    (vitals ?? []).map((v) => ({ id: v.id, label: v.label, unit: v.unit, higher_is_better: !v.invert }));
  const metrics = rawMetrics.map((m) => ({ id: String(m.id), label: m.label ?? String(m.id), unit: m.unit ?? '', better: m.higher_is_better === false ? -1 : 1 }));
  const advisors = (content.advisors ?? []).map((a, i) => {
    const id = String(a.id ?? a.advisor_id ?? `advisor-${i + 1}`);
    const persona = PERSONAS.includes(a.persona) ? a.persona : PERSONAS[i % PERSONAS.length];
    const evidence = (a.evidence ?? []).map((e, k) =>
      typeof e === 'string' ? { id: `${id}-e${k + 1}`, text: e, kind: 'support' } : { id: String(e.id ?? `${id}-e${k + 1}`), text: e.text ?? e.label ?? '', kind: e.kind === 'weakness' || e.supports === false ? 'weakness' : 'support' }
    );
    return {
      id,
      index: i,
      name: a.name ?? a.label ?? `Penasihat ${i + 1}`,
      role: a.role ?? '',
      presents: a.presents === 'f' || a.presents === 'm' ? a.presents : null, // optional content hint: the figure matches the voice
      persona,
      stance: a.stance ?? a.recommendation ?? '',
      argument: a.argument ?? '',
      priority: a.bias_or_priority ?? a.priority ?? '',
      evidence,
      risk: a.risk_note ?? a.risk ?? '',
      action: a.suggested_action ?? '',
      confidence: clamp01(num(a.confidence, 0.6)),
      track: trackOf(a.track_record),
      claims: Object.fromEntries(Object.entries(a.claims ?? a.projected_effect ?? {}).map(([k, v]) => [k, num(v)])),
      challenge: a.challenge?.response ? { question: a.challenge.question ?? 'Yakin?', response: a.challenge.response, after: clamp01(num(a.challenge.confidence_after, a.confidence ?? 0.6)) } : null,
      reaction: a.reaction ?? {},
      coat: COATS[i % COATS.length],
      skin: SKINS[(i * 7 + 2) % SKINS.length],
      hair: HAIR[(i * 5 + 1) % HAIR.length],
      initial: String(a.name ?? `P${i + 1}`).replace(/^(Pak|Bu|Dr\.?)\s+/i, '').trim().charAt(0).toUpperCase(),
    };
  });
  const ids = new Set(advisors.map((a) => a.id));
  const allowed = new Set(rules.allowed_decisions);
  const syntheses = allowed.has('synthesize')
    ? (content.syntheses ?? [])
        .map((s, i) => ({ id: String(s.id ?? `synthesis-${i + 1}`), pair: (s.advisor_ids ?? []).map(String).slice(0, 2), label: s.label ?? '', stance: s.stance ?? '', claims: Object.fromEntries(Object.entries(s.claims ?? {}).map(([k, v]) => [k, num(v)])) }))
        .filter((s) => s.pair.length === 2 && s.pair.every((x) => ids.has(x)))
    : [];
  return {
    kicker: src.kicker ?? content.kicker,
    title: src.title ?? content.title ?? content.question,
    prompt: src.prompt ?? content.prompt ?? content.question,
    params,
    rules: { ...rules, allowed, min_inspected: Math.min(num(rules.min_inspected, 0), advisors.length), require_reason: rules.require_reason !== false },
    metrics,
    advisors,
    syntheses,
  };
}

export const synthesisFor = (model, a, b) => model.syntheses.find((s) => s.pair.includes(a) && s.pair.includes(b)) ?? null;

/** The decision the table currently expresses. */
export function decisionOf(st) {
  if (st.rejectAll) return 'reject_all';
  if (st.deferred) return 'defer';
  if (st.followed.length === 2) return 'synthesize';
  if (st.followed.length === 1) return 'follow_advisor';
  return null;
}

export function reasonOf(model, st) {
  const custom = (st.custom ?? '').trim();
  if (custom) return custom;
  const texts = st.pinned.map((id) => model.advisors.flatMap((a) => a.evidence).find((e) => e.id === id)?.text).filter(Boolean);
  return texts.join(' · ');
}

export function readiness(model, st) {
  const decision = decisionOf(st);
  const heard = st.inspected.length;
  const need = model.rules.min_inspected;
  if (heard < need) return { ready: false, hint: need - heard === 1 ? 'Dengarkan satu penasihat lagi' : `Dengarkan ${need - heard} penasihat dulu` };
  if (!decision) return { ready: false, hint: 'Seret stempel ke penasihat yang kamu ikuti' };
  if (model.rules.require_reason && !reasonOf(model, st)) return { ready: false, hint: 'Sematkan satu bukti sebagai alasan' };
  return { ready: true, hint: '' };
}

/** Claims of the current decision (one advisor or a synthesis). */
export function decisionClaims(model, st) {
  const d = decisionOf(st);
  if (d === 'follow_advisor') return model.advisors.find((a) => a.id === st.followed[0])?.claims ?? null;
  if (d === 'synthesize') return synthesisFor(model, st.followed[0], st.followed[1])?.claims ?? null;
  return null;
}

/** Captured output, in the Confluence shape (plus the influence path). */
export function outputOf(model, st, { partial = false } = {}) {
  const decision = decisionOf(st);
  const all = model.advisors.map((a) => a.id);
  const rejected = decision === 'reject_all' ? all : all.filter((id) => st.rejected.includes(id) && !st.followed.includes(id));
  const syn = decision === 'synthesize' ? synthesisFor(model, st.followed[0], st.followed[1]) : null;
  const action_data = {
    selected_advisor_id: decision === 'follow_advisor' || decision === 'synthesize' ? st.followed[0] : null,
    decision,
    rejected_advisors: rejected,
    reason: reasonOf(model, st),
  };
  if (syn) {
    action_data.combined_advisors = [...st.followed];
    action_data.synthesis_id = syn.id;
  }
  action_data.challenged_advisors = [...st.challenged];
  action_data.inspected_advisors = [...st.inspected];
  action_data.reason_evidence_ids = st.custom?.trim() ? [] : [...st.pinned];
  const out = { module_type: 'bot_council', feature_type: 'experimental_candidate', action_data, captured_at: new Date().toISOString() };
  if (partial) out.partial = true;
  return out;
}
