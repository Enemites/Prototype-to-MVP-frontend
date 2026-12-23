// PLATFORM · Flow stations and links — the workshop diorama.
//
// Content picks a node TYPE (and a glyph key from the approved set); it can
// never ship artwork. Each type is a small 3/4 machine drawn by the platform
// in the Pabrik Hidup register, and every moving part is a reading of the
// engine, never decoration:
//   source   silos + loading shed     lamp + silo bands glow when it emits
//   process  workshop with a big gear gear turns, chimney smokes, windows lit ∝ load;
//                                        red heat + crate pile when it jams
//   decision signal tower (wesel)       semaphore arms swing between routes
//   output   depot / district           windows lit ∝ what arrived vs need, flag when met
//   blocker  striped barrier            red lamp blinks; sparks when flow hits it
// Links: sequence = conveyor pipe, route = road, cause = fuse wire,
// dependency = thin signal cable (moves nothing, gates its target).

import { memo, useMemo } from 'react';
import { Snail, Hourglass, XOctagon, Unplug, ZapOff, Star, Repeat, Lock } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { pointAt } from './layout';

export const C = {
  wall: '#5a4f43',
  side: '#3f372f',
  roof: '#7a6e60',
  metal: '#8f897d',
  steel: '#a39d90',
  dark: '#26221e',
  concrete: '#7b7468',
  edge: 'rgba(237,232,221,0.22)',
  lamp: '#ffd27d',
  flow: '#7ee0cf',
  bad: '#ff5b1f',
  warn: '#ffc24b',
  info: '#8fb3ff',
  good: '#62ffb6',
  gold: '#f0c35a',
  cream: '#ece6d8',
  ink: '#1a1915',
};

/** Footprint of every station relative to its centre: [x0, y0, x1, y1]. */
export const FOOT = [-40, -44, 40, 24];

/* ── primitives ─────────────────────────────────────────────────────── */

function Box({ x, y, w, h, d = 10, fill = C.wall, roof = C.roof, side = C.side, saw }) {
  const s = d * 0.62;
  return (
    <g>
      <polygon points={`${x},${y} ${x + s},${y - d} ${x + w + s},${y - d} ${x + w},${y}`} fill={roof} />
      <polygon points={`${x + w},${y} ${x + w + s},${y - d} ${x + w + s},${y + h - d} ${x + w},${y + h}`} fill={side} />
      <rect x={x} y={y} width={w} height={h} fill={fill} stroke={C.edge} strokeWidth="0.6" />
      {saw && <path d={Array.from({ length: Math.floor(w / 9) }, (_, i) => `M${x + i * 9},${y} l4.5,-6 l4.5,6`).join(' ')} fill={roof} stroke={C.steel} strokeWidth="0.8" />}
    </g>
  );
}

function Windows({ x, y, w, h, rows, cols, lit = 0, color = C.lamp, flick }) {
  const out = [];
  const n = rows * cols;
  const on = Math.round(Math.max(0, Math.min(1, lit)) * n);
  const gx = w / cols;
  const gy = h / rows;
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const k = i % cols;
    const isOn = (i * 7919) % n < on;
    out.push(
      <rect
        key={i}
        x={x + k * gx + gx * 0.22}
        y={y + r * gy + gy * 0.22}
        width={Math.max(1.6, gx * 0.56)}
        height={Math.max(1.8, gy * 0.56)}
        fill={isOn ? color : C.dark}
        opacity={isOn ? 0.95 : 0.9}
        className={isOn && flick && i % 3 === 0 ? 'wm-flicker wm-house' : 'wm-house'}
      />
    );
  }
  return <g>{out}</g>;
}

function Cyl({ x, y, w, h, fill = C.metal, top = C.steel, band }) {
  const rx = w / 2;
  const ry = Math.max(2, w * 0.24);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={fill} />
      <rect x={x + w * 0.62} y={y} width={w * 0.38} height={h} fill="rgba(0,0,0,0.22)" />
      <rect x={x + w * 0.14} y={y} width={w * 0.1} height={h} fill="rgba(255,255,255,0.12)" />
      {band && <rect x={x} y={y + h * 0.35} width={w} height={3.5} fill={band} opacity="0.85" style={{ transition: 'fill 0.5s' }} />}
      <ellipse cx={x + rx} cy={y + h} rx={rx} ry={ry} fill={fill} />
      <ellipse cx={x + rx} cy={y} rx={rx} ry={ry} fill={top} stroke={C.edge} strokeWidth="0.6" />
    </g>
  );
}

function Smoke({ x, y, o }) {
  if (o < 0.05) return null;
  return [0, 1, 2].map((i) => <circle key={i} cx={x} cy={y} r={4.5} fill="#b9b2a4" className="wm-smoke" style={{ '--o': Math.min(0.7, o), animationDelay: `${i * 1.2}s` }} />);
}

function Gear({ x, y, r, spin, color }) {
  const teeth = 10;
  const d = Array.from({ length: teeth }, (_, i) => {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = a + Math.PI / teeth;
    const p = (ang, rr) => `${(x + Math.cos(ang) * rr).toFixed(1)},${(y + Math.sin(ang) * rr).toFixed(1)}`;
    return `${i ? 'L' : 'M'}${p(a - 0.12, r + 3)} L${p(a + 0.12, r + 3)} L${p(a2 - 0.16, r)} L${p(a2 + 0.16, r)}`;
  }).join(' ');
  return (
    <g>
      <g>
        <path d={`${d} Z`} fill={color} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" />
        <circle cx={x} cy={y} r={r * 0.45} fill={C.dark} />
        <circle cx={x} cy={y} r={r * 0.18} fill={color} />
        {spin > 0 && <animateTransform attributeName="transform" type="rotate" from={`0 ${x} ${y}`} to={`360 ${x} ${y}`} dur={`${Math.max(0.8, 3.2 - spin * 2.4)}s`} repeatCount="indefinite" />}
      </g>
    </g>
  );
}

/* ── the five machines ──────────────────────────────────────────────── */

function SourceSkin({ on, util }) {
  return (
    <g>
      <rect x={-36} y={12} width={72} height={8} rx={2} fill={C.concrete} opacity="0.7" />
      <Cyl x={-34} y={-30} w={20} h={42} band={on ? C.flow : C.dark} />
      <Cyl x={-12} y={-20} w={17} h={32} band={on ? C.flow : C.dark} />
      <Box x={8} y={-6} w={24} h={18} d={9} />
      <rect x={13} y={1} width={9} height={11} fill={C.dark} />
      <path d="M32,2 L40,2" stroke={C.steel} strokeWidth="3" />
      <circle cx={-24} cy={-36} r={on ? 7 : 0} fill={C.lamp} opacity="0.18" />
      <circle cx={-24} cy={-36} r={2.6} fill={on ? C.lamp : C.dark} stroke={C.steel} strokeWidth="0.6" className={on ? 'wm-blink' : undefined} style={{ animationDuration: '2.4s' }} />
      {on && util > 0.05 && <rect x={10} y={-10} width={20} height={2} fill={C.flow} opacity="0.7" className="xp-breathe" />}
    </g>
  );
}

function ProcessSkin({ on, util, hot, n }) {
  return (
    <g>
      <rect x={-36} y={12} width={72} height={8} rx={2} fill={C.concrete} opacity="0.7" />
      <rect x={14} y={-38} width={7} height={22} fill={C.metal} />
      <rect x={14} y={-38} width={7} height={3} fill={hot ? C.bad : '#c9573f'} opacity="0.85" />
      <Box x={-26} y={-14} w={54} h={28} d={12} saw fill={hot ? '#6a3a2c' : C.wall} />
      <Windows x={-6} y={-10} w={32} h={14} rows={2} cols={5} lit={on ? Math.min(1, 0.25 + util * 0.8) : 0} flick={hot} />
      <rect x={6} y={5} width={9} height={9} fill={C.dark} />
      <Gear x={-24} y={4} r={11} spin={on ? Math.max(0.15, util) : 0} color={hot ? '#d0704a' : '#b9ad96'} />
      {on && <Smoke x={17.5} y={-40} o={0.25 + util * 0.5} />}
      {hot && <rect x={-30} y={-26} width={62} height={42} rx={8} fill={C.bad} className="wm-heat" style={{ '--h': 0.22 }} />}
      {n.capacity != null && (
        <g transform="translate(-34 -26)">
          <rect width={20} height={9} rx={2} fill={C.dark} stroke={C.edge} strokeWidth="0.6" />
          <rect x={2} y={2} width={16 * Math.min(1, util)} height={5} rx={1} fill={hot ? C.bad : util > 0.9 ? C.warn : C.flow} opacity={on ? 0.9 : 0.25} style={{ transition: 'width 0.5s' }} />
        </g>
      )}
    </g>
  );
}

function DecisionSkin({ on }) {
  return (
    <g>
      <polygon points="-38,12 0,0 38,12 0,24" fill={C.concrete} opacity="0.85" />
      <polygon points="-38,12 0,24 0,27 -38,15" fill={C.side} />
      <polygon points="38,12 0,24 0,27 38,15" fill={C.dark} />
      <Box x={-30} y={-4} w={16} h={14} d={7} />
      <rect x={-1.6} y={-40} width={3.2} height={52} fill={C.steel} />
      <g className={on ? 'fl-sema-a' : undefined} style={{ transformOrigin: '0px -34px' }}>
        <rect x={0} y={-36} width={20} height={4} rx={1} fill={C.cream} />
        <rect x={14} y={-36} width={6} height={4} fill="#c9573f" />
        <circle cx={22} cy={-34} r={2.2} fill={on ? C.flow : C.dark} />
      </g>
      <g className={on ? 'fl-sema-b' : undefined} style={{ transformOrigin: '0px -24px' }}>
        <rect x={-20} y={-26} width={20} height={4} rx={1} fill={C.cream} />
        <rect x={-20} y={-26} width={6} height={4} fill="#c9573f" />
        <circle cx={-22} cy={-24} r={2.2} fill={on ? C.flow : C.dark} />
      </g>
      <path d="M12,6 l10,0 l-3,-3 M22,6 l-3,3" stroke={C.cream} strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
    </g>
  );
}

function OutputSkin({ lit, met, on }) {
  return (
    <g>
      <rect x={-38} y={12} width={76} height={8} rx={2} fill={C.concrete} opacity="0.6" />
      {on && lit > 0 && <ellipse cx={0} cy={4} rx={44} ry={22} fill={C.lamp} opacity={0.06 + lit * 0.1} />}
      <Box x={-36} y={-12} w={22} h={26} d={8} />
      <Box x={-12} y={-30} w={22} h={44} d={9} />
      <Box x={13} y={-8} w={22} h={22} d={8} />
      <Windows x={-34} y={-9} w={18} h={20} rows={3} cols={3} lit={lit} />
      <Windows x={-10} y={-26} w={18} h={36} rows={5} cols={3} lit={lit} />
      <Windows x={15} y={-5} w={18} h={16} rows={2} cols={3} lit={lit} />
      {met && (
        <g transform="translate(3 -38)">
          <line x1="0" y1="0" x2="0" y2="-16" stroke={C.steel} strokeWidth="1.2" />
          <path d="M0,-16 L12,-12.5 L0,-9 Z" fill={C.gold} className="wm-flag" />
        </g>
      )}
    </g>
  );
}

function BlockerSkin({ hit }) {
  const stripes = Array.from({ length: 8 }, (_, i) => <rect key={i} x={-30 + i * 7.5} y={-12} width={7.5} height={7} fill={i % 2 ? C.cream : '#c9573f'} />);
  return (
    <g>
      <rect x={-36} y={12} width={72} height={8} rx={2} fill={C.concrete} opacity="0.55" />
      <rect x={-33} y={-18} width={6} height={32} fill={C.metal} />
      <rect x={27} y={-18} width={6} height={32} fill={C.metal} />
      <g>{stripes}</g>
      <rect x={-30} y={-12} width={60} height={7} fill="none" stroke="rgba(0,0,0,0.35)" />
      <circle cx={-30} cy={-24} r={9} fill={C.bad} opacity={hit ? 0.25 : 0.1} />
      <circle cx={-30} cy={-24} r={3.4} fill={C.bad} className="wm-blink" />
      <path d="M-20,16 l4,-12 l4,12 Z M14,16 l4,-12 l4,12 Z" fill="#d9783f" />
      <path d="M-18.6,10 h5.2 M15.4,10 h5.2" stroke={C.cream} strokeWidth="1.6" />
      {hit && (
        <g>
          <path d="M-7,-24 L-1,-20 L-4,-16 L7,-24 L1,-22 L4,-27 Z" fill={C.lamp} className="wm-sparkle" />
          <path d="M10,-6 l4,-5 l-4,0 l4,-5" stroke={C.lamp} strokeWidth="1.4" fill="none" className="wm-sparkle" style={{ animationDelay: '0.35s' }} />
        </g>
      )}
    </g>
  );
}

/* ── issue bubbles (SimCity grammar, like Pabrik Hidup) ──────────────── */

const TONE = { bad: C.bad, warn: C.warn, info: C.info, gold: C.gold };
export const ISSUE = {
  blocked: { I: XOctagon, tone: 'bad', k: 'tertahan' },
  deadend: { I: Unplug, tone: 'bad', k: 'buntu' },
  starved: { I: ZapOff, tone: 'bad', k: 'kosong' },
  loop: { I: Repeat, tone: 'warn', k: 'berputar' },
  bottleneck: { I: Snail, tone: 'warn', k: 'macet' },
  waiting: { I: Hourglass, tone: 'info', k: 'menunggu' },
  short: { I: ZapOff, tone: 'warn', k: 'kurang' },
  orphan: { I: Unplug, tone: 'info', k: 'terlepas' },
  met: { I: Star, tone: 'gold', k: 'terpenuhi' },
};
const RANK = ['blocked', 'deadend', 'starved', 'loop', 'bottleneck', 'waiting', 'short', 'orphan', 'met'];
export const sortIssues = (list) => [...list].sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b));

export function Bubbles({ keys, y }) {
  if (!keys.length) return null;
  const w = 26;
  return (
    <g transform={`translate(${-((keys.length - 1) * (w + 4)) / 2} ${y})`} pointerEvents="none">
      {keys.map((k, i) => {
        const b = ISSUE[k];
        return (
          <g key={k} transform={`translate(${i * (w + 4)} 0)`}>
            <g className="wm-pop" style={{ animationDelay: `${i * 0.08}s` }}>
              <g className="wm-bob" style={{ animationDelay: `${i * 0.3}s` }}>
                <title>{b.k}</title>
                <path d={`M${-w / 2},-24 h${w} a4,4 0 0 1 4,4 v14 a4,4 0 0 1 -4,4 h${-w / 2 + 5} l-5,6 l-5,-6 h${-w / 2 + 5} a4,4 0 0 1 -4,-4 v-14 a4,4 0 0 1 4,-4 z`} fill={C.cream} stroke={TONE[b.tone]} strokeWidth="1.6" />
                <b.I x={-7} y={-20} width={14} height={14} color={TONE[b.tone]} strokeWidth={2.4} />
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/* ── one station ─────────────────────────────────────────────────────── */

export const Station = memo(function Station({ n, s, issues, powered, typeLabel, unit, sel, hover, drop, dropBad, culprit, dim, lifted, orient, ghostStat, fmt }) {
  const on = powered && (s.thru > 1e-9 || s.got > 1e-9 || (n.type === 'blocker' && s.lost > 0));
  const util = n.capacity != null && Number.isFinite(Number(n.capacity)) ? s.avail / Math.max(1e-9, Number(n.capacity)) : s.thru > 0 ? 0.6 : 0;
  const hot = powered && issues.includes('bottleneck');
  const lit = n.type === 'output' ? (n.need != null ? s.got / Math.max(1e-9, Number(n.need)) : s.got > 0 ? 1 : 0) : 0;
  const met = powered && issues.includes('met');
  const G = glyph(n.glyph);
  const [x0, y0, x1, y1] = FOOT;
  const orphan = issues.includes('orphan');
  const shown = sortIssues(issues.filter((k) => powered || k === 'orphan')).slice(0, 2);
  // plate text
  let stat;
  let tone = null;
  if (!powered) {
    stat =
      n.type === 'source'
        ? `${fmt(Number(n.rate ?? 10))} ${unit}`
        : n.type === 'output'
          ? n.need != null
            ? `butuh ${fmt(Number(n.need))}`
            : typeLabel
          : n.capacity != null
            ? `kapasitas ${fmt(Number(n.capacity))}`
            : typeLabel;
  } else if (n.type === 'output') {
    stat = n.need != null ? `${fmt(s.got)} / ${fmt(Number(n.need))} ${unit}` : `${fmt(s.got)} ${unit}`;
    tone = met ? 'good' : s.got > 0 ? 'warn' : 'bad';
  } else if (n.type === 'blocker') {
    stat = s.lost > 0 ? `${fmt(s.lost)} ${unit} tertahan` : typeLabel;
    tone = s.lost > 0 ? 'bad' : null;
  } else if (issues.includes('waiting')) {
    stat = `menunggu · ${fmt(s.queue)} tertahan`;
    tone = 'info';
  } else if (n.type === 'source') {
    stat = `${fmt(s.thru)} ${unit}`;
  } else {
    stat = n.capacity != null ? `${fmt(s.thru)} / ${fmt(Number(n.capacity))}${s.queue > 0 ? ` · +${fmt(s.queue)} antre` : ''}` : `${fmt(s.thru)} ${unit}`;
    tone = s.queue > 0 ? 'warn' : s.stuck > 0 ? 'bad' : null;
  }
  const statColor = tone === 'bad' ? C.bad : tone === 'warn' ? C.warn : tone === 'good' ? C.good : tone === 'info' ? C.info : 'rgba(237,232,221,0.62)';
  const plateY = orient === 'v' ? 38 : 42;
  const nameW = Math.min(150, n.label.length * 7.1 + (n.locked ? 14 : 0));
  return (
    <g opacity={dim ? 0.38 : 1} style={{ transition: 'opacity 0.25s' }}>
      <ellipse cx={0} cy={22} rx={46} ry={9} fill="rgba(0,0,0,0.28)" />
      {(sel || hover || drop || culprit) && (
        <rect
          x={x0 - 8}
          y={y0 - 8}
          width={x1 - x0 + 16}
          height={y1 - y0 + 16}
          rx={16}
          fill={sel ? 'rgba(255,255,255,0.05)' : drop ? 'rgba(240,195,90,0.08)' : 'none'}
          stroke={dropBad ? C.bad : drop ? C.gold : culprit ? C.warn : sel ? '#ffffff' : 'rgba(237,232,221,0.4)'}
          strokeWidth={sel || drop ? 1.8 : 1.2}
          strokeDasharray={sel || drop ? undefined : '5 5'}
        />
      )}
      {orphan && !sel && <rect x={x0 - 4} y={y0 - 4} width={x1 - x0 + 8} height={y1 - y0 + 8} rx={14} fill="none" stroke={C.info} strokeOpacity="0.55" strokeDasharray="3 5" />}
      <g transform={lifted ? 'translate(0 -10)' : undefined} style={{ transition: 'transform 0.18s' }}>
        {n.type === 'source' && <SourceSkin on={on} util={Math.min(1, s.thru / Math.max(1, Number(n.rate ?? 10)))} />}
        {n.type === 'process' && <ProcessSkin on={on} util={Math.min(1.2, util)} hot={hot} n={n} />}
        {n.type === 'decision' && <DecisionSkin on={on} />}
        {n.type === 'output' && <OutputSkin lit={powered ? lit : 0.06} met={met} on={on} />}
        {n.type === 'blocker' && <BlockerSkin hit={powered && s.lost > 0} />}
        {/* enamel glyph sign: what this is in the domain */}
        <g transform={`translate(${x0 + 6} ${y0 + 6})`}>
          <circle r={10} fill={C.cream} stroke="rgba(10,10,9,0.7)" strokeWidth="1.4" />
          <G x={-6} y={-6} width={12} height={12} color={C.ink} strokeWidth={2.2} />
        </g>
        {n.origin === 'user' && (
          <g transform={`translate(${x1 - 4} ${y0 + 6})`}>
            <rect x={-13} y={-7} width={26} height={13} rx={6.5} fill={C.gold} />
            <text y={3} textAnchor="middle" fontSize="11" fontWeight="700" fill={C.ink} className="mod-mono">
              BARU
            </text>
          </g>
        )}
      </g>
      <Bubbles keys={shown} y={y0 - 6} />
      <g pointerEvents="none">
        {n.locked && <Lock x={-nameW / 2 - 2} y={plateY - 10} width={10} height={10} color="rgba(237,232,221,0.55)" strokeWidth={2.4} />}
        <text x={n.locked ? 6 : 0} y={plateY} textAnchor="middle" fontSize="13.5" fontWeight="600" fill="#ede8dd" fillOpacity="0.94" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3.5, fontFamily: 'var(--xp-sans)' }}>
          {n.label}
        </text>
        <text y={plateY + 15} textAnchor="middle" fontSize="12.5" className="mod-mono" fill={statColor} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
          {stat}
          {ghostStat && <tspan fill={C.info}> → {ghostStat}</tspan>}
        </text>
      </g>
    </g>
  );
});

/* ── crates piling up in front of a jammed station ───────────────────── */

export function QueuePile({ at, orient, amount, cap }) {
  const k = Math.max(1, Math.min(9, Math.ceil((amount / Math.max(1, cap)) * 6)));
  const boxes = [];
  for (let i = 0; i < k; i++) {
    const col = Math.floor(i / 3);
    const row = i % 3;
    const dx = orient === 'h' ? -10 - col * 9 : (row - 1) * 9;
    const dy = orient === 'h' ? -row * 8 + 6 : -10 - col * 8;
    boxes.push(<rect key={i} x={at.x + dx - 3.5} y={at.y + dy - 3.5} width={7.5} height={7} rx={1} fill={C.warn} stroke="rgba(0,0,0,0.4)" strokeWidth="0.6" className="wm-pop" style={{ animationDelay: `${i * 0.05}s` }} />);
  }
  return <g pointerEvents="none">{boxes}</g>;
}

/* ── one link ─────────────────────────────────────────────────────────── */

export const Link = memo(function Link({ r, e, flow, max, flowing, fill, intoBlock, gating, sel, hover, drop, cut, culprit, dim, reduced, label }) {
  const kind = e.type;
  const share = max > 0 ? Math.min(1, flow / max) : 0;
  const sp = Math.round(46 - share * 30); // denser beads = more flow
  const per = sp + 0.1;
  const speed = 46; // units per second
  const beadColor = intoBlock ? C.bad : C.flow;
  const supports = useMemo(() => {
    if (kind !== 'sequence') return [];
    const out = [];
    for (let d = 26; d < r.len - 20; d += 52) {
      const a = pointAt(r, d);
      const b = pointAt(r, d + 2);
      out.push({ ...a, vert: Math.abs(b.x - a.x) < Math.abs(b.y - a.y) });
    }
    return out;
  }, [r, kind]);
  const glowW = kind === 'dependency' ? 9 : 22;
  const hi = sel || hover || drop || cut || culprit;
  const hiColor = cut ? C.bad : drop ? C.gold : culprit ? C.warn : '#ffffff';
  return (
    <g opacity={dim ? 0.3 : 1} style={{ transition: 'opacity 0.25s' }}>
      {hi && <path d={r.d} stroke={hiColor} strokeOpacity={sel || drop || cut ? 0.4 : 0.24} strokeWidth={glowW} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
      {kind === 'dependency' ? (
        <g>
          <path d={r.d} stroke={gating ? C.bad : C.info} strokeOpacity={gating ? 0.8 : 0.55} strokeWidth="1.8" fill="none" strokeDasharray="2 5" strokeLinecap="round" />
          {flowing && !reduced && (
            <path d={r.d} stroke={C.info} strokeWidth="3" fill="none" strokeDasharray="0.1 22" strokeLinecap="round">
              <animate attributeName="stroke-dashoffset" from="0" to="-22.1" dur="0.9s" repeatCount="indefinite" />
            </path>
          )}
          <rect x={r.pts[r.pts.length - 1].x - 3} y={r.pts[r.pts.length - 1].y - 3} width="6" height="6" rx="1.5" fill={gating ? C.bad : C.info} />
        </g>
      ) : kind === 'route' ? (
        <g>
          <path d={r.d} stroke="rgba(0,0,0,0.3)" strokeWidth="15" fill="none" strokeLinejoin="round" strokeLinecap="round" transform="translate(0 3)" />
          <path d={r.d} stroke="#3a342e" strokeWidth="13" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={r.d} stroke="#1c1a17" strokeWidth="10" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={r.d} stroke="rgba(237,232,221,0.28)" strokeWidth="1" fill="none" strokeDasharray="6 8" strokeLinejoin="round" />
        </g>
      ) : kind === 'cause' ? (
        <g>
          <path d={r.d} stroke="rgba(0,0,0,0.3)" strokeWidth="6" fill="none" strokeLinejoin="round" transform="translate(0 3)" />
          <path d={r.d} stroke="#8a7a5a" strokeWidth="4.5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={r.d} stroke="#c9b37a" strokeWidth="1.2" fill="none" strokeDasharray="3 3" strokeLinejoin="round" />
        </g>
      ) : (
        <g>
          <path d={r.d} stroke="rgba(0,0,0,0.3)" strokeWidth="12" fill="none" strokeLinejoin="round" strokeLinecap="round" transform="translate(0 4)" />
          {supports.map((q, i) => (
            <rect key={i} x={q.x - (q.vert ? 8 : 2.5)} y={q.y - (q.vert ? 2.5 : 8)} width={q.vert ? 16 : 5} height={q.vert ? 5 : 16} rx="1.5" fill="#857c6c" />
          ))}
          <path d={r.d} stroke="#6e675c" strokeWidth="11" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={r.d} stroke="#0f1110" strokeWidth="7" fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={r.d} stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" fill="none" strokeLinejoin="round" transform="translate(0 -3.5)" />
        </g>
      )}
      {/* the moment the front passes: the pipe fills */}
      {kind !== 'dependency' && fill > 0 && fill < 1 && <path d={r.d} stroke={beadColor} strokeOpacity="0.85" strokeWidth={kind === 'route' ? 4 : 3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${r.len * fill} ${r.len + 10}`} />}
      {kind !== 'dependency' && flowing && flow > 1e-9 && (
        <>
          {kind !== 'route' && <path d={r.d} stroke={beadColor} strokeOpacity={0.14 + share * 0.2} strokeWidth={kind === 'cause' ? 2.5 : 5} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
          <path d={r.d} stroke={kind === 'cause' ? C.lamp : beadColor} strokeWidth={kind === 'route' ? 4.2 : kind === 'cause' ? 3.2 : 5} fill="none" strokeDasharray={kind === 'route' ? `5 ${sp}` : `0.1 ${sp}`} strokeLinecap="round" strokeLinejoin="round">
            {!reduced && <animate attributeName="stroke-dashoffset" from="0" to={`${-(kind === 'route' ? sp + 5 : per)}`} dur={`${((kind === 'route' ? sp + 5 : per) / speed).toFixed(2)}s`} repeatCount="indefinite" />}
          </path>
        </>
      )}
      {intoBlock && flowing && (
        <g transform={`translate(${r.pts[r.pts.length - 1].x} ${r.pts[r.pts.length - 1].y})`} pointerEvents="none">
          <path d="M-7,-3 L-1,1 L-4,5 L7,-3 L1,-1 L4,-6 Z" fill={C.lamp} className="wm-sparkle" />
        </g>
      )}
      {label && (
        <g transform={`translate(${label.x} ${label.y})`} pointerEvents="none">
          <rect x={-label.w / 2} y={-9} width={label.w} height={18} rx={9} fill="rgba(14,14,13,0.92)" stroke={label.tone === 'bad' ? C.bad : 'rgba(237,232,221,0.3)'} />
          <text y={3.5} textAnchor="middle" fontSize="12" className="mod-mono" fill={label.tone === 'bad' ? C.bad : '#ede8dd'}>
            {label.text}
          </text>
        </g>
      )}
    </g>
  );
});

/** Mini icon for a node type (legend, type dial). */
export function TypeIcon({ type, size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="-44 -48 88 78" aria-hidden>
      {type === 'source' && <SourceSkin on util={1} />}
      {type === 'process' && <ProcessSkin on={false} util={0} n={{}} />}
      {type === 'decision' && <DecisionSkin />}
      {type === 'output' && <OutputSkin lit={0.7} on />}
      {type === 'blocker' && <BlockerSkin />}
    </svg>
  );
}
