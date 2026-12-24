// PLATFORM · Swipe ledger — where every throw shows up as a number.
//
// One slim tube per meter: the fill is the state after the cards that have
// landed, the hatched ghost is what the leaning card would do, the tick is
// where the meter started. Good/bad is computed from the meter's `better`
// direction, never chosen by content.

import { motion } from 'framer-motion';
import { fmt, signed, goodness } from './normalize';

export function Ledger({ meters, values, ghost, pulse }) {
  if (!meters.length) return null;
  return (
    <div className="sw-ledger" role="list" aria-label="Neraca akibat">
      {meters.map((m) => {
        const v = values[m.id];
        const d = ghost?.[m.id] ?? 0;
        const has = Number.isFinite(m.min) && Number.isFinite(m.max) && Number.isFinite(v);
        const span = has ? m.max - m.min || 1 : 1;
        const pct = (x) => Math.max(0, Math.min(100, ((x - m.min) / span) * 100));
        const g = goodness(m, d);
        const drift = Number.isFinite(v) && Number.isFinite(m.start) ? v - m.start : 0;
        const gd = goodness(m, drift);
        const tone = (k) => (k > 0 ? 'var(--xp-stable)' : k < 0 ? 'var(--xp-signal)' : 'var(--xp-ink-3)');
        return (
          <div key={m.id} className="sw-meter" role="listitem" aria-label={`${m.label}: ${fmt(v, m.unit)}${d ? `, pratinjau ${signed(d)}` : ''}`}>
            <div className="flex items-baseline justify-between gap-2 min-w-0">
              <span className="xp-kicker leading-tight">{m.label}</span>
              <span className="xp-mono text-[12.5px] whitespace-nowrap tabular-nums">
                <motion.span key={`${m.id}-${pulse?.[m.id] ?? 0}`} initial={pulse?.[m.id] ? { color: tone(gd) } : false} animate={{ color: 'var(--xp-ink)' }} transition={{ duration: 1.2 }}>
                  {fmt(v)}
                </motion.span>
                {m.unit && <span className="text-[12px] ml-0.5" style={{ color: 'var(--xp-ink-3)' }}>{m.unit}</span>}
                {d !== 0 && (
                  <span className="ml-1.5" style={{ color: tone(g) }}>
                    {signed(d)}
                  </span>
                )}
              </span>
            </div>
            {has ? (
              <div className="sw-track" aria-hidden>
                <span className="sw-fill" style={{ width: `${pct(v)}%`, background: drift ? tone(gd) : 'var(--xp-ink-3)' }} />
                {d !== 0 && <span className="sw-ghost" style={{ left: `${pct(Math.min(v, v + d))}%`, width: `${Math.abs(pct(v + d) - pct(v))}%`, '--g': g > 0 ? '#62ffb6' : '#ff5b1f' }} />}
                <span className="sw-start" style={{ left: `${pct(m.start)}%` }} />
              </div>
            ) : (
              <div className="xp-mono text-[12px] mt-1" style={{ color: tone(gd) }} aria-hidden>
                {drift ? `${signed(drift)} sejak awal` : 'belum berubah'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
