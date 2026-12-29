// PLATFORM · every number of the world, countable at a glance.
//
// Twenty beads on a rod. Those on the left are what is left, a mark on the rod
// says where it becomes dangerous. While a choice is in the hand, the beads it
// would take slide away in red and the ones it would bring come in green.

import { memo, useEffect, useRef } from 'react';
import { sfx, haptic } from '../../sound';

const N = 20;
export const rodsSize = (w, h, n) => {
  const row = h < 620 ? 22 : 26;
  return { W: Math.min(w, 660), row, H: n * row + 18 };
};
const count = (h) => Math.round(Math.max(0, Math.min(1, h)) * N);

/** Beads that moved are heard, one row after the other. */
function useClicks(items) {
  const last = useRef({});
  useEffect(() => {
    if (!items) return undefined;
    const moved = items.filter((m) => last.current[m.id] != null && Math.abs(last.current[m.id] - m.health) > 0.004).map((m) => [m.id, m.health > last.current[m.id]]);
    last.current = Object.fromEntries(items.map((m) => [m.id, m.health]));
    if (!moved.length || items[0]?.quiet) return undefined;
    const ts = moved.map(([, up], i) => setTimeout(() => (up ? sfx.gain(i) : sfx.loss()), i * 85));
    if (moved.some(([, up]) => !up)) haptic(14);
    return () => ts.forEach(clearTimeout);
  }, [items]);
}

function Rod({ m, then, i, size, tell }) {
  const { W, row } = size;
  const lab = Math.round(Math.min(156, W * 0.35));
  const ww = W - lab - 14;
  const pitch = ww / (N + 2.4);
  const have = count(m.health);
  let to = then == null ? have : count(then);
  // a small change is still a change
  if (then != null && to === have && Math.abs(then - m.health) > 0.004) to = Math.max(0, Math.min(N, have + Math.sign(then - m.health)));
  const bad = m.danger != null && (then ?? m.health) <= m.danger + 0.001;
  return (
    <button type="button" className="rd" style={{ top: 9 + i * row, height: row }} onClick={() => tell(m.id)} data-bad={bad || undefined} data-long={m.label.length > 16 || undefined}
      aria-label={`${m.label}: ${m.now ?? `${Math.round(m.health * 100)}%`}${m.danger != null && m.health <= m.danger ? ', dalam bahaya' : ''}`}>
      <span className="rd-name" style={{ width: lab }}>{m.label}</span>
      <span className="rd-rail" style={{ width: ww }} aria-hidden>
        {m.danger != null && <i className="rd-mark" style={{ left: pitch * m.danger * N - 1.5 }} />}
        {Array.from({ length: N }, (_, j) => {
          const left = j < have;
          let x = left ? j * pitch : ww - (N - j) * pitch;
          let c = left ? m.coat ?? (bad ? 'bad' : 'have') : 'off';
          if (j >= to && j < have) { c = 'down'; x += pitch * 0.9; }
          if (j >= have && j < to) { c = 'up'; x = j * pitch + pitch * 0.9; }
          return <b key={j} data-c={c} style={{ width: pitch - 1.5, transform: `translateX(${x.toFixed(1)}px)`, transitionDelay: `${Math.min(12, Math.abs(j - have)) * 12}ms` }} />;
        })}
      </span>
    </button>
  );
}

function Rods({ items, ghost, size, tell }) {
  useClicks(items);
  return (
    <div className="rds" style={{ height: size.H }}>
      <div style={{ width: size.W }}>
        {items.map((m, i) => <Rod key={m.id} m={m} i={i} then={ghost?.[m.id]} size={size} tell={tell} />)}
      </div>
    </div>
  );
}
export default memo(Rods);
