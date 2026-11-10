// PLATFORM · the mission board as a diorama table (Pabrik Hidup register).
//
// Warm dark ground, raised lots for zones (each with its own little ground:
// road, river + bridge, yard, field, town, circuit), roads/cables between the
// things that depend on each other, a service road with lamps and traffic.
// Content only picks keys (parameters.ground, zones[].ground); it never ships
// artwork or colours.

import { memo, useMemo } from 'react';
import { ROAD } from './layout';

/* ── colour helpers (same recipe as the plant) ───────────────────────── */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
};
export const LIGHT = '#ffd27d';
export const TONE = { bad: '#ff5b1f', warn: '#ffc24b', info: '#8fb3ff', good: '#62ffb6', gold: '#f0c35a', ink: '#ede8dd' };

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
    leaf: mix('#46593a', '#141a17', night),
    leafHi: mix('#5f7448', '#1d251f', night),
    edge: 'rgba(237,232,221,0.22)',
    off: mix('#3a352f', '#16181d', night),
    night,
  };
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seedOf = (id) => [...String(id)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

/* ── primitives ──────────────────────────────────────────────────────── */

/** A 3/4 box: front face at (x,y,w,h), roof receding up-right by d. */
export function Box({ x, y, w, h, d = 8, c, fill, roof, win, lit = 0, flick, winColor = LIGHT, saw }) {
  const s = d * 0.62;
  return (
    <g>
      <polygon points={`${x},${y} ${x + s},${y - d} ${x + w + s},${y - d} ${x + w},${y}`} fill={roof ?? c.roof} />
      <polygon points={`${x + w},${y} ${x + w + s},${y - d} ${x + w + s},${y + h - d} ${x + w},${y + h}`} fill={c.side} />
      <rect x={x} y={y} width={w} height={h} fill={fill ?? c.wall} stroke={c.edge} strokeWidth="0.6" />
      {saw && <path d={Array.from({ length: Math.floor(w / 8) }, (_, i) => `M${x + i * 8},${y} l4,-6 l4,6`).join(' ')} fill="none" stroke={c.steel} strokeWidth="1" />}
      {win && <Windows x={x} y={y} w={w} h={h} c={c} lit={lit} flick={flick} color={winColor} rows={win.rows} cols={win.cols} />}
    </g>
  );
}

export function Windows({ x, y, w, h, c, lit, flick, color = LIGHT, rows, cols }) {
  const R = rows ?? Math.max(1, Math.floor((h - 4) / 7));
  const C = cols ?? Math.max(1, Math.floor((w - 4) / 6));
  const gx = (w - 4) / C;
  const gy = (h - 4) / R;
  const n = R * C;
  const on = Math.round(lit * n);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / C);
    const k = i % C;
    const isOn = (i * 7919) % n < on;
    out.push(
      <rect
        key={i}
        x={x + 2 + k * gx + gx * 0.2}
        y={y + 2 + r * gy + gy * 0.22}
        width={Math.max(1.4, gx * 0.6)}
        height={Math.max(1.6, gy * 0.56)}
        fill={isOn ? color : c.dark}
        opacity={isOn ? 0.5 + c.night * 0.5 : 0.9}
        className={isOn && flick && i % 3 === 0 ? 'wm-flicker wm-house' : 'wm-house'}
      />
    );
  }
  return <g>{out}</g>;
}

/** Vertical cylinder (tank, mast foot, silo). */
export function Cyl({ x, y, w, h, c, fill, top, bands }) {
  const rx = w / 2;
  const ry = Math.max(2, w * 0.22);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill ?? c.metal} />
      <rect x={x + w * 0.62} y={y} width={w * 0.38} height={h} fill="rgba(0,0,0,0.22)" />
      <rect x={x + w * 0.12} y={y} width={w * 0.1} height={h} fill="rgba(255,255,255,0.1)" />
      {bands && <rect x={x} y={y + 3} width={w} height={4} fill="#c9573f" opacity="0.8" />}
      <ellipse cx={x + rx} cy={y + h} rx={rx} ry={ry} fill={fill ?? c.metal} />
      <ellipse cx={x + rx} cy={y} rx={rx} ry={ry} fill={top ?? c.steel} stroke={c.edge} strokeWidth="0.6" />
    </g>
  );
}

export const Smoke = ({ x, y, o, n = 3, color = '#b9b2a4', r = 5 }) =>
  o > 0.02 ? Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y} r={r} fill={color} className="wm-smoke" style={{ '--o': o, animationDelay: `${(i * 3.6) / n}s` }} />) : null;

export function Tree({ x, y, r, c, k = 0.5 }) {
  return (
    <g>
      <ellipse cx={x + 2} cy={y + r * 0.7} rx={r} ry={r * 0.45} fill="rgba(0,0,0,0.25)" />
      <circle cx={x} cy={y} r={r} fill={k > 0.5 ? mix('#3d5034', '#141a17', c.night) : c.leaf} />
      <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.42} fill={c.leafHi} />
    </g>
  );
}

/* ── the table ───────────────────────────────────────────────────────── */
const GROUND = {
  terrain: ['#2c2622', '#0f1217'],
  blueprint: ['#272522', '#0f1115'],
  circuit: ['#22262b', '#0c0f13'],
};

export const Table = memo(function Table({ W, H, ground = 'terrain', night, seed = 7, zones }) {
  const c = palette(night);
  const base = GROUND[ground] ?? GROUND.terrain;
  const fill = mix(base[0], base[1], night);
  const roadY = H - ROAD / 2 - 2;
  const deco = useMemo(() => {
    const r = mulberry(seed * 13 + 5);
    const tufts = Array.from({ length: Math.round((W * H) / 9000) }, () => ({ x: r() * W, y: r() * (H - ROAD), k: r() }));
    // trees only in the gaps between and around lots
    const boxes = Object.values(zones);
    const trees = [];
    for (let i = 0; i < 160 && trees.length < 26; i++) {
      const x = r() * W;
      const y = 4 + r() * (H - ROAD - 8);
      if (boxes.some((b) => x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 10 && y < b.y + b.h + 14)) continue;
      trees.push({ x, y, r: 3 + r() * 4, k: r() });
    }
    return { tufts, trees };
  }, [W, H, seed, zones]);
  return (
    <g pointerEvents="none">
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill={fill} />
      {ground === 'terrain' && <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill="url(#mb-sun)" opacity={0.28 * (1 - night)} />}
      {ground === 'blueprint' && (
        <g stroke="rgba(237,232,221,0.035)">
          {Array.from({ length: Math.ceil(W / 56) + 1 }, (_, i) => (
            <line key={`v${i}`} x1={i * 56} y1={0} x2={i * 56} y2={H} />
          ))}
          {Array.from({ length: Math.ceil(H / 56) + 1 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 56} x2={W} y2={i * 56} />
          ))}
        </g>
      )}
      {ground === 'circuit' && (
        <g stroke="#8fb3ff" strokeOpacity={0.06} fill="none">
          {Array.from({ length: 14 }, (_, i) => (
            <path key={i} d={`M${(i * 151 + 30) % W},${i % 2 ? 0 : H} V${i % 2 ? 40 + ((i * 37) % 120) : H - 40 - ((i * 37) % 120)} l26,${i % 2 ? 26 : -26} H${((i * 151 + 30) % W) + 120}`} />
          ))}
        </g>
      )}
      {deco.tufts.map((q, i) => (
        <path key={i} d={`M${q.x},${q.y} l2,-3 M${q.x + 3},${q.y} l1,-4`} stroke={ground === 'terrain' ? mix('#6b6a4a', '#2a2e2a', night) : 'rgba(237,232,221,0.25)'} strokeOpacity={0.1 + q.k * 0.16} strokeWidth="1" />
      ))}
      {ground === 'terrain' && deco.trees.map((t, i) => <Tree key={`t${i}`} {...t} c={c} />)}
      {/* service road with lamps and traffic */}
      <rect x={-2000} y={roadY - 9} width={W + 4000} height={18} fill="rgba(0,0,0,0.3)" />
      <path d={`M-40,${roadY} H${W + 40}`} stroke="rgba(237,232,221,0.16)" strokeWidth="1" strokeDasharray="8 10" />
      {Array.from({ length: Math.ceil(W / 150) }, (_, i) => (
        <g key={`l${i}`} transform={`translate(${60 + i * 150} ${roadY - 11})`}>
          <line x1="0" y1="0" x2="0" y2="-10" stroke={c.steel} strokeWidth="1" />
          {night > 0.25 && <circle cy="-10" r="10" fill={LIGHT} opacity={0.14 * night} />}
          <circle cy="-10" r="1.6" fill={night > 0.25 ? LIGHT : c.steel} />
        </g>
      ))}
      {[0, 1].map((i) => {
        const y = roadY + (i ? 4 : -4);
        const path = i ? `M${W + 40},${y} L-40,${y}` : `M-40,${y} L${W + 40},${y}`;
        return (
          <g key={`car${i}`}>
            <animateMotion dur={`${18 + i * 6}s`} repeatCount="indefinite" path={path} begin={`${-i * 7}s`} />
            <g transform={i ? 'scale(-1 1)' : undefined}>
              {night > 0.2 && <path d="M6,-3 L30,-8 L30,8 L6,3 Z" fill="#fff4cf" opacity={0.2 * night} />}
              <rect x="-8" y="-3.5" width="14" height="7" rx="2" fill={i ? '#c9573f' : mix('#ece6d8', '#9a968c', night)} />
              <rect x="1" y="-3" width="4" height="6" rx="1" fill="rgba(0,0,0,0.35)" />
            </g>
          </g>
        );
      })}
    </g>
  );
});

/* ── a zone: a raised lot with its own little ground ─────────────────── */
export function Lot({ z, box, night, heat = 0, focus, drop, dropHot, selected, hovered, portrait, onDown, onEnter, onLeave, onKey, id }) {
  const c = palette(night);
  const { x, y, w, h } = box;
  const clip = `mb-clip-${id}`;
  const top = mix('#3a322c', '#1d1f24', night);
  const lip = mix('#1f1a16', '#0c0d10', night);
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <rect x={x} y={y} width={w} height={h} rx="20" />
        </clipPath>
      </defs>
      <rect x={x + 3} y={y + 10} width={w} height={h} rx="20" fill="rgba(0,0,0,0.35)" />
      <rect x={x} y={y + 6} width={w} height={h} rx="20" fill={lip} />
      <rect x={x} y={y} width={w} height={h} rx="20" fill={top} />
      <g clipPath={`url(#${clip})`}>
        <LotGround kind={z.ground} x={x} y={y} w={w} h={h} c={c} night={night} seed={seedOf(id)} portrait={portrait} />
        {heat > 0.05 && <ellipse cx={x + w / 2} cy={y + h * 0.6} rx={w * 0.55} ry={h * 0.5} fill="url(#mb-heat)" opacity={Math.min(0.9, heat * 0.3)} className="wm-heat" style={{ '--h': Math.min(0.9, heat * 0.3) }} />}
        {focus && <ellipse cx={focus.x} cy={focus.y} rx={110} ry={80} fill="url(#mb-lamp)" opacity="0.9" />}
      </g>
      <rect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx="19.5" fill="none" stroke="rgba(237,232,221,0.09)" />
      <rect x={x + 7} y={y + 7} width={w - 14} height={h - 14} rx="15" fill="none" stroke="rgba(237,232,221,0.06)" strokeDasharray="5 6" />
      {(drop || selected || hovered) && (
        <rect
          x={x - 4}
          y={y - 4}
          width={w + 8}
          height={h + 14}
          rx="24"
          fill={dropHot ? 'rgba(240,195,90,0.08)' : 'none'}
          stroke={drop ? TONE.gold : selected ? '#ffffff' : 'rgba(237,232,221,0.35)'}
          strokeWidth={dropHot || selected ? 2 : 1.2}
          strokeDasharray={selected ? undefined : '6 5'}
          className={drop && !dropHot ? 'mb-march' : undefined}
        />
      )}
      {/* name plate on the lot edge */}
      <g pointerEvents="none">
        <text x={x + 16} y={y + 22} className="mod-mono" fontSize="10" letterSpacing="2.6" fill="rgba(237,232,221,0.55)" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.6)', strokeWidth: 3 }}>
          {z.label.toUpperCase()}
        </text>
        {z.hint && !portrait && (
          <text x={x + 16} y={y + 36} fontSize="10.5" fill="rgba(237,232,221,0.36)" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.6)', strokeWidth: 3 }}>
            {z.hint}
          </text>
        )}
        <g transform={`translate(${x + w - 16 - 3 * 9} ${y + 14})`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={i * 9} y="0" width="7" height="6" rx="1.5" fill={heat > i + 0.25 ? (heat > 2.2 ? TONE.bad : TONE.warn) : 'rgba(237,232,221,0.13)'} />
          ))}
        </g>
      </g>
      {/* hit: the lot itself (objects on it take their own hits) */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="20"
        fill="transparent"
        className="mb-hit"
        tabIndex={0}
        role="button"
        aria-label={`Zona ${z.label}${heat > 0.5 ? `, tekanan ${Math.round(heat)}` : ''}`}
        onClick={onDown}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onKeyDown={onKey}
      />
    </g>
  );
}

function LotGround({ kind = 'field', x, y, w, h, c, night, seed, portrait }) {
  const r = mulberry(seed);
  const midY = y + h - (portrait ? 92 : 98);
  if (kind === 'road') {
    const ry = y + h - 26;
    return (
      <g pointerEvents="none">
        <rect x={x - 10} y={ry - 11} width={w + 20} height={22} fill={mix('#29241f', '#121316', night)} />
        <path d={`M${x},${ry} H${x + w}`} stroke="rgba(237,232,221,0.3)" strokeWidth="1.4" strokeDasharray="10 9" />
        <path d={`M${x},${ry - 11} H${x + w} M${x},${ry + 11} H${x + w}`} stroke="rgba(237,232,221,0.08)" />
        <g>
          <animateMotion dur="9s" repeatCount="indefinite" path={`M${x - 20},${ry + 5} H${x + w + 20}`} />
          <rect x="-7" y="-3" width="13" height="6" rx="2" fill={mix('#d8cfbd', '#8b877d', night)} />
        </g>
        {Array.from({ length: Math.max(2, Math.floor(w / 70)) }, (_, i) => (
          <rect key={i} x={x + 18 + i * 70} y={y + 46 + r() * 10} width="16" height="3" rx="1.5" fill="rgba(237,232,221,0.06)" />
        ))}
      </g>
    );
  }
  if (kind === 'water') {
    const ry = midY + 34;
    const d = `M${x - 10},${ry + 14} C${x + w * 0.25},${ry - 4} ${x + w * 0.45},${ry + 22} ${x + w * 0.62},${ry + 6} S${x + w * 0.9},${ry - 8} ${x + w + 10},${ry + 4}`;
    const bx = x + w * 0.5;
    return (
      <g pointerEvents="none">
        <path d={d} stroke={c.water} strokeWidth="26" fill="none" opacity="0.9" />
        <path d={d} stroke={c.waterHi} strokeWidth="2" fill="none" className="wm-river" opacity="0.6" />
        <g transform={`translate(${bx} ${ry + 9})`}>
          <rect x="-34" y="-10" width="68" height="20" fill={mix('#6d5f4f', '#2c2b2c', night)} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={-32 + i * 8} y1="-10" x2={-32 + i * 8} y2="10" stroke="rgba(0,0,0,0.3)" />
          ))}
          <line x1="-36" y1="-11" x2="36" y2="-11" stroke={c.steel} strokeWidth="1.5" />
          <line x1="-36" y1="11" x2="36" y2="11" stroke={c.steel} strokeWidth="1.5" />
        </g>
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} d={`M${x + 10 + r() * (w - 20)},${y + 40 + r() * 20} l2,-3 M${x + 14 + r() * (w - 20)},${y + 44 + r() * 30} l1,-4`} stroke={mix('#6b6a4a', '#2a2e2a', night)} strokeOpacity="0.3" />
        ))}
      </g>
    );
  }
  if (kind === 'yard') {
    return (
      <g pointerEvents="none">
        <rect x={x + 14} y={y + 44} width={w - 28} height={h - 62} rx="6" fill={mix('#4a443c', '#202227', night)} opacity="0.55" />
        {Array.from({ length: Math.max(2, Math.floor((w - 40) / 26)) }, (_, i) => (
          <line key={i} x1={x + 24 + i * 26} y1={y + h - 26} x2={x + 24 + i * 26} y2={y + h - 40} stroke="rgba(237,232,221,0.12)" />
        ))}
        <g transform={`translate(${x + w - 34} ${y + 56})`} opacity="0.85">
          <Box x={0} y={0} w={12} h={10} d={5} c={c} fill={mix('#8a6d4a', '#3a3229', night)} />
          <Box x={-13} y={4} w={11} h={8} d={4} c={c} fill={mix('#7a5f40', '#332c25', night)} />
        </g>
      </g>
    );
  }
  if (kind === 'urban') {
    const houses = [];
    for (let i = 0; i < 10; i++) {
      const left = i % 2 === 0;
      const hx = left ? x + 12 + r() * 26 : x + w - 40 + r() * 26;
      const hy = y + 42 + r() * (h - 110);
      houses.push({ x: hx, y: hy, on: r() < 0.6 });
    }
    return (
      <g pointerEvents="none">
        <path d={`M${x},${y + h * 0.42} H${x + w} M${x + w * 0.33},${y} V${y + h} M${x + w * 0.7},${y} V${y + h}`} stroke="rgba(237,232,221,0.05)" strokeWidth="7" />
        {houses
          .sort((a, b) => a.y - b.y)
          .map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={b.y} width="9" height="7" fill={c.wall} />
              <polygon points={`${b.x - 1},${b.y} ${b.x + 4.5},${b.y - 4} ${b.x + 10},${b.y}`} fill={c.roof} />
              <rect x={b.x + 3} y={b.y + 2} width="3" height="3" fill={b.on ? LIGHT : c.dark} opacity={b.on ? 0.5 + night * 0.5 : 1} />
            </g>
          ))}
      </g>
    );
  }
  if (kind === 'circuit') {
    const traces = Array.from({ length: 7 }, (_, i) => ({ yy: y + 46 + i * ((h - 70) / 7), x0: x + 10 + r() * 30, len: 40 + r() * (w - 90), up: r() > 0.5 }));
    return (
      <g pointerEvents="none">
        <rect x={x + 12} y={y + 40} width={w - 24} height={h - 56} rx="6" fill="#1b2a26" opacity={0.35 * (1 - night * 0.5)} />
        {traces.map((t, i) => (
          <g key={i} stroke="#62ffb6" strokeOpacity="0.13" fill="none">
            <path d={`M${t.x0},${t.yy} h${t.len * 0.6} l8,${t.up ? -8 : 8} h${t.len * 0.4}`} />
            <circle cx={t.x0} cy={t.yy} r="2" fill="#62ffb6" fillOpacity="0.2" />
          </g>
        ))}
      </g>
    );
  }
  // field
  const trees = [];
  for (let i = 0; i < 6; i++) {
    const left = i % 2 === 0;
    trees.push({ x: left ? x + 14 + r() * 18 : x + w - 16 - r() * 18, y: y + 46 + r() * (h - 120), r: 4 + r() * 4, k: r() });
  }
  return (
    <g pointerEvents="none">
      <rect x={x} y={y} width={w} height={h} fill={c.green} opacity="0.28" />
      <path d={`M${x + w * 0.15},${y + h} C${x + w * 0.35},${y + h * 0.6} ${x + w * 0.55},${y + h * 0.75} ${x + w * 0.72},${y + 30}`} stroke="rgba(160,130,90,0.16)" strokeWidth="10" fill="none" />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M${x + 8 + r() * (w - 16)},${y + 36 + r() * (h - 50)} l2,-3 m1,3 l1,-4`} stroke={mix('#7c7a52', '#2a2e2a', night)} strokeOpacity="0.35" />
      ))}
      {trees.map((t, i) => (
        <Tree key={i} {...t} c={c} />
      ))}
    </g>
  );
}

/* ── a dependency between two things: a cable/road with traffic ──────── */
export function Link({ a, b, label, state, fresh, night, portrait }) {
  const mx = (a.x + b.x) / 2;
  const my = Math.min(a.y, b.y) - (Math.abs(a.x - b.x) > 40 ? 34 : 18);
  const d = `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
  const col = state === 'cut' ? TONE.bad : state === 'risk' ? TONE.warn : 'rgba(237,232,221,0.55)';
  const lx = 0.25 * a.x + 0.5 * mx + 0.25 * b.x;
  const ly = 0.25 * a.y + 0.5 * my + 0.25 * b.y;
  return (
    <g pointerEvents="none" className={fresh ? 'mb-draw' : undefined}>
      <path d={d} stroke="rgba(0,0,0,0.38)" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={d} stroke={mix('#4b443b', '#26282d', night)} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d={d} stroke={col} strokeWidth="1.6" fill="none" strokeDasharray={state === 'cut' ? '3 5' : '2 7'} strokeLinecap="round" className={state === 'cut' ? undefined : 'wm-march'} opacity={state === 'cut' ? 0.8 : 0.85} />
      {state === 'cut' && <path d={`M${lx - 6},${ly - 6} L${lx + 6},${ly + 6} M${lx + 6},${ly - 6} L${lx - 6},${ly + 6}`} stroke={TONE.bad} strokeWidth="2.4" />}
      {label && !portrait && state !== 'cut' && (
        <g transform={`translate(${lx} ${ly - 1})`}>
          <rect x={-label.length * 3 - 7} y="-8" width={label.length * 6 + 14} height="15" rx="7.5" fill="rgba(13,13,12,0.88)" stroke={state === 'risk' ? 'rgba(255,194,75,0.5)' : 'rgba(237,232,221,0.16)'} />
          <text textAnchor="middle" y="3.2" className="mod-mono" fontSize="9" fill={state === 'risk' ? TONE.warn : 'rgba(237,232,221,0.62)'}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/* ── shared defs ─────────────────────────────────────────────────────── */
export function BoardDefs() {
  return (
    <defs>
      <radialGradient id="mb-glow-warm">
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mb-heat">
        <stop offset="0.2" stopColor="#ff5b1f" stopOpacity="0.5" />
        <stop offset="1" stopColor="#ff5b1f" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mb-lamp">
        <stop offset="0" stopColor="#fff1cf" stopOpacity="0.16" />
        <stop offset="0.6" stopColor="#fff1cf" stopOpacity="0.05" />
        <stop offset="1" stopColor="#fff1cf" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mb-sun" cx="0" cy="0.3" r="0.9">
        <stop offset="0" stopColor="#ff9a4a" stopOpacity="1" />
        <stop offset="1" stopColor="#ff9a4a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="mb-fog">
        <stop offset="0" stopColor="#c9c3b6" stopOpacity="0.55" />
        <stop offset="1" stopColor="#c9c3b6" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}
