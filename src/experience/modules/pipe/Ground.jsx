// PLATFORM · the ground the plant stands on.
//
// Derived from the auto-layout (columns → yards), never drawn by content:
// a pack only picks a `motif` (terrain | circuit | blueprint) and may name the
// three zones. Columns become yards, a service road runs underneath with
// traffic, water runs along the edge, and the light follows the clock.

import { memo, useMemo } from 'react';
import { mix, palette } from './Skins';
import { COL, PADX } from './layout';

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROUND = {
  terrain: ['#2c2622', '#0f1217'],
  circuit: ['#22262b', '#0c0f13'],
  blueprint: ['#272522', '#0f1115'],
};

export function zoneName(pack, i, layers) {
  const z = pack.zones ?? {};
  if (i === 0) return z.source ?? 'SUMBER';
  if (i === layers - 1) return z.sink ?? 'TUJUAN';
  if (Array.isArray(z.middle)) return z.middle[Math.min(i - 1, z.middle.length - 1)];
  return z.middle ? (layers > 3 ? `${z.middle} ${i}` : z.middle) : `TAHAP ${i}`;
}

export const Ground = memo(function Ground({ W, H, layers, motif = 'blueprint', night, pack, seed = 7, padX = 0, padY = 0 }) {
  const c = palette(night);
  const base = GROUND[motif] ?? GROUND.blueprint;
  const ground = mix(base[0], base[1], night);
  // road and water sit at the visible bottom, however tall the field is
  const bottom = H + padY;
  const roadY = H - 46 + Math.min(padY, 20);
  const x0w = -padX - 40;
  const x1w = W + padX + 40;
  const deco = useMemo(() => {
    const r = mulberry(seed * 17 + 3);
    const tufts = Array.from({ length: 70 }, () => ({ x: r() * W, y: 40 + r() * (H - 80), a: r() * 3, k: r() }));
    const trees = [];
    if (motif === 'terrain') {
      // a few woods on the edges, never inside a yard
      const centers = [
        [24, 70 + r() * 80],
        [30, H * 0.55 + r() * 60],
        [W - 26, 60 + r() * 90],
        [W - 30, H * 0.6 + r() * 50],
        [W * (0.3 + r() * 0.15), 8],
        [W * (0.62 + r() * 0.15), 7],
      ];
      for (const [cx, cy] of centers)
        for (let i = 0; i < 9; i++) trees.push({ x: cx + (r() - 0.5) * 50, y: cy < 30 ? cy + (r() - 0.5) * 8 : cy + (r() - 0.5) * 60, r: cy < 30 ? 3 + r() * 4 : 4 + r() * 5, k: r() });
    }
    const traces = motif === 'circuit' ? Array.from({ length: 16 }, (_, i) => ({ x: (i * 173 + 40) % W, h: 60 + ((i * 37) % 140), up: i % 2 })) : [];
    return { tufts, trees, traces };
  }, [W, H, motif, seed]);
  const road = `M${x0w},${roadY} L${x1w},${roadY}`;
  const river = `M${x0w},${bottom - 8} C${W * 0.2},${bottom - 24} ${W * 0.35},${bottom - 2} ${W * 0.55},${bottom - 16} S${W * 0.85},${bottom - 4} ${x1w},${bottom - 18}`;
  return (
    <g pointerEvents="none">
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill={ground} style={{ transition: 'fill 2s' }} />
      {motif === 'terrain' && <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="url(#pl-sun)" opacity={0.3 * (1 - night)} />}
      {motif === 'circuit' && (
        <g stroke="#8fb3ff" strokeOpacity={0.05 + night * 0.03} fill="none">
          {deco.traces.map((tr, i) => (
            <path key={i} d={`M${tr.x},${tr.up ? 0 : H} V${tr.up ? tr.h : H - tr.h} l30,${tr.up ? 30 : -30} H${tr.x + 130}`} />
          ))}
        </g>
      )}
      {motif === 'blueprint' && (
        <g stroke="rgba(237,232,221,0.035)">
          {Array.from({ length: Math.ceil(W / 60) }, (_, i) => (
            <line key={`v${i}`} x1={i * 60} y1={0} x2={i * 60} y2={H} />
          ))}
          {Array.from({ length: Math.ceil(H / 60) }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 60} x2={W} y2={i * 60} />
          ))}
        </g>
      )}
      {/* texture */}
      {deco.tufts.map((q, i) => (
        <path key={i} d={`M${q.x},${q.y} l2,-3 M${q.x + 3},${q.y} l1,-4`} stroke={motif === 'terrain' ? mix('#6b6a4a', '#2a2e2a', night) : 'rgba(237,232,221,0.25)'} strokeOpacity={0.12 + q.k * 0.18} strokeWidth="1" />
      ))}
      {/* yards: one per column */}
      {Array.from({ length: layers }, (_, i) => {
        const x = PADX + i * COL;
        const last = i === layers - 1;
        const x0 = last ? x - 64 : x - (i === 0 ? 106 : 92);
        const x1 = last ? x + 150 : x + 88;
        return (
          <g key={i}>
            <rect x={x0} y={40} width={x1 - x0} height={H - 98} rx="22" fill={last ? 'rgba(255,210,125,0.025)' : 'rgba(237,232,221,0.028)'} stroke="rgba(237,232,221,0.06)" strokeDasharray="5 6" />
            <text x={(x0 + x1) / 2} y={30} textAnchor="middle" className="mod-mono" fontSize="10" letterSpacing="3" fill="rgba(237,232,221,0.32)">
              {zoneName(pack, i, layers).toUpperCase()}
            </text>
          </g>
        );
      })}
      {/* water along the bottom edge */}
      {motif !== 'circuit' && (
        <g>
          <path d={river} stroke={c.water} strokeWidth="20" fill="none" opacity="0.85" />
          <path d={river} stroke={c.waterHi} strokeWidth="2" fill="none" className="wm-river" opacity="0.6" />
        </g>
      )}
      {/* service road with lamps and traffic */}
      <path d={road} stroke="rgba(0,0,0,0.3)" strokeWidth="14" />
      <path d={road} stroke="rgba(237,232,221,0.16)" strokeWidth="1" strokeDasharray="8 10" />
      {Array.from({ length: Math.ceil((W + 2 * padX) / 140) }, (_, i) => (
        <g key={`l${i}`} transform={`translate(${-padX + 60 + i * 140} ${roadY - 9})`}>
          <line x1="0" y1="0" x2="0" y2="-10" stroke={c.steel} strokeWidth="1" />
          {night > 0.3 && <circle cy="-10" r="10" fill="#ffd27d" opacity={0.12 * night} />}
          <circle cy="-10" r="1.6" fill={night > 0.3 ? '#ffd27d' : c.steel} />
        </g>
      ))}
      {[0, 1, 2].map((i) => {
        const y = roadY + (i % 2 ? 3.5 : -3.5);
        const path = i % 2 ? `M${x1w},${y} L${x0w},${y}` : `M${x0w},${y} L${x1w},${y}`;
        return (
          <g key={`car${i}`}>
            <animateMotion dur={`${16 + i * 5}s`} repeatCount="indefinite" path={path} begin={`${-i * 6}s`} />
            <g transform={i % 2 ? 'scale(-1 1)' : undefined}>
              {night > 0.2 && <path d="M6,-3 L30,-8 L30,8 L6,3 Z" fill="#fff4cf" opacity={0.2 * night} />}
              <rect x="-8" y="-3.5" width="14" height="7" rx="2" fill={i === 1 ? '#c9573f' : mix('#ece6d8', '#9a968c', night)} />
              <rect x="1" y="-3" width="4" height="6" rx="1" fill="rgba(0,0,0,0.35)" />
            </g>
          </g>
        );
      })}
      {/* trees */}
      {deco.trees.map((t, i) => (
        <g key={`t${i}`}>
          <ellipse cx={t.x + 2} cy={t.y + t.r * 0.7} rx={t.r} ry={t.r * 0.45} fill="rgba(0,0,0,0.25)" />
          <circle cx={t.x} cy={t.y} r={t.r} fill={mix(t.k > 0.5 ? '#3d5034' : '#46593a', '#141a17', night)} />
          <circle cx={t.x - t.r * 0.3} cy={t.y - t.r * 0.3} r={t.r * 0.4} fill={mix('#5f7448', '#1d251f', night)} />
        </g>
      ))}
    </g>
  );
});
