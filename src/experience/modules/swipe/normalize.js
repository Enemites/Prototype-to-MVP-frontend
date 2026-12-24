// PLATFORM · Swipe: one model from either a Lab content pack or an arena
// payload ({prompt, actions[{id,label,dir,tone}], items[{…, forecast}], reversibility}).
// The platform — never the content — decides what each verb looks like.

export const DIRS = ['right', 'left', 'up', 'down'];

/** Verb → stable default direction (content may override with direction_map). */
const VERB_DIR = { keep: 'right', discard: 'left', replace: 'up', route: 'up', defer: 'down' };

/** Platform visuals per verb: tone on the dark table, ink on cream paper. */
export const VERB = {
  keep: { tone: '#62ffb6', ink: '#0a7a4b', name: 'Peti simpan' },
  discard: { tone: '#ff5b1f', ink: '#c23a0c', name: 'Penghancur' },
  replace: { tone: '#8fb3ff', ink: '#2c4fa8', name: 'Mesin tukar' },
  defer: { tone: '#ffc24b', ink: '#9a6200', name: 'Rak tunda' },
  route: { tone: '#e3c9a0', ink: '#7a4e17', name: 'Tabung kirim' },
};

const GUESS = [
  [/keep|simpan|tahan|pertahan|allow|izin|terima|accept|priorit|tangani|handle|approve|lolos|pakai/i, 'keep'],
  [/discard|drop|buang|reject|tolak|blokir|block|hapus|remove|cut|batal|kill/i, 'discard'],
  [/replace|ganti|tukar|swap|substitu|ringan|kompensasi|compensat/i, 'replace'],
  [/defer|tunda|later|nanti|hold|karantina|quarant|antre|wait/i, 'defer'],
  [/route|kirim|arah|eskalasi|escalat|forward|terus|rujuk|refer|delegat/i, 'route'],
];
const TONE_VERB = { good: 'keep', bad: 'discard', caution: 'defer', info: 'replace' };

const verbOf = (a, i) => {
  if (a.verb && VERB[a.verb]) return a.verb;
  const hit = GUESS.find(([re]) => re.test(`${a.id} ${a.label ?? ''}`));
  if (hit) return hit[1];
  if (a.tone && TONE_VERB[a.tone]) return TONE_VERB[a.tone];
  return ['keep', 'discard', 'replace', 'defer'][i % 4];
};

const mid = (v) => (Array.isArray(v) ? (Number(v[0]) + Number(v[1])) / 2 : Number(v) || 0);

const titleCase = (s) => String(s).replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export function normalize(raw, vitals) {
  const p = raw?.payload?.data ?? raw?.payload ?? raw ?? {};
  const rawItems = p.items ?? p.cards ?? [];
  const dmap = p.direction_map ?? {};
  const byAction = Object.fromEntries(Object.entries(dmap).map(([dir, id]) => [id, dir]));

  // actions (array of objects or strings, or only a direction_map)
  let list = Array.isArray(p.actions) && p.actions.length ? p.actions : Object.values(dmap);
  if (!list.length) list = [{ id: 'keep', label: 'Pertahankan' }, { id: 'discard', label: 'Buang' }];
  const used = new Set();
  const actions = list.map((a, i) => (typeof a === 'string' ? { id: a, label: titleCase(a) } : a)).map((a, i) => {
    const verb = verbOf(a, i);
    let dir = a.dir ?? byAction[a.id];
    if (!dir || used.has(dir)) dir = !used.has(VERB_DIR[verb]) ? VERB_DIR[verb] : DIRS.find((d) => !used.has(d));
    used.add(dir);
    return { id: a.id, label: a.label ?? titleCase(a.id), hint: a.hint ?? a.description, verb, dir, capacity: a.capacity ?? p.capacity?.[a.id] ?? null };
  });

  const items = rawItems.map((it) => ({
    id: it.id,
    label: it.label ?? it.title ?? it.id,
    meta: it.meta ?? it.category ?? null,
    description: it.description ?? it.body ?? '',
    facts: Array.isArray(it.facts) ? it.facts : it.tags ? it.tags.map((t) => ({ label: null, value: t })) : [],
    replacement: it.replacement ?? null,
    forecast: it.forecast ?? null,
  }));

  // consequence_map[item][action] = {effects, note}; fall back to arena forecasts
  const cmap = p.consequence_map ?? {};
  const consequence = (itemId, actionId) => {
    const c = cmap[itemId]?.[actionId];
    if (c) return { effects: c.effects ?? {}, note: c.note ?? c.label ?? null };
    const it = items.find((x) => x.id === itemId);
    const f = it?.forecast?.[actionId];
    if (f) {
      const effects = Object.fromEntries(Object.entries(f.vitals ?? f.effects ?? {}).map(([k, v]) => [k, mid(v)]));
      return { effects, note: f.note ?? null };
    }
    return { effects: {}, note: null };
  };
  // the line the bin says when a card lands: the pack's own note, exactly as
  // written (voice plan: consequence_map.*.*.note); forecasts and labels stay text
  const noteOf = (itemId, actionId) => {
    const n = cmap[itemId]?.[actionId]?.note;
    return typeof n === 'string' && n.trim() ? n : null;
  };

  // meters: declared by the pack, or inferred from the keys the consequences touch
  let meters = (p.meters ?? []).map((m) => ({ ...m, start: vitals?.[m.id] ?? m.start ?? 0 }));
  if (!meters.length) {
    const keys = new Set();
    for (const it of items) for (const a of actions) Object.keys(consequence(it.id, a.id).effects).forEach((k) => keys.add(k));
    meters = [...keys].slice(0, 4).map((k) => ({ id: k, label: titleCase(k), start: vitals?.[k] ?? null, better: 'up' }));
  }

  const qs = p.queue_state ?? {};
  const initial = (qs.processed ?? []).filter((x) => items.some((i) => i.id === x.item_id) && actions.some((a) => a.id === x.action));

  return {
    items,
    actions,
    meters,
    consequence,
    noteOf,
    reversible: p.reversibility !== false,
    requireAll: p.rules?.require_all !== false,
    visible: Math.max(1, Math.min(4, qs.visible ?? 3)),
    initial,
    prompt: p.prompt,
  };
}

export const fmt = (v, unit) => {
  if (v == null || !Number.isFinite(v)) return '—';
  const r = Math.abs(v) >= 10 || Number.isInteger(v) ? Math.round(v) : Math.round(v * 10) / 10;
  return `${String(r).replace('.', ',')}${unit ? ` ${unit}` : ''}`;
};
export const signed = (v) => (v > 0 ? `+${fmt(v)}` : v < 0 ? `−${fmt(-v)}` : '±0');
/** Is a delta good for this meter? */
export const goodness = (m, d) => (d === 0 ? 0 : (m.better === 'down' ? -d : d) > 0 ? 1 : -1);
