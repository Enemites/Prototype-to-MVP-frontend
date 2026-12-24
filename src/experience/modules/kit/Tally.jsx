// PLATFORM · the one number a surface is about, big enough to feel.
// A change rolls the number, stretches the bar, throws the difference in the
// air and rings: higher each time in a row it goes the right way.

import { useEffect, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { useCountUp } from '../../stage/Instruments';

const fmt = (n) => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });

export function Tally({ value, total, unit = '', quiet = false }) {
  const shown = useCountUp(value, 620);
  const last = useRef(value);
  const streak = useRef(0);
  const [jump, setJump] = useState(null);
  useEffect(() => {
    const d = value - last.current;
    const from = last.current;
    last.current = value;
    if (Math.abs(d) < 0.05 || quiet) return undefined;
    if (d > 0) {
      sfx.take(streak.current++);
      haptic([10, 24, 14]);
    } else {
      streak.current = 0;
      sfx.loss();
    }
    setJump({ d, from, k: Date.now() });
    const t = setTimeout(() => setJump(null), 1500);
    return () => clearTimeout(t);
  }, [value, quiet]);
  const pct = (x) => `${Math.min(100, Math.max(0, (x / (total || 1)) * 100))}%`;
  const full = value >= total - 0.05;
  return (
    <div className="mk-tally" data-full={full || undefined} role="status" aria-label={`${fmt(value)} dari ${fmt(total)} ${unit}`}>
      <p aria-hidden>
        <b>{fmt(Math.abs(shown - value) < 0.5 ? value : Math.round(shown))}</b> dari {fmt(total)} {unit}
        {jump && (
          <em key={jump.k} data-bad={jump.d < 0 || undefined}>
            {jump.d > 0 ? '+' : '−'}
            {fmt(Math.abs(jump.d))}
          </em>
        )}
      </p>
      <span aria-hidden>
        <i style={{ width: pct(value) }} />
        {jump && jump.d > 0 && <u key={jump.k} style={{ left: pct(jump.from), width: `calc(${pct(value)} - ${pct(jump.from)})` }} />}
      </span>
    </div>
  );
}

/** The difference, thrown beside any number that just moved. `up`: more is better. */
export function Throw({ value, unit = '', up = true, sound = false }) {
  const last = useRef(value);
  const streak = useRef(0);
  const [jump, setJump] = useState(null);
  useEffect(() => {
    const d = (value ?? 0) - (last.current ?? 0);
    const had = last.current != null;
    last.current = value;
    if (!had || value == null || Math.abs(d) < 0.05) return undefined;
    const good = d > 0 === up;
    if (sound) {
      if (good) sfx.gain(streak.current++);
      else {
        streak.current = 0;
        sfx.loss();
      }
    }
    setJump({ d, good, k: Date.now() });
    const t = setTimeout(() => setJump(null), 1500);
    return () => clearTimeout(t);
  }, [value, up, sound]);
  if (!jump) return null;
  return (
    <em key={jump.k} className="mk-throw" data-bad={!jump.good || undefined} aria-hidden>
      {jump.d > 0 ? '+' : '−'}
      {fmt(Math.abs(jump.d))}
      {unit}
    </em>
  );
}
