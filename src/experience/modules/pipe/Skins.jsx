// PLATFORM · Plant skin library — the diorama.
//
// Content picks a skin by key (`node.skin`); it can never ship artwork. Every
// skin is drawn by the platform in one 3/4 "model railway" style and reads
// the same engine state, so a coal plant smokes, a turbine spins, a tank
// fills and a district lights its windows only when the simulation says so:
//   util  = how hard it works (output / rated)      → smoke, rotors, glow
//   level = how full it is (stock / storage)         → tanks, batteries, lakes
//   frac  = how much of its need arrives (sinks)     → windows lit
//   dirty / short / hot / off                        → flicker, amber, dark, red
// Unknown keys fall back to a skin for the node's role.

import { memo, useMemo } from 'react';

/* ── colour helpers ──────────────────────────────────────────────────── */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
export const LIGHT = '#ffd27d';

export function palette(night) {
  return {
    wall: mix('#544a3f', '#25272d', night),
    side: mix('#3d362f', '#191b20', night),
    roof: mix('#73685b', '#363940', night),
    metal: mix('#8f897d', '#474c55', night),
    steel: mix('#a39d90', '#585e68', night),
    dark: mix('#29241f', '#111317', night),
    concrete: mix('#7b7468', '#3a3d44', night),
    water: mix('#4a7c98', '#17304a', night),
    waterHi: mix('#8fc1d8', '#3b6a90', night),
    green: mix('#3f5236', '#172019', night),
    edge: 'rgba(237,232,221,0.22)',
    off: mix('#3a352f', '#16181d', night),
    night,
  };
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (id) => [...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/* ── primitives ──────────────────────────────────────────────────────── */

/** A 3/4 box: front face at (x,y,w,h), roof receding up-right by d. */
export function Box({ x, y, w, h, d = 8, c, fill, roof, win, lit = 0, flick, winColor = LIGHT, saw }) {
  const s = d * 0.62;
  const wall = fill ?? c.wall;
  return (
    <g>
      <polygon points={`${x},${y} ${x + s},${y - d} ${x + w + s},${y - d} ${x + w},${y}`} fill={roof ?? c.roof} />
      <polygon points={`${x + w},${y} ${x + w + s},${y - d} ${x + w + s},${y + h - d} ${x + w},${y + h}`} fill={c.side} />
      <rect x={x} y={y} width={w} height={h} fill={wall} stroke={c.edge} strokeWidth="0.6" />
      {saw && <path d={Array.from({ length: Math.floor(w / 8) }, (_, i) => `M${x + i * 8},${y} l4,-6 l4,6`).join(' ')} fill="none" stroke={c.steel} strokeWidth="1" />}
      {win && <Windows x={x} y={y} w={w} h={h} c={c} lit={lit} flick={flick} color={winColor} rows={win.rows} cols={win.cols} />}
    </g>
  );
}

/** Window grid: the first `lit` share (row-major, seeded) glows. */
function Windows({ x, y, w, h, c, lit, flick, color, rows, cols }) {
  const R = rows ?? Math.max(1, Math.floor((h - 4) / 7));
  const C = cols ?? Math.max(1, Math.floor((w - 4) / 6));
  const gx = (w - 4) / C;
  const gy = (h - 4) / R;
  const out = [];
  const n = R * C;
  const on = Math.round(lit * n);
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / C);
    const k = i % C;
    const order = (i * 7919) % n; // scattered, stable
    const isOn = order < on;
    out.push(
      <rect
        key={i}
        x={x + 2 + k * gx + gx * 0.2}
        y={y + 2 + r * gy + gy * 0.22}
        width={Math.max(1.4, gx * 0.6)}
        height={Math.max(1.6, gy * 0.56)}
        fill={isOn ? color : c.dark}
        opacity={isOn ? 0.45 + c.night * 0.55 : 0.9}
        className={isOn && flick && i % 3 === 0 ? 'wm-flicker wm-house' : 'wm-house'}
      />
    );
  }
  return <g>{out}</g>;
}

/** Vertical cylinder (tank, chimney, silo): body + top ellipse. */
function Cyl({ x, y, w, h, c, fill, top, level, liquid, bands }) {
  const rx = w / 2;
  const ry = Math.max(2, w * 0.22);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill ?? c.metal} />
      <rect x={x + w * 0.62} y={y} width={w * 0.38} height={h} fill="rgba(0,0,0,0.22)" />
      <rect x={x + w * 0.12} y={y} width={w * 0.1} height={h} fill="rgba(255,255,255,0.1)" />
      {level != null && <rect x={x + 2} y={y + h - (h - 4) * level - 2} width={w - 4} height={(h - 4) * level} fill={liquid} opacity="0.55" style={{ transition: 'y 0.6s, height 0.6s' }} />}
      {bands && <rect x={x} y={y + 3} width={w} height={4} fill="#c9573f" opacity="0.8" />}
      <ellipse cx={x + rx} cy={y + h} rx={rx} ry={ry} fill={fill ?? c.metal} />
      <ellipse cx={x + rx} cy={y} rx={rx} ry={ry} fill={top ?? c.steel} stroke={c.edge} strokeWidth="0.6" />
    </g>
  );
}

export const Smoke = ({ x, y, o, n = 3, color = '#b9b2a4', r = 5 }) =>
  o > 0.02 ? Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y} r={r} fill={color} className="wm-smoke" style={{ '--o': o, animationDelay: `${(i * 3.6) / n}s` }} />) : null;

export function Ring({ r, frac, color, width = 3, opacity = 1 }) {
  const c = 2 * Math.PI * r;
  return <circle r={r} fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeDasharray={`${Math.max(0, Math.min(1, frac)) * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" style={{ transition: 'stroke-dasharray 0.5s' }} />;
}

const Blade = ({ spin, dur, r = 13, color }) => (
  <g className={spin ? 'wm-spin' : undefined} style={{ animationDuration: `${dur}s` }}>
    {[0, 120, 240].map((a) => (
      <path key={a} d={`M0,0 C${r * 0.3},${-r * 0.35} ${r * 0.45},${-r * 0.9} ${r * 0.15},${-r} C${-r * 0.08},${-r * 0.75} ${-r * 0.15},${-r * 0.35} 0,0 Z`} fill={color} transform={`rotate(${a})`} />
    ))}
  </g>
);

const spinDur = (util) => Math.max(0.35, 2.2 - util * 1.8);

/* ── footprints (for hit areas, labels and issue bubbles) ──────────────── */
export const FOOT = {
  coal: [-78, -66, 50, 30],
  gas: [-50, -50, 48, 28],
  hydro: [-84, -62, 50, 32],
  solar: [-74, -44, 54, 30],
  wind: [-70, -64, 46, 30],
  intake: [-62, -44, 44, 30],
  antenna: [-60, -70, 40, 30],
  bureau: [-62, -46, 44, 30],
  substation: [-44, -44, 44, 40],
  junction: [-42, -34, 42, 30],
  router: [-40, -38, 40, 30],
  battery: [-44, -34, 44, 30],
  tank: [-38, -50, 40, 30],
  lake: [-46, -50, 46, 30],
  stabilizer: [-42, -42, 44, 32],
  filter: [-44, -40, 44, 30],
  scanner: [-42, -46, 44, 30],
  model: [-40, -42, 40, 34],
  processor: [-40, -54, 42, 30],
  housing: [-40, -56, 132, 54],
  industry: [-40, -52, 128, 40],
  hospital: [-40, -50, 120, 44],
  datacenter: [-40, -54, 120, 40],
  app: [-40, -48, 120, 42],
  regulator: [-40, -60, 116, 38],
  office: [-40, -70, 116, 36],
  town: [-40, -60, 128, 46],
};
export const SKIN_FALLBACK = { source: 'intake', relay: 'junction', buffer: 'tank', transformer: 'processor', sink: 'town' };
export const skinOf = (n) => (FOOT[n.skin] ? n.skin : SKIN_FALLBACK[n.role] ?? 'junction');

/* ── the skins ─────────────────────────────────────────────────────────── */

export const Skin = memo(function Skin({ skin, n, night, util = 0, level = null, frac = 1, color = '#8fb3ff', color2, dirty, short, hot, off, busy, bypassed, sun = 1 }) {
  const c = palette(night);
  const seed = seedOf(n.id);
  const lit = off ? 0 : frac;
  switch (skin) {
    case 'coal':
      return (
        <g>
          <path d="M-78,30 L-70,14 L-60,8 L-50,14 L-44,30 Z" fill={c.dark} />
          {[-66, -58, -52].map((x, i) => (
            <circle key={i} cx={x} cy={14 + i * 3} r="3" fill={mix('#3b352f', '#1a1b1f', night)} />
          ))}
          <path d="M-52,12 L-42,-4" stroke={c.steel} strokeWidth="2.5" />
          <Box x={-44} y={-12} w={58} h={34} d={12} c={c} win={{ rows: 2, cols: 7 }} lit={off ? 0 : 0.25 + util * 0.75} />
          <Box x={14} y={-30} w={16} h={52} d={8} c={c} fill={c.concrete} />
          <Cyl x={33} y={-62} w={8} h={84} c={c} fill={c.concrete} bands />
          <Cyl x={43} y={-54} w={7} h={76} c={c} fill={c.concrete} bands />
          {!off && (
            <>
              <Smoke x={37} y={-64} o={0.2 + util * 0.5} />
              <Smoke x={46} y={-56} o={0.15 + util * 0.45} />
            </>
          )}
          {night > 0.4 && !off && <circle cx="37" cy="-63" r="1.6" fill="#ff5b1f" className="wm-blink" />}
        </g>
      );
    case 'gas': {
      const spinning = !off && util > 0.02;
      return (
        <g>
          <Box x={-46} y={-16} w={50} h={36} d={10} c={c} win={{ rows: 2, cols: 6 }} lit={off ? 0 : util} />
          <Cyl x={-40} y={-46} w={9} h={32} c={c} fill={c.concrete} />
          {spinning && <Smoke x={-36} y={-48} o={0.12 + util * 0.3} n={2} />}
          <g transform="translate(26 4)">
            <circle r="18" fill={c.dark} stroke={spinning ? '#ffc24b' : c.edge} strokeWidth="1.5" />
            <Blade spin={spinning || busy} dur={busy ? 2.4 : spinDur(util)} r={14} color={spinning ? '#ede8dd' : 'rgba(237,232,221,0.45)'} />
            <circle r="3" fill={c.steel} />
          </g>
        </g>
      );
    }
    case 'hydro': {
      const lv = level ?? 1;
      const k = 0.45 + 0.55 * lv;
      return (
        <g>
          <g transform={`translate(-46 -30) scale(${k}) translate(46 30)`} style={{ transition: 'transform 1.2s ease' }}>
            <path d="M-46,-6 C-78,-8 -86,-26 -78,-42 C-70,-58 -40,-62 -18,-54 C-4,-48 0,-30 -8,-14 C-14,-6 -30,-4 -46,-6 Z" fill={c.water} stroke={c.edge} />
            <path d="M-70,-36 q6,-3 12,0 M-50,-46 q6,-3 12,0 M-58,-22 q6,-3 12,0" stroke={c.waterHi} strokeWidth="1" fill="none" className="wm-wave" />
          </g>
          <rect x="-16" y="-14" width="52" height="11" rx="2" fill={c.concrete} transform="rotate(-28 10 -8)" stroke={c.edge} />
          <Box x={10} y={6} w={30} h={18} d={8} c={c} win={{ rows: 1, cols: 4 }} lit={off ? 0 : util} />
          <path d="M40,22 C48,26 54,30 64,32" stroke={c.water} strokeWidth="6" fill="none" strokeLinecap="round" />
          {util > 0.05 && <path d="M40,22 C48,26 54,30 64,32" stroke={c.waterHi} strokeWidth="2" fill="none" className="wm-river" style={{ animationDuration: `${Math.max(0.8, 3.4 - util * 2.6)}s` }} />}
        </g>
      );
    }
    case 'solar': {
      const panel = mix('#232a36', '#a9bce6', Math.min(1, sun * 1.05) * (1 - night * 0.6));
      return (
        <g>
          <g transform="translate(-8 0) skewX(-14)">
            {Array.from({ length: 24 }, (_, i) => (
              <rect key={i} x={-58 + (i % 6) * 18} y={-34 + Math.floor(i / 6) * 15} width="15" height="11" rx="1" fill={panel} stroke="rgba(0,0,0,0.4)" style={{ transition: 'fill 1.5s' }} />
            ))}
          </g>
          {sun > 0.15 && (
            <g clipPath={`url(#pl-solar-${n.id})`}>
              <g transform="skewX(-20)">
                <rect x="-40" y="-40" width="16" height="80" fill="white" opacity="0.22" className="wm-glint" />
              </g>
            </g>
          )}
          <clipPath id={`pl-solar-${n.id}`}>
            <rect x="-74" y="-36" width="124" height="62" />
          </clipPath>
          <Box x={36} y={12} w={14} h={12} d={5} c={c} />
        </g>
      );
    }
    case 'wind':
      return (
        <g>
          {[
            [-52, 0, 0.9],
            [-14, -12, 1],
            [24, 4, 0.85],
          ].map(([x, y, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
              <path d="M-2,26 L-1,-30 L1,-30 L2,26 Z" fill={c.steel} />
              <g transform="translate(0 -30)">
                <Blade spin={!off && util > 0.02} dur={spinDur(util) * (1 + i * 0.15)} r={22} color={mix('#e8e2d4', '#8c929c', night)} />
                <circle r="2.5" fill={c.metal} />
              </g>
            </g>
          ))}
        </g>
      );
    case 'intake':
      return (
        <g>
          <ellipse cx="-28" cy="4" rx="30" ry="18" fill={c.concrete} stroke={c.edge} />
          <ellipse cx="-28" cy="4" rx={24 * (0.5 + 0.5 * (level ?? 0.8))} ry={13 * (0.5 + 0.5 * (level ?? 0.8))} fill={color} opacity="0.45" style={{ transition: 'rx 0.8s, ry 0.8s' }} />
          <path d="M-44,2 q5,-3 10,0 M-24,8 q5,-3 10,0" stroke={c.waterHi} strokeWidth="1" fill="none" className="wm-wave" />
          <Box x={6} y={-14} w={28} h={30} d={9} c={c} win={{ rows: 2, cols: 3 }} lit={util} />
          <g transform="translate(20 -30)">
            <circle r="10" fill={c.dark} stroke={c.steel} strokeWidth="1.5" />
            <g className={!off && util > 0.02 ? 'wm-spin' : undefined} style={{ animationDuration: `${spinDur(util)}s` }}>
              {[0, 45, 90, 135].map((a) => (
                <line key={a} x1="-8" y1="0" x2="8" y2="0" stroke={c.steel} strokeWidth="1.6" transform={`rotate(${a})`} />
              ))}
            </g>
          </g>
        </g>
      );
    case 'antenna':
      return (
        <g>
          <Box x={-58} y={4} w={30} h={20} d={8} c={c} win={{ rows: 1, cols: 4 }} lit={util} />
          <g transform="translate(-6 0)">
            <path d="M-10,26 L0,-62 L10,26 M-7,0 L7,0 M-5,-22 L5,-22 M-3,-42 L3,-42 M-8,12 L6,-12 M8,12 L-6,-12" stroke={c.steel} strokeWidth="1.6" fill="none" />
            <circle cy="-64" r="2.2" fill="#ff5b1f" className="wm-blink" />
            {!off &&
              [12, 22, 32].map((r, i) => (
                <path key={r} d={`M${r * 0.7},${-62 - r * 0.7} A${r},${r} 0 0 1 ${r * 0.7},${-62 + r * 0.7}`} fill="none" stroke={color} strokeOpacity={0.25 + util * 0.6} strokeWidth="1.6" className="wm-blink" style={{ animationDelay: `${i * 0.35}s`, animationDuration: `${1.8 - util}s` }} />
              ))}
          </g>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={14 + i * 9} y={10 - i * 4} width="7" height="12" rx="1.5" fill={c.dark} stroke={c.steel} strokeWidth="0.8" />
          ))}
          {[0, 1, 2].map((i) => (
            <rect key={`s${i}`} x={15 + i * 9} y={11.5 - i * 4} width="5" height="8" rx="1" fill={off ? c.dark : color} opacity={0.35 + util * 0.5} />
          ))}
        </g>
      );
    case 'bureau':
      return (
        <g>
          <polygon points="-58,-24 -16,-46 26,-24" fill={c.roof} stroke={c.edge} />
          <rect x="-56" y="-24" width="80" height="6" fill={c.steel} />
          {[-50, -36, -22, -8, 6, 18].map((x) => (
            <rect key={x} x={x} y="-18" width="5" height="34" fill={c.concrete} />
          ))}
          <Box x={-56} y={-18} w={80} h={34} d={0} c={c} fill="rgba(0,0,0,0)" win={{ rows: 2, cols: 10 }} lit={util} />
          <rect x="-60" y="16" width="88" height="5" fill={c.steel} />
          <rect x="-62" y="21" width="92" height="5" fill={c.concrete} />
          <g transform="translate(34 4)">
            <path d="M-6,8 A10,10 0 0 1 10,-8" stroke={c.steel} strokeWidth="3" fill="none" />
            <line x1="2" y1="0" x2="0" y2="18" stroke={c.steel} strokeWidth="2" />
          </g>
        </g>
      );
    case 'substation': {
      const load = util;
      return (
        <g>
          {hot && <circle r={56} fill="url(#pl-heat)" className="wm-heat" style={{ '--h': 0.6 }} />}
          <rect x="-42" y="-30" width="84" height="64" rx="4" fill={mix('#332d27', '#16181c', night)} stroke={c.edge} strokeDasharray="3 3" />
          <circle r="34" fill="none" stroke="rgba(237,232,221,0.08)" strokeWidth="4" />
          <Ring r={34} frac={load} color={load > 0.92 ? '#ff5b1f' : load > 0.84 ? '#ffc24b' : '#ede8dd'} width={4} opacity={off ? 0.2 : 0.85} />
          {[
            [-15, -10],
            [9, -10],
            [-15, 12],
            [9, 12],
          ].map(([x, y], i) => (
            <g key={i}>
              <Box x={x} y={y} w={14} h={11} d={6} c={c} fill={off ? '#3a1810' : c.wall} />
              {!off && night > 0.25 && <circle cx={x + 7} cy={y + 5} r="1.5" fill={LIGHT} opacity={0.5 + load * 0.5} />}
            </g>
          ))}
          {off && (
            <>
              <path d="M-14,-14 L14,14 M14,-14 L-14,14" stroke="#ff5b1f" strokeWidth="3" strokeLinecap="round" />
              <Smoke x={0} y={-24} o={0.5} n={3} />
            </>
          )}
        </g>
      );
    }
    case 'junction':
      return (
        <g>
          <rect x="-40" y="-4" width="80" height="10" rx="5" fill={c.metal} stroke={c.edge} />
          {[-24, 0, 24].map((x, i) => (
            <g key={x} transform={`translate(${x} -16)`}>
              <line x1="0" y1="0" x2="0" y2="12" stroke={c.steel} strokeWidth="3" />
              <g className={!off && util > 0.05 ? 'wm-spin' : undefined} style={{ animationDuration: `${3 + i}s` }}>
                <circle r="7" fill="none" stroke="#c9573f" strokeWidth="2" />
                <line x1="-7" y1="0" x2="7" y2="0" stroke="#c9573f" strokeWidth="1.5" />
              </g>
            </g>
          ))}
          <Box x={-16} y={8} w={32} h={18} d={7} c={c} win={{ rows: 1, cols: 4 }} lit={util} winColor={color} />
        </g>
      );
    case 'router':
      return (
        <g>
          <Box x={-38} y={-24} w={60} h={46} d={14} c={c} />
          {Array.from({ length: 18 }, (_, i) => (
            <circle key={i} cx={-32 + (i % 6) * 9} cy={-16 + Math.floor(i / 6) * 13} r="1.8" fill={off ? c.dark : i / 18 < util + 0.1 ? color : c.dark} className={!off ? 'wm-blink' : undefined} style={{ animationDelay: `${(i * 0.37) % 1.4}s` }} />
          ))}
        </g>
      );
    case 'battery': {
      const e = level ?? 0;
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <Box key={i} x={-42 + i * 28} y={-18} w={22} h={30} d={8} c={c} fill={mix('#3a4652', '#1d2632', night)} />
          ))}
          {[0, 1, 2].map((i) => (
            <rect key={`l${i}`} x={-37 + i * 28} y="-10" width="3" height="14" fill={util > 0.02 ? '#62ffb6' : c.dark} className={util > 0.02 ? 'wm-blink' : undefined} style={{ animationDelay: `${i * 0.3}s` }} />
          ))}
          <rect x="-42" y="18" width="84" height="4" rx="2" fill="rgba(237,232,221,0.12)" />
          <rect x="-42" y="18" width={84 * e} height="4" rx="2" fill={e < 0.2 ? '#ff5b1f' : '#8fb3ff'} style={{ transition: 'width 0.6s' }} />
        </g>
      );
    }
    case 'tank':
      return (
        <g>
          <Cyl x={-30} y={-42} w={40} h={58} c={c} level={level ?? 0.5} liquid={color} />
          <path d="M14,-40 V16 M20,-40 V16 M14,-30 H20 M14,-18 H20 M14,-6 H20 M14,6 H20" stroke={c.steel} strokeWidth="1" />
          <Cyl x={22} y={-8} w={16} h={24} c={c} />
          <text x="-10" y="-14" textAnchor="middle" className="mod-mono" fontSize="9" fill="rgba(237,232,221,0.75)">
            {Math.round((level ?? 0) * 100)}%
          </text>
        </g>
      );
    case 'lake':
      return (
        <g>
          {[
            [-44, -20, 24, 40],
            [-14, -40, 26, 60],
            [18, -26, 24, 46],
          ].map(([x, y, w, h], i) => (
            <g key={i}>
              <Cyl x={x} y={y} w={w} h={h} c={c} fill={c.wall} top={c.roof} level={level ?? 0.5} liquid={color} />
              {[0.33, 0.66].map((k) => (
                <path key={k} d={`M${x},${y + h * k} A${w / 2},${w * 0.22} 0 0 0 ${x + w},${y + h * k}`} fill="none" stroke={c.edge} />
              ))}
            </g>
          ))}
        </g>
      );
    case 'stabilizer':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <Box x={-40} y={-10} w={56} h={32} d={12} c={c} />
          {[-30, -14, 2].map((x, i) => (
            <path key={x} d={`M${x},-14 q3,-6 6,0 t6,0`} stroke={off ? c.steel : color} strokeWidth="2.2" fill="none" className={!off && util > 0.05 ? 'wm-blink' : undefined} style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
          <Cyl x={20} y={-30} w={10} h={30} c={c} />
          <Cyl x={32} y={-22} w={10} h={24} c={c} />
          <path d="M-32,6 q4,-8 8,0 t8,0 t8,0 t8,0" stroke={off ? c.steel : color} strokeWidth="1.8" fill="none" opacity={0.6 + util * 0.4} />
        </g>
      );
    case 'filter':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <rect x="-36" y="-26" width="64" height="30" rx="15" fill={c.metal} stroke={c.edge} />
          <rect x="-30" y="-22" width="52" height="22" rx="11" fill={c.dark} />
          <path d="M-28,-11 H20" stroke={color} strokeWidth="14" strokeDasharray="2 5" opacity="0.35" className={!off && util > 0.05 ? 'th-flow' : undefined} />
          <path d="M-34,8 L-24,24 H16 L26,8 Z" fill={c.side} />
          <path d={`M-20,22 Q-4,${22 - 8 * (dirty ? 1 : 0.4)} 12,22 Z`} fill="#8a8173" />
          <Box x={30} y={-2} w={12} h={24} d={5} c={c} />
        </g>
      );
    case 'scanner':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <rect x="-30" y="-40" width="8" height="62" fill={c.concrete} />
          <rect x="16" y="-40" width="8" height="62" fill={c.concrete} />
          <rect x="-34" y="-46" width="62" height="8" rx="2" fill={c.steel} />
          {!off && <rect x="-22" y="-36" width="38" height="2.5" fill={color} opacity="0.85" className="pl-scan" />}
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-40 + i * 7} y={10 - (i % 2) * 2} width="5" height="7" rx="1" fill={mix('#d8cfbd', '#5a5f68', night)} opacity={0.4 + util * 0.5} />
          ))}
          <Box x={28} y={2} w={14} h={20} d={6} c={c} win={{ rows: 2, cols: 1 }} lit={util} />
        </g>
      );
    case 'model':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <rect x="-30" y="-30" width="60" height="60" rx="10" fill={c.dark} stroke={c.steel} strokeWidth="1.5" />
          {[-20, -10, 0, 10, 20].map((k) => (
            <g key={k}>
              <line x1={k} y1="-30" x2={k} y2="-37" stroke={c.steel} strokeWidth="2" />
              <line x1={k} y1="30" x2={k} y2="37" stroke={c.steel} strokeWidth="2" />
            </g>
          ))}
          <circle r="15" fill={color2 ?? color} opacity={0.15 + util * 0.35} className={!off ? 'wm-heat' : undefined} style={{ '--h': 0.35 + util * 0.5 }} />
          <circle r="8" fill={color2 ?? color} opacity={off ? 0.2 : 0.85} />
          {[
            [-18, -14],
            [-20, 6],
            [-12, 18],
            [16, -16],
            [20, 4],
            [12, 18],
          ].map(([x, y], i) => (
            <g key={i}>
              <line x1="0" y1="0" x2={x} y2={y} stroke={i < 3 ? color : color2 ?? color} strokeOpacity="0.55" />
              <circle cx={x} cy={y} r="2.4" fill={i < 3 ? color : color2 ?? color} className={!off ? 'wm-blink' : undefined} style={{ animationDelay: `${i * 0.21}s` }} />
            </g>
          ))}
        </g>
      );
    case 'processor':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <Cyl x={-24} y={-38} w={34} h={54} c={c} level={0.35 + util * 0.5} liquid={color} />
          <path d="M-24,-38 A17,10 0 0 1 10,-38" fill={c.steel} />
          <g transform="translate(-7 -50)">
            <line x1="0" y1="0" x2="0" y2="10" stroke={c.steel} strokeWidth="2" />
            <g className={!off && util > 0.05 ? 'wm-spin' : undefined} style={{ animationDuration: `${spinDur(util)}s` }}>
              <line x1="-7" y1="0" x2="7" y2="0" stroke={c.steel} strokeWidth="2" />
            </g>
          </g>
          <g transform="translate(26 -4)">
            <circle r="10" fill={c.dark} stroke={c.steel} />
            <line x1="0" y1="0" x2={Math.cos(Math.PI * (1.15 + util * 0.7)) * 7} y2={Math.sin(Math.PI * (1.15 + util * 0.7)) * 7} stroke={hot ? '#ff5b1f' : '#ffc24b'} strokeWidth="1.6" style={{ transition: 'all 0.5s' }} />
          </g>
          <Box x={14} y={8} w={22} h={14} d={6} c={c} />
        </g>
      );
    default:
      return <District skin={skin} n={n} c={c} night={night} lit={lit} dirty={dirty} short={short} color={color} seed={seed} />;
  }
});

/* ── districts: the clearest signal in the game — lights on, or not ───── */

function District({ skin, c, night, lit, dirty, short, color, seed }) {
  const blocks = useMemo(() => districtBlocks(skin, seed), [skin, seed]);
  const glow = lit * (0.12 + 0.55 * night);
  return (
    <g>
      <ellipse cx="44" cy="2" rx="96" ry="58" fill="url(#pl-glow-warm)" opacity={glow} style={{ transition: 'opacity 0.8s' }} />
      {short && <ellipse cx="44" cy="2" rx="92" ry="56" fill="none" stroke="#ff5b1f" strokeOpacity="0.45" className="xp-breathe" />}
      {skin === 'housing' || skin === 'town' ? <Streets c={c} /> : <rect x="-36" y="-40" width="160" height="78" rx="10" fill="rgba(237,232,221,0.03)" />}
      {blocks.map((b, i) => {
        const on = !dirty || i % 4 !== 0 ? b.k < lit : false;
        if (b.kind === 'house') {
          return (
            <g key={i}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={c.wall} />
              <polygon points={`${b.x - 1},${b.y} ${b.x + b.w / 2},${b.y - 4} ${b.x + b.w + 1},${b.y}`} fill={c.roof} />
              <rect x={b.x + b.w * 0.3} y={b.y + 1.5} width={b.w * 0.4} height={b.h * 0.45} fill={on ? LIGHT : c.dark} opacity={on ? 0.45 + night * 0.55 : 1} className={on && dirty && i % 5 === 1 ? 'wm-flicker wm-house' : 'wm-house'} />
            </g>
          );
        }
        if (b.kind === 'hall')
          return (
            <g key={i}>
              <Box x={b.x} y={b.y} w={b.w} h={b.h} d={8} c={c} saw win={{ rows: 1, cols: Math.floor(b.w / 7) }} lit={on ? 1 : 0} flick={dirty} />
              {on && i % 2 === 0 && <Smoke x={b.x + b.w - 4} y={b.y - 14} o={0.25} n={2} r={4} />}
              <rect x={b.x + b.w - 6} y={b.y - 12} width="4" height="12" fill={c.concrete} />
            </g>
          );
        if (b.kind === 'rack') {
          return (
            <g key={i}>
              <Box x={b.x} y={b.y} w={b.w} h={b.h} d={10} c={c} />
              {Array.from({ length: 12 }, (_, j) => (
                <circle key={j} cx={b.x + 5 + (j % 3) * ((b.w - 10) / 2)} cy={b.y + 6 + Math.floor(j / 3) * ((b.h - 10) / 3)} r="1.7" fill={!on ? '#2a2c31' : dirty ? '#ffc24b' : '#62ffb6'} className={on ? 'wm-blink' : undefined} style={{ animationDelay: `${((i * 12 + j) * 0.17) % 1.4}s` }} />
              ))}
              <g transform={`translate(${b.x + b.w / 2 + 3} ${b.y - 6})`}>
                <circle r="4" fill={c.dark} stroke={c.steel} strokeWidth="0.8" />
                <g className={on ? 'wm-spin' : undefined} style={{ animationDuration: '0.8s' }}>
                  <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke={c.steel} />
                  <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke={c.steel} />
                </g>
              </g>
            </g>
          );
        }
        if (b.kind === 'phone')
          return (
            <g key={i}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" fill={c.dark} stroke={c.steel} strokeWidth="0.8" />
              <rect x={b.x + 1.5} y={b.y + 2} width={b.w - 3} height={b.h - 5} rx="1" fill={on ? (dirty ? '#ffc24b' : color) : '#1b1d21'} opacity={on ? 0.75 : 1} className="wm-house" />
              {on && !dirty && <path d={`M${b.x + 3},${b.y + b.h / 2} l2,2 l4,-4`} stroke="#0d0d0c" strokeWidth="1.4" fill="none" />}
            </g>
          );
        if (b.kind === 'cross')
          return (
            <g key={i}>
              <Box x={b.x} y={b.y} w={b.w} h={b.h} d={10} c={c} fill={on ? mix('#e9dcc2', '#3b3a36', night) : c.wall} win={{ rows: 3, cols: 7 }} lit={on ? 1 : 0} flick={dirty} />
              <path transform={`translate(${b.x + b.w / 2 + 3} ${b.y - 5})`} d="M-3,-7 h6 v4 h4 v6 h-4 v4 h-6 v-4 h-4 v-6 h4 z" fill={short ? '#ff5b1f' : '#e04848'} className={short ? 'wm-flicker' : undefined} />
            </g>
          );
        if (b.kind === 'civic')
          return (
            <g key={i}>
              <polygon points={`${b.x - 4},${b.y} ${b.x + b.w / 2},${b.y - 14} ${b.x + b.w + 4},${b.y}`} fill={c.roof} />
              {Array.from({ length: 6 }, (_, j) => (
                <rect key={j} x={b.x + 3 + j * ((b.w - 10) / 5)} y={b.y + 2} width="4" height={b.h - 4} fill={c.concrete} />
              ))}
              <Box x={b.x} y={b.y} w={b.w} h={b.h} d={0} c={c} fill="rgba(0,0,0,0)" win={{ rows: 2, cols: 10 }} lit={on ? 1 : 0} flick={dirty} />
              <rect x={b.x - 4} y={b.y + b.h} width={b.w + 8} height="4" fill={c.steel} />
              <line x1={b.x + b.w + 10} y1={b.y + b.h} x2={b.x + b.w + 10} y2={b.y - 26} stroke={c.steel} strokeWidth="1.2" />
              <rect x={b.x + b.w + 10} y={b.y - 26} width="12" height="7" fill={on ? '#e04848' : c.off} className="wm-flag" />
            </g>
          );
        // tower / generic block
        return <Box key={i} x={b.x} y={b.y} w={b.w} h={b.h} d={b.d ?? 9} c={c} win={{}} lit={on ? 1 : 0} flick={dirty} />;
      })}
    </g>
  );
}

function Streets({ c }) {
  return (
    <g stroke="rgba(237,232,221,0.07)" strokeWidth="5" fill="none">
      <path d="M-34,0 H128 M44,-52 V48 M0,-40 L90,40" />
    </g>
  );
}

function districtBlocks(kind, seed) {
  const r = mulberry(seed);
  const out = [];
  const add = (b) => out.push({ k: r(), ...b });
  if (kind === 'housing' || kind === 'town') {
    const n = kind === 'housing' ? 46 : 26;
    for (let i = 0; i < 260 && out.length < n; i++) {
      const ang = r() * Math.PI * 2;
      const rad = Math.sqrt(r());
      const x = 44 + Math.cos(ang) * rad * 82;
      const y = Math.sin(ang) * rad * 46;
      if (Math.abs(x - 44) < 5 || Math.abs(y) < 4) continue;
      if (out.some((b) => Math.abs(b.x - x) < 11 && Math.abs(b.y - y) < 10)) continue;
      add({ kind: 'house', x: x - 4, y: y - 3, w: 8 + r() * 2, h: 7 });
    }
    if (kind === 'town') {
      add({ kind: 'tower', x: 30, y: -48, w: 16, h: 40, d: 9 });
      add({ kind: 'tower', x: 58, y: -36, w: 14, h: 30, d: 8 });
    }
    out.sort((a, b) => a.y - b.y);
  } else if (kind === 'industry') {
    for (let i = 0; i < 6; i++) add({ kind: 'hall', x: -30 + (i % 3) * 52, y: -26 + Math.floor(i / 3) * 34, w: 42, h: 20 });
  } else if (kind === 'hospital') {
    add({ kind: 'cross', x: 18, y: -26, w: 52, h: 34 });
    for (let i = 0; i < 3; i++) add({ kind: 'tower', x: -30 + i * 44 + (i > 0 ? 40 : 0), y: 16, w: 26, h: 14, d: 6 });
    add({ kind: 'tower', x: 84, y: -18, w: 22, h: 26, d: 7 });
  } else if (kind === 'datacenter') {
    for (let i = 0; i < 3; i++) add({ kind: 'rack', x: -26 + i * 46, y: -30, w: 32, h: 52 });
  } else if (kind === 'app') {
    for (let i = 0; i < 18; i++) add({ kind: 'phone', x: -28 + (i % 6) * 22, y: -32 + Math.floor(i / 6) * 22, w: 12, h: 18 });
  } else if (kind === 'regulator') {
    add({ kind: 'civic', x: -6, y: -26, w: 92, h: 40 });
  } else if (kind === 'office') {
    add({ kind: 'tower', x: 20, y: -62, w: 30, h: 82, d: 12 });
    add({ kind: 'tower', x: -26, y: -24, w: 30, h: 44, d: 10 });
    add({ kind: 'tower', x: 68, y: -34, w: 26, h: 54, d: 10 });
  }
  return out;
}

/* ── shared defs for skins ─────────────────────────────────────────────── */
export function SkinDefs() {
  return (
    <defs>
      <radialGradient id="pl-glow-warm">
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pl-heat">
        <stop offset="0.35" stopColor="#ff5b1f" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ff5b1f" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="pl-sun" cx="0" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#ff9a4a" stopOpacity="1" />
        <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
      </radialGradient>
      <filter id="pl-blur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
}
