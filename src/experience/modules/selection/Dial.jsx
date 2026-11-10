// PLATFORM · Selection — the brass consequence dials on the far edge of the table.
//
// One dial per vital. The needle is reality: it only moves when a decision
// lands. What is on the table shows as a coloured arc + a dashed steel-blue
// ghost needle; the card you are looking at shows as a hollow cream marker.

import { motion, useReducedMotion } from 'framer-motion';
import { clampV, dangerBand, fmt, fmtDelta, inDanger, isGood } from './model';

const CX = 70;
const CY = 70;
const R = 52;
const pt = (f, r = R) => {
  const a = Math.PI + Math.max(0, Math.min(1, f)) * Math.PI;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
};
const arc = (f0, f1, r = R) => {
  const a = Math.min(f0, f1);
  const b = Math.max(f0, f1);
  const [x0, y0] = pt(a, r);
  const [x1, y1] = pt(b, r);
  return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
};

export function Dial({ v, base, plan, compare, landed, compact }) {
  const reduce = useReducedMotion();
  const span = v.max - v.min || 1;
  const f = (x) => (clampV(v, x) - v.min) / span;
  const now = landed ? plan : base;
  const dPlan = plan - base;
  const dCmp = compare != null ? compare - base : null;
  const danger = dangerBand(v);
  const hasPlan = Math.abs(dPlan) > 1e-9;
  const good = isGood(v, dPlan);
  const tone = !hasPlan ? 'var(--xp-ink-3)' : good ? 'var(--xp-stable)' : 'var(--xp-signal)';
  const bad = inDanger(v, landed ? plan : hasPlan ? plan : base);
  const angle = (x) => -90 + f(x) * 180;
  const [gx, gy] = pt(f(plan), R - 4);
  const [cx2, cy2] = compare != null ? pt(f(compare), R) : [0, 0];
  const unit = v.unit ? ` ${v.unit}` : '';
  return (
    <div className={`flex flex-col items-center select-none ${compact ? 'w-full max-w-[96px] min-w-0' : 'w-[118px] sm:w-[132px]'}`} role="img" aria-label={`${v.label}: ${fmt(v, base)}${unit}${hasPlan ? `, ramalan ${fmt(v, plan)}${unit} (${fmtDelta(v, dPlan)})` : ''}`}>
      <svg viewBox="0 0 140 84" className="w-full overflow-visible">
        {/* brass bezel + face */}
        <path d={`M${CX - 64},${CY} A64,64 0 0 1 ${CX + 64},${CY} Z`} fill="#15120f" />
        <path d={arc(0, 1, 63)} stroke="#7a6143" strokeWidth="3.5" fill="none" />
        <path d={arc(0, 1, 65)} stroke="rgba(255,226,170,0.25)" strokeWidth="0.8" fill="none" />
        <line x1={CX - 66} y1={CY + 1} x2={CX + 66} y2={CY + 1} stroke="#7a6143" strokeWidth="3" strokeLinecap="round" />
        <path d={arc(0, 1)} stroke="rgba(237,232,221,0.09)" strokeWidth="7" fill="none" />
        {danger && <path d={arc(danger[0], danger[1])} stroke="#ff5b1f" strokeOpacity="0.38" strokeWidth="7" strokeDasharray="2 2.5" fill="none" />}
        {Array.from({ length: 11 }, (_, i) => {
          const [x0, y0] = pt(i / 10, 44);
          const [x1, y1] = pt(i / 10, i % 5 === 0 ? 37 : 40);
          return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="rgba(237,232,221,0.35)" strokeWidth={i % 5 === 0 ? 1.4 : 0.8} />;
        })}
        {/* what is on the table */}
        {hasPlan && <path d={arc(f(base), f(plan))} stroke={tone} strokeOpacity={landed ? 0.9 : 0.55} strokeWidth="7" fill="none" style={{ transition: 'all 0.35s' }} />}
        {hasPlan && !landed && (
          <line x1={CX} y1={CY} x2={gx} y2={gy} stroke="#8fb3ff" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
        )}
        {/* the card you are looking at */}
        {compare != null && Math.abs(compare - plan) > 1e-9 && !landed && (
          <g>
            <circle cx={cx2} cy={cy2} r="5.5" fill="#15120f" stroke="#ede8dd" strokeWidth="1.6" />
            <circle cx={cx2} cy={cy2} r="1.6" fill="#ede8dd" />
          </g>
        )}
        {/* reality */}
        <motion.g
          style={{ originX: `${CX}px`, originY: `${CY}px` }}
          initial={false}
          animate={{ rotate: angle(now) }}
          transition={reduce ? { duration: 0 } : landed ? { type: 'spring', stiffness: 70, damping: 6, mass: 0.9 } : { type: 'spring', stiffness: 160, damping: 18 }}
        >
          <path d={`M${CX - 2.2},${CY} L${CX},${CY - 47} L${CX + 2.2},${CY} Z`} fill={bad && landed ? '#ff5b1f' : '#ede8dd'} />
        </motion.g>
        <circle cx={CX} cy={CY} r="6" fill="#2a2119" stroke="#b08d57" strokeWidth="2" />
      </svg>
      <div className="-mt-0.5 w-full text-center leading-tight">
        <div className={`${compact ? 'text-[10.5px]' : 'text-[11.5px]'} sm:text-[12px] font-semibold truncate`} style={{ color: 'var(--xp-ink)' }} title={v.label}>
          {v.label}
        </div>
        <div className={`xp-mono ${compact ? 'text-[10px]' : 'text-[11px]'} whitespace-nowrap`} style={{ color: bad ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
          {fmt(v, now)}
          <span style={{ color: 'var(--xp-ink-4)' }}>{unit}</span>
          {hasPlan && !landed && <span style={{ color: '#8fb3ff' }}> → {fmt(v, plan)}</span>}
        </div>
        <div className="xp-mono text-[10.5px] h-[15px] whitespace-nowrap">
          {hasPlan && <span style={{ color: tone }}>{fmtDelta(v, dPlan)}</span>}
          {dCmp != null && Math.abs(compare - plan) > 1e-9 && !landed && (
            <span style={{ color: 'var(--xp-ink-3)' }}>
              {hasPlan ? ' · ' : ''}◦ {fmtDelta(v, dCmp)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
