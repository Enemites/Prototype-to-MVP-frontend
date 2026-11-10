// PLATFORM · the decision host: a 3/4 diorama of branches from "now" to the goal.
// Same drawing vocabulary as the Kawat (Text Input) scene so the two modules read
// as one family. Fog over a branch = how little evidence it has; the "?" bubble on
// the target branch is where the whisper is pinned.

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Building, Tree, LampPost, Label, C, LIGHT } from '../text-input/Scene';
import { EVIDENCE } from './model';

function layout(narrow, n) {
  const off = narrow ? [-86, 0, 86, 130] : [-64, 4, 70, 110];
  const offs = n === 2 ? (narrow ? [-58, 58] : [-46, 46]) : n === 4 ? (narrow ? [-110, -36, 36, 110] : [-78, -26, 26, 78]) : off.slice(0, n);
  if (narrow) return { W: 520, H: 340, o: [86, 176], d: [416, 176], mid: 262, offs, s: 0.74, trees: [[26, 70, 0.8], [496, 74, 0.8], [36, 300, 0.75], [262, 318, 0.7], [498, 296, 0.8]], lamps: [150, 380] };
  return { W: 1000, H: 278, o: [152, 156], d: [836, 156], mid: 494, offs, s: 1, trees: [[44, 92, 1], [300, 54, 0.8], [690, 58, 0.85], [962, 96, 1], [70, 230, 0.9], [940, 232, 0.9], [560, 246, 0.7]], lamps: [270, 720] };
}

const branchPath = (L, off) => {
  const [ox, oy] = L.o;
  const [dx, dy] = L.d;
  const y = oy + off;
  const k = (L.mid - ox) * 0.42;
  return `M${ox},${oy} C${ox + k},${y} ${L.mid - k},${y} ${L.mid},${y} C${L.mid + k},${y} ${dx - k},${dy} ${dx},${dy}`;
};

function Bubble({ x, y, tone = '#8fb3ff', label = '?', pulse }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.25)`}>
      <g className={pulse ? 'ps-bob' : undefined}>
      <path d="M-15,-30 h30 a6,6 0 0 1 6,6 v16 a6,6 0 0 1 -6,6 h-9 l-6,7 l-6,-7 h-9 a6,6 0 0 1 -6,-6 v-16 a6,6 0 0 1 6,-6z" fill="#ece6d8" stroke="rgba(10,10,9,0.6)" strokeWidth="1.2" />
      <text x="0" y="-11" textAnchor="middle" fontSize="15" fontWeight="700" fill={tone === '#8fb3ff' ? '#2f5fa8' : '#9a6200'} style={{ fontFamily: 'var(--xp-sans)' }}>
        {label}
      </text>
      </g>
    </g>
  );
}

/**
 * props: model, options (effects applied), choice, hover, targetId, ghost (option id previewed),
 * accepted (option id with a user-owned action), whisper ('open'|'deferred'|…), traveling, onArrive,
 * onPick, narrow, reduced
 */
export const Crossroads = memo(function Crossroads({ model, options, choice, hover, targetId, ghost, accepted, whisper, traveling, onArrive, onPick, narrow, reduced }) {
  const L = useMemo(() => layout(narrow, options.length), [narrow, options.length]);
  const paths = useMemo(() => options.map((o, i) => branchPath(L, L.offs[i] ?? 0)), [L, options]);
  const refs = useRef([]);
  const [pos, setPos] = useState(null);
  const [arrived, setArrived] = useState(false);
  const ci = options.findIndex((o) => o.id === choice);

  useEffect(() => {
    if (!traveling || ci < 0) return;
    const el = refs.current[ci];
    const total = el?.getTotalLength?.() ?? 0;
    if (reduced || !total) {
      setArrived(true);
      onArrive?.();
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const dur = 1500;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const p = el.getPointAtLength(e * total);
      setPos({ x: p.x, y: p.y, k: e });
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        setArrived(true);
        onArrive?.();
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traveling]);

  const s = L.s;
  const [ox, oy] = L.o;
  const [dx, dy] = L.d;
  const token = pos ?? { x: ox + 10, y: oy - 2 };

  return (
    <svg viewBox={`0 0 ${L.W} ${L.H}`} className="ps-board w-full h-auto block" role="img" aria-label={`Peta cabang dari ${model.origin.label} ke ${model.destination.label}`}>
      <defs>
        <filter id="ps-glow" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <radialGradient id="ps-fog" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#b9b2a4" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#b9b2a4" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* ground slab */}
      <rect x="12" y="22" width={L.W - 24} height={L.H - 30} rx="26" fill="#221e1a" />
      <rect x="12" y="14" width={L.W - 24} height={L.H - 34} rx="26" fill={C.ground} stroke="rgba(237,232,221,0.06)" />
      {L.trees.map(([x, y, k], i) => (
        <Tree key={i} x={x} y={y} s={k} />
      ))}

      {/* roads */}
      {paths.map((d, i) => (
        <path key={`r${i}`} d={d} fill="none" stroke={C.road} strokeWidth={narrow ? 20 : 18} strokeLinecap="round" />
      ))}
      {paths.map((d, i) => (
        <path key={`c${i}`} d={d} fill="none" stroke="rgba(237,232,221,0.16)" strokeWidth="1.4" strokeDasharray="7 9" />
      ))}

      {/* fog: little evidence → thick haze over the branch */}
      {options.map((o, i) => {
        const fog = EVIDENCE[o.evidence]?.fog ?? 0;
        if (!fog) return null;
        const y = oy + (L.offs[i] ?? 0);
        return (
          <g key={`f${o.id}`} className="ps-fog" style={{ opacity: fog, animationDelay: `${i * 1.3}s` }}>
            <ellipse cx={L.mid - 90 * s} cy={y - 4} rx={70 * s} ry={20 * s} fill="url(#ps-fog)" />
            <ellipse cx={L.mid + 20 * s} cy={y + 6} rx={90 * s} ry={24 * s} fill="url(#ps-fog)" />
            <ellipse cx={L.mid + 130 * s} cy={y - 2} rx={60 * s} ry={18 * s} fill="url(#ps-fog)" />
          </g>
        );
      })}

      {/* hover / selected / ghost overlays */}
      {options.map((o, i) => {
        const on = o.id === choice;
        const hv = o.id === hover && !on;
        const gh = o.id === ghost;
        return (
          <g key={`o${o.id}`} pointerEvents="none">
            {on && <path d={paths[i]} fill="none" stroke={LIGHT} strokeWidth="9" opacity="0.4" filter="url(#ps-glow)" />}
            {(on || hv) && <path d={paths[i]} fill="none" stroke={on ? LIGHT : 'rgba(237,232,221,0.45)'} strokeWidth={on ? 3.2 : 2} strokeDasharray={on ? '10 7' : '4 6'} className={on && !reduced ? 'ps-march' : undefined} />}
            {gh && <path d={paths[i]} fill="none" stroke="#8fb3ff" strokeWidth="2.4" strokeDasharray="3 5" opacity="0.95" />}
          </g>
        );
      })}

      {/* hit areas (pointer only; option cards below are the accessible controls) */}
      {paths.map((d, i) => (
        <path key={`h${i}`} d={d} fill="none" stroke="transparent" strokeWidth="30" style={{ cursor: traveling ? 'default' : 'pointer' }} onClick={() => !traveling && onPick?.(options[i].id)} aria-hidden />
      ))}

      {L.lamps.map((x, i) => (
        <LampPost key={i} x={x} y={oy - 56 + i * 8} on={!!choice} />
      ))}

      {/* origin depot */}
      <g>
        <ellipse cx={ox - 30} cy={oy + 18} rx={52 * s} ry={9 * s} fill="rgba(0,0,0,0.3)" />
        <Box x={ox - 72 * s} y={oy - 22 * s} w={62 * s} h={36 * s} d={12 * s} />
        <rect x={ox - 62 * s} y={oy - 14 * s} width={14 * s} height={9 * s} fill={LIGHT} opacity="0.9" />
        <rect x={ox - 40 * s} y={oy - 12 * s} width={12 * s} height={26 * s} fill={C.dark} />
        <Box x={ox - 104 * s} y={oy - 4 * s} w={28 * s} h={18 * s} d={8 * s} fill="#5b5146" />
      </g>

      {/* destination */}
      <g transform={`translate(${dx + 54 * s} ${dy + 26 * s}) scale(${s * 0.92}) translate(${-(dx + 54 * s)} ${-(dy + 26 * s)})`}>
        <ellipse cx={dx + 54 * s} cy={dy + 28 * s} rx="70" ry="10" fill="rgba(0,0,0,0.3)" />
        <Building skin="hall" cx={dx + 54 * s} by={dy + 26 * s} lit={arrived ? 1 : choice ? 0.25 : 0.1} ghost={choice && !arrived ? 0.6 : 0} busy={arrived} />
      </g>

      {/* branch signs + the target bubble */}
      {options.map((o, i) => {
        const y = oy + (L.offs[i] ?? 0);
        const isT = o.id === targetId;
        const showBubble = isT && whisper !== 'accepted' && o.evidence !== 'ok';
        return (
          <g key={`l${o.id}`} pointerEvents="none">
            <Label x={L.mid} y={y - 17} name={o.label} sub={EVIDENCE[o.evidence]?.label} size={narrow ? 18 : 17} />
            {showBubble && <Bubble x={L.mid + (narrow ? 92 : 92)} y={y - 18} pulse={whisper === 'open' && !reduced} label={whisper === 'deferred' ? '…' : '?'} />}
            {isT && accepted === o.id && (
              <g transform={`translate(${L.mid + 92} ${y - 26})`}>
                <circle r="11" fill="#62ffb6" stroke="rgba(10,10,9,0.6)" strokeWidth="1.2" />
                <path d="M-5,0 l3.4,3.6 l6.6,-7" fill="none" stroke="#0d0d0c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}

      <Label x={ox - 40 * s} y={oy + 46 * s} name={model.origin.label} sub={model.origin.sub} size={narrow ? 18 : 16} />
      <Label x={dx + 54 * s} y={dy + 54 * s} name={model.destination.label} sub={model.destination.sub} size={narrow ? 18 : 16} />

      {/* the moving piece */}
      <g transform={`translate(${token.x} ${token.y})`} className={traveling || reduced ? undefined : 'ps-idle'}>
        {pos && <circle r="16" fill={LIGHT} opacity={0.22 * (1 - pos.k * 0.6)} filter="url(#ps-glow)" />}
        <ellipse cx="0" cy="7" rx="10" ry="3" fill="rgba(0,0,0,0.4)" />
        <circle r="8.5" fill="#ece6d8" stroke="rgba(10,10,9,0.7)" strokeWidth="1.4" />
        <circle r="3.6" fill="#ff5b1f" />
      </g>
    </svg>
  );
});
