// PLATFORM · what happened next.
//
// A decision that ends in "recorded" has cost the player effort and given
// nothing back. Every pack may say what followed, in `after`: a list of endings
// tried from the top, the first whose `if` holds is the one that happened.
//
//   after: [
//     { id: 'late', if: { confidence: { min: 75 } }, say: '…', why: '…', tone: 'bad' },
//     { id: 'rest', say: '…' },                      // no `if`: everything else
//   ]
//
// `if` reads the module's own action_data by path (then the output around it). A condition is a value
// (equal), { min, max }, { in: […] }, { has: x }, { any: […] }, { all: […] } or { not: cond }.

const at = (o, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);

const holds = (v, c) => {
  if (c === null || typeof c !== 'object') return v === c;
  if ('not' in c) return !holds(v, c.not);
  if ('in' in c) return c.in.includes(v);
  const list = Array.isArray(v) ? v : v && typeof v === 'object' ? Object.keys(v) : [];
  if ('has' in c) return list.includes(c.has);
  if ('any' in c) return c.any.some((x) => list.includes(x));
  if ('all' in c) return c.all.every((x) => list.includes(x));
  const n = Array.isArray(v) ? v.length : Number(v);
  if (!Number.isFinite(n)) return false;
  return (c.min == null || n >= c.min) && (c.max == null || n <= c.max);
};

const idOf = (e, i) => e.id ?? `a${i + 1}`;

/** The ending this output leads to, or null when the pack does not say. */
export function afterOf(pack, output) {
  const list = pack?.after ?? [];
  const data = output?.action_data ?? output;
  if (!list.length || !data) return null;
  const i = list.findIndex((e) => Object.entries(e.if ?? {}).every(([path, c]) => holds(at(data, path) ?? at(output, path), c)));
  return i < 0 ? null : { ...list[i], id: idOf(list[i], i), index: i, total: list.length };
}

/* ── endings found so far, per pack, in this browser ─────────────── */
const KEY = 'enemites.lab.found';
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
};

export const foundIn = (packId) => read()[packId] ?? [];

/** Remember an ending. Returns the list for this pack, and whether it is new. */
export function remember(packId, id) {
  const all = read();
  const had = all[packId] ?? [];
  const fresh = !had.includes(id);
  const list = fresh ? [...had, id] : had;
  if (fresh) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...all, [packId]: list }));
    } catch {
      /* private mode: the ending is still shown, only not remembered */
    }
  }
  return { list, fresh };
}
