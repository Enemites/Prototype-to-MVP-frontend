// PLATFORM · Stake Wager (Meja Taruhan) — pure model.
//
// One continuous push = declared confidence. Stake tiers are bands of that
// confidence; the band fixes the multipliers, the position inside it scales
// the risk budget. The payoff (if right / if wrong), the expected value at
// the declared confidence and the break-even line are all derived here.

export const payloadOf = (raw) => raw?.payload?.data ?? raw?.payload ?? raw ?? {};

const num = (x, d) => (Number.isFinite(Number(x)) ? Number(x) : d);
const pair = (x, d) => (Array.isArray(x) && x.length === 2 ? [num(x[0], d[0]), num(x[1], d[1])] : Number.isFinite(Number(x)) ? [Number(x), Number(x)] : d);

export function normalize(raw) {
  const p = payloadOf(raw);
  const rb = typeof p.risk_budget === 'object' && p.risk_budget ? p.risk_budget : { max: num(p.risk_budget, 100) };
  const budget = { label: rb.label ?? 'Taruhan', unit: rb.unit ?? 'poin', max: num(rb.max, 100), step: num(rb.step, 1), decimals: num(rb.decimals, 0) };
  const cf = typeof p.confidence === 'object' && p.confidence ? p.confidence : { start: num(p.confidence, null) };
  const raws = (p.stake_options ?? p.stake_option ?? []).filter(Boolean);
  const n = Math.max(1, raws.length);
  const tiers = (raws.length ? raws : [{ id: 'medium', label: 'Sedang' }])
    .map((s, i) => {
      const lo = (100 / n) * i;
      const hi = (100 / n) * (i + 1);
      return {
        id: String(s.id ?? `tier_${i + 1}`),
        index: i,
        label: s.label ?? s.id ?? `Level ${i + 1}`,
        hint: s.hint ?? s.description ?? null,
        conf: pair(s.confidence, [lo, hi]),
        risk: pair(s.risk_budget ?? s.risk, [(budget.max / n) * i + budget.step, (budget.max / n) * (i + 1)]),
        reward_multiplier: num(s.reward_multiplier, 1 + 0.4 * (i + 1)),
        penalty_multiplier: num(s.penalty_multiplier, 1 + 0.3 * (i + 1)),
      };
    })
    .sort((a, b) => a.conf[0] - b.conf[0])
    .map((t, i) => ({ ...t, index: i }));
  const cmin = num(cf.min, tiers[0].conf[0]);
  const cmax = num(cf.max, tiers.at(-1).conf[1]);
  const start = Math.max(cmin, Math.min(cmax, num(cf.start ?? cf.default, cmin)));
  const j = p.justification;
  const jopts = Array.isArray(j) ? j : Array.isArray(j?.options) ? j.options : [];
  const d = p.decision ?? p.answer ?? null;
  return {
    title: p.title ?? null,
    prompt: p.prompt ?? null,
    timing: p.timing === 'after' ? 'after' : 'before',
    revisable: p.revisable !== false,
    decision: d ? { kicker: d.kicker ?? (p.timing === 'after' ? 'Keputusan yang kamu ambil' : 'Keputusan yang akan kamu ambil'), label: d.label ?? String(d), description: d.description ?? '' } : null,
    evidence: (p.evidence ?? []).map((e, i) => ({ id: String(e.id ?? `ev_${i + 1}`), label: e.label ?? String(e), detail: e.detail ?? '', strength: ['strong', 'medium', 'weak', 'against'].includes(e.strength) ? e.strength : 'medium' })),
    tiers,
    budget,
    conf: { min: cmin, max: cmax, start, step: num(cf.step, 1) },
    justification: { required: !!j?.required, options: jopts.map((o, i) => (typeof o === 'string' ? { id: `j${i + 1}`, label: o } : { id: String(o.id ?? `j${i + 1}`), label: o.label ?? o.text ?? '' })) },
    started: cf.start != null || cf.default != null,
  };
}

export const tierAt = (m, c) => m.tiers.find((t) => c >= t.conf[0] && c <= t.conf[1]) ?? (c < m.tiers[0].conf[0] ? m.tiers[0] : m.tiers.at(-1));

/** Everything the table shows for a declared confidence. */
export function wager(m, c) {
  const t = tierAt(m, c);
  const span = t.conf[1] - t.conf[0] || 1;
  const k = Math.max(0, Math.min(1, (c - t.conf[0]) / span));
  const raw = t.risk[0] + (t.risk[1] - t.risk[0]) * k;
  const risk = Math.max(0, Math.min(m.budget.max, Math.round(raw / m.budget.step) * m.budget.step));
  const reward = risk * t.reward_multiplier;
  const penalty = risk * t.penalty_multiplier;
  const pc = c / 100;
  const ev = pc * reward - (1 - pc) * penalty;
  const breakEven = (t.penalty_multiplier / (t.reward_multiplier + t.penalty_multiplier)) * 100;
  return { tier: t, confidence: Math.round(c), risk, reward, penalty, ev, breakEven };
}

export const actionData = (m, w, just) => ({
  stake_id: w.tier.id,
  confidence: w.confidence,
  risk_budget: w.risk,
  reward_multiplier: w.tier.reward_multiplier,
  penalty_multiplier: w.tier.penalty_multiplier,
  justification: just ?? null,
});

export const fmt = (m, x) => Number(x).toLocaleString('id-ID', { minimumFractionDigits: m.budget.decimals, maximumFractionDigits: Math.max(m.budget.decimals, 1) });
export const fmtX = (x) => `×${Number(x).toLocaleString('id-ID', { maximumFractionDigits: 2 })}`;
