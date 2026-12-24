// PLATFORM · Manual Assignment — the pure model.
//
// actors + assignables -> assign / reassign / swap / split -> validate workload and constraints.
// The board state is a list of *pieces*: one per assignable, more once a splittable
// load is cut. A piece sits with an actor (`at`) or on the unassigned rack (`at: null`).
// Content fills actors, assignables, capacity, constraints and the starting
// assignment_state; the platform owns every rule below.

const r2 = (x) => Math.round(x * 100) / 100;
export const fmt = (x) => (Number.isInteger(r2(x)) ? String(r2(x)) : r2(x).toFixed(1).replace('.', ','));

/* ── normalise a content pack ─────────────────────────────────────── */
export function normalize(pack) {
  const p = pack ?? {};
  const capMap = p.capacity && typeof p.capacity === 'object' && !Array.isArray(p.capacity) ? p.capacity : {};
  const actors = (p.actors ?? []).map((a, i) => ({
    id: a.id ?? `actor_${i + 1}`,
    name: a.name ?? a.label ?? `Aktor ${i + 1}`,
    role: a.role ?? '',
    glyph: a.glyph ?? (a.kind === 'bot' ? 'cpu' : a.kind === 'unit' ? 'flag' : 'users'),
    kind: ['person', 'bot', 'unit'].includes(a.kind) ? a.kind : 'person',
    skills: a.skills ?? [],
    note: a.note ?? '',
    capacity: Math.max(0, Number(capMap[a.id] ?? a.capacity ?? 0)),
    index: i,
  }));
  const assignables = (p.assignables ?? []).map((t, i) => ({
    id: t.id ?? `task_${i + 1}`,
    label: t.label ?? t.id ?? `Tugas ${i + 1}`,
    kicker: t.kicker ?? '',
    glyph: t.glyph ?? 'square',
    load: Math.max(0.5, Number(t.load ?? 1)),
    requires: t.requires ?? [],
    splittable: t.splittable ? (typeof t.splittable === 'number' ? Math.max(2, t.splittable) : 2) : 0,
    hint: t.hint ?? '',
    index: i,
  }));
  const constraints = (p.constraints ?? []).filter((c) => c && c.type).map((c) => ({ ...c, hard: !!c.hard }));
  const sr = typeof p.swap_rule === 'string' ? { after_commit: p.swap_rule } : p.swap_rule ?? {};
  const m = {
    title: p.title,
    prompt: p.prompt,
    unit: p.unit ?? 'beban',
    actors,
    assignables,
    constraints,
    skillHard: !!constraints.find((c) => c.type === 'skill')?.hard,
    fairnessMin: constraints.find((c) => c.type === 'fairness')?.min ?? null,
    requireAll: p.require_all !== false,
    allowOverload: p.allow_overload !== false,
    swapRule: { after_commit: sr.after_commit === 'swap' ? 'swap' : 'locked', max_swaps: sr.max_swaps ?? null, note: sr.note ?? '' },
    locked: new Set(p.locked_ids ?? []),
  };
  m.task = Object.fromEntries(assignables.map((t) => [t.id, t]));
  m.actor = Object.fromEntries(actors.map((a) => [a.id, a]));
  m.initial = initialPieces(p.assignment_state, m);
  return m;
}

/** assignment_state: { actor_id: [assignable_id…] } · { assignable_id: actor_id } · [{ actor_id, assignable_id, load }] */
function initialPieces(s, m) {
  const pieces = [];
  if (Array.isArray(s)) {
    const used = {};
    const seq = {};
    for (const e of s) {
      const t = m.task[e?.assignable_id];
      if (!t || !m.actor[e.actor_id]) continue;
      const load = Math.min(Number(e.load ?? t.load), t.load - (used[t.id] ?? 0));
      if (load <= 0) continue;
      seq[t.id] = (seq[t.id] ?? 0) + 1;
      pieces.push({ pid: seq[t.id] === 1 ? t.id : `${t.id}~${seq[t.id]}`, aid: t.id, load, at: e.actor_id });
      used[t.id] = (used[t.id] ?? 0) + load;
    }
    for (const t of m.assignables) {
      const rest = t.load - (used[t.id] ?? 0);
      if (rest > 1e-9) pieces.push({ pid: used[t.id] ? `${t.id}~r` : t.id, aid: t.id, load: rest, at: null });
    }
    return pieces;
  }
  const at = {};
  for (const [k, v] of Object.entries(s ?? {})) {
    if (Array.isArray(v) && m.actor[k]) v.forEach((aid) => (at[aid] = k));
    else if (typeof v === 'string') at[k] = v;
  }
  return m.assignables.map((t) => ({ pid: t.id, aid: t.id, load: t.load, at: m.actor[at[t.id]] ? at[t.id] : null }));
}

/* ── derive: loads, statuses, violations, fairness ────────────────── */
export function derive(m, pieces) {
  const by = Object.fromEntries(m.actors.map((a) => [a.id, { load: 0, pieces: [] }]));
  const pool = [];
  for (const p of pieces) {
    if (p.at && by[p.at]) {
      by[p.at].load += p.load;
      by[p.at].pieces.push(p);
    } else pool.push(p);
  }
  const violations = [];
  for (const a of m.actors) {
    const held = new Set(by[a.id].pieces.map((p) => p.aid));
    for (const aid of held) {
      const miss = m.task[aid].requires.filter((s) => !a.skills.includes(s));
      if (miss.length) violations.push({ rule: 'skill', actor_id: a.id, assignable_ids: [aid], hard: m.skillHard, reason: `${a.name} belum punya ${miss.join(', ')}` });
    }
    for (const c of m.constraints) {
      if (c.type === 'block' && c.actor_id === a.id) {
        for (const id of [].concat(c.assignable_id ?? c.assignable_ids ?? [])) if (held.has(id)) violations.push({ rule: 'block', actor_id: a.id, assignable_ids: [id], hard: c.hard, reason: c.reason ?? `${a.name} tidak bisa memegang ${m.task[id]?.label}` });
      }
      if (c.type === 'conflict' && (c.ids ?? []).length > 1 && c.ids.every((id) => held.has(id))) violations.push({ rule: 'conflict', actor_id: a.id, assignable_ids: [...c.ids], hard: c.hard, reason: c.reason ?? 'Dua tugas ini bentrok di satu orang' });
    }
  }
  for (const c of m.constraints) {
    if (c.type !== 'together' || (c.ids ?? []).length < 2) continue;
    const owners = new Set(pieces.filter((p) => c.ids.includes(p.aid)).map((p) => p.at));
    if (!owners.has(null) && owners.size > 1) violations.push({ rule: 'together', actor_id: null, assignable_ids: [...c.ids], hard: false, reason: c.reason ?? 'Tugas ini sebaiknya dipegang satu orang' });
  }
  const stats = {};
  for (const a of m.actors) {
    const { load } = by[a.id];
    const util = a.capacity > 0 ? load / a.capacity : load > 0 ? 9 : 0;
    const status = load <= 1e-9 ? 'idle' : util > 1 + 1e-9 ? 'over' : util >= 0.9 ? 'full' : 'ok';
    const vs = violations.filter((v) => v.actor_id === a.id || (v.actor_id === null && by[a.id].pieces.some((p) => v.assignable_ids.includes(p.aid))));
    stats[a.id] = { load, util, status, pieces: by[a.id].pieces, violations: vs, hard: vs.some((v) => v.hard), soft: vs.some((v) => !v.hard) };
  }
  const xs = m.actors.filter((a) => a.capacity > 0).map((a) => stats[a.id].util);
  const sum = xs.reduce((s, x) => s + x, 0);
  const sq = xs.reduce((s, x) => s + x * x, 0);
  const fairness = sum > 1e-9 ? (sum * sum) / (xs.length * sq) : null;
  const over = m.actors.filter((a) => stats[a.id].status === 'over').map((a) => a.id);
  const hard = violations.filter((v) => v.hard);
  const ready = (m.requireAll ? pool.length === 0 : pieces.some((p) => p.at)) && (m.allowOverload || over.length === 0) && hard.length === 0;
  return { stats, pool, violations, hard, over, fairness, ready };
}

export function fairnessWord(f) {
  if (f == null) return 'Belum ada beban';
  if (f >= 0.9) return 'Seimbang';
  if (f >= 0.75) return 'Agak timpang';
  return 'Timpang';
}

/* ── hard rules: may this piece land with this actor? ─────────────── */
function blockReason(m, pieces, actorId, piece, leaving = []) {
  const a = m.actor[actorId];
  const t = m.task[piece.aid];
  if (!a || !t) return 'Tujuan tidak dikenal';
  if (m.skillHard) {
    const miss = t.requires.filter((s) => !a.skills.includes(s));
    if (miss.length) return `${a.name} belum punya ${miss.join(', ')}`;
  }
  const held = new Set(pieces.filter((p) => p.at === actorId && !leaving.includes(p.pid)).map((p) => p.aid));
  held.add(t.id);
  for (const c of m.constraints) {
    if (!c.hard) continue;
    if (c.type === 'block' && c.actor_id === actorId && [].concat(c.assignable_id ?? c.assignable_ids ?? []).includes(t.id)) return c.reason ?? `${a.name} tidak bisa memegang ${t.label}`;
    if (c.type === 'conflict' && (c.ids ?? []).includes(t.id) && c.ids.every((id) => held.has(id))) return c.reason ?? 'Dua tugas ini bentrok di satu orang';
  }
  return null;
}

/** Pieces of the same assignable that meet in one place become one again. */
function merge(pieces, moved) {
  let out = pieces;
  let merged = false;
  for (const pid of moved) {
    const p = out.find((x) => x.pid === pid);
    if (!p) continue;
    const sib = out.find((x) => x.pid !== pid && x.aid === p.aid && x.at === p.at);
    if (!sib) continue;
    merged = true;
    out = out.filter((x) => x.pid !== pid).map((x) => (x.pid === sib.pid ? { ...x, load: x.load + p.load } : x));
  }
  return { next: out, merged };
}

/**
 * target: { type: 'actor', id } | { type: 'pool' } | { type: 'piece', pid }
 * returns null (nothing to do) · { reject, actor? } · { next, kind, from, to, other?, merged }
 */
export function tryMove(m, pieces, pid, target) {
  const p = pieces.find((x) => x.pid === pid);
  if (!p || !target) return null;
  if (m.locked.has(p.aid)) return { reject: `${m.task[p.aid].label} sudah dikunci di tempatnya`, actor: p.at };
  let tg = target;
  if (tg.type === 'piece') {
    const q = pieces.find((x) => x.pid === tg.pid);
    if (!q || q.pid === p.pid || q.at === p.at) return null;
    if (!q.at) tg = { type: 'pool' };
    else if (!p.at || q.aid === p.aid) tg = { type: 'actor', id: q.at };
    else {
      if (m.locked.has(q.aid)) return { reject: `${m.task[q.aid].label} sudah dikunci di tempatnya`, actor: q.at };
      const why = blockReason(m, pieces, q.at, p, [q.pid]) ?? blockReason(m, pieces, p.at, q, [p.pid]);
      if (why) return { reject: why, actor: q.at };
      const moved = pieces.map((x) => (x.pid === p.pid ? { ...x, at: q.at } : x.pid === q.pid ? { ...x, at: p.at } : x));
      return { ...merge(moved, [p.pid, q.pid]), kind: 'swap', from: p.at, to: q.at, piece: p, other: q };
    }
  }
  if (tg.type === 'pool') {
    if (!p.at) return null;
    const moved = pieces.map((x) => (x.pid === p.pid ? { ...x, at: null } : x));
    return { ...merge(moved, [p.pid]), kind: 'unassign', from: p.at, to: null, piece: p };
  }
  if (tg.type === 'actor') {
    if (!m.actor[tg.id] || p.at === tg.id) return null;
    const why = blockReason(m, pieces, tg.id, p);
    if (why) return { reject: why, actor: tg.id };
    const moved = pieces.map((x) => (x.pid === p.pid ? { ...x, at: tg.id } : x));
    return { ...merge(moved, [p.pid]), kind: p.at ? 'reassign' : 'assign', from: p.at, to: tg.id, piece: p };
  }
  return null;
}

/** Cut a splittable piece in half; the new half stays in the same place. */
export function trySplit(m, pieces, pid) {
  const p = pieces.find((x) => x.pid === pid);
  if (!p) return null;
  const t = m.task[p.aid];
  if (!t.splittable) return { reject: `${t.label} tidak bisa dibagi` };
  if (m.locked.has(t.id)) return { reject: `${t.label} sudah dikunci di tempatnya` };
  if (pieces.filter((x) => x.aid === t.id).length >= t.splittable) return { reject: `${t.label} paling banyak ${t.splittable} bagian` };
  const half = r2(p.load / 2);
  if (half < 0.5) return { reject: `${t.label} terlalu kecil untuk dibagi lagi` };
  let n = 2;
  while (pieces.some((x) => x.pid === `${t.id}~${n}`)) n++;
  const fresh = { pid: `${t.id}~${n}`, aid: t.id, load: r2(p.load - half), at: p.at };
  const next = [];
  for (const x of pieces) {
    next.push(x.pid === pid ? { ...x, load: half } : x);
    if (x.pid === pid) next.push(fresh);
  }
  return { next, newPid: fresh.pid, half };
}

/* ── the output schema ────────────────────────────────────────────── */
export function actionData(m, pieces, counts, confirmed) {
  const d = derive(m, pieces);
  const order = (p) => m.actor[p.at].index * 1000 + m.task[p.aid].index;
  return {
    assignments: pieces
      .filter((p) => p.at && m.actor[p.at])
      .sort((a, b) => order(a) - order(b))
      .map((p) => ({ actor_id: p.at, assignable_id: p.aid, load: r2(p.load) })),
    over_capacity_actor_ids: d.over,
    swap_count: counts.swaps,
    confirmed,
    reassign_count: counts.reassigns,
    unassigned_ids: [...new Set(d.pool.map((p) => p.aid))],
    split_ids: [...new Set(pieces.filter((p, i, all) => all.some((q) => q !== p && q.aid === p.aid)).map((p) => p.aid))],
    violations: d.violations.map((v) => ({ rule: v.rule, actor_id: v.actor_id, assignable_ids: v.assignable_ids, hard: v.hard })),
    fairness_index: d.fairness == null ? null : r2(d.fairness),
  };
}
