// PLATFORM · every number of the world, readable at a glance.
//
// A row of fine marks, like the scale on an instrument. The dark ones are what
// is left; a taller red one says where it becomes dangerous. While a choice is
// in the hand, the marks it would take turn red and the ones it would bring
// stand up in green.

import { memo, useEffect, useRef } from 'react';
import { sfx, haptic } from '../../sound';

const N = 32;
export const rodsSize = (w, h, n) => {
  const row = h < 560 ? 21 : 25;
  return { W: Math.min(w, 580), row, H: n * row + (h < 560 ? 12 : 18) };
};
const count = (h) => Math.round(Math.max(0, Math.min(1, h)) * N);

/** Ticks that moved are heard, one row after the other. */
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

function Rod({ m, then, i, size, tell, items }) {
  const { W, row } = size;
  const lab = Math.round(Math.min(176, W * 0.38));
  const long = items.some((x) => x.label.length * 7 > lab - 20); // one size for the whole group
  const ww = W - lab - 22;
  const pitch = ww / N;
  const have = count(m.health);
  let to = then == null ? have : count(then);
  // a small change is still a change
  if (then != null && to === have && Math.abs(then - m.health) > 0.004) to = Math.max(0, Math.min(N, have + Math.sign(then - m.health)));
  const bad = m.danger != null && (then ?? m.health) <= m.danger + 0.001;
  return (
    <button type="button" className="rd" style={{ top: 6 + i * row, height: row }} onClick={() => tell(m.id)} data-bad={bad || undefined} data-long={long || undefined}
      aria-label={`${m.label}: ${m.now ?? `${Math.round(m.health * 100)}%`}${m.danger != null && m.health <= m.danger ? ', dalam bahaya' : ''}`}>
      <span className="rd-name" style={{ width: lab }}>{m.label}</span>
      <span className="rd-rail" style={{ width: ww }} aria-hidden>
        {Array.from({ length: N }, (_, j) => {
          let c = j < have ? m.coat ?? (bad ? 'bad' : 'have') : 'off';
          if (j >= to && j < have) c = 'down';
          if (j >= have && j < to) c = 'up';
          return <b key={j} data-c={c} style={{ left: (j + 0.5) * pitch - 1.25, transitionDelay: `${Math.min(10, Math.abs(j - have)) * 14}ms` }} />;
        })}
        {m.danger != null && <i className="rd-mark" style={{ left: pitch * m.danger * N - 1 }} />}
      </span>
    </button>
  );
}

function Rods({ items, ghost, size, tell }) {
  useClicks(items);
  return (
    <div className="rds" style={{ height: size.H }}>
      <div style={{ width: size.W }}>
        {items.map((m, i) => <Rod key={m.id} m={m} i={i} then={ghost?.[m.id]} size={size} tell={tell} items={items} />)}
      </div>
    </div>
  );
}
export default memo(Rods);
