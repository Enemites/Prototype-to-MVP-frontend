// PLATFORM · Plant symbology. Shape = role, outline = origin, colour only
// for flow types and for trouble (ISA-101: grey when healthy).

import { memo } from 'react';
import { glyph } from '../kit/glyphs';
import { NODE_R } from './layout';
import { storageOf } from './engine';

export const FLOW_SLOTS = ['#5eead4', '#7dd3fc', '#c4b5fd', '#f9a8d4', '#bef264', '#fdba74'];
export const FLOW_GLYPH = ['circle', 'triangle', 'square', 'diamond', 'circle', 'square'];
const GOLD = '#f0c35a';

export function flowColor(pack, flowId) {
  const f = pack.flows?.find((x) => x.id === flowId);
  return FLOW_SLOTS[f?.slot ?? 0];
}

const hex = (r) => {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
};

function outlineFor(n) {
  if (n.origin === 'natural') return { w: 1, double: true };
  if (n.origin === 'infrastructure') return { w: 2.6, plate: true };
  return { w: 1.8, rivet: true };
}

/** Body path by role (centred at 0,0). */
function bodyPath(role) {
  const r = NODE_R;
  if (role === 'source') return `M${r},${-r * 0.8} V${r * 0.8} H${-r * 0.2} A${r * 0.8},${r * 0.8} 0 0 1 ${-r * 0.2},${-r * 0.8} Z`;
  if (role === 'buffer') return `M${-r * 0.72},${-r} H${r * 0.72} Q${r * 0.82},${-r} ${r * 0.82},${-r * 0.88} V${r * 0.88} Q${r * 0.82},${r} ${r * 0.72},${r} H${-r * 0.72} Q${-r * 0.82},${r} ${-r * 0.82},${r * 0.88} V${-r * 0.88} Q${-r * 0.82},${-r} ${-r * 0.72},${-r} Z`;
  if (role === 'relay') return `M${r * 0.6},0 A${r * 0.6},${r * 0.6} 0 1 1 ${-r * 0.6},0 A${r * 0.6},${r * 0.6} 0 1 1 ${r * 0.6},0 Z`;
  if (role === 'transformer') return hex(r);
  // sink: receiver, flat on the right
  return `M${-r},${-r * 0.8} H${r * 0.2} A${r * 0.8},${r * 0.8} 0 0 1 ${r * 0.2},${r * 0.8} H${-r} Z`;
}

export const NodeShape = memo(function NodeShape({ pack, n, at, flow, selected, hovered, drop, dim, onDown, onEnter, onLeave, onPortDown, portGlow, t }) {
  const Icon = glyph(n.glyph);
  const o = outlineFor(n);
  const hot = n.state === 'overheated';
  const stressed = !hot && n.heat > 60;
  const off = n.state === 'offline' || n.state === 'depleted';
  const pending = n.state === 'pending';
  const calib = n.state === 'calibrating';
  const stroke = hot ? 'var(--bad)' : stressed ? 'var(--warn)' : selected ? 'var(--sel)' : off ? '#4f5967' : '#8a94a1';
  const fill = off ? '#12161b' : '#161b21';
  const r = NODE_R;
  const level = n.role === 'buffer' ? Math.min(1, n.stock.vol / storageOf(n)) : n.role === 'source' && n.reserve != null ? Math.min(1, n.reserve / (n.reserve0 ?? Math.max(n.reserve, 1))) : null;
  const fcol = flow ?? '#8a94a1';
  return (
    <g transform={`translate(${at.x},${at.y})`} opacity={dim ? 0.35 : pending ? 0.6 : 1} style={{ transition: 'transform 0.4s cubic-bezier(.2,.8,.2,1), opacity 0.25s' }}>
      {o.plate && <rect x={-r * 0.9} y={r * 0.92} width={r * 1.8} height="4" rx="1" fill="#2b323b" />}
      {hot && <circle r={r + 12} fill="var(--bad)" opacity="0.12" className="pl-shimmer" />}
      {drop && <circle r={r + 10} fill="none" stroke={GOLD} strokeWidth="2" strokeDasharray="4 3" />}
      {/* body */}
      <path d={bodyPath(n.role)} fill={fill} stroke={stroke} strokeWidth={o.w} strokeDasharray={pending ? '4 3' : undefined} />
      {o.double && <path d={bodyPath(n.role)} fill="none" stroke={stroke} strokeWidth="0.8" transform="scale(0.86)" opacity="0.7" />}
      {o.rivet && <circle cx={r * 0.55} cy={-r * 0.55} r="2" fill={stroke} />}
      {/* fill levels: tank stock, reservoir, transformer mesh */}
      {level != null && (
        <g clipPath={`url(#pl-clip-${n.role})`}>
          <rect x={-r} y={r - 2 * r * level} width={2 * r} height={2 * r * level} fill={fcol} opacity="0.22" style={{ transition: 'y 0.6s, height 0.6s' }} />
          <path d={`M${-r},${r - 2 * r * level} q${r / 2},-3 ${r},0 t${r},0`} stroke={fcol} strokeOpacity="0.6" fill="none" style={{ transition: 'd 0.6s' }} />
        </g>
      )}
      {n.role === 'transformer' && (
        <g opacity="0.5">
          {[-12, -4, 4, 12].map((k) => (
            <line key={k} x1={k} y1={-r * 0.62} x2={k} y2={r * 0.62} stroke="#3a434e" strokeWidth="1" />
          ))}
          {n.converts && (
            <>
              <path d={`M0,${-r} V${r}`} stroke="#3a434e" />
              <circle cx={-r * 0.45} cy={r * 0.62} r="3" fill={FLOW_SLOTS[pack.flows?.find((f) => f.id === n.converts.from)?.slot ?? 0]} />
              <circle cx={r * 0.45} cy={r * 0.62} r="3" fill={FLOW_SLOTS[pack.flows?.find((f) => f.id === n.converts.to)?.slot ?? 1]} />
            </>
          )}
        </g>
      )}
      <Icon x={-11} y={-11} width={22} height={22} color={off ? '#5c6672' : hot ? 'var(--bad)' : '#d3d8de'} strokeWidth={1.9} />
      {/* source impeller: turns with output */}
      {n.role === 'source' && !off && !pending && <circle r={r * 0.95} fill="none" stroke={fcol} strokeOpacity="0.35" strokeDasharray="2 9" className="th-spin" style={{ animationDuration: `${Math.max(0.8, 4 - (n.made ?? 0) / 8)}s` }} />}
      {/* calibration ring */}
      {calib && (
        <g>
          <circle r={r + 7} fill="none" stroke="#3a434e" strokeWidth="3" />
          <circle r={r + 7} fill="none" stroke="var(--ghost)" strokeWidth="3" strokeDasharray={`${(1 - n.calib / (n.calibTotal || 1)) * 2 * Math.PI * (r + 7)} 999`} transform="rotate(-90)" />
          <text y={-r - 14} textAnchor="middle" className="mod-mono" fontSize="9.5" fill="var(--ghost)">
            KALIBRASI {n.calib}
          </text>
        </g>
      )}
      {/* overclock pips */}
      {n.oc > 0 && (
        <g transform={`translate(${-r * 0.6},${-r - 10})`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={i * 9} y="0" width="7" height="4" rx="1" fill={i < n.oc ? (hot ? 'var(--bad)' : 'var(--warn)') : '#2b323b'} />
          ))}
        </g>
      )}
      {(hot || stressed) && <rect x={-r} y={r + 10} width={2 * r} height="3" rx="1.5" fill="#2b323b" />}
      {(hot || stressed) && <rect x={-r} y={r + 10} width={2 * r * Math.min(1, n.heat / 100)} height="3" rx="1.5" fill={hot ? 'var(--bad)' : 'var(--warn)'} />}
      {pending && (
        <g transform={`translate(${r * 0.8},${-r * 0.8})`}>
          <circle r="11" fill="var(--th-bg)" stroke="var(--ghost)" strokeDasharray="2 2" />
          <text textAnchor="middle" y="3.5" className="mod-mono" fontSize="9.5" fill="var(--ghost)">
            {Math.max(0, (n.until ?? t) - t)}
          </text>
        </g>
      )}
      {n.state === 'offline' && (
        <text y={-r - 12} textAnchor="middle" className="mod-mono" fontSize="9.5" fill="var(--bad)">
          MATI {Math.max(0, (n.offlineUntil ?? t) - t)}
        </text>
      )}
      {n.shocked > 0 && <circle r={r + 16} fill="none" stroke="var(--bad)" strokeWidth="2" className="th-ping" />}
      {/* name */}
      <text y={r + (hot || stressed ? 28 : 20)} textAnchor="middle" fontSize="12" fill={off ? '#5c6672' : '#c9d0d8'} style={{ fontFamily: 'var(--xp-sans)' }} stroke="var(--th-bg)" strokeWidth="3" paintOrder="stroke">
        {n.name}
      </text>
      {n.vital && (
        <text y={r + (hot || stressed ? 40 : 32)} textAnchor="middle" className="mod-mono" fontSize="8.5" fill="var(--bad)" letterSpacing="1.5">
          VITAL
        </text>
      )}
      {/* hit + ports */}
      <path d={bodyPath(n.role)} fill="transparent" transform="scale(1.25)" className="pl-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
      {n.role !== 'sink' && !pending && (
        <g transform={`translate(${r + 6},0)`}>
          <circle r={hovered || selected ? 7 : 5} fill="var(--th-bg)" stroke={fcol} strokeWidth="1.8" style={{ transition: 'r 0.15s' }} />
          <circle r="2" fill={fcol} />
          <circle r="14" fill="transparent" className="pl-port" onPointerDown={onPortDown}>
            <title>Tarik untuk menyambung</title>
          </circle>
        </g>
      )}
      {n.role !== 'source' && (
        <g transform={`translate(${-r - 6},0)`}>
          <circle r={portGlow ? 8 : 4.5} fill={portGlow === 'ok' ? GOLD : portGlow === 'bad' ? 'var(--bad)' : 'var(--th-bg)'} stroke={portGlow ? 'none' : '#6b7485'} strokeWidth="1.4" style={{ transition: 'r 0.15s' }} />
        </g>
      )}
    </g>
  );
});

export function ClipDefs() {
  const r = NODE_R;
  return (
    <defs>
      {['source', 'buffer', 'relay', 'transformer', 'sink'].map((role) => (
        <clipPath key={role} id={`pl-clip-${role}`}>
          <path d={bodyPath(role)} />
        </clipPath>
      ))}
      <pattern id="pl-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M24,0 H0 V24" fill="none" stroke="#ffffff" strokeOpacity="0.03" />
      </pattern>
      <pattern id="pl-grid-major" width="120" height="120" patternUnits="userSpaceOnUse">
        <path d="M120,0 H0 V120" fill="none" stroke="#ffffff" strokeOpacity="0.05" />
      </pattern>
      <filter id="pl-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <marker id="pl-chev" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
        <path d="M2,1 L7,5 L2,9" fill="none" stroke="#6b7485" strokeWidth="1.6" />
      </marker>
      <clipPath id="pl-r">
        <circle r={r} />
      </clipPath>
    </defs>
  );
}

/** Casing (capacity) + fluid core (utilisation) + state. Particles are on canvas. */
export const PipeShape = memo(function PipeShape({ r, p, color, selected, hovered, drop, cut, dim, onDown, onEnter, onLeave }) {
  const cap = p.capacity ?? 20;
  const casing = cap >= 26 ? 15 : cap >= 16 ? 12 : 9;
  const core = Math.max(1.5, (casing - 4) * Math.min(1, p.util ?? 0));
  const hot = p.state === 'overheated';
  const building = p.state === 'building';
  const pressure = p.pressure > 0.6; // only a real jam earns colour
  return (
    <g opacity={dim ? 0.3 : 1} style={{ transition: 'opacity 0.25s' }}>
      {(selected || hovered || drop) && <path d={r.d} stroke={drop ? GOLD : 'var(--sel)'} strokeOpacity="0.35" strokeWidth={casing + 8} fill="none" strokeLinejoin="round" />}
      <path d={r.d} stroke={hot ? '#5a2320' : '#2a3038'} strokeWidth={casing} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={building ? '6 5' : undefined} />
      <path d={r.d} stroke="#0f1318" strokeWidth={casing - 3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {!building && <path d={r.d} stroke={color} strokeOpacity={0.18 + (p.pur ?? 0.8) * 0.3} strokeWidth={core} fill="none" strokeLinejoin="round" strokeLinecap="round" style={{ transition: 'stroke-width 0.6s' }} />}
      {pressure && <path d={r.d} stroke="var(--warn)" strokeOpacity={Math.min(0.7, p.pressure - 0.3)} strokeWidth={casing + 2} fill="none" strokeDasharray="2 10" strokeLinejoin="round" className="th-flow" style={{ animationDirection: 'reverse' }} />}
      {hot && <path d={r.d} stroke="var(--bad)" strokeWidth={casing + 2} strokeOpacity="0.35" fill="none" className="pl-shimmer" strokeLinejoin="round" />}
      {cut && <path d={r.d} stroke="var(--bad)" strokeWidth={casing} strokeOpacity="0.6" fill="none" strokeDasharray="3 4" strokeLinejoin="round" />}
      <path d={r.d} stroke="transparent" strokeWidth={Math.max(18, casing + 8)} fill="none" className="pl-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** The speed × purity window: AI need = box, reality = dot with a tail. */
export function SinkWindow({ n, at, future, ghost, vocab }) {
  const S = 74;
  const vx = (v) => Math.max(0, Math.min(1, (v - 0.3) / 1.4)) * S;
  const py = (p) => S - Math.max(0, Math.min(1, (p - 0.4) / 0.6)) * S;
  const need = n.need ?? { speed: 1, purity: 0.7 };
  const box = { x: vx(need.speed ?? 0.3), y: py(1), w: S - vx(need.speed ?? 0.3), h: py(need.purity ?? 0.4) - py(1) };
  const fb = future && { x: vx(future.speed ?? need.speed), y: py(1), w: S - vx(future.speed ?? need.speed), h: py(future.purity ?? need.purity) - py(1) };
  const dot = { x: vx(n.got.vel), y: py(n.got.pur || 0.4) };
  const lock = n.inBox;
  const starving = (n.starve ?? 0) > 2;
  const volF = Math.min(1, n.got.vol / (need.rate || 1));
  return (
    <g transform={`translate(${at.x + NODE_R + 62},${at.y - S / 2})`} pointerEvents="none">
      <rect x="-4" y="-16" width={S + 52} height={S + 32} rx="6" fill="#0d1116" stroke={starving ? 'var(--bad)' : lock ? '#f0c35a' : '#232a33'} className={starving ? 'pl-starve' : undefined} />
      <text x="0" y="-5" className="mod-mono" fontSize="8.5" fill="#738091" letterSpacing="1">
        {(vocab?.velocity ?? 'KECEPATAN').toUpperCase().slice(0, 9)} × {(vocab?.purity ?? 'MURNI').toUpperCase().slice(0, 8)}
      </text>
      <rect x="0" y="0" width={S} height={S} fill="#11161c" />
      <path d={`M${S / 2},0 V${S} M0,${S / 2} H${S}`} stroke="#1c232b" />
      {/* need box */}
      <rect x={box.x} y={box.y} width={Math.max(2, box.w)} height={Math.max(2, box.h)} fill={lock ? '#f0c35a' : '#e8ecf0'} fillOpacity={lock ? 0.18 : 0.07} stroke={lock ? '#f0c35a' : '#9aa3ad'} strokeWidth="1.2" style={{ transition: 'all 0.8s cubic-bezier(.2,.8,.2,1)' }} />
      {fb && <rect x={fb.x} y={fb.y} width={Math.max(2, fb.w)} height={Math.max(2, fb.h)} fill="none" stroke="var(--warn)" strokeDasharray="3 2" strokeWidth="1.2" />}
      {/* tail */}
      {n.trail?.filter((q) => q.v > 0.05).length > 1 && (
        <path d={n.trail.filter((q) => q.v > 0.05).map((q, i) => `${i ? 'L' : 'M'}${vx(q.v).toFixed(1)},${py(q.p || 0.4).toFixed(1)}`).join(' ')} stroke="#e8ecf0" strokeOpacity="0.3" fill="none" />
      )}
      {ghost && <circle cx={vx(ghost.v)} cy={py(ghost.p)} r="5" fill="none" stroke="var(--ghost)" strokeWidth="2" strokeDasharray="2 2" />}
      <circle cx={dot.x} cy={dot.y} r={lock ? 5.5 : 4.5} fill={lock ? '#f0c35a' : starving ? 'var(--bad)' : '#e8ecf0'} style={{ transition: 'cx 0.6s, cy 0.6s' }} />
      {lock && <circle cx={dot.x} cy={dot.y} r="10" fill="none" stroke="#f0c35a" strokeOpacity="0.6" className="th-pulse" />}
      {/* volume (how much of the need arrives) */}
      <rect x={S + 8} y="0" width="6" height={S} rx="2" fill="#1c232b" />
      <rect x={S + 8} y={S - S * volF} width="6" height={S * volF} rx="2" fill={volF > 0.85 ? '#d3d8de' : volF > 0.4 ? 'var(--warn)' : 'var(--bad)'} style={{ transition: 'all 0.6s' }} />
      <text x={S + 20} y="8" className="mod-mono" fontSize="9" fill="#9aa3ad">
        {Math.round((n.sat ?? 0) * 100)}%
      </text>
      <text x={S + 20} y="20" className="mod-mono" fontSize="7.5" fill="#5c6672">
        puas
      </text>
      {lock && (n.streak ?? 0) > 3 && (
        <text x={S + 20} y={S} className="mod-mono" fontSize="8.5" fill="#f0c35a">
          ×{n.streak}
        </text>
      )}
    </g>
  );
}
