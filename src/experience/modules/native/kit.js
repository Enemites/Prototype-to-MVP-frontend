// PLATFORM · what the Lab's new surfaces know, apart from how they look.
//
// One idea runs through all of them: content can be long, short, good or bad,
// and the player must never have to read all of it to know what is going on.
//   · State is an object you see (ticks on a gauge, a plank that bends).
//   · Words come one sentence at a time, always in the same place.
//   · Touch shows what would happen. A second touch, or a push, does it.
// Nothing here knows a domain: it only gets labels, numbers and directions.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/* ── health: every metric as "how much room is left", whatever its direction ── */
export function healthOf(v, x = v.value) {
  const span = v.max - v.min || 1;
  const k = Math.max(0, Math.min(1, (x - v.min) / span));
  return v.invert ? 1 - k : k;
}
export function dangerOf(v) {
  const edge = v.danger?.below ?? v.danger?.above;
  return edge == null ? null : healthOf(v, edge);
}

/* ── sentences: any text, cut to pieces a glance can hold ──────────── */
const ROOM = 84;
/** Even pieces, broken at a comma when one is near, so no last word is left alone. */
function pieces(s) {
  const n = Math.ceil(s.length / ROOM);
  if (n < 2) return s ? [s] : [];
  let cut = ROOM;
  let best = Infinity;
  for (let i = s.indexOf(' '); i > 0 && i <= ROOM; i = s.indexOf(' ', i + 1)) {
    const off = Math.abs(i - s.length / n) - (/[,;:]/.test(s[i - 1]) ? 20 : 0);
    if (off < best) { best = off; cut = i; }
  }
  return [s.slice(0, cut), ...pieces(s.slice(cut).trim())];
}
export const sentences = (text) => String(text ?? '').split(/(?<=[.!?])\s+/).flatMap((s) => pieces(s.trim()));
const readingTime = (s) => 750 + s.length * 42;

/**
 * The one place words appear. tell(text, { by, tone, id }) replaces what is
 * there; a long text plays sentence by sentence and rests on its last one.
 */
export function useCaption(first) {
  const [line, setLine] = useState(() => ({ list: [first].flat().flatMap(sentences), at: 0, k: 0 }));
  const k = useRef(0);
  const tell = useCallback((text, o = {}) => {
    const list = Array.isArray(text) ? text.flatMap(sentences) : sentences(text);
    setLine((was) => (list.length === was.list.length && list.every((s, i) => s === was.list[i]) && o.by === was.by ? was : { list, at: 0, k: ++k.current, ...o }));
  }, []);
  const next = useCallback(() => setLine((l) => (l.at < l.list.length - 1 ? { ...l, at: l.at + 1 } : l)), []);
  const text = line.list[line.at] ?? '';
  const more = line.at < line.list.length - 1;
  useEffect(() => {
    if (!more || line.still) return undefined;
    const t = setTimeout(next, readingTime(text));
    return () => clearTimeout(t);
  }, [text, more, next, line.still]);
  return { ...line, text, more, tell, next };
}

export const useCalm = () => !!useReducedMotion();
