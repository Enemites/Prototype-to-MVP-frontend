// PLATFORM · Drag and Drop model — one shape from either a Lab content pack
// (Confluence AI-side fields: items, targets, capacity, compatibility,
// conflicts, placement_effects, snap_rule) or an arena payload
// ({prompt, items[{id,label,role,initials,quantity}], zones[{id,label,hint,
// capacity,tone}], default_assignments[{item_id,zone_id,quantity}]}).
// Pure functions: the Surface asks "what happens if this unit lands there?"
// and gets the same answer the output will carry.

export const KINDS = ['zone', 'slot', 'actor', 'category', 'lane', 'container', 'location'];

/** Fit grades the content may use; the platform decides what each looks like. */
export const FIT = {
  strong: { rank: 3, label: 'Cocok', tone: 'good' },
  ok: { rank: 2, label: 'Bisa', tone: 'ink' },
  weak: { rank: 1, label: 'Kurang cocok', tone: 'warn' },
  blocked: { rank: 0, label: 'Tidak bisa', tone: 'bad' },
};
const FIT_ALIAS = { good: 'strong', cocok: 'strong', high: 'strong', neutral: 'ok', bisa: 'ok', low: 'weak', kurang: 'weak', bad: 'weak', none: 'blocked', no: 'blocked', invalid: 'blocked', tidak: 'blocked' };
const fitKey = (f) => (FIT[f] ? f : FIT_ALIAS[String(f ?? '').toLowerCase()] ?? 'ok');

const GUESS_KIND = [
  [/gudang|warehouse|container|kontainer|peti|crate|bin|stok|depot|hangar|kotak/i, 'container'],
  [/rute|route|lane|jalur|track|antre|queue|pipeline|kirim|convoy|konvoi/i, 'lane'],
  [/slot|rak|rack|bay|socket|modul|module|port/i, 'slot'],
  [/posko|kota|city|location|lokasi|site|pos|front|wilayah|desa|pelabuhan|server/i, 'location'],
  [/klien|client|tim|team|actor|aktor|orang|dokter|unit|deal|negosia|mitra/i, 'actor'],
  [/kategori|category|kelas|class|jenis|tipe|type|label/i, 'category'],
];
const guessKind = (t) => {
  const hit = GUESS_KIND.find(([re]) => re.test(`${t.id} ${t.label ?? ''}`));
  return hit ? hit[1] : 'zone';
};

export const initialsOf = (s = '') => {
  const w = String(s).replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '?';
  if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
  return (w[0][0] + w[1][0]).toUpperCase();
};

export const signed = (v, digits = 0) => {
  const r = Number(v.toFixed(digits));
  return `${r > 0 ? '+' : r < 0 ? '−' : '±'}${Math.abs(r).toLocaleString('id-ID', { maximumFractionDigits: digits })}`;
};

/** Normalize a Lab pack or an arena payload into one model. */
export function normalize(pack = {}) {
  const p = pack?.payload ?? pack;
  const params = p.parameters ?? {};
  const rules = { require_all: false, min_placed: 1, block_incompatible: true, ...(p.rules ?? {}) };

  const items = (p.items ?? []).map((it, i) => ({
    id: String(it.id ?? `item_${i + 1}`),
    label: it.label ?? it.name ?? `Item ${i + 1}`,
    meta: it.meta ?? it.role ?? '',
    note: it.note ?? it.description ?? '',
    glyph: it.glyph ?? null,
    initials: it.initials ?? initialsOf(it.label ?? it.name),
    quantity: Math.max(1, Math.round(Number(it.quantity ?? 1)) || 1),
    unit: it.unit ?? '',
    tags: [...(it.tags ?? []), ...(it.role ? [it.role] : [])].map((t) => String(t).toLowerCase()),
  }));

  const capMap = p.capacity && !Array.isArray(p.capacity) ? p.capacity : {};
  const targets = (p.targets ?? p.zones ?? []).map((t, i) => {
    const cap = capMap[t.id] ?? t.capacity;
    return {
      id: String(t.id ?? `target_${i + 1}`),
      label: t.label ?? t.name ?? `Target ${i + 1}`,
      hint: t.hint ?? t.description ?? '',
      kind: KINDS.includes(t.kind) ? t.kind : guessKind(t),
      capacity: Number.isFinite(Number(cap)) && Number(cap) > 0 ? Number(cap) : Infinity,
      urgent: Boolean(t.urgent ?? t.tone === 'bad'),
    };
  });

  const units = items.flatMap((item) => Array.from({ length: item.quantity }, (_, k) => ({ key: `${item.id}#${k}`, item, k })));
  const unitByKey = Object.fromEntries(units.map((u) => [u.key, u]));
  const itemById = Object.fromEntries(items.map((it) => [it.id, it]));
  const targetById = Object.fromEntries(targets.map((t) => [t.id, t]));

  const meters = (p.meters ?? p.metrics ?? []).map((m) => ({
    id: String(m.id),
    label: m.label ?? m.id,
    unit: m.unit ?? '',
    start: Number(m.start ?? m.value ?? 0),
    min: Number(m.min ?? 0),
    max: Number(m.max ?? 100),
    better: m.better === 'down' ? 'down' : 'up',
    digits: Number(m.digits ?? 0),
  }));

  const compat = normCompat(p.compatibility);
  // `line`: the pack's own note, exactly as written, for the voice (voice plan: conflicts[].note)
  const conflicts = (p.conflicts ?? []).map((c) => ({ items: (c.items ?? c.item_ids ?? []).map(String), target_id: c.target_id ?? null, note: c.note ?? c.reason ?? '', line: typeof c.note === 'string' ? c.note : '' })).filter((c) => c.items.length >= 2);
  const effects = (p.placement_effects ?? []).map((e) => ({ ...e, effects: e.effects ?? {} }));
  const snap = (params.snap_rule ?? p.snap_rule) === 'free' ? 'free' : 'slot';

  // initial placements (pre-filled board): Confluence placements or arena default_assignments
  const initial = {};
  for (const a of p.placements ?? p.initial_placements ?? p.default_assignments ?? []) {
    const tid = a.target_id ?? a.zone_id;
    if (!targetById[tid]) continue;
    let q = Math.max(1, a.quantity ?? 1);
    for (const u of units) if (q > 0 && u.item.id === String(a.item_id) && !initial[u.key]) (initial[u.key] = tid), q--;
  }

  /** fit of an item on a target: item rule > tag rule > target-wide rule > ok. */
  const fitOf = (itemId, targetId) => {
    const item = itemById[itemId];
    const rules4t = compat.filter((c) => c.target_id === targetId || c.target_id == null);
    const pick =
      rules4t.find((c) => c.item_id === itemId && c.target_id === targetId) ??
      rules4t.find((c) => c.tag && item?.tags.includes(c.tag) && c.target_id === targetId) ??
      rules4t.find((c) => c.item_id === itemId && c.target_id == null) ??
      rules4t.find((c) => !c.item_id && !c.tag && c.target_id === targetId);
    return { fit: pick ? pick.fit : 'ok', note: pick?.note ?? '' };
  };

  /** per-unit effect of putting one unit of item on target (no thresholds). */
  const unitFx = (itemId, targetId) => {
    const item = itemById[itemId];
    const out = {};
    for (const e of effects) {
      if (e.min_units) continue;
      if (e.target_id != null && e.target_id !== targetId) continue;
      if (e.item_id != null && e.item_id !== itemId) continue;
      if (e.tag != null && !item?.tags.includes(String(e.tag).toLowerCase())) continue;
      if (e.target_id == null && e.item_id == null && e.tag == null) continue;
      for (const [k, v] of Object.entries(e.effects)) out[k] = (out[k] ?? 0) + Number(v);
    }
    return out;
  };
  const unitNote = (itemId, targetId) => effects.find((e) => !e.min_units && e.note && e.target_id === targetId && (e.item_id === itemId || (e.tag && itemById[itemId]?.tags.includes(String(e.tag).toLowerCase()))))?.note ?? '';

  /** threshold bonuses per target ("once 2 units stand here…"). */
  const bonuses = (targetId) => effects.filter((e) => e.min_units && e.target_id === targetId);

  /**
   * The placement_effects note heard when one unit lands (voice plan:
   * placement_effects[].note): a threshold bonus this unit switches on first,
   * else the most specific per-unit rule that applies (item/tag + target >
   * item/tag anywhere > the target itself). A rule already at work on that
   * target (a unit it covers stands there) is not told again: silence beats
   * repetition. '' when the landing has nothing new to say.
   */
  const landingNote = (where, itemId, targetId) => {
    const said = (e) => (typeof e?.note === 'string' && e.note.trim() ? e.note : '');
    const here = occupants(where, targetId);
    const n0 = here.length;
    const bonus = bonuses(targetId).find((e) => said(e) && n0 < e.min_units && n0 + 1 >= e.min_units);
    if (bonus) return bonus.note;
    const covers = (e, it) =>
      (e.target_id == null || e.target_id === targetId) &&
      (e.item_id == null || String(e.item_id) === it?.id) &&
      (e.tag == null || Boolean(it?.tags.includes(String(e.tag).toLowerCase())));
    const rank = (e) => (e.item_id != null || e.tag != null ? 2 : 0) + (e.target_id != null ? 1 : 0);
    const hit = effects
      .filter((e) => !e.min_units && said(e))
      .filter((e) => e.target_id != null || e.item_id != null || e.tag != null)
      .filter((e) => covers(e, itemById[itemId]) && !here.some((u) => covers(e, u.item)))
      .sort((x, y) => rank(y) - rank(x))[0];
    return hit ? hit.note : '';
  };

  const occupants = (where, targetId) => units.filter((u) => where[u.key] === targetId);

  const conflictsIn = (where, targetId) => {
    const here = new Set(occupants(where, targetId).map((u) => u.item.id));
    return conflicts.filter((c) => (c.target_id == null || c.target_id === targetId) && c.items.every((id) => here.has(id)));
  };

  /** would the given item clash with what already stands on target? */
  const clashWith = (where, itemId, targetId, ignoreKey) => {
    const here = new Set(units.filter((u) => u.key !== ignoreKey && where[u.key] === targetId).map((u) => u.item.id));
    return conflicts.find((c) => (c.target_id == null || c.target_id === targetId) && c.items.includes(itemId) && c.items.filter((id) => id !== itemId).every((id) => here.has(id))) ?? null;
  };

  /** meter values for a placement state. */
  const metersFor = (where) => {
    const v = Object.fromEntries(meters.map((m) => [m.id, m.start]));
    for (const u of units) {
      const t = where[u.key];
      if (!t) continue;
      for (const [k, d] of Object.entries(unitFx(u.item.id, t))) if (k in v) v[k] += d;
    }
    for (const t of targets) {
      const n = occupants(where, t.id).length;
      for (const b of bonuses(t.id)) if (n >= b.min_units) for (const [k, d] of Object.entries(b.effects)) if (k in v) v[k] += Number(d);
    }
    for (const m of meters) v[m.id] = Math.min(m.max, Math.max(m.min, v[m.id]));
    return v;
  };

  /** aggregate effects currently produced by one target (for the in-place readout). */
  const targetFx = (where, targetId) => {
    const out = {};
    for (const u of occupants(where, targetId)) for (const [k, d] of Object.entries(unitFx(u.item.id, targetId))) out[k] = (out[k] ?? 0) + d;
    const n = occupants(where, targetId).length;
    for (const b of bonuses(targetId)) if (n >= b.min_units) for (const [k, d] of Object.entries(b.effects)) out[k] = (out[k] ?? 0) + Number(d);
    return out;
  };

  /** Confluence placements: grouped by item × target, in item order. */
  const placementsOf = (where) => {
    const acc = new Map();
    for (const u of units) {
      const t = where[u.key];
      if (!t) continue;
      const k = `${u.item.id}|${t}`;
      acc.set(k, { item_id: u.item.id, target_id: t, quantity: (acc.get(k)?.quantity ?? 0) + 1 });
    }
    return [...acc.values()];
  };

  const invalidOf = (where) => {
    const out = [];
    for (const pl of placementsOf(where)) {
      const f = fitOf(pl.item_id, pl.target_id);
      if (f.fit === 'blocked') out.push({ ...pl, reason: 'incompatible', note: f.note });
    }
    for (const t of targets) {
      for (const c of conflictsIn(where, t.id)) for (const id of c.items) out.push({ item_id: id, target_id: t.id, quantity: occupants(where, t.id).filter((u) => u.item.id === id).length, reason: 'conflict', note: c.note });
      const n = occupants(where, t.id).length;
      if (n > t.capacity) out.push({ item_id: null, target_id: t.id, quantity: n - t.capacity, reason: 'over_capacity', note: '' });
    }
    return out;
  };

  return {
    prompt: p.prompt,
    title: p.title,
    kicker: p.kicker,
    items,
    targets,
    units,
    unitByKey,
    itemById,
    targetById,
    meters,
    snap,
    rules,
    initial,
    fitOf,
    unitFx,
    unitNote,
    bonuses,
    landingNote,
    occupants,
    conflictsIn,
    clashWith,
    metersFor,
    targetFx,
    placementsOf,
    invalidOf,
  };
}

function normCompat(c) {
  if (!c) return [];
  if (Array.isArray(c)) return c.map((r) => ({ item_id: r.item_id != null ? String(r.item_id) : null, tag: r.tag != null ? String(r.tag).toLowerCase() : null, target_id: r.target_id ?? null, fit: fitKey(r.fit), note: r.note ?? '' }));
  // map form: { target_id: { item_id: fit } }
  return Object.entries(c).flatMap(([target_id, row]) => Object.entries(row ?? {}).map(([item_id, fit]) => ({ item_id, tag: null, target_id, fit: fitKey(fit), note: '' })));
}
