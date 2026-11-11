import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  formatValue,
  formatDelta,
  deltaTone,
  toneColor,
  inDanger,
  clamp,
  TIER_LABEL,
  DIRECTION,
} from '../model';

/** Smoothly counts a number toward its target (instrument needle feel). */
export function useCountUp(target, ms = 900) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf;
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      const v = a + (target - a) * e;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);
  return shown;
}

const pct = (v, x) => clamp((x - v.min) / (v.max - v.min || 1)) * 100;

/* ------------------------------------------------------------------ */
/* Vital — one living instrument of the world state                    */
/* ------------------------------------------------------------------ */
export function Vital({ v, ghost, compact = false }) {
  const shown = useCountUp(v.value);
  const danger = inDanger(v);
  const [flash, setFlash] = useState(null);
  const lastChange = useRef(v.changedAt);

  useEffect(() => {
    if (v.changedAt && v.changedAt !== lastChange.current && Math.abs(v.delta) > 1e-6) {
      lastChange.current = v.changedAt;
      setFlash({ delta: v.delta, key: v.changedAt });
      const t = setTimeout(() => setFlash(null), 2600);
      return () => clearTimeout(t);
    }
  }, [v.changedAt, v.delta]);

  const fill = pct(v, shown);
  const dz =
    v.danger?.below != null
      ? { left: 0, width: pct(v, v.danger.below) }
      : v.danger?.above != null
        ? { left: pct(v, v.danger.above), width: 100 - pct(v, v.danger.above) }
        : null;

  let ghostBox = null;
  let ghostTone = 'neutral';
  if (ghost) {
    const lo = pct(v, clamp(v.value + ghost[0], v.min, v.max));
    const hi = pct(v, clamp(v.value + ghost[1], v.min, v.max));
    ghostBox = { left: Math.min(lo, hi), width: Math.max(1.5, Math.abs(hi - lo)) };
    ghostTone = deltaTone(v, (ghost[0] + ghost[1]) / 2);
  }

  const flashTone = flash ? deltaTone(v, flash.delta) : null;

  return (
    <div
      className="relative min-w-0"
      style={{ padding: compact ? '8px 10px' : '9px 14px 10px' }}
      aria-label={`${v.label} ${formatValue(v)} ${v.unit ?? ''}${danger ? ', zona merah' : ''}`}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 rounded-[10px]"
        initial={false}
        animate={{
          backgroundColor: flash
            ? flashTone === 'good'
              ? 'rgba(98,255,182,0.07)'
              : 'rgba(255,91,31,0.09)'
            : danger
              ? 'rgba(255,91,31,0.05)'
              : 'rgba(0,0,0,0)',
        }}
        transition={{ duration: 0.6 }}
      />
      <div className="relative flex items-center justify-between gap-2">
        <span className="xp-kicker truncate max-sm:tracking-[0.06em]" style={{ color: danger ? 'var(--xp-signal)' : undefined }}>
          {v.label}
        </span>
        {danger && (
          <span className="xp-mono text-[9px] tracking-[0.14em] xp-breathe" style={{ color: 'var(--xp-signal)' }}>
            ▲ MERAH
          </span>
        )}
      </div>
      <div className="relative mt-1 flex flex-wrap items-baseline gap-x-1.5">
        <motion.span
          className="xp-mono font-medium leading-none xp-vital-value"
          style={{ letterSpacing: '-0.02em', ...(compact ? { fontSize: 20 } : {}) }}
          animate={flash ? { y: [0, -3, 0] } : { y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {formatValue(v, shown)}
        </motion.span>
        <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>
          {v.unit === 'idx' ? '' : v.unit}
        </span>
        <AnimatePresence>
          {flash && (
            <motion.span
              key={flash.key}
              className="xp-mono text-[11px] font-semibold ml-auto whitespace-nowrap"
              style={{ color: toneColor[flashTone] }}
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
            >
              {flash.delta > 0 ? '▲' : '▼'} {formatDelta(v, flash.delta)}
            </motion.span>
          )}
          {!flash && ghost && (
            <motion.span
              key="ghost"
              className="xp-mono text-[10.5px] ml-auto whitespace-nowrap hidden sm:inline"
              style={{ color: toneColor[ghostTone] }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {formatDelta(v, ghost[0])}…{formatDelta(v, ghost[1]).replace('+', '')}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
      <div className="xp-gauge mt-2.5" style={{ color: toneColor[ghostTone] }}>
        {dz && <div className="xp-gauge-danger" style={{ left: `${dz.left}%`, width: `${dz.width}%` }} />}
        <motion.div
          className="xp-gauge-fill"
          style={{ background: danger ? 'var(--xp-signal)' : 'var(--xp-ink)' }}
          initial={false}
          animate={{ width: `${fill}%` }}
          transition={{ type: 'spring', stiffness: 90, damping: 18 }}
        />
        <AnimatePresence>
          {ghostBox && (
            <motion.div
              key="g"
              className="xp-gauge-ghost"
              initial={{ opacity: 0, scaleX: 0.6 }}
              animate={{ opacity: 1, scaleX: 1, left: `${ghostBox.left}%`, width: `${ghostBox.width}%` }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />
          )}
        </AnimatePresence>
      </div>
      {!compact && (
        <div className="xp-vital-spark">
          <Spark history={v.history} danger={danger} />
        </div>
      )}
    </div>
  );
}

function Spark({ history = [], danger }) {
  if (history.length < 2)
    return (
      <svg viewBox="0 0 100 14" preserveAspectRatio="none" className="mt-2 block w-full" style={{ height: 14 }} aria-hidden>
        <line x1="0" x2="100" y1="7" y2="7" stroke="var(--xp-line)" strokeDasharray="1 3" vectorEffect="non-scaling-stroke" />
      </svg>
    );
  const min = Math.min(...history);
  const max = Math.max(...history);
  const w = 100;
  const h = 14;
  const slots = Math.max(7, history.length);
  const off = slots - history.length;
  const pts = history.map((x, i) => [((off + i) / (slots - 1)) * w, h - 2 - ((x - min) / (max - min || 1)) * (h - 4)]);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-2 block w-full" style={{ height: h }} aria-hidden>
      <polyline
        points={pts.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke={danger ? 'var(--xp-signal)' : 'var(--xp-ink-3)'}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="1.6" fill="var(--xp-ink)" />
    </svg>
  );
}

export function VitalsStrip({ vitals, forecast, compact = false }) {
  return (
    <div className="xp-noscroll overflow-x-auto px-4 lg:px-6">
      {/* phones: the vitals wrap into rows of three instead of running off the edge */}
      <div
        className="xp-vitals grid gap-1 rounded-[14px] border"
        style={{
          borderColor: 'var(--xp-line)',
          background: 'rgba(20,20,19,0.6)',
          '--vn': vitals.length,
        }}
      >
        {vitals.map((v, i) => (
          <div key={v.id} className="relative" style={{ borderLeft: i ? '1px solid var(--xp-line)' : 'none' }}>
            <Vital v={v} ghost={forecast?.vitals?.[v.id]} compact={compact} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tension line — the arena's arc, drawn as a living pulse             */
/* ------------------------------------------------------------------ */
export function TensionLine({ pressure = 0.3, tier = 'LOW', direction }) {
  // A live monitor trace: amplitude and tempo follow world pressure.
  const W = 180;
  const H = 30;
  const period = 45;
  const mid = H / 2;
  const amp = 3 + pressure * 10;
  let d = `M0,${mid}`;
  for (let x = 0; x < W + period; x += period) {
    d += ` L${x + 14},${mid} L${x + 17},${mid - amp * 0.25} L${x + 20},${mid} L${x + 24},${mid} L${x + 26},${mid + amp * 0.35} L${x + 29},${mid - amp} L${x + 32},${mid + amp * 0.5} L${x + 34},${mid} L${x + period},${mid}`;
  }
  const color = tier === 'CRITICAL' || tier === 'HIGH' ? 'var(--xp-signal)' : tier === 'MEDIUM' ? 'var(--xp-caution)' : 'var(--xp-stable)';
  const speed = 1.9 - pressure * 1.2;
  return (
    <div className="flex items-center gap-3 min-w-0" title="Denyut tekanan dunia">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="hidden md:block shrink-0" aria-hidden>
        <defs>
          <linearGradient id="xp-tl-fade" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.25" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.85" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="xp-tl-mask">
            <rect width={W} height={H} fill="url(#xp-tl-fade)" />
          </mask>
        </defs>
        <g mask="url(#xp-tl-mask)">
          <line x1="0" x2={W} y1={mid} y2={mid} stroke="var(--xp-line)" />
          <motion.path
            d={d}
            fill="none"
            stroke={color}
            strokeWidth="1.5"
            strokeLinejoin="round"
            animate={{ x: [0, -period] }}
            transition={{ duration: speed, repeat: Infinity, ease: 'linear' }}
          />
        </g>
      </svg>
      <div className="leading-tight min-w-0">
        <div className="xp-kicker">Tekanan</div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: color }} />
          <span className="text-[13px] font-semibold">{TIER_LABEL[tier]}</span>
          {direction && (
            <span className="xp-mono text-[10px] tracking-[0.14em] uppercase truncate" style={{ color: 'var(--xp-ink-3)' }}>
              · {DIRECTION[direction]?.label}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
