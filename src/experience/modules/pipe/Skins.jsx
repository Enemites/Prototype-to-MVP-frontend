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
import { SymbolSkin, SYMBOLS, SYMBOL_FOOT } from './Symbols';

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
  // board blocks (integration-board motif: `board`, or `circuit` with a die)
  serdes: [-66, -46, 34, 30],
  sensor: [-60, -50, 40, 30],
  dramctl: [-68, -48, 38, 30],
  pll: [-42, -40, 44, 30],
  sram: [-44, -48, 44, 28],
  noc: [-44, -46, 44, 34],
  cpu: [-44, -54, 44, 30],
  npu: [-44, -52, 44, 30],
  pmic: [-44, -40, 44, 28],
  decap: [-42, -34, 42, 28],
  display: [-40, -60, 124, 36],
  netport: [-40, -50, 124, 34],
  storage: [-40, -54, 120, 34],
  bench: [-40, -62, 120, 36],
  mobile: [-62, -48, 40, 28],
  bus: [-46, -40, 44, 30],
  // schematic symbols (motif `schematic`)
  ...SYMBOL_FOOT,
};
export const SKIN_FALLBACK = { source: 'intake', relay: 'junction', buffer: 'tank', transformer: 'processor', sink: 'town' };
export const skinOf = (n) => (FOOT[n.skin] ? n.skin : SKIN_FALLBACK[n.role] ?? 'junction');

/* ── the skins ─────────────────────────────────────────────────────────── */

export const Skin = memo(function Skin({ skin, n, night, util = 0, level = null, frac = 1, color = '#8fb3ff', color2, dirty, short, slow, hot, off, busy, bypassed, sun = 1, heat = 0, pins }) {
  const c = palette(night);
  const seed = seedOf(n.id);
  const lit = off ? 0 : frac;
  if (SYMBOLS.has(skin)) return <SymbolSkin skin={skin} n={n} night={night} util={off ? 0 : util} level={level} lit={lit} color={color} dirty={dirty} short={short} slow={slow} hot={hot} off={off} bypassed={bypassed} heat={heat} pins={pins} />;
  if (BOARD_SKINS.has(skin)) return <BoardSkin skin={skin} n={n} c={c} night={night} util={off ? 0 : util} level={level} lit={lit} color={color} color2={color2 ?? color} dirty={dirty} short={short} hot={hot} off={off} bypassed={bypassed} heat={heat} />;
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
          <text x="-10" y="-14" textAnchor="middle" className="mod-mono" fontSize="12" fill="rgba(237,232,221,0.75)">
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

/* ── board blocks: macros standing on the integration board, 3/4 style ──
   Same signals as the plant: util → activity LEDs/tiles, level → rows
   filled, lit → endpoints light up, heat → thermal bloom, dirty → glitch.
   A node may carry a short `tag` that replaces the block's printed label. */

const BOARD_SKINS = new Set(['serdes', 'sensor', 'dramctl', 'pll', 'sram', 'noc', 'cpu', 'npu', 'pmic', 'decap', 'display', 'netport', 'storage', 'bench', 'mobile', 'bus']);

function boardPal(night) {
  return {
    body: mix('#5b4d40', '#2a2c33', night),
    top: mix('#7f6f5d', '#3d4048', night),
    cell: mix('#26211b', '#111216', night),
    gold: mix('#d8b15a', '#8c7442', night),
    copper: mix('#c4864a', '#7c5130', night),
    silver: mix('#cfc8bb', '#6c707a', night),
    pcb: mix('#2f3a2c', '#141a16', night),
    tan: mix('#b39468', '#5a4d3a', night),
  };
}

/** Thermal bloom under a block: grows with heat, pulses when overheated. */
function Thermal({ heat = 0, hot, r = 52 }) {
  const h = Math.max(hot ? 0.75 : 0, Math.min(1, (heat - 20) / 80));
  if (h <= 0.02) return null;
  return <circle r={r} fill="url(#pl-heat)" className="wm-heat" style={{ '--h': 0.25 + h * 0.6, transition: 'opacity 0.6s' }} />;
}

/** LED row: the first share glows, the rest stays dark. */
function Leds({ x, y, n, share, color, dark, dx = 6, r = 1.6, blink = true, seed = 0 }) {
  const on = Math.round(share * n);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const isOn = ((i * 7 + seed) % n) < on;
        return <circle key={i} cx={x + i * dx} cy={y} r={r} fill={isOn ? color : dark} className={isOn && blink ? 'wm-blink' : undefined} style={isOn && blink ? { animationDelay: `${((i * 0.29 + seed * 0.13) % 1.4).toFixed(2)}s` } : undefined} />;
      })}
    </g>
  );
}

function BoardSkin({ skin, n, c, night, util, level, lit, color, color2, dirty, short, hot, off, bypassed, heat }) {
  const k = boardPal(night);
  const act = util > 0.03;
  switch (skin) {
    case 'serdes': {
      // PHY block on the die edge, bond pads + wires out to the package, eye diagram on its face
      const eye = 2 + 9 * Math.max(0, Math.min(1, ((n.purity ?? 0.8) - 0.35) / 0.6));
      return (
        <g>
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <path d={`M-40,${-30 + i * 13} C-52,${-36 + i * 13} -58,${-26 + i * 13} -64,${-28 + i * 13}`} stroke={k.gold} strokeWidth="0.9" fill="none" opacity="0.8" />
              <Box x={-44} y={-33 + i * 13} w={8} h={6} d={3} c={c} fill={k.gold} roof={k.silver} />
            </g>
          ))}
          <Box x={-30} y={-26} w={52} h={46} d={12} c={c} fill={k.body} roof={k.top} />
          <rect x="-26" y="-22" width="30" height="20" rx="2" fill={k.cell} stroke={c.edge} strokeWidth="0.6" />
          <path d={`M-24,-12 C-18,${-12 - eye} -8,${-12 - eye} 2,-12 M-24,-12 C-18,${-12 + eye} -8,${-12 + eye} 2,-12`} stroke={off ? c.steel : color} strokeWidth="1.3" fill="none" opacity={0.45 + util * 0.5} className={act && eye < 5 ? 'pl-jitter' : undefined} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-26 + i * 12} y={6} width="9" height="9" rx="1.5" fill={k.cell} stroke={k.copper} strokeWidth="0.8" />
          ))}
          <Leds x={-22} y={10.5} n={4} dx={12} share={util} color={color} dark={k.cell} />
          <text x="13" y="-6" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.55)">{n.tag ? n.tag.split('/')[0] : 'TX'}</text>
          <text x="13" y="2" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.55)">{n.tag ? n.tag.split('/')[1] ?? '' : 'RX'}</text>
        </g>
      );
    }
    case 'sensor':
      return (
        <g>
          <rect x="18" y="-6" width="26" height="12" fill={k.copper} opacity="0.75" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1="18" y1={-4 + i * 2.8} x2="44" y2={-4 + i * 2.8} stroke={k.cell} strokeWidth="0.8" />
          ))}
          <Box x={-46} y={-32} w={58} h={52} d={14} c={c} fill={k.body} roof={k.top} />
          <circle cx="-17" cy="-6" r="20" fill={k.cell} stroke={k.silver} strokeWidth="2" />
          <circle cx="-17" cy="-6" r="14" fill={mix('#2b3340', '#0e1218', night)} stroke="rgba(0,0,0,0.5)" />
          <circle cx="-17" cy="-6" r="9" fill={color} opacity={off ? 0.08 : 0.18 + util * 0.5} style={{ transition: 'opacity 0.6s' }} />
          <path d="M-27,-14 A13,13 0 0 1 -11,-18" stroke="rgba(255,255,255,0.45)" strokeWidth="2" fill="none" strokeLinecap="round" />
          {!off && <circle cx="4" cy="-24" r="1.8" fill={act ? '#ff5b1f' : c.dark} className={act ? 'wm-blink' : undefined} />}
          <Leds x={-36} y={15} n={6} dx={7} share={util} color={color} dark={k.cell} r={1.4} />
        </g>
      );
    case 'dramctl':
      return (
        <g>
          {[0, 1].map((i) => (
            <g key={i}>
              <Box x={-68} y={-34 + i * 26} w={24} h={14} d={6} c={c} fill={k.cell} roof={mix('#3a3a3e', '#1a1b20', night)} />
              {[0, 1, 2].map((j) => (
                <circle key={j} cx={-63 + j * 7} cy={-27 + i * 26} r="1.2" fill={c.steel} opacity="0.5" />
              ))}
            </g>
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <line key={i} x1="-44" y1={-30 + i * 7} x2="-24" y2={-30 + i * 7} stroke={k.gold} strokeWidth="1.2" opacity={0.55 + (act && i % 2 ? 0.35 : 0)} />
          ))}
          <Box x={-24} y={-28} w={50} h={46} d={12} c={c} fill={k.body} roof={k.top} />
          <rect x="-20" y="-24" width="42" height="14" rx="2" fill={k.cell} />
          <text x="-16" y="-14" className="mod-mono" fontSize="12" fill={off ? c.steel : color} opacity={0.5 + util * 0.5}>{n.tag ?? 'DDR5'}</text>
          <Leds x={-17} y={0} n={8} dx={5.2} share={util} color={color} dark={k.cell} r={1.5} />
          <Leds x={-17} y={9} n={8} dx={5.2} share={util * 0.8} color={color} dark={k.cell} r={1.5} seed={3} />
        </g>
      );
    case 'pll': {
      const spiral = 'M-34,-14 h22 v18 h-18 v-14 h14 v10 h-10 v-6 h6';
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <Box x={-38} y={-22} w={64} h={44} d={12} c={c} fill={k.body} roof={k.top} />
          <path d={spiral} transform="translate(2 0)" stroke={k.copper} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
          <rect x="-2" y="-16" width="24" height="18" rx="2" fill={k.cell} />
          <path d="M0,-7 q3,-7 6,0 t6,0 t6,0" stroke={off ? c.steel : color} strokeWidth="1.6" fill="none" className={act ? 'wm-blink' : undefined} style={{ animationDuration: `${Math.max(0.5, 1.6 - util)}s` }} />
          <Cyl x={4} y={-36} w={14} h={8} c={c} fill={k.silver} top={mix('#e8e2d4', '#8c929c', night)} />
          <circle cx="16" cy="14" r="2.2" fill={off ? c.dark : '#62ffb6'} className={act ? 'wm-blink' : undefined} />
          <text x="-32" y="17" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.55)">{n.tag ?? 'LOCK'}</text>
        </g>
      );
    }
    case 'sram': {
      const lv = Math.max(0, Math.min(1, level ?? 0.5));
      return (
        <g>
          {[0, 1, 2, 3].map((i) => {
            const y = -40 + i * 15;
            const fill = Math.max(0, Math.min(1, lv * 4 - (3 - i))); // fills bottom-up
            return (
              <g key={i}>
                <Box x={-40} y={y} w={66} h={11} d={7} c={c} fill={k.body} roof={k.top} />
                <rect x="-40" y={y} width="6" height="11" fill={k.cell} />
                <rect x="-33" y={y + 2.5} width="58" height="6" fill={k.cell} />
                <rect x="-33" y={y + 2.5} width={58 * fill} height="6" fill={color} opacity={0.35 + 0.4 * night} style={{ transition: 'width 0.6s' }} />
                <path d={Array.from({ length: 9 }, (_, j) => `M${-27 + j * 6.4},${y + 2.5} v6`).join(' ')} stroke={k.cell} strokeWidth="0.8" />
              </g>
            );
          })}
        </g>
      );
    }
    case 'noc': {
      const pts = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pts.push([-24 + j * 13, -16 + i * 10]);
      const on = Math.round(Math.min(1, util) * pts.length);
      return (
        <g>
          <Thermal heat={heat} hot={hot} r={50} />
          <Box x={-36} y={-26} w={64} h={48} d={14} c={c} fill={k.body} roof={k.top} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i} stroke={k.copper} strokeWidth="1.3" opacity="0.8">
              <line x1="-32" y1={-16 + i * 10} x2="24" y2={-16 + i * 10} />
              <line x1={-24 + i * 13} y1="-24" x2={-24 + i * 13} y2="18" />
            </g>
          ))}
          {pts.map(([x, y], i) => {
            const isOn = (i * 5) % pts.length < on;
            return <rect key={i} x={x - 2.4} y={y - 2.4} width="4.8" height="4.8" rx="1" fill={isOn ? color : k.cell} stroke={k.cell} strokeWidth="0.6" className={isOn ? 'wm-blink' : undefined} style={isOn ? { animationDelay: `${((i * 0.23) % 1.2).toFixed(2)}s` } : undefined} />;
          })}
          <rect x="-36" y="26" width="64" height="3" rx="1.5" fill="rgba(237,232,221,0.1)" />
          <rect x="-36" y="26" width={64 * Math.min(1, util)} height="3" rx="1.5" fill={util > 0.92 ? '#ff5b1f' : util > 0.84 ? '#ffc24b' : '#ede8dd'} style={{ transition: 'width 0.5s' }} />
        </g>
      );
    }
    case 'cpu': {
      const roofHot = hot ? '#9a3f26' : heat > 45 ? mix('#8f6a52', '#6a3a2c', night) : k.top;
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <rect x="-42" y="-30" width="82" height="58" rx="4" fill={k.cell} stroke={k.copper} strokeOpacity="0.5" strokeDasharray="3 2" />
          <Thermal heat={heat} hot={hot} r={58} />
          {[
            [-36, -40],
            [-2, -40],
            [-36, -8],
            [-2, -8],
          ].map(([x, y], i) => (
            <Box key={i} x={x} y={y} w={30} h={24} d={10} c={c} fill={k.body} roof={roofHot} win={{ rows: 3, cols: 5 }} lit={util} winColor={i % 2 ? color2 : LIGHT} flick={hot} />
          ))}
          <rect x="-36" y="18" width="64" height="6" rx="1.5" fill={k.copper} opacity="0.55" />
          <text x="-32" y="23" className="mod-mono" fontSize="5.5" fill={k.cell}>{n.tag ?? 'L2 · 4 CORE'}</text>
          <circle cx="-44" cy="0" r="2.4" fill={color} opacity={off ? 0.2 : 0.9} />
          <circle cx="40" cy="0" r="2.4" fill={color2} opacity={off ? 0.2 : 0.9} />
        </g>
      );
    }
    case 'npu': {
      const tiles = [];
      for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) tiles.push([r, q]);
      const on = Math.round(Math.min(1, util) * tiles.length);
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <rect x="-42" y="-30" width="82" height="56" rx="4" fill={k.cell} stroke={k.copper} strokeOpacity="0.5" strokeDasharray="3 2" />
          <Thermal heat={heat} hot={hot} r={56} />
          {tiles.map(([r, q], i) => {
            const isOn = (r + q * 3) % tiles.length < on || i < on - 12;
            return <Box key={i} x={-38 + q * 15 + r * 2} y={-38 + r * 13} w={12} h={7} d={5} c={c} fill={k.body} roof={isOn ? (hot ? '#ff7a4a' : color2) : k.top} />;
          })}
          {act && (
            <g className="wm-blink" style={{ animationDuration: '1.1s' }}>
              <path d="M-40,-30 L36,24" stroke={color2} strokeOpacity="0.25" strokeWidth="5" />
            </g>
          )}
          <text x="-38" y="21" className="mod-mono" fontSize="5.5" fill="rgba(237,232,221,0.5)">{n.tag ?? 'MAC 5×4'}</text>
          <circle cx="-44" cy="0" r="2.4" fill={color} opacity={off ? 0.2 : 0.9} />
          <circle cx="40" cy="0" r="2.4" fill={color2} opacity={off ? 0.2 : 0.9} />
        </g>
      );
    }
    case 'pmic':
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <Thermal heat={heat} hot={hot} r={46} />
          {[0, 1].map((i) => (
            <g key={i}>
              <Box x={-42} y={-30 + i * 24} w={20} h={16} d={9} c={c} fill={mix('#3e4046', '#1c1d22', night)} roof={mix('#5a5d64', '#2c2e34', night)} />
              <ellipse cx={-32} cy={-22 + i * 24} rx="6" ry="4" fill="none" stroke={k.copper} strokeWidth="1.4" />
            </g>
          ))}
          <Box x={-16} y={-18} w={34} h={30} d={10} c={c} fill={k.cell} roof={k.top} />
          <circle cx="-12" cy="-14" r="1.4" fill={c.steel} />
          <path d={act ? 'M-12,0 h6 l2,-1 l2,1 l2,-1 l2,1 h10' : 'M-12,0 l3,-5 l3,9 l3,-9 l3,9 l3,-9 l3,5 h4'} stroke={off ? c.steel : color} strokeWidth="1.4" fill="none" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={-14 + i * 12} y="16" width="9" height="5" fill={k.tan} />
              <rect x={-14 + i * 12} y="16" width="2" height="5" fill={k.silver} />
              <rect x={-7 + i * 12} y="16" width="2" height="5" fill={k.silver} />
            </g>
          ))}
          <text x="0" y="-22" textAnchor="middle" className="mod-mono" fontSize="6" fill="rgba(237,232,221,0.55)">{n.tag ?? 'LDO'}</text>
        </g>
      );
    case 'decap':
      return (
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const x = -38 + (i % 4) * 18 + Math.floor(i / 4) * 3;
            const y = -26 + Math.floor(i / 4) * 15;
            return (
              <g key={i}>
                <Box x={x} y={y} w={12} h={6} d={4} c={c} fill={k.tan} roof={mix('#cdb185', '#655a45', night)} />
                <rect x={x} y={y} width="2.5" height="6" fill={k.silver} />
                <rect x={x + 9.5} y={y} width="2.5" height="6" fill={k.silver} />
                {act && i % 3 === 0 && <rect x={x + 3} y={y + 1.5} width="6" height="2.5" fill={color} opacity="0.7" className="wm-blink" style={{ animationDelay: `${i * 0.17}s` }} />}
              </g>
            );
          })}
          <Leds x={-34} y={22} n={8} dx={8} share={util} color={color} dark={k.cell} r={1.3} blink={false} />
        </g>
      );
    case 'mobile':
      // handsets on the board: each screen lights as its share of requests goes out
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const x = -58 + i * 22;
            const y = -38 + (i % 2) * 8;
            const on = !off && util > (i + 0.25) / 3.2;
            return (
              <g key={i}>
                <Box x={x} y={y} w={17} h={34} d={6} c={c} fill={mix('#2c2a2e', '#141419', night)} roof={k.silver} />
                <rect x={x + 2} y={y + 3} width="13" height="24" rx="1.5" fill={on ? color : k.cell} opacity={on ? 0.35 + util * 0.45 : 1} style={{ transition: 'opacity 0.5s' }} />
                {on && <path d={`M${x + 4.5},${y + 15} l2.5,2.5 l4,-5`} stroke="#0d0d0c" strokeWidth="1.4" fill="none" className="wm-blink" style={{ animationDelay: `${i * 0.4}s` }} />}
                {dirty && on && i === 1 && <rect x={x + 2} y={y + 9} width="13" height="2.5" fill="#ffc24b" opacity="0.7" className="wm-flicker" />}
                <circle cx={x + 8.5} cy={y + 30.5} r="1.2" fill={k.silver} />
              </g>
            );
          })}
          <Leds x={-56} y={20} n={9} dx={6.5} share={util} color={color} dark={k.cell} r={1.4} />
          <text x="-56" y="-46" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.55)">
            {n.tag ?? 'APP'}
          </text>
        </g>
      );
    case 'bus': {
      // message bus: partitions as lanes, messages marching along at the bus's pace
      const u = Math.min(1, util);
      return (
        <g opacity={bypassed ? 0.55 : 1}>
          <Thermal heat={heat} hot={hot} r={50} />
          <Box x={-40} y={-24} w={70} h={42} d={12} c={c} fill={k.body} roof={k.top} />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x="-36" y={-20 + i * 8.5} width="62" height="5.5" rx="1" fill={k.cell} />
              <path d={`M-35,${-17.25 + i * 8.5} H24`} stroke={off ? c.steel : color} strokeWidth="3.4" strokeDasharray={`4 ${3 + i}`} opacity={0.2 + u * 0.65} className={act ? 'wm-march' : undefined} style={{ animationDuration: `${(1.7 - u + i * 0.15).toFixed(2)}s` }} />
            </g>
          ))}
          <rect x="-40" y="22" width="70" height="3" rx="1.5" fill="rgba(237,232,221,0.1)" />
          <rect x="-40" y="22" width={70 * u} height="3" rx="1.5" fill={util > 0.92 ? '#ff5b1f' : util > 0.84 ? '#ffc24b' : '#ede8dd'} style={{ transition: 'width 0.5s' }} />
          <text x="-38" y="-30" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.6)">
            {n.tag ?? 'BUS'}
          </text>
        </g>
      );
    }
    default:
      return <BoardWorkload skin={skin} n={n} c={c} k={k} night={night} lit={lit} dirty={dirty} short={short} color={color} off={off} />;
  }
}

/** Endpoints sit on the board past the edge: they light up when served. */
function BoardWorkload({ skin, n, c, k, night, lit, dirty, short, color, off }) {
  const glow = lit * (0.12 + 0.55 * night);
  return (
    <g>
      <ellipse cx="44" cy="-4" rx="92" ry="54" fill="url(#pl-glow-warm)" opacity={glow} style={{ transition: 'opacity 0.8s' }} />
      {short && <ellipse cx="44" cy="-4" rx="88" ry="52" fill="none" stroke="#ff5b1f" strokeOpacity="0.45" className="xp-breathe" />}
      {skin === 'display' && (
        <g>
          <path d="M34,14 L54,14 L60,26 L28,26 Z" fill={c.concrete} />
          <Box x={-26} y={-52} w={112} h={66} d={10} c={c} fill={c.dark} roof={c.roof} />
          <rect x="-22" y="-48" width="104" height="58" fill={mix('#141a22', '#06080b', night)} />
          <Windows x={-22} y={-48} w={104} h={58} c={c} lit={lit} flick={dirty} color={LIGHT} rows={7} cols={16} />
          {dirty && lit > 0.1 && <rect x="-22" y="-22" width="104" height="3" fill="#f9a8d4" opacity="0.55" className="wm-flicker" />}
          <text x="78" y="7" textAnchor="end" className="mod-mono" fontSize="6.5" fill={lit > 0.5 ? color : 'rgba(237,232,221,0.35)'}>{n.tag ?? '120 Hz'}</text>
        </g>
      )}
      {skin === 'netport' && (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <path key={`f${i}`} d={`M${-6 + i * 24},-24 C${-2 + i * 24},-46 ${18 + i * 24},-50 ${30 + i * 22},-${44 - i * 2}`} stroke={i % 2 ? '#7dd3fc' : '#f0c35a'} strokeOpacity={0.35 + lit * 0.45} strokeWidth="2" fill="none" />
          ))}
          <Box x={-30} y={-24} w={112} h={34} d={14} c={c} fill={c.wall} roof={c.roof} />
          {[0, 1, 2, 3].map((i) => {
            const on = !off && lit > (i + 0.5) / 4;
            return (
              <g key={i}>
                <rect x={-24 + i * 26} y="-18" width="20" height="14" rx="2" fill={c.dark} stroke={c.steel} strokeWidth="0.8" />
                <rect x={-21 + i * 26} y="-15" width="14" height="5" fill={mix('#3a3e45', '#1b1d22', night)} />
                <circle cx={-20 + i * 26} cy="2" r="1.8" fill={on ? (dirty ? '#ffc24b' : '#62ffb6') : '#2a2c31'} className={on ? 'wm-blink' : undefined} style={{ animationDelay: `${i * 0.3}s` }} />
                <circle cx={-14 + i * 26} cy="2" r="1.8" fill={on ? LIGHT : '#2a2c31'} opacity={on ? 0.6 + night * 0.4 : 1} />
              </g>
            );
          })}
          <text x="78" y="7" textAnchor="end" className="mod-mono" fontSize="6.5" fill="rgba(237,232,221,0.5)">{n.tag ?? '100G'}</text>
        </g>
      )}
      {skin === 'storage' && (
        <g>
          {[0, 1, 2].map((i) => {
            const on = !off && lit > (i + 0.4) / 3;
            return (
              <g key={i}>
                <Box x={-30 + i * 6} y={-44 + i * 18} w={100} h={11} d={9} c={c} fill={k.pcb} roof={mix('#3d4b39', '#1a221c', night)} />
                {[0, 1, 2].map((j) => (
                  <rect key={j} x={-16 + i * 6 + j * 26} y={-42 + i * 18} width="20" height="7" fill={c.dark} />
                ))}
                <rect x={-26 + i * 6} y={-41 + i * 18} width="6" height="5" fill={k.gold} opacity="0.8" />
                <circle cx={64 + i * 6} cy={-38.5 + i * 18} r="1.8" fill={on ? (dirty ? '#ffc24b' : '#62ffb6') : '#2a2c31'} className={on ? 'wm-blink' : undefined} style={{ animationDelay: `${i * 0.4}s` }} />
              </g>
            );
          })}
          <Windows x={-30} y={10} w={112} h={8} c={c} lit={lit} flick={dirty} color={LIGHT} rows={1} cols={16} />
        </g>
      )}
      {skin === 'bench' && (
        <g>
          <Box x={-28} y={-54} w={110} h={62} d={10} c={c} fill={c.dark} roof={c.roof} />
          {[0.55, 0.8, 0.65, 1, 0.75, 0.9].map((hgt, i) => {
            const h = 40 * hgt * Math.max(0.06, lit);
            return <rect key={i} x={-20 + i * 16} y={2 - h} width="10" height={h} fill={dirty && i % 2 ? '#ffc24b' : LIGHT} opacity={0.35 + night * 0.5} className={dirty && i % 3 === 0 ? 'wm-flicker' : undefined} style={{ transition: 'height 0.6s, y 0.6s' }} />;
          })}
          <line x1="-24" y1="2" x2="78" y2="2" stroke={short ? '#ff5b1f' : c.steel} strokeWidth="1" />
          <text x="-22" y="-44" className="mod-mono" fontSize="12" fill="rgba(237,232,221,0.6)">{n.tag ?? 'MLPerf'}</text>
          <text x="76" y="-44" textAnchor="end" className="mod-mono" fontSize="12" fill={lit > 0.85 ? '#62ffb6' : lit > 0.5 ? '#ffc24b' : '#ff5b1f'}>
            {Math.round(lit * 100)}
          </text>
          <path d="M34,8 L48,8 L52,16 L30,16 Z" fill={c.concrete} />
        </g>
      )}
    </g>
  );
}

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
