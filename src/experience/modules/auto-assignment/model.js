// PLATFORM · Auto Assignment — the model behind "Mesin Bagi".
//
// actors + assignables + constraints -> generated assignment -> review
//
// The content pack only describes the world (actors, assignables, capacity,
// personalization signals, objective, constraints, explanation). The
// assignment itself either comes from the AI/world model (`assignment`) and is
// VALIDATED here, or is generated here by a small deterministic solver. Either
// way the platform measures it the same way: load per actor, overload risk,
// coverage, fairness and confidence. Pure functions, no React.

export const REASONS = {
  skill_match: { label: 'Skill cocok', tone: 'info' },
  capacity_match: { label: 'Kapasitas pas', tone: 'good' },
  load_balance: { label: 'Penyeimbang beban', tone: 'good' },
  preference: { label: 'Sesuai preferensi', tone: 'info' },
  history: { label: 'Rekam jejak', tone: 'info' },
  only_option: { label: 'Satu-satunya yang memenuhi', tone: 'warn' },
  priority: { label: 'Prioritas tinggi', tone: 'warn' },
};

export const UNCOVERED = {
  no_skill: 'Tidak ada aktor yang memenuhi syarat',
  no_capacity: 'Aktor yang memenuhi syarat sudah penuh',
  constraint: 'Semua kandidat terhalang aturan',
  missing: 'Tidak disebut dalam pembagian sistem',
};

export const CONTEST = [
  { id: 'overload', label: 'Terlalu berat' },
  { id: 'skill', label: 'Skill tak cocok' },
  { id: 'timing', label: 'Bentrok waktu/lokasi' },
  { id: 'fairness', label: 'Tidak adil' },
  { id: 'other', label: 'Alasan lain' },
];

const OBJECTIVES = {
  load_balance: { label: 'Seimbangkan beban', w: { skill: 0.35, pref: 0.1, head: 0.55, perf: 0 } },
  fairness: { label: 'Keadilan', w: { skill: 0.3, pref: 0.15, head: 0.55, perf: 0 } },
  specialization: { label: 'Spesialisasi', w: { skill: 0.65, pref: 0.1, head: 0.15, perf: 0.1 } },
  speed: { label: 'Kecepatan', w: { skill: 0.5, pref: 0, head: 0.3, perf: 0.2 } },
  risk_reduction: { label: 'Kurangi risiko', w: { skill: 0.45, pref: 0.05, head: 0.4, perf: 0.1 } },
};

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
const uniq = (a) => [...new Set(a)];
export const round2 = (x) => Math.round(x * 100) / 100;
export const fmt = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? String(Math.round(x)) : x.toFixed(1).replace('.', ','));

/** Normalise a content pack into the shape the surface draws. */
export function normalize(pack = {}) {
  const cap = { unit: 'unit', risk_at: 0.85, hard: false, label: 'Kapasitas', ...(pack.capacity_model ?? {}) };
  const actors = (pack.actors ?? []).map((a) => ({
    id: a.id,
    name: a.name ?? a.label ?? a.id,
    role: a.role ?? '',
    glyph: a.glyph ?? 'users',
    capacity: num(a.capacity, 10) || 10,
    base: num(a.load, 0),
    skills: a.skills ?? [],
    prefers: a.prefers ?? [],
    avoid: a.avoid ?? [],
    perf: a.perf ?? null,
    note: a.note ?? '',
  }));
  const items = (pack.assignables ?? []).map((t, i) => ({
    id: t.id,
    label: t.label ?? t.id,
    kind: t.kind ?? '',
    glyph: t.glyph ?? 'package',
    load: num(t.load, 1),
    tags: t.tags ?? [],
    needs: [...(t.needs ?? [])],
    not: [...(t.not ?? [])],
    priority: num(t.priority, 2),
    note: t.note ?? '',
    i,
  }));
  const byId = Object.fromEntries(items.map((t) => [t.id, t]));
  const conflicts = [];
  const rules = [];
  for (const c of pack.constraints ?? []) {
    const list = c.items ?? (c.item ? [c.item] : []);
    if (c.type === 'requires' && c.tag) list.forEach((id) => byId[id] && (byId[id].needs = uniq([...byId[id].needs, c.tag])));
    else if (c.type === 'exclude' && c.actor) list.forEach((id) => byId[id] && (byId[id].not = uniq([...byId[id].not, c.actor])));
    else if (c.type === 'conflict' && list.length > 1) conflicts.push(list);
    rules.push({ type: c.type ?? 'note', label: c.label ?? c.type ?? 'aturan' });
  }
  const o = pack.objective;
  const key = typeof o === 'string' ? o : o?.id ?? 'load_balance';
  const preset = OBJECTIVES[key] ?? OBJECTIVES.load_balance;
  const ex = pack.explanation ?? {};
  return {
    title: pack.title,
    prompt: pack.prompt,
    actors,
    items,
    cap,
    conflicts,
    rules,
    objective: { id: key, label: (typeof o === 'object' && o?.label) || preset.label, note: (typeof o === 'object' && o?.note) || '', w: { ...preset.w, ...((typeof o === 'object' && o?.weights) || {}) } },
    signal: pack.personalization_signal ?? null,
    explanation: { summary: ex.summary ?? '', reasons: ex.reasons ?? {}, items: ex.items ?? {} },
    contest: pack.contest_reasons ?? CONTEST,
    given: pack.assignment ?? pack.generated_assignments ?? null,
    confidence: pack.confidence ?? null,
    asks: pack.asks ?? null,
  };
}

export const reasonLabel = (m, code) => m.explanation.reasons[code]?.label ?? REASONS[code]?.label ?? UNCOVERED[code] ?? code;
export const reasonTone = (code) => REASONS[code]?.tone ?? 'warn';

/* ── feasibility + score ─────────────────────────────────────────── */
function check(m, a, t, load, held) {
  const missing = t.needs.filter((x) => !a.skills.includes(x));
  const excluded = t.not.includes(a.id);
  const clash = m.conflicts.find((g) => g.includes(t.id) && g.some((x) => x !== t.id && held.includes(x)));
  const after = load + t.load;
  const over = after > a.capacity + 1e-9;
  return { missing, excluded, clash, after, over, ok: !missing.length && !excluded && !clash && !(m.cap.hard && over) };
}

function score(m, a, t, load) {
  const w = m.objective.w;
  const want = t.tags.length ? uniq([...t.tags, ...t.needs]) : t.needs;
  const skill = want.length ? want.filter((x) => a.skills.includes(x)).length / want.length : 0.5;
  const pref = (want.some((x) => a.prefers.includes(x)) ? 1 : 0) - (want.some((x) => a.avoid.includes(x)) ? 1 : 0);
  const ratio = (load + t.load) / a.capacity;
  // headroom after the deal; spilling over capacity (or into the risk band) costs extra
  const head = 1 - ratio - Math.max(0, ratio - 1) * 3 - Math.max(0, ratio - m.cap.risk_at) * (m.objective.id === 'risk_reduction' ? 1 : 0.4);
  const perf = a.perf == null ? 0 : (a.perf - 0.5) * 2 * (t.priority / 3);
  const parts = { skill: w.skill * skill, pref: w.pref * pref, head: w.head * head, perf: (w.perf ?? 0) * perf };
  return { total: parts.skill + parts.pref + parts.head + parts.perf, parts };
}

function dominant(parts, obj) {
  const k = Object.entries(parts).sort((x, y) => y[1] - x[1])[0][0];
  if (k === 'skill') return 'skill_match';
  if (k === 'pref') return 'preference';
  if (k === 'perf') return 'history';
  return obj === 'load_balance' || obj === 'fairness' ? 'load_balance' : 'capacity_match';
}

const confOf = (margin, n) => (n <= 1 ? 0.86 : Math.max(0.45, Math.min(0.96, 0.52 + (margin ?? 0) * 1.6)));

/** What the inspector shows for one (actor, assignable) pair — and what the platform validates. */
function signalsOf(m, a, t, c) {
  const out = [];
  if (t.needs.length) out.push({ ok: !c.missing.length, text: c.missing.length ? `Tidak punya syarat: ${c.missing.join(', ')}` : `Memenuhi syarat: ${t.needs.join(', ')}` });
  const hit = t.tags.filter((x) => a.skills.includes(x) && !t.needs.includes(x));
  if (hit.length) out.push({ ok: true, text: `Kuat di ${hit.join(', ')}` });
  const ratio = c.after / a.capacity;
  out.push({ ok: ratio <= m.cap.risk_at ? true : ratio <= 1 ? 'warn' : false, text: `Beban ${fmt(c.after - t.load)} → ${fmt(c.after)} dari ${fmt(a.capacity)} ${m.cap.unit}` });
  const likes = t.tags.filter((x) => a.prefers.includes(x));
  const hates = t.tags.filter((x) => a.avoid.includes(x));
  if (likes.length) out.push({ ok: true, text: `Suka ${likes.join(', ')}` });
  if (hates.length) out.push({ ok: false, text: `Menghindari ${hates.join(', ')}` });
  if (a.perf != null) out.push({ ok: null, text: `Performa tercatat ${Math.round(a.perf * 100)}%` });
  if (c.excluded) out.push({ ok: false, text: 'Dikecualikan oleh aturan' });
  if (c.clash) out.push({ ok: false, text: `Bentrok dengan ${c.clash.filter((x) => x !== t.id).join(', ')} di aktor yang sama` });
  return out;
}

function uncoveredWhy(m, t, load, held) {
  const skilled = m.actors.filter((a) => !t.needs.some((x) => !a.skills.includes(x)));
  if (!skilled.length) return 'no_skill';
  const free = skilled.filter((a) => !t.not.includes(a.id) && !m.conflicts.some((g) => g.includes(t.id) && g.some((x) => x !== t.id && held[a.id].includes(x))));
  return free.length ? 'no_capacity' : 'constraint';
}

/**
 * The deal: one step per assignable, in the order the system dealt them.
 * step = { item, actor|null, reason, confidence, note, alt, signals, violation, before, after }
 */
export function deal(m) {
  const load = Object.fromEntries(m.actors.map((a) => [a.id, a.base]));
  const held = Object.fromEntries(m.actors.map((a) => [a.id, []]));
  const item = (id) => m.items.find((t) => t.id === id);
  const actor = (id) => m.actors.find((a) => a.id === id);
  const rank = (t) =>
    m.actors
      .map((a) => ({ a, c: check(m, a, t, load[a.id], held[a.id]), s: score(m, a, t, load[a.id]) }))
      .filter((x) => x.c.ok)
      .sort((x, y) => y.s.total - x.s.total);
  const steps = [];
  const place = (t, a, reason, confidence, note, cands) => {
    const c = check(m, a, t, load[a.id], held[a.id]);
    const alt = cands.find((x) => x.a.id !== a.id);
    steps.push({
      item: t.id,
      actor: a.id,
      reason,
      confidence,
      note: note || m.explanation.items[t.id] || '',
      alt: alt ? alt.a.id : null,
      signals: signalsOf(m, a, t, c),
      violation: !c.ok,
      before: load[a.id],
      after: c.after,
    });
    load[a.id] = c.after;
    held[a.id].push(t.id);
  };

  if (Array.isArray(m.given)) {
    // AI / world model already assigned: validate and measure, never re-decide.
    const seen = new Set();
    for (const g of m.given) {
      const t = item(g.assignable_id ?? g.item);
      if (!t || seen.has(t.id)) continue;
      seen.add(t.id);
      const a = actor(g.actor_id ?? g.actor);
      const cands = rank(t);
      if (!a) {
        steps.push({ item: t.id, actor: null, reason: g.reason ?? uncoveredWhy(m, t, load, held), note: g.note || m.explanation.items[t.id] || '', confidence: null, signals: [] });
        continue;
      }
      const margin = cands[0] && cands[1] ? cands[0].s.total - cands[1].s.total : null;
      place(t, a, g.reason ?? 'capacity_match', g.confidence ?? confOf(margin, cands.length), g.note, cands);
    }
    for (const t of m.items) if (!seen.has(t.id)) steps.push({ item: t.id, actor: null, reason: 'missing', note: '', confidence: null, signals: [] });
    return steps;
  }

  // Platform solver: highest priority first, then the heaviest (LPT).
  const order = [...m.items].sort((x, y) => y.priority - x.priority || y.load - x.load || x.i - y.i);
  for (const t of order) {
    const cands = rank(t);
    if (!cands.length) {
      steps.push({ item: t.id, actor: null, reason: uncoveredWhy(m, t, load, held), note: m.explanation.items[t.id] || '', confidence: null, signals: [] });
      continue;
    }
    const best = cands[0];
    const margin = cands[1] ? best.s.total - cands[1].s.total : null;
    const reason = cands.length === 1 ? 'only_option' : dominant(best.s.parts, m.objective.id);
    place(t, best.a, reason, confOf(margin, cands.length), '', cands);
  }
  return steps;
}

/** Load, risk, coverage, fairness, confidence after the first `upto` steps, minus `drop`ped items. */
export function measure(m, steps, upto = steps.length, drop = {}) {
  const load = Object.fromEntries(m.actors.map((a) => [a.id, a.base]));
  const confs = [];
  let assigned = 0;
  for (const s of steps.slice(0, upto)) {
    if (!s.actor || drop[s.item]) continue;
    load[s.actor] += m.items.find((t) => t.id === s.item)?.load ?? 0;
    confs.push(s.confidence ?? 0.7);
    assigned++;
  }
  const ratios = m.actors.map((a) => load[a.id] / a.capacity);
  const sum = ratios.reduce((x, y) => x + y, 0);
  const sq = ratios.reduce((x, y) => x + y * y, 0);
  const fairness = sq > 0 ? (sum * sum) / (ratios.length * sq) : 1;
  const spread = ratios.length ? Math.max(...ratios) - Math.min(...ratios) : 0;
  const risks = m.actors
    .map((a, i) => ({ actor_id: a.id, load: round2(load[a.id]), capacity: a.capacity, ratio: round2(ratios[i]), level: ratios[i] > 1 + 1e-9 ? 'over' : 'risk' }))
    .filter((r, i) => ratios[i] >= m.cap.risk_at);
  const mean = confs.length ? confs.reduce((x, y) => x + y, 0) / confs.length : 0;
  const uncovered = steps.slice(0, upto).filter((s) => !s.actor).length;
  const confidence = m.confidence ?? (confs.length ? mean * (1 - 0.06 * uncovered) : 0);
  return { load, ratios, fairness, spread, risks, assigned, total: m.items.length, confidence };
}

export const levelOf = (m, ratio) => (ratio > 1 + 1e-9 ? 'over' : ratio >= m.cap.risk_at ? 'risk' : ratio > 0 ? 'ok' : 'idle');

/**
 * What the machine is unsure about: at most three questions. The pack may word
 * them; otherwise whatever nobody holds comes first, then the shakiest cards.
 */
export function asksOf(m, steps) {
  if (m.asks) return m.asks.filter((q) => m.items.some((t) => t.id === q.item));
  const item = (id) => m.items.find((t) => t.id === id);
  const actor = (id) => m.actors.find((a) => a.id === id);
  const load = Object.fromEntries(m.actors.map((a) => [a.id, a.base]));
  steps.forEach((s) => s.actor && (load[s.actor] += item(s.item).load));
  const roomy = (t, not) =>
    m.actors
      .filter((a) => a.id !== not && !t.not.includes(a.id))
      .sort((a, b) => b.capacity - load[b.id] - (a.capacity - load[a.id]))
      .map((a) => a.id);
  const open = steps
    .filter((s) => !s.actor)
    .map((s) => ({ item: s.item, say: 'Belum ada yang pegang. Kasih ke siapa?', options: [...roomy(item(s.item)).slice(0, 2).map((to) => ({ to })), { to: null, label: 'Lewati dulu' }] }));
  const shaky = steps
    .filter((s) => s.actor)
    .map((s) => ({ s, w: (s.violation ? 3 : 0) + (s.signals.some((g) => g.ok === false) ? 2 : 0) + (load[s.actor] / actor(s.actor).capacity >= m.cap.risk_at ? 1.5 : 0) + Math.max(0, 0.8 - (s.confidence ?? 0.8)) }))
    .filter((x) => x.w > 0.05)
    .sort((a, b) => b.w - a.w)
    .map(({ s }) => ({ item: s.item, say: `${item(s.item).label} sekarang di ${actor(s.actor).name}. Tetap?`, options: [{ to: s.actor }, ...roomy(item(s.item), s.actor).slice(0, 1).map((to) => ({ to }))] }));
  const list = [...open, ...shaky].slice(0, 3);
  if (list.length) return list;
  const s = steps.find((x) => x.actor);
  return s ? [{ item: s.item, say: `${item(s.item).label} sekarang di ${actor(s.actor).name}. Tetap?`, options: [{ to: s.actor }, ...roomy(item(s.item), s.actor).slice(0, 1).map((to) => ({ to }))] }] : [];
}

/** The output object: the machine's deal with the player's `answers` on top. */
export function output(m, steps, answers) {
  const at = Object.fromEntries(steps.map((s) => [s.item, s.actor ?? null]));
  answers.forEach((x) => (at[x.item] = x.to ?? null));
  const load = Object.fromEntries(m.actors.map((a) => [a.id, a.base]));
  m.items.forEach((t) => at[t.id] && (load[at[t.id]] += t.load));
  const ratio = (a) => load[a.id] / a.capacity;
  const moved = steps.filter((s) => at[s.item] !== (s.actor ?? null));
  return {
    module_type: 'auto_assignment',
    feature_type: 'auto_assignment',
    action_data: {
      generated_assignments: steps.filter((s) => at[s.item]).map((s) => ({ actor_id: at[s.item], assignable_id: s.item, reason: s.reason, confidence: round2(s.confidence ?? 0), review: at[s.item] === s.actor ? 'accepted' : 'moved' })),
      unassigned_items: steps.filter((s) => !at[s.item]).map((s) => ({ assignable_id: s.item, reason: s.reason })),
      overload_risks: m.actors.filter((a) => ratio(a) >= m.cap.risk_at).map((a) => ({ actor_id: a.id, load: round2(load[a.id]), capacity: a.capacity, ratio: round2(ratio(a)), level: ratio(a) > 1 + 1e-9 ? 'over' : 'risk' })),
      accepted_by_user: moved.length === 0,
      moved_assignments: moved.map((s) => ({ assignable_id: s.item, from: s.actor ?? null, to: at[s.item] })),
      objective: m.objective.id,
      source: Array.isArray(m.given) ? 'content' : 'platform_solver',
      summary: {
        at: answers.map((x) => `${x.item}>${x.to ?? 'luar'}`),
        over: m.actors.filter((a) => ratio(a) > 1 + 1e-9).map((a) => a.id),
        full: m.actors.filter((a) => ratio(a) >= m.cap.risk_at).map((a) => a.id),
      },
    },
    captured_at: new Date().toISOString(),
  };
}
