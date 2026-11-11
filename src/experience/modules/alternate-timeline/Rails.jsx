// PLATFORM · Alternate Timeline — the twin rail.
//
// One shared trunk (the past), one fork (the committed decision), two rails:
// the world you live in (cream, solid, lit windows) and the world you did not
// choose (steel-blue, dashed, marching — it is being simulated). The gap
// between the rails is the divergence at that moment; amber diamonds mark the
// moments where the worlds split, flags hang where a lesson can be picked up.
// The fog around the blue rail widens with time and with low certainty.
// A brass needle is the playhead: drag anywhere on the rails, or use ← → Home End.

import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { spreadAt } from './model';
import { kOf, layoutWidth } from '../kit/fit';

const smooth = (u) => u * u * (3 - 2 * u);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const S = 12; // samples per segment

function useWidth(ref, fallback = 880) {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setW(Math.round(layoutWidth(el)) || fallback);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width) || fallback));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, fallback]);
  return w;
}

export function Rails({ m, alt, t, reached, landed, reduce, onScrubStart, onScrub, onScrubEnd, onStep, valueText }) {
  const box = useRef(null);
  const drag = useRef(false);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const W = useWidth(box);
  const narrow = W < 560;
  const H = narrow ? 204 : 240;
  const N = m.N;
  const padL = narrow ? 12 : 26;
  const padR = narrow ? 20 : 36;
  const x0 = padL + (narrow ? 36 : 84);
  const span = Math.max(40, W - padR - x0);
  const top = 32;
  const bottom = H - 36;
  const mid = (top + bottom) / 2;
  const g0 = narrow ? 30 : 38;
  const gFull = bottom - top - 34;

  const xs = (i) => x0 + (i / N) * span;
  const gap = (i) => (i === 0 ? 0 : g0 + Math.min(1, spreadAt(m, alt, i) / 0.2) * (gFull - g0));
  const yA = (i) => mid - gap(i) / 2;
  const yB = (i) => mid + gap(i) / 2;
  const fog = alt ? (1 - alt.certainty.level) * (narrow ? 20 : 26) : 0;

  const sample = (fy, off = () => 0) => {
    const pts = [];
    for (let i = 0; i < N; i++) {
      for (let s = i === 0 ? 0 : 1; s <= S; s++) {
        const u = s / S;
        const x = xs(i) + u * (xs(i + 1) - xs(i));
        const y = fy(i) + (fy(i + 1) - fy(i)) * smooth(u);
        pts.push([x, y + off((i + u) / N)]);
      }
    }
    return pts;
  };
  const d = (pts) => `M${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')}`;
  const pos = (tt, fy) => {
    const i = clamp(Math.floor(tt), 0, N - 1);
    const u = clamp(tt - i, 0, 1);
    return [xs(i) + u * (xs(i + 1) - xs(i)), fy(i) + (fy(i + 1) - fy(i)) * smooth(u)];
  };

  const ptsA = sample(yA);
  const ptsB = sample(yB);
  const ribbon = `${d(ptsA)} L${[...ptsB].reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;
  const fogUp = sample(yB, (p) => -fog * p - 3);
  const fogDn = sample(yB, (p) => fog * p + 3);
  const fogPoly = `${d(fogUp)} L${[...fogDn].reverse().map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} Z`;

  const [nx] = pos(t, yA);
  const ta = pos(t, yA);
  const tb = pos(t, yB);
  const k = clamp(Math.round(t), 0, N);
  const lit = (i) => reached >= i - 1e-6;
  const pillText = m.ticks[k]?.label ?? '';
  const pillW = pillText.length * 6.6 + 20;
  const pillX = clamp(nx - pillW / 2, 2, W - pillW - 2);

  const toT = (e) => {
    const r = box.current?.getBoundingClientRect();
    return r ? clamp((((e.clientX - r.left) / kOf(box.current) - x0) / span) * N, 0, N) : t;
  };
  const down = (e) => {
    if (!alt || landed || !box.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = true;
    onScrubStart?.();
    onScrub(toT(e));
  };
  const move = (e) => drag.current && onScrub(toT(e));
  const up = () => {
    if (!drag.current) return;
    drag.current = false;
    onScrubEnd?.();
  };
  const key = (e) => {
    if (!alt || landed) return;
    const map = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: 'home', End: 'end' };
    if (map[e.key] == null) return;
    e.preventDefault();
    onStep(map[e.key]);
  };
  const lever = alt ? [x0 + 15, mid + 9] : [x0 + 15, mid - 9];

  return (
    <div
      ref={box}
      className="at-rails relative"
      role="slider"
      tabIndex={alt && !landed ? 0 : -1}
      aria-label="Garis waktu dua dunia"
      aria-valuemin={0}
      aria-valuemax={N}
      aria-valuenow={k}
      aria-valuetext={valueText}
      aria-disabled={!alt || landed}
      data-testid="at-rails"
      data-scrub={alt && !landed ? 'on' : 'off'}
      onKeyDown={key}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden>
        <defs>
          <linearGradient id={`rib${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd68c" stopOpacity="0.09" />
            <stop offset="0.5" stopColor="#ede8dd" stopOpacity="0.02" />
            <stop offset="1" stopColor="#8fb3ff" stopOpacity="0.12" />
          </linearGradient>
          <clipPath id={`past${uid}`}>
            <rect x="0" y="0" width={Math.max(0, nx)} height={H} />
          </clipPath>
        </defs>

        {/* time grid */}
        {m.ticks.map((tk, i) => (
          <line key={tk.id} x1={xs(i)} x2={xs(i)} y1={top - 4} y2={bottom + 8} stroke="rgba(237,232,221,0.05)" strokeDasharray="2 5" />
        ))}

        {/* the shared past and the fork */}
        <line x1={padL} x2={x0} y1={mid} y2={mid} stroke="#ede8dd" strokeWidth="2.6" strokeLinecap="round" />
        {[0.22, 0.48, 0.74].map((f) => (
          <circle key={f} cx={padL + (x0 - padL) * f} cy={mid} r="2.2" fill="#0d0d0c" stroke="#ede8dd" strokeWidth="1.2" />
        ))}
        {!narrow && (
          <text x={padL} y={mid - 12} className="at-svg-zone">
            masa lalu
          </text>
        )}

        {/* divergence ribbon + fog */}
        {alt && (
          <motion.g key={`rib-${alt.id}`} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}>
            <path d={ribbon} fill={`url(#rib${uid})`} />
            <path d={fogPoly} fill="#8fb3ff" fillOpacity="0.13" className="at-fog" />
          </motion.g>
        )}

        {/* the real world */}
        <motion.path d={d(ptsA)} initial={false} animate={{ d: d(ptsA) }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} fill="none" stroke="rgba(237,232,221,0.24)" strokeWidth="2" />
        <motion.path d={d(ptsA)} initial={false} animate={{ d: d(ptsA) }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} fill="none" stroke="#ede8dd" strokeWidth="2.8" strokeLinecap="round" clipPath={`url(#past${uid})`} />

        {/* the world not taken */}
        {alt ? (
          <motion.g key={`alt-${alt.id}`} initial={reduce ? false : { opacity: 0, y: -gap(1) / 2 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 140, damping: 18 }}>
            <path d={d(ptsB)} fill="none" stroke="rgba(143,179,255,0.3)" strokeWidth="2" strokeDasharray="7 7" />
            <path d={d(ptsB)} fill="none" stroke="#8fb3ff" strokeWidth="2.8" strokeDasharray="7 7" className={landed ? '' : 'wm-march'} clipPath={`url(#past${uid})`} />
          </motion.g>
        ) : (
          <g>
            <path d={d(ptsB)} fill="none" stroke="rgba(143,179,255,0.22)" strokeWidth="1.6" strokeDasharray="3 8" />
            <text x={x0 + span / 2} y={yB(1) + 26} textAnchor="middle" className="at-svg-hint">
              pilih jalan yang tak diambil untuk memutar dunianya
            </text>
          </g>
        )}

        {/* the moments the worlds split */}
        {alt &&
          alt.splits.map((s) => {
            const x = xs(s.at);
            const on = lit(s.at);
            return (
              <g key={`${alt.id}-sp-${s.at}-${on}`}>
                <line x1={x} x2={x} y1={yA(s.at) + 7} y2={yB(s.at) - 7} stroke="#ffc24b" strokeOpacity={on ? 0.75 : 0.22} strokeWidth="1.2" strokeDasharray="2 3" />
                <g transform={`translate(${x} ${mid})`}>
                  <g className={on && !reduce ? 'wm-pop' : ''}>
                    {on && <circle r="15" fill="#ffc24b" opacity="0.14" />}
                    <rect x="-7.5" y="-7.5" width="15" height="15" rx="2.5" transform="rotate(45)" fill={on ? '#ffc24b' : '#1c1815'} stroke="#ffc24b" strokeOpacity={on ? 1 : 0.45} strokeWidth="1.3" />
                    <text y="3.4" textAnchor="middle" className="at-svg-num" fill={on ? '#1a1915' : 'rgba(255,194,75,0.7)'}>
                      {s.n}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}

        {/* lit windows along each rail */}
        {Array.from({ length: N }, (_, j) => j + 1).map((i) => {
          const on = lit(i) && !!alt;
          const cur = k === i && !!alt;
          return (
            <g key={`w-${i}`}>
              {on && <circle cx={xs(i)} cy={yA(i)} r="10" fill="#ffd68c" opacity="0.16" />}
              <rect x={xs(i) - 5} y={yA(i) - 5} width="10" height="10" rx="2.5" fill={on ? '#ffd68c' : '#191512'} stroke={on ? '#ffe3ad' : 'rgba(237,232,221,0.32)'} strokeWidth="1.2" />
              {cur && <rect x={xs(i) - 9} y={yA(i) - 9} width="18" height="18" rx="5" fill="none" stroke="#ede8dd" strokeOpacity="0.7" strokeWidth="1.2" />}
              {alt && (
                <>
                  {on && <circle cx={xs(i)} cy={yB(i)} r="10" fill="#8fb3ff" opacity="0.16" />}
                  <rect x={xs(i) - 5} y={yB(i) - 5} width="10" height="10" rx="2.5" fill={on ? '#8fb3ff' : '#151821'} stroke={on ? '#c3d4ff' : 'rgba(143,179,255,0.4)'} strokeWidth="1.2" />
                  {cur && <rect x={xs(i) - 9} y={yB(i) - 9} width="18" height="18" rx="5" fill="none" stroke="#8fb3ff" strokeOpacity="0.8" strokeWidth="1.2" strokeDasharray="3 2" />}
                </>
              )}
            </g>
          );
        })}

        {/* lesson flags hang under the blue rail */}
        {alt &&
          alt.lessons.map((l, j) => {
            const same = alt.lessons.filter((o, q) => o.at === l.at && q < j).length;
            const dir = l.at === N ? -1 : 1; // the last flag hangs inward so it never leaves the table
            const x = xs(l.at) + dir * (9 + same * 9);
            const y = yB(l.at) + 4;
            const on = lit(l.at);
            return (
              <g key={`${l.id}-${on}`} transform={`translate(${x} ${y}) scale(${dir} 1)`}>
                <line x1="0" x2="0" y1="0" y2="20" stroke={on ? '#ece6d8' : 'rgba(237,232,221,0.25)'} strokeWidth="1.2" />
                <g className={on && !reduce && !landed ? 'wm-flag' : ''}>
                  <path d="M0.5,1 L12,5 L0.5,9 Z" fill={on ? '#ece6d8' : 'none'} stroke={on ? '#ece6d8' : 'rgba(237,232,221,0.3)'} strokeWidth="1" />
                </g>
              </g>
            );
          })}

        {/* the fork node: a switch lever that points at the world being replayed */}
        <circle cx={x0} cy={mid} r="12" fill="#2c2622" stroke="#d6b06a" strokeWidth="1.6" />
        <motion.line x1={x0} y1={mid} initial={false} animate={{ x2: lever[0], y2: lever[1] }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} stroke="#d6b06a" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={x0} cy={mid} r="3.4" fill="#d6b06a" />

        {/* tick labels */}
        {m.ticks.map((tk, i) => (
          <text key={tk.id} x={xs(i)} y={H - 10} textAnchor="middle" className="at-svg-tick" data-on={k === i && alt ? 'true' : 'false'}>
            {tk.label}
          </text>
        ))}

        {/* playhead */}
        {alt && (
          <g>
            <line x1={nx} x2={nx} y1={top - 6} y2={bottom + 10} stroke="#d6b06a" strokeWidth="1.5" />
            <rect x={pillX} y="4" width={pillW} height="20" rx="10" fill="#d6b06a" />
            <text x={pillX + pillW / 2} y="17.5" textAnchor="middle" className="at-svg-pill">
              {pillText}
            </text>
            <g transform={`translate(${ta[0]} ${ta[1]})`}>
              <circle r="9" fill="#ede8dd" stroke="#0d0d0c" strokeWidth="2" />
              <circle r="3" fill="#0d0d0c" />
            </g>
            <g transform={`translate(${tb[0]} ${tb[1]})`}>
              <g className={landed || reduce ? '' : 'wm-spin'} style={{ animationDuration: '6s' }}>
                <circle r="13.5" fill="none" stroke="#8fb3ff" strokeOpacity="0.7" strokeWidth="1.1" strokeDasharray="2.5 3.5" />
              </g>
              <circle r="9" fill="#8fb3ff" stroke="#0d0d0c" strokeWidth="2" />
              <circle r="3" fill="#0d0d0c" />
            </g>
            <circle cx={nx} cy={bottom + 12} r="5" fill="#d6b06a" stroke="#0d0d0c" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
}
