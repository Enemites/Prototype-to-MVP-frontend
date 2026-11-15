// PLATFORM · Theatre symbology. Frame shape = side (engine-owned),
// glyph = type (content-supplied, from the approved set), colour = side.

import { memo } from 'react';
import { Flag as FlagI, Swords as SwordsI, AlertTriangle as AlertI } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { palette } from '../pipe/Skins';
import { geographyOf, findRoute } from './engine';
import { along } from './terrain';

export const SIDE_C = { player: 'var(--side-player)', enemy: 'var(--side-enemy)', npc: 'var(--side-npc)', unknown: 'var(--side-unknown)', free: 'var(--side-free)' };
export const LINK_C = { supply: 'var(--ln-supply)', influence: 'var(--ln-influence)', threat: 'var(--ln-threat)', alliance: 'var(--ln-alliance)', intel: 'var(--ln-intel)' };

/** Frame path centred on 0,0. */
export function framePath(side, r) {
  if (side === 'player') {
    const w = r * 1.25;
    const h = r * 0.95;
    return `M${-w + 3},${-h} H${w - 3} Q${w},${-h} ${w},${-h + 3} V${h - 3} Q${w},${h} ${w - 3},${h} H${-w + 3} Q${-w},${h} ${-w},${h - 3} V${-h + 3} Q${-w},${-h} ${-w + 3},${-h} Z`;
  }
  if (side === 'enemy') return `M0,${-r * 1.25} L${r * 1.25},0 L0,${r * 1.25} L${-r * 1.25},0 Z`;
  if (side === 'npc') return `M${-r},${-r} H${r} V${r} H${-r} Z`;
  // free / unknown → circle
  return `M${r},0 A${r},${r} 0 1 1 ${-r},0 A${r},${r} 0 1 1 ${r},0 Z`;
}

const LIT = '#ffd27d';

// ── Settlements in the diorama register (shared with Pabrik Hidup) ────────
// Same 3/4 "model railway" boxes, the same warm-dark palette and the same
// lit-window language as the plant: a place that is held and healthy glows,
// a place under pressure flickers. Holder = ring + pennant + stat line.

const ROOFS = ['#73685b', '#6b5a4c', '#5d544b', '#7a6656', '#5a5f66'];
const hashOf = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

function House({ x, y, w, d = 8, h, c, roof, flat, lit = 0, k = 0, flick }) {
  const dx = d * 0.5;
  const top = y - h;
  const rh = flat ? 0 : Math.min(6, w * 0.4);
  const rows = Math.max(1, Math.floor((h - 3) / 5));
  const cols = Math.max(1, Math.floor((w - 2) / 4));
  const n = rows * cols;
  return (
    <g>
      <path d={`M${x + w},${y} l${dx},${-dx} v${-h} l${-dx},${dx} Z`} fill={c.side} />
      <rect x={x} y={top} width={w} height={h} fill={c.wall} stroke={c.edge} strokeWidth="0.5" />
      {Array.from({ length: n }, (_, i) => {
        const on = ((i * 37 + k * 11) % 100) / 100 < lit;
        return <rect key={i} x={x + 1.6 + (i % cols) * ((w - 2.4) / cols)} y={top + 2 + Math.floor(i / cols) * 5} width={Math.max(1.1, (w - 2.4) / cols - 1.4)} height="2.3" fill={on ? LIT : c.dark} opacity={on ? 0.55 + c.night * 0.45 : 0.9} className={on && flick && i % 3 === 0 ? 'wm-flicker' : 'wm-house'} />;
      })}
      {flat ? (
        <path d={`M${x},${top} h${w} l${dx},${-dx} h${-w} Z`} fill={roof ?? c.roof} />
      ) : (
        <>
          <path d={`M${x - 0.8},${top} h${w + 1.6} l${dx / 2},${-dx / 2 - rh} h${-w - 1.6} Z`} fill={roof ?? c.roof} />
          <path d={`M${x + dx / 2 - 0.8},${top - dx / 2 - rh} h${w + 1.6} l${dx / 2 + 0.8},${-dx / 2 + rh} h${-w - 1.6} Z`} fill={c.side} opacity="0.9" />
          <path d={`M${x + w},${top} l${dx},${-dx} l${-dx / 2},${dx / 2 - rh} Z`} fill={c.side} />
        </>
      )}
    </g>
  );
}

function layoutOf(site, kind) {
  let a = hashOf(site.id);
  const r = () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
  const roof = () => ROOFS[Math.floor(r() * ROOFS.length)];
  const out = [];
  if (kind === 'village') for (const [x, y] of [[-15, 4], [-1, -5], [5, 9]]) out.push({ x: x + r() * 3, y: y + r() * 2, w: 9, h: 6, roof: '#6f5d43' });
  else if (kind === 'town') {
    for (const [x, y] of [[-20, 4], [-8, -7], [5, -3], [-12, 12], [6, 11]]) out.push({ x: x + r() * 3, y: y + r() * 2, w: 10 + r() * 3, h: 7 + r() * 3, roof: roof() });
    out.push({ x: 14, y: 2, w: 8, h: 15, roof: '#5d4a3a' });
  } else if (kind === 'city') {
    out.push({ x: -10, y: -6, w: 11, h: 32, flat: true, roof: '#4a4f57' });
    out.push({ x: 4, y: -10, w: 10, h: 24, flat: true, roof: '#565048' });
    for (const [x, y, h] of [[-28, 6, 13], [-17, 14, 10], [16, 4, 14], [8, 15, 9], [-2, 18, 8], [22, 14, 8], [-30, -6, 9]]) out.push({ x: x + r() * 2, y: y + r() * 2, w: 11 + r() * 3, h, roof: roof(), flat: h > 12 });
  } else if (kind === 'farm') {
    out.push({ x: -14, y: 6, w: 16, h: 9, roof: '#7a3f31' });
    out.push({ x: 6, y: 2, w: 6, h: 16, flat: true, roof: c0.concrete });
  }
  return out.sort((p, q) => p.y - q.y || p.x - q.x);
}
const c0 = { concrete: '#7b7468' };
const LAYOUT = new Map();
function layoutFor(site, kind) {
  const key = `${site.id}:${kind}`;
  if (!LAYOUT.has(key)) LAYOUT.set(key, layoutOf(site, kind));
  return LAYOUT.get(key);
}

export const skinOf = (site) => site.skin ?? (site.kind === 'hub' ? 'depot' : site.kind === 'slot' ? 'slot' : (site.size ?? 1) >= 3 ? 'city' : (site.size ?? 1) <= 1 ? 'village' : 'town');
export const padOf = (site) => (site.kind === 'slot' ? 15 : [16, 18, 24, 32][Math.min(3, site.size ?? 1)] + (['base', 'depot', 'port'].includes(skinOf(site)) ? 6 : 0));

/** Illustrated site skins (platform-owned). Content picks a skin by key. */
function Skin({ site, night, uid, lit, flick }) {
  const kind = skinOf(site);
  const P = padOf(site);
  const c = palette(night);
  const owned = site.owner && site.owner !== 'npc';
  const sideC = site.owner ? `var(--side-${site.owner})` : c.steel;
  const pad = (
    <>
      <ellipse cx={1.5} cy={2.5} rx={P + 2} ry={(P + 2) * 0.5} fill="#000" opacity="0.3" />
      <ellipse rx={P} ry={P * 0.5} fill="rgba(237,232,221,0.045)" stroke="rgba(237,232,221,0.12)" strokeWidth="0.8" />
    </>
  );
  const glow = lit > 0 && kind !== 'slot' && <ellipse rx={P * 1.9} ry={P * 1.15} fill={`url(#${uid}-glow)`} opacity={Math.min(0.85, lit * (0.15 + night * 0.7))} style={{ transition: 'opacity 0.8s' }} />;
  if (kind === 'slot')
    return (
      <g>
        <path d={`M0,${-P * 0.55} L${P},0 L0,${P * 0.55} L${-P},0 Z`} fill="rgba(237,232,221,0.04)" stroke="rgba(237,232,221,0.35)" strokeWidth="1" strokeDasharray="3 3" className="th-pulse" />
        {[[-P, 0], [P, 0], [0, -P * 0.55], [0, P * 0.55]].map(([x, y], i) => (
          <rect key={i} x={x - 0.8} y={y - 5} width="1.6" height="6" fill={c.steel} />
        ))}
        <path d="M-4,0 H4 M0,-4 V4" stroke="rgba(237,232,221,0.6)" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  if (['village', 'town', 'city', 'farm'].includes(kind)) {
    const L = layoutFor(site, kind);
    return (
      <g>
        {glow}
        {pad}
        {kind === 'village' && <circle cx={14} cy={-2} r={5} fill={c.green} stroke="rgba(0,0,0,0.4)" strokeWidth="0.6" />}
        {L.map((b, i) => (
          <House key={i} {...b} c={c} lit={lit} k={i} flick={flick} />
        ))}
      </g>
    );
  }
  if (kind === 'market') {
    const stalls = [[-16, 2], [-4, -6], [8, 2], [-6, 10], [12, -8]];
    const aw = ['#a5503f', '#3f6a8f', '#a8823f', '#4f7a5a', '#8a4f7a'];
    return (
      <g>
        {glow}
        {pad}
        {stalls.map(([x, y], i) => (
          <g key={i}>
            <House x={x} y={y} w={9} h={4} c={c} flat roof={c.roof} lit={lit} k={i} />
            <path d={`M${x - 1.5},${y - 4} h12 l2,-4 h-12 Z`} fill={aw[i % aw.length]} opacity="0.9" />
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M${x + 0.5 + k * 4},${y - 4} h2 l2,-4 h-2 Z`} fill="rgba(237,232,221,0.55)" />
            ))}
          </g>
        ))}
        {lit > 0.3 && night > 0.3 && [[-12, -2], [4, -10], [10, -2]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6} fill={LIT} />)}
      </g>
    );
  }
  if (kind === 'depot')
    return (
      <g>
        {glow}
        {pad}
        <House x={-20} y={4} w={30} h={11} d={14} c={c} flat roof={c.metal} lit={lit * 0.6} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={-20 + i * 4.3 + 3.5} y1={-7} x2={-20 + i * 4.3 + 7} y2={-14} stroke={c.dark} strokeWidth="0.7" />
        ))}
        <g transform="translate(14,9)">
          <rect x="0" y="-6" width="10" height="6" rx="1" fill={owned ? sideC : c.steel} />
          <rect x="10" y="-4.5" width="4" height="4.5" rx="1" fill={c.metal} />
          {night > 0.3 && <path d="M14,-3 L26,-7 L26,1 Z" fill="#fff4cf" opacity={0.2 * night} />}
        </g>
        {[[12, -2], [16, -4]].map(([x, y], i) => (
          <rect key={i} x={x} y={y - 4} width="4" height="4" fill="#6b5536" stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
        ))}
      </g>
    );
  if (kind === 'port')
    return (
      <g>
        {glow}
        {pad}
        <path d="M6,6 l22,11 l-5,3 l-22,-11 Z" fill="#5b4632" stroke="rgba(0,0,0,0.5)" strokeWidth="0.8" />
        <House x={-18} y={4} w={18} h={9} d={10} c={c} flat roof={c.roof} lit={lit} />
        <path d="M2,-2 V-24 M2,-24 H18 M14,-24 V-14" stroke="#b08a3a" strokeWidth="1.8" fill="none" />
        <g transform="translate(22,22)" className="wm-bob">
          <path d="M-8,0 h16 l-3,4 h-10 Z" fill={owned ? sideC : '#6a3a2c'} stroke="rgba(0,0,0,0.5)" strokeWidth="0.6" />
          <rect x={-3} y={-4} width={6} height={4} fill={c.wall} />
        </g>
      </g>
    );
  if (kind === 'base')
    return (
      <g>
        {glow}
        <ellipse cx={2} cy={4} rx={P + 4} ry={(P + 4) * 0.5} fill="#000" opacity="0.3" />
        <path d={`M${-P},0 L0,${-P * 0.55} L${P},0 L0,${P * 0.55} Z`} fill="rgba(237,232,221,0.05)" stroke={c.concrete} strokeWidth="3" />
        {[[-P, 0], [0, -P * 0.55], [P, 0], [0, P * 0.55]].map(([x, y], i) => (
          <House key={i} x={x - 3} y={y + 2} w={6} h={7} d={5} c={c} flat roof={c.concrete} lit={lit} k={i} />
        ))}
        <rect x={-P * 0.55} y={-2.5} width={P * 1.1} height={5} fill={c.dark} transform="rotate(-27)" />
        <line x1={-P * 0.5} y1={0} x2={P * 0.5} y2={0} stroke="rgba(237,232,221,0.4)" strokeWidth="0.8" strokeDasharray="3 3" transform="rotate(-27)" />
        <path d="M-8,-4 h14 v-5 a7,5 0 0 0 -14,0 Z" fill={c.metal} stroke="rgba(0,0,0,0.5)" strokeWidth="0.6" />
      </g>
    );
  if (kind === 'radar')
    return (
      <g>
        {pad}
        <House x={-8} y={6} w={12} h={7} d={8} c={c} flat roof={c.roof} lit={lit} />
        <path d="M4,-2 V-16" stroke={c.steel} strokeWidth="2" />
        <g transform="translate(4,-18)">
          <ellipse rx={9} ry={4} fill={c.steel} stroke={c.dark} strokeWidth="0.8" transform="rotate(-20)" />
          <line x1={0} y1={0} x2={4} y2={-5} stroke={c.dark} />
        </g>
        {owned && (
          <g>
            <path d="M0,0 L58,-14 A60,60 0 0 1 58,14 Z" fill={sideC} opacity="0.16" />
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite" />
          </g>
        )}
      </g>
    );
  if (kind === 'tower')
    return (
      <g>
        <ellipse cx={1} cy={2} rx={9} ry={4} fill="#000" opacity="0.3" />
        <path d="M-7,2 L0,-30 L7,2 M-5,-6 H5 M-3.5,-14 H3.5 M-2,-22 H2 M-6,-1 L4,-10 M6,-1 L-4,-10 M-4,-9 L3,-18 M4,-9 L-3,-18" stroke={c.steel} strokeWidth="1.2" fill="none" />
        <circle cy={-31} r={2.4} fill="#ff5b1f" className="wm-blink" />
        {night > 0.3 && <circle cy={-31} r={8} fill="#ff5b1f" opacity={0.15 * night} />}
      </g>
    );
  return (
    <g>
      {pad}
      <House x={-6} y={4} w={12} h={8} c={c} lit={lit} />
    </g>
  );
}

/** Pennant on a pole: holder colour, holder shape in the cloth (colour-blind safe). */
function Pennant({ side, x, y, k = 1 }) {
  const col = `var(--side-${side})`;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <line x1={0} y1={0} x2={0} y2={-24} stroke="rgba(237,232,221,0.55)" strokeWidth="1.1" />
      <g className="wm-flag" style={{ transformOrigin: '0px -19px' }}>
        <path d="M0,-24 h13 l-2.6,4 l2.6,4 h-13 Z" fill={col} stroke="#0d0d0c" strokeWidth="0.7" />
        <path d={framePath(side, 2.2)} transform="translate(5.6,-20)" fill="#0d0d0c" opacity="0.85" />
      </g>
    </g>
  );
}

const TONE_C = { bad: '#ff5b1f', warn: '#ffc24b', good: '#62ffb6', info: '#8fb3ff' };
/** SimCity-style issue bubbles, the same ones the plant uses. */
function Bubbles({ items, y }) {
  if (!items.length) return null;
  const w = 22;
  return (
    <g transform={`translate(${-((items.length - 1) * (w + 4)) / 2} ${y})`} pointerEvents="none">
      {items.map((b, i) => (
        <g key={b.k} transform={`translate(${i * (w + 4)} 0)`}>
          <g className="wm-bob" style={{ animationDelay: `${i * 0.3}s` }}>
            <path d={`M${-w / 2},-21 h${w} a4,4 0 0 1 4,4 v11 a4,4 0 0 1 -4,4 h${-w / 2 + 4} l-4,5 l-4,-5 h${-w / 2 + 4} a4,4 0 0 1 -4,-4 v-11 a4,4 0 0 1 4,-4 z`} fill="#ece6d8" stroke={TONE_C[b.tone]} strokeWidth="1.4" />
            <b.I x={-6} y={-18} width={12} height={12} color={TONE_C[b.tone]} strokeWidth={2.4} />
          </g>
        </g>
      ))}
    </g>
  );
}

export const SiteMark = memo(function SiteMark({ site, capture, threatened, selected, hovered, target, label, dim, zoomK, night, uid, pack, onDown, onEnter, onLeave }) {
  const side = site.owner ?? (site.kind === 'slot' ? 'slot' : 'free');
  const color = SIDE_C[side] ?? 'var(--side-free)';
  const scale = site.kind === 'slot' ? 1.15 : 1.45;
  const P = padOf(site) * scale;
  const k = zoomK;
  const str = Math.max(0, Math.min(1, site.strength / (site.maxStrength ?? 100)));
  // a held place glows with its strength; a free one keeps a few lights on
  const lit = site.owner ? 0.35 + str * 0.65 : 0.28;
  const issues = [];
  if (capture) issues.push({ k: 'capture', I: FlagI, tone: capture.side === 'player' ? 'info' : 'bad' });
  if (threatened && !capture) issues.push({ k: 'threat', I: SwordsI, tone: 'warn' });
  if (site.owner === 'player' && str < 0.35) issues.push({ k: 'weak', I: AlertI, tone: 'bad' });
  const holder = site.owner ? pack?.sides?.[site.owner]?.label ?? site.owner : site.kind === 'slot' ? 'lahan kosong' : 'bebas';
  // what the place means to you, in words: no percentages to decode at a glance
  const plain =
    site.owner === 'player'
      ? `milikmu · ${str >= 0.7 ? 'kuat' : str >= 0.35 ? 'cukup' : 'lemah'}`
      : site.owner === 'enemy'
        ? `${holder} · lawan`
        : site.owner === 'npc'
          ? `${holder} · bisa diambil alih`
          : site.kind === 'slot'
            ? 'lahan kosong · bisa dibangun'
            : 'bebas · bisa direbut';
  const stat = threatened && site.owner === 'player' ? 'diincar lawan!' : plain;
  return (
    <g transform={`translate(${site.pos.x},${site.pos.y})`} opacity={dim ? 0.45 : 1} style={{ transition: 'opacity 0.25s' }}>
      {site.range && site.owner === 'enemy' && (hovered || selected) && <circle r={site.range} fill="var(--side-enemy)" fillOpacity="0.06" stroke="var(--side-enemy)" strokeDasharray="5 5" strokeOpacity="0.7" />}
      {site.owner && (
        <>
          <ellipse rx={P + 5} ry={(P + 5) * 0.5} fill="none" stroke={color} strokeOpacity="0.22" strokeWidth="7" />
          <ellipse rx={P + 5} ry={(P + 5) * 0.5} fill="none" stroke={color} strokeOpacity="0.85" strokeWidth="1.6" />
        </>
      )}
      {capture && <ellipse rx={P + 9} ry={(P + 9) * 0.5} fill="none" stroke={SIDE_C[capture.side]} strokeWidth="2.4" strokeDasharray={`${capture.frac * 2 * Math.PI * (P + 9) * 0.78} 999`} />}
      <g transform={`scale(${scale})`}>
        <Skin site={site} night={night ?? 0} uid={uid} lit={lit} flick={!!capture || threatened} />
      </g>
      {site.owner && <Pennant side={site.owner} x={-P * 0.72} y={-P * 0.1} k={Math.min(1.2, 0.85 * k + 0.15)} />}
      <Bubbles items={issues} y={-P * 0.55 - 30} />
      {selected && <ellipse rx={P + 12} ry={(P + 12) * 0.5} fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="4 3" />}
      {target && <ellipse rx={P + 12} ry={(P + 12) * 0.5} fill="none" stroke="var(--target)" strokeWidth="2.4" className="th-pulse" />}
      {label && (
        <g transform={`translate(0,${P * 0.5 + 14 * k})`} pointerEvents="none">
          <text textAnchor="middle" fontSize={12.5 * k} fontWeight="600" fill="#ede8dd" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3.4 }}>
            {site.name}
          </text>
          <text y={14 * k} textAnchor="middle" fontSize={10.5 * k} className="mod-mono" fill={site.owner ? color : 'rgba(237,232,221,0.55)'} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
            {stat}
          </text>
        </g>
      )}
      <ellipse rx={P + 8} ry={(P + 8) * 0.62} cy={-P * 0.2} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** Units are vehicles on the board: vans and trucks on roads, drones in the air. */
export const UnitMark = memo(function UnitMark({ u, t, night = 0, selected, hovered, target, dim, label, zoomK, draggable, onDown, onEnter, onLeave }) {
  const r = 10 * zoomK;
  const Icon = glyph(u.glyph);
  const color = SIDE_C[u.side];
  const c = palette(night);
  const air = u.mobility === 'air';
  const moving = !!(u.leg || u.airTo);
  const flash = u.ruleFlash != null && t - u.ruleFlash < 2;
  const deg = ((u.heading ?? 0) * 180) / Math.PI;
  const flip = Math.cos(u.heading ?? 0) < 0;
  const lift = air ? 12 : 0;
  return (
    <g transform={`translate(${u.pos.x},${u.pos.y})`} opacity={dim ? 0.4 : 1} style={{ transition: 'transform 0.68s linear, opacity 0.25s' }}>
      <ellipse cx={air ? 5 : 0} cy={air ? 6 : 3} rx={r * 1.05} ry={r * 0.34} fill="#000" opacity={air ? 0.25 : 0.4} />
      {u.clash != null && t - u.clash < 2 && (
        <g>
          <circle r={r + 12} fill="none" stroke="#ff5b1f" strokeWidth="1.8" className="th-pulse" />
          <path d={`M${r * 0.6},${-r * 1.8} l3,5 l-3,0 l3,5`} stroke="#ffd27d" strokeWidth="1.6" fill="none" className="wm-sparkle" />
        </g>
      )}
      <g transform={`translate(0,${-lift})`} className={air ? 'wm-bob' : undefined}>
        {air ? (
          <g>
            {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => (
              <g key={i} transform={`translate(${sx * r * 0.8},${sy * r * 0.55})`}>
                <line x1={0} y1={0} x2={-sx * r * 0.5} y2={-sy * r * 0.35} stroke={c.steel} strokeWidth="1.4" />
                <ellipse rx={r * 0.42} ry={r * 0.14} fill="rgba(237,232,221,0.35)" className="wm-spin" style={{ animationDuration: '0.25s' }} />
              </g>
            ))}
            <ellipse rx={r * 0.55} ry={r * 0.38} fill={color} stroke="#0d0d0c" strokeWidth="1.2" />
          </g>
        ) : (
          <g transform={`rotate(${flip ? deg + 180 : deg}) scale(${flip ? -1 : 1},1)`}>
            {moving && night > 0.25 && u.side !== 'npc' && <path d={`M${r},-2 L${r * 4.4},${-r * 0.9} L${r * 4.4},${r * 0.9} L${r},2 Z`} fill="#fff4cf" opacity={0.2 * night} />}
            <rect x={-r * 1.1} y={-r * 0.48} width={r * 1.45} height={r * 0.96} rx="1.6" fill={u.side === 'npc' ? c.steel : color} stroke="#0d0d0c" strokeWidth="1" />
            <rect x={r * 0.35} y={-r * 0.48} width={r * 0.62} height={r * 0.96} rx="1.6" fill={c.metal} stroke="#0d0d0c" strokeWidth="1" />
            <rect x={r * 0.62} y={-r * 0.32} width={r * 0.25} height={r * 0.64} fill="rgba(143,193,216,0.7)" />
            {moving && <rect x={-r * 1} y={-r * 0.66} width={r * 0.7} height={2} rx="1" fill="#ffc24b" className="wm-blink" />}
          </g>
        )}
        {/* the side badge rides on top: frame shape = side, glyph = type */}
        <g transform={`translate(0,${-r * 1.55})`}>
          <path d={framePath(u.side, r * 0.62)} fill="#0d0d0c" stroke={color} strokeWidth="1.4" />
          <Icon x={-r * 0.38} y={-r * 0.38} width={r * 0.76} height={r * 0.76} color={color} strokeWidth={2.6} />
        </g>
        {u.task && <circle cy={-r * 1.55} r={r * 0.95} fill="none" stroke="#ede8dd" strokeWidth="1.8" strokeDasharray={`${(u.task.prog / u.task.total) * 2 * Math.PI * r * 0.95} 999`} transform={`rotate(-90 0 ${-r * 1.55})`} strokeLinecap="round" />}
        {u.doctrine && (
          <g transform={`translate(${r * 0.95},${-r * 2.2})`}>
            <circle r="5" fill={flash ? '#fff' : '#0d0d0c'} stroke="#ede8dd" strokeWidth="0.9" />
            <text textAnchor="middle" y="2.8" fontSize="7" className="mod-mono" fill={flash ? '#0d0d0c' : '#ede8dd'}>
              ƒ
            </text>
          </g>
        )}
        {u.strength < 99 && (
          <g transform={`translate(${-r},${r * 0.75})`}>
            <rect width={r * 2} height={2.6} rx={1.3} fill="#0d0d0c" fillOpacity="0.85" />
            <rect width={r * 2 * Math.max(0, u.strength / 100)} height={2.6} rx={1.3} fill={u.strength < 35 ? '#ff5b1f' : color} />
          </g>
        )}
        {selected && <circle cy={-r * 0.4} r={r * 2} fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="4 3" />}
        {target && <circle cy={-r * 0.4} r={r * 2} fill="none" stroke="var(--target)" strokeWidth="2.2" className="th-pulse" />}
      </g>
      {label && (
        <text y={r * 1.9} textAnchor="middle" className="mod-mono" fontSize={10.5 * Math.min(1.2, zoomK)} fill={color} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }} pointerEvents="none">
          {u.name}
        </text>
      )}
      <circle r={r + 10} cy={-lift - r * 0.6} fill="transparent" className={draggable ? 'th-drag' : 'th-hit'} onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** Last-known position of a contact that left sensor coverage. */
export function GhostContact({ id, seen, t, name, zoomK }) {
  const r = 8 * zoomK;
  return (
    <g transform={`translate(${seen.x},${seen.y})`} opacity="0.45" pointerEvents="none">
      <circle r={r + 10 + Math.min(40, (t - seen.t) * 2)} fill="none" stroke="var(--side-unknown)" strokeDasharray="2 4" strokeOpacity="0.6" />
      <path d={framePath('enemy', r)} fill="none" stroke="var(--side-enemy)" strokeDasharray="3 2" />
      <text textAnchor="middle" y="3.5" fontSize="10" className="mod-mono" fill="var(--side-unknown)">
        ?
      </text>
      <text x={r + 8} y={r + 10} className="mod-mono" fontSize="9" fill="var(--side-unknown)">
        {name} · {t - seen.t} lalu
      </text>
    </g>
  );
}

// ── Relations ──────────────────────────────────────────────────────────────

export function endpointOf(s, pack, ref) {
  if (typeof ref === 'string' && ref.startsWith('region:')) {
    const g = pack.regions.find((r) => r.id === ref.slice(7));
    return g ? { x: g.at[0], y: g.at[1] - 40 } : null;
  }
  return s.sites[ref]?.pos ?? s.units[ref]?.pos ?? null;
}

/** Supply follows the road network from the hub to where the unit is. */
function roadPath(pack, s, hubId, unit) {
  const geo = geographyOf(pack);
  const toSite = unit.at ?? unit.leg?.to;
  if (unit.mobility === 'air' || !toSite) return null;
  const legs = findRoute(pack, s, hubId, toSite, 'player');
  if (!legs) return null;
  const pts = [];
  for (const l of legs) {
    const e = geo.edges[l.edge];
    for (let i = 0; i <= 10; i++) pts.push(along(e.geo, i / 10, l.reverse));
  }
  if (!pts.length) pts.push(s.sites[hubId].pos);
  if (unit.leg) pts.push(unit.pos);
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function Links({ pack, s, links, uid, names, focus, preview }) {
  return (
    <g pointerEvents="none">
      {links.map((l) => {
        const a = endpointOf(s, pack, l.a);
        const b = endpointOf(s, pack, l.b);
        if (!a || !b) return null;
        const c = LINK_C[l.type];
        const op = preview ? 0.5 : 1;
        let d = `M${a.x},${a.y} L${b.x},${b.y}`;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const curve = (k) => `M${a.x},${a.y} Q${mx - (dy / len) * len * k},${my + (dx / len) * len * k} ${b.x},${b.y}`;
        let body;
        if (l.type === 'supply') {
          const rp = s.units[l.b] ? roadPath(pack, s, l.a, s.units[l.b]) : null;
          d = rp ?? curve(0.08);
          body = (
            <>
              <path d={d} stroke={c} strokeOpacity={0.35 * op} strokeWidth={1.2 + (l.weight ?? 1) * 1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} stroke={c} strokeOpacity={0.95 * op} strokeWidth="3" strokeDasharray="0.1 12" strokeLinecap="round" fill="none" className="th-flow" />
            </>
          );
        } else if (l.type === 'influence') {
          d = curve(0.18);
          const sc = l.side === 'enemy' ? 'var(--side-enemy)' : c;
          body = (
            <>
              <path d={d} stroke={sc} strokeOpacity={0.2 * op} strokeWidth={4 + (l.weight ?? 1) * 2} fill="none" strokeLinecap="round" />
              <path d={d} stroke={sc} strokeOpacity={0.85 * op} strokeWidth="1.2" fill="none" />
              <circle cx={b.x} cy={b.y} r="3" fill={sc} opacity={op} />
            </>
          );
        } else if (l.type === 'threat') {
          body = <path d={l.intent ? curve(0.12) : d} stroke={c} strokeOpacity={(0.5 + 0.5 * (l.weight ?? 1)) * op} strokeWidth={l.intent ? 1.8 : 1.4} strokeDasharray="6 4" fill="none" markerEnd={`url(#${uid}-arrow-threat)`} className={l.intent ? 'th-flow' : undefined} />;
        } else if (l.type === 'alliance') {
          d = curve(0.14);
          body = (
            <>
              <path d={d} stroke={c} strokeOpacity={0.9 * op} strokeWidth="3.4" fill="none" />
              <path d={d} stroke="var(--th-bg)" strokeWidth="1.3" fill="none" />
              <circle cx={a.x} cy={a.y} r="3.4" fill={c} opacity={op} />
            </>
          );
        } else {
          body = <path d={d} stroke={c} strokeOpacity={0.9 * op} strokeWidth="1.6" strokeDasharray="1 5" strokeLinecap="round" fill="none" className="th-flow-slow" />;
        }
        return (
          <g key={l.id}>
            <path d={d} stroke="#0e1118" strokeOpacity={0.4 * op} strokeWidth={l.type === 'influence' ? 4 : 5} fill="none" strokeLinecap="round" />
            {body}
            {focus && (
              <g transform={`translate(${mx},${my})`}>
                <rect x={-((names[l.type] ?? l.type).length * 3.2 + 8)} y="-8" width={(names[l.type] ?? l.type).length * 6.4 + 16} height="16" rx="8" fill="var(--th-bg)" stroke={c} strokeOpacity="0.6" />
                <text textAnchor="middle" y="3.5" fontSize="9.5" className="mod-mono" fill={c}>
                  {l.label ?? names[l.type] ?? l.type}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Enemy intent: where a visible opponent is heading and what for. */
export function Intents({ pack, s, items, uid }) {
  return (
    <g pointerEvents="none">
      {items.map((u) => {
        const t = s.sites[u.intent.target];
        if (!t) return null;
        const a = u.pos;
        const b = t.pos;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 30;
        const verb = pack.ops?.[u.intent.op]?.label ?? (u.intent.kind === 'move' ? 'Bergerak' : u.intent.kind);
        return (
          <g key={u.id}>
            <path d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`} stroke="var(--ln-threat)" strokeWidth="1.6" strokeDasharray="5 5" fill="none" markerEnd={`url(#${uid}-arrow-intent)`} className="th-flow" opacity="0.85" />
            <g transform={`translate(${mx},${my + 6})`}>
              <rect x="-46" y="-9" width="92" height="17" rx="3" fill="var(--th-bg)" stroke="var(--ln-threat)" strokeOpacity="0.5" />
              <text textAnchor="middle" y="3" fontSize="9" className="mod-mono" fill="var(--ln-threat)">
                NIAT · {verb.toUpperCase().slice(0, 13)}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** A unit's committed plan: current route + following steps, numbered. */
export function planGeometry(pack, s, u) {
  const geo = geographyOf(pack);
  const pts = [u.pos];
  const chips = [];
  if (u.mobility === 'air') {
    const steps = [...(u.airTo ? [{ to: u.airTo }] : []), ...u.plan];
    for (const st of steps) {
      if (st.to) {
        const p = geo.siteAt[st.to];
        pts.push(p);
        chips.push({ x: p.x, y: p.y, op: st.op });
      } else if (st.op && chips.length) chips[chips.length - 1].op = st.op;
    }
  } else {
    const push = (legs) => {
      for (const l of legs) {
        const e = geo.edges[l.edge];
        for (let i = 1; i <= 8; i++) pts.push(along(e.geo, i / 8, l.reverse));
      }
    };
    if (u.leg) {
      const e = geo.edges[u.leg.edge];
      for (let i = 1; i <= 6; i++) pts.push(along(e.geo, u.leg.frac + ((1 - u.leg.frac) * i) / 6, u.leg.reverse));
    }
    push(u.route);
    let at = u.route.length ? u.route[u.route.length - 1].to : u.leg ? u.leg.to : u.at;
    if (u.route.length || u.leg) chips.push({ x: geo.siteAt[at].x, y: geo.siteAt[at].y, op: u.plan[0]?.to === at ? u.plan[0]?.op : null });
    for (const st of u.plan) {
      if (st.to && st.to !== at) {
        const legs = findRoute(pack, s, at, st.to, 'player');
        if (legs) push(legs);
        at = st.to;
        chips.push({ x: geo.siteAt[at].x, y: geo.siteAt[at].y, op: st.op });
      } else if (st.op && chips.length && !chips[chips.length - 1].op) chips[chips.length - 1].op = st.op;
    }
  }
  if (u.task) {
    const tgt = s.sites[u.task.target] ?? s.units[u.task.target];
    if (tgt && !chips.length) chips.push({ x: tgt.pos.x, y: tgt.pos.y, op: u.task.op, active: true });
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return { d: pts.length > 1 ? d : null, chips, end: pts[pts.length - 1] };
}

export function Plans({ pack, s, selected, uid, onChipDown }) {
  const units = Object.values(s.units).filter((u) => u.side === 'player' && !u.dead);
  return (
    <g>
      {units.map((u) => {
        const geo = planGeometry(pack, s, u);
        const sel = u.id === selected;
        if (!geo.d && !geo.chips.length) return null;
        return (
          <g key={u.id} opacity={sel ? 1 : 0.8} pointerEvents={sel ? undefined : 'none'}>
            {geo.d && <path d={geo.d} stroke="#0e1118" strokeOpacity="0.5" strokeWidth={sel ? 5 : 4} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
            {geo.d && <path d={geo.d} stroke={sel ? '#ffffff' : 'var(--side-player)'} strokeWidth={sel ? 2.4 : 2} strokeDasharray="7 7" fill="none" markerEnd={`url(#${uid}-arrow-plan)`} strokeLinejoin="round" strokeLinecap="round" className="wm-march" />}
            {geo.chips.map((c, i) => {
              const Icon = c.op ? glyph(pack.ops?.[c.op]?.icon) : null;
              const last = i === geo.chips.length - 1;
              return (
                <g key={i} transform={`translate(${c.x + 14},${c.y + 14})`}>
                  <circle r="8.5" fill="var(--th-bg)" stroke="#e8ecf0" strokeWidth="1.2" />
                  {Icon ? <Icon x={-5} y={-5} width={10} height={10} color="#e8ecf0" strokeWidth={2.4} /> : <text textAnchor="middle" y="3.5" fontSize="9.5" className="mod-mono" fill="#e8ecf0">{i + 1}</text>}
                  {sel && last && (
                    <circle r="12" fill="transparent" className="th-drag" onPointerDown={(e) => onChipDown?.(e, u.id)}>
                      <title>Seret dari sini untuk menambah langkah</title>
                    </circle>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Route preview while dragging an order. */
export function DragPreview({ preview, cursor, from, ok }) {
  if (!preview) {
    return from && cursor ? <line x1={from.x} y1={from.y} x2={cursor.x} y2={cursor.y} stroke="var(--th-text-2)" strokeWidth="1.4" strokeDasharray="4 4" pointerEvents="none" /> : null;
  }
  return (
    <g pointerEvents="none">
      {preview.segments.map((seg, i) => {
        const parts = [];
        let cur = [seg.pts[0]];
        let risky = seg.risky[0];
        for (let k = 1; k < seg.pts.length; k++) {
          cur.push(seg.pts[k]);
          if (seg.risky[k] !== risky || k === seg.pts.length - 1) {
            parts.push({ pts: cur, risky });
            cur = [seg.pts[k]];
            risky = seg.risky[k];
          }
        }
        return parts.map((p, j) => (
          <path
            key={`${i}-${j}`}
            d={p.pts.map((q, n) => `${n ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}
            stroke={p.risky ? 'var(--ln-threat)' : ok ? 'var(--target)' : '#e8ecf0'}
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
            opacity="0.95"
          />
        ));
      })}
    </g>
  );
}

/** Event ripples: captures, losses, contacts. */
export function Bursts({ items }) {
  return (
    <g pointerEvents="none">
      {items.map((b) => (
        <g key={b.id} transform={`translate(${b.x},${b.y})`}>
          <circle r="16" fill="none" stroke={b.color} strokeWidth="2" className="th-ping" />
          <circle r="16" fill="none" stroke={b.color} strokeWidth="1" className="th-ping" style={{ animationDelay: '0.25s' }} />
        </g>
      ))}
    </g>
  );
}
