// PLATFORM · Theatre symbology. Frame shape = side (engine-owned),
// glyph = type (content-supplied, from the approved set), colour = side.

import { memo } from 'react';
import { glyph } from '../kit/glyphs';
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

// ── Buildings, in a 3/4 game view ─────────────────────────────────────────
// A box is anchored at its front-left foot (x, y): w wide, d deep (drawn up
// and to the right), h tall. Roofs: flat, gable or none. Windows light up
// at night. Every skin is a small composition of boxes on a ground pad.

const shadeOf = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};

function Box({ x, y, w, d, h, wall = '#efe4cc', roof = '#c65f3d', kind = 'gable', win = 0, night = 0, glass }) {
  const dx = d * 0.5;
  const dy = d * 0.5;
  const side = shadeOf(wall, 0.78);
  const top = y - h;
  const rh = kind === 'gable' ? Math.min(7, w * 0.42) : 0;
  const lit = night > 0.25;
  const rows = win ? Math.max(1, Math.floor((h - 3) / 5)) : 0;
  const cols = win ? Math.max(1, Math.floor((w - 2) / 4)) : 0;
  return (
    <g>
      <path d={`M${x + w},${y} l${dx},${-dy} v${-h} l${-dx},${dy} Z`} fill={side} />
      <rect x={x} y={top} width={w} height={h} fill={glass ?? wall} />
      {Array.from({ length: rows * cols }, (_, i) => {
        const r = Math.floor(i / cols);
        const c = i % cols;
        const on = lit && (i * 7 + r) % 5 !== 0;
        return <rect key={i} x={x + 1.6 + c * ((w - 2.4) / cols)} y={top + 2 + r * 5} width={Math.max(1.2, (w - 2.4) / cols - 1.4)} height="2.4" fill={on ? LIT : glass ? '#cfe6f5' : '#5d544a'} opacity={on ? 0.95 : glass ? 0.55 : 0.55} className="wm-house" />;
      })}
      {kind === 'flat' && <path d={`M${x},${top} h${w} l${dx},${-dy} h${-w} Z`} fill={roof} />}
      {kind === 'gable' && (
        <>
          <path d={`M${x - 0.8},${top} h${w + 1.6} l${dx / 2},${-dy / 2 - rh} h${-w - 1.6} Z`} fill={roof} />
          <path d={`M${x + dx / 2 - 0.8},${top - dy / 2 - rh} h${w + 1.6} l${dx / 2 + 0.8},${-dy / 2 + rh} h${-w - 1.6} Z`} fill={shadeOf(roof.startsWith('#') ? roof : '#c65f3d', 0.72)} />
          <path d={`M${x + w},${top} l${dx},${-dy} l${-dx / 2},${dy / 2 - rh} Z`} fill={side} />
        </>
      )}
      <path d={`M${x},${y} h${w} l${dx},${-dy} v${-h} M${x},${y} v${-h} h${w} v${h}`} fill="none" stroke="#2e2418" strokeOpacity="0.45" strokeWidth="0.6" />
    </g>
  );
}

const ROOFS = ['#c65f3d', '#b5493a', '#d27a45', '#6e7a8c', '#3f7f7a'];
const hashOf = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Footprint compositions per skin (deterministic per site). */
function layoutOf(site, kind) {
  const r = (() => {
    let a = hashOf(site.id);
    return () => {
      a = (a * 1664525 + 1013904223) >>> 0;
      return a / 4294967296;
    };
  })();
  const roof = () => ROOFS[Math.floor(r() * ROOFS.length)];
  const out = [];
  if (kind === 'village') {
    for (const [x, y] of [[-15, 4], [-1, -5], [5, 9]]) out.push({ x: x + r() * 3, y: y + r() * 2, w: 9, d: 8, h: 6, roof: '#d4aa5c' });
  } else if (kind === 'town') {
    for (const [x, y] of [[-20, 4], [-8, -7], [5, -3], [-12, 12], [6, 11]]) out.push({ x: x + r() * 3, y: y + r() * 2, w: 10 + r() * 3, d: 8, h: 7 + r() * 3, roof: roof(), win: 1 });
    out.push({ x: 14, y: 2, w: 8, d: 8, h: 15, roof: '#7b5236', win: 1 });
  } else if (kind === 'city') {
    out.push({ x: -10, y: -6, w: 11, d: 10, h: 34, kind: 'flat', wall: '#dfe5ec', roof: '#93a1b2', glass: '#9fc4dd', win: 1 });
    out.push({ x: 4, y: -10, w: 10, d: 9, h: 26, kind: 'flat', wall: '#e9e3d6', roof: '#a7a093', win: 1 });
    for (const [x, y, h] of [[-28, 6, 13], [-17, 14, 10], [16, 4, 14], [8, 15, 9], [-2, 18, 8], [22, 14, 8], [-30, -6, 9]]) out.push({ x: x + r() * 2, y: y + r() * 2, w: 11 + r() * 3, d: 9, h, roof: roof(), kind: h > 12 ? 'flat' : 'gable', wall: h > 12 ? '#e6dccb' : '#efe4cc', win: 1 });
  } else if (kind === 'farm') {
    out.push({ x: -14, y: 6, w: 16, d: 10, h: 9, roof: '#a33c2c', wall: '#c95b43' });
    out.push({ x: 6, y: 2, w: 6, d: 6, h: 16, kind: 'flat', wall: '#d9d4c7', roof: '#b9b2a2' });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

const LAYOUT = new Map();
function layoutFor(site, kind) {
  const key = `${site.id}:${kind}`;
  if (!LAYOUT.has(key)) LAYOUT.set(key, layoutOf(site, kind));
  return LAYOUT.get(key);
}

export const skinOf = (site) => site.skin ?? (site.kind === 'hub' ? 'depot' : site.kind === 'slot' ? 'slot' : (site.size ?? 1) >= 3 ? 'city' : (site.size ?? 1) <= 1 ? 'village' : 'town');
export const padOf = (site) => (site.kind === 'slot' ? 15 : [16, 18, 24, 32][Math.min(3, site.size ?? 1)] + (['base', 'depot', 'port'].includes(skinOf(site)) ? 6 : 0));

/** Illustrated site skins (platform-owned). Content picks a skin by key. */
function Skin({ site, night, uid }) {
  const kind = skinOf(site);
  const P = padOf(site);
  const owned = site.owner && site.owner !== 'npc';
  const sideC = site.owner ? `var(--side-${site.owner})` : '#d8c9a9';
  const pad = (fill = '#e7d7ad') => (
    <>
      <ellipse cx={2} cy={3} rx={P + 2} ry={(P + 2) * 0.5} fill="#2a1d0e" opacity="0.22" />
      <ellipse rx={P} ry={P * 0.5} fill={fill} stroke="#6b5233" strokeOpacity="0.5" strokeWidth="1" />
    </>
  );
  const glow = night > 0.15 && kind !== 'slot' && <ellipse rx={P * 1.8} ry={P * 1.1} fill={`url(#${uid}-glow)`} opacity={Math.min(0.9, night)} />;
  if (kind === 'slot')
    return (
      <g>
        <path d={`M0,${-P * 0.55} L${P},0 L0,${P * 0.55} L${-P},0 Z`} fill="#c9a676" stroke="#6b5233" strokeWidth="1" opacity="0.95" />
        <path d={`M0,${-P * 0.55} L${P},0 L0,${P * 0.55} L${-P},0 Z`} fill="none" stroke="#fff6dc" strokeWidth="1.4" strokeDasharray="3 3" className="th-pulse" />
        {[[-P, 0], [P, 0], [0, -P * 0.55], [0, P * 0.55]].map(([x, y], i) => (
          <rect key={i} x={x - 1} y={y - 6} width="2" height="7" fill="#7b5236" />
        ))}
        <path d="M-4,0 H4 M0,-4 V4" stroke="#fff6dc" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  if (['village', 'town', 'city', 'farm'].includes(kind)) {
    const L = layoutFor(site, kind);
    return (
      <g>
        {glow}
        {pad(kind === 'city' ? '#ddd3bf' : '#e7d7ad')}
        {kind === 'village' && <circle cx={14} cy={-2} r={5} fill="#5a9a44" stroke="#2f5a25" strokeWidth="0.6" />}
        {L.map((b, i) => (
          <Box key={i} {...b} night={night} />
        ))}
      </g>
    );
  }
  if (kind === 'market') {
    const stalls = [[-16, 2], [-4, -6], [8, 2], [-6, 10], [12, -8]];
    const aw = ['#d9493b', '#2f7dd1', '#e6a33a', '#3a9a6a', '#c0439a'];
    return (
      <g>
        {glow}
        {pad('#ead9b0')}
        {stalls.map(([x, y], i) => (
          <g key={i}>
            <Box x={x} y={y} w={9} d={6} h={4} wall="#efe4cc" kind="none" night={night} />
            <path d={`M${x - 1.5},${y - 4} h12 l2,-4 h-12 Z`} fill={aw[i % aw.length]} />
            {[0, 1, 2].map((k) => (
              <path key={k} d={`M${x - 1.5 + 2 + k * 4},${y - 4} h2 l2,-4 h-2 Z`} fill="#fff8ec" opacity="0.85" />
            ))}
          </g>
        ))}
        {night > 0.3 && [[-12, -2], [4, -10], [10, -2]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6} fill={LIT} />)}
      </g>
    );
  }
  if (kind === 'depot') {
    return (
      <g>
        {glow}
        {pad('#d9ccb0')}
        <Box x={-20} y={4} w={30} d={14} h={11} wall="#d7d2c6" roof="#9aa6ad" kind="flat" night={night} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={-20 + i * 4.3 + 3.5} y1={-7} x2={-20 + i * 4.3 + 7} y2={-14} stroke="#6f7b82" strokeWidth="0.7" />
        ))}
        <rect x={-14} y={-3} width={8} height={7} fill="#5d544a" />
        <rect x={-2} y={-3} width={8} height={7} fill={night > 0.3 ? LIT : '#5d544a'} opacity="0.9" />
        {/* truck */}
        <g transform="translate(14,9)">
          <Box x={0} y={0} w={10} d={6} h={6} wall={owned ? '#f2efe8' : '#e3dccb'} kind="flat" roof={owned ? sideC : '#bdb4a2'} night={night} />
          <Box x={10} y={0} w={4} d={6} h={4.5} wall="#c9c2b2" kind="flat" roof="#8a8375" night={night} />
        </g>
        {[[12, -2], [16, -4]].map(([x, y], i) => (
          <Box key={i} x={x} y={y} w={4} d={4} h={4} wall="#b98a52" kind="flat" roof="#d1a468" />
        ))}
      </g>
    );
  }
  if (kind === 'port') {
    return (
      <g>
        {glow}
        {pad('#d9ccb0')}
        <path d="M6,6 l22,11 l-5,3 l-22,-11 Z" fill="#a8763f" stroke="#5a3e22" strokeWidth="0.8" />
        <Box x={-18} y={4} w={18} d={10} h={9} wall="#e5ddcb" roof="#6e7a8c" kind="flat" night={night} />
        <path d="M2,-2 V-24 M2,-24 H18 M14,-24 V-14" stroke="#e5a32a" strokeWidth="2" fill="none" />
        <path d="M2,-24 L-4,-18" stroke="#e5a32a" strokeWidth="1.4" />
        <g transform="translate(22,22)">
          <path d="M-8,0 h16 l-3,4 h-10 Z" fill={owned ? sideC : '#8f3b2c'} stroke="#2e2418" strokeWidth="0.6" />
          <rect x={-3} y={-4} width={6} height={4} fill="#f2efe8" />
        </g>
      </g>
    );
  }
  if (kind === 'base') {
    const wallC = '#b8ab92';
    return (
      <g>
        {glow}
        <ellipse cx={2} cy={4} rx={P + 4} ry={(P + 4) * 0.5} fill="#2a1d0e" opacity="0.22" />
        <path d={`M${-P},0 L0,${-P * 0.55} L${P},0 L0,${P * 0.55} Z`} fill="#c7bb9c" stroke="#6b5233" strokeWidth="1" />
        <path d={`M${-P},0 L0,${-P * 0.55} L${P},0 L0,${P * 0.55} Z`} fill="none" stroke={wallC} strokeWidth="3.2" />
        {[[-P, 0], [0, -P * 0.55], [P, 0], [0, P * 0.55]].map(([x, y], i) => (
          <Box key={i} x={x - 3} y={y + 2} w={6} d={5} h={7} wall="#cfc3a8" roof="#8d826c" kind="flat" night={night} />
        ))}
        <rect x={-P * 0.55} y={-2.5} width={P * 1.1} height={5} fill="#4f4a42" transform="rotate(-27)" />
        <line x1={-P * 0.5} y1={0} x2={P * 0.5} y2={0} stroke="#f2efe8" strokeWidth="0.8" strokeDasharray="3 3" transform="rotate(-27)" />
        <g transform="translate(-8,-4)">
          <path d="M0,0 h14 v-5 a7,5 0 0 0 -14,0 Z" fill="#9aa39b" stroke="#4a4f48" strokeWidth="0.6" />
        </g>
      </g>
    );
  }
  if (kind === 'radar') {
    return (
      <g>
        {pad('#d9ccb0')}
        <Box x={-8} y={6} w={12} d={8} h={7} wall="#e5ddcb" roof="#7b8794" kind="flat" night={night} />
        <path d="M4,-2 V-16" stroke="#6b6f74" strokeWidth="2" />
        <g transform="translate(4,-18)">
          <ellipse rx={9} ry={4} fill="#eef1f4" stroke="#5b636c" strokeWidth="0.8" transform="rotate(-20)" />
          <line x1={0} y1={0} x2={4} y2={-5} stroke="#5b636c" />
        </g>
        {owned && (
          <g>
            <path d="M0,0 L58,-14 A60,60 0 0 1 58,14 Z" fill={sideC} opacity="0.22" />
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite" />
          </g>
        )}
      </g>
    );
  }
  if (kind === 'tower')
    return (
      <g>
        <ellipse cx={1} cy={2} rx={9} ry={4} fill="#2a1d0e" opacity="0.22" />
        <path d="M-7,2 L0,-30 L7,2 M-5,-6 H5 M-3.5,-14 H3.5 M-2,-22 H2 M-6,-1 L4,-10 M6,-1 L-4,-10 M-4,-9 L3,-18 M4,-9 L-3,-18" stroke="#c0453a" strokeWidth="1.3" fill="none" />
        <circle cy={-31} r={2.6} fill="#ff4b3a" className="wm-blink" />
      </g>
    );
  return (
    <g>
      {pad()}
      <Box x={-6} y={4} w={12} d={8} h={8} night={night} />
    </g>
  );
}

/** Flag on a pole: holder colour, holder shape in white (colour-blind safe). */
function Flag({ side, x, y, k = 1 }) {
  const c = `var(--side-${side})`;
  return (
    <g transform={`translate(${x},${y}) scale(${k})`}>
      <line x1={0} y1={0} x2={0} y2={-26} stroke="#3b2c1c" strokeWidth="1.6" />
      <circle cy={-26.5} r="1.4" fill="#f2e3b8" />
      <g className="wm-flag" style={{ transformOrigin: '0px -20px' }}>
        <path d="M0,-25 h15 l-3,4.5 l3,4.5 h-15 Z" fill={c} stroke="#14110c" strokeWidth="0.8" />
        <path d={framePath(side, 2.4)} transform="translate(6.5,-20.5)" fill="#fff" opacity="0.92" />
      </g>
    </g>
  );
}

export const SiteMark = memo(function SiteMark({ site, capture, selected, hovered, target, label, dim, zoomK, night, uid, onDown, onEnter, onLeave }) {
  const side = site.owner ?? (site.kind === 'slot' ? 'slot' : 'free');
  const color = SIDE_C[side] ?? 'var(--side-free)';
  const Icon = glyph(site.glyph);
  const P = padOf(site) * (site.kind === 'slot' ? 1.1 : 1.3);
  const k = zoomK;
  const plateY = P * 0.5 + 8;
  const name = site.name;
  const pw = Math.max(46, name.length * 6.6 + 26) * k;
  const str = site.strength / (site.maxStrength ?? 100);
  return (
    <g transform={`translate(${site.pos.x},${site.pos.y})`} opacity={dim ? 0.45 : 1} style={{ transition: 'opacity 0.25s' }}>
      {site.range && site.owner === 'enemy' && (hovered || selected) && <circle r={site.range} fill="var(--side-enemy)" fillOpacity="0.07" stroke="var(--side-enemy)" strokeDasharray="5 5" strokeOpacity="0.8" />}
      {site.owner && (
        <>
          <ellipse rx={P + 5} ry={(P + 5) * 0.5} fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="7" />
          <ellipse rx={P + 5} ry={(P + 5) * 0.5} fill="none" stroke={color} strokeWidth="2.4" />
        </>
      )}
      {capture && <ellipse rx={P + 9} ry={(P + 9) * 0.5} fill="none" stroke={SIDE_C[capture.side]} strokeWidth="3" strokeDasharray="6 4" className="th-pulse" />}
      <g transform={`scale(${site.kind === 'slot' ? 1.1 : 1.3})`}>
        <Skin site={site} night={night ?? 0} uid={uid} />
      </g>
      {site.owner && <Flag side={site.owner} x={-P * 0.72} y={-P * 0.12} k={Math.min(1.25, 0.9 * k + 0.1)} />}
      {selected && <ellipse rx={P + 12} ry={(P + 12) * 0.5} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />}
      {target && <ellipse rx={P + 12} ry={(P + 12) * 0.5} fill="none" stroke="var(--target)" strokeWidth="2.6" className="th-pulse" />}
      {label && (
        <g transform={`translate(0,${plateY})`} pointerEvents="none">
          <rect x={-pw / 2} y={0} width={pw} height={17 * k} rx={4 * k} fill="#17130e" fillOpacity="0.86" stroke={selected || hovered ? '#fff' : color} strokeOpacity={site.owner ? 0.95 : 0.4} strokeWidth="1.1" />
          <rect x={-pw / 2} y={0} width={4 * k} height={17 * k} rx={2 * k} fill={site.owner ? color : 'transparent'} />
          <Icon x={-pw / 2 + 7 * k} y={3.5 * k} width={10 * k} height={10 * k} color={site.owner ? color : '#e9dcbd'} strokeWidth={2.4} />
          <text x={-pw / 2 + 20 * k} y={12.2 * k} fontSize={11.5 * k} fontWeight="700" fill="#fff8ea">
            {name}
          </text>
          {site.owner && (
            <g transform={`translate(${-pw / 2 + 4 * k},${19 * k})`}>
              <rect width={pw - 8 * k} height={3.6 * k} rx={1.8 * k} fill="#17130e" fillOpacity="0.8" />
              <rect width={(pw - 8 * k) * Math.max(0, Math.min(1, str))} height={3.6 * k} rx={1.8 * k} fill={str < 0.35 ? '#ff5b1f' : color} />
            </g>
          )}
          {capture && (
            <g transform={`translate(${-pw / 2 + 4 * k},${(site.owner ? 25 : 19) * k})`}>
              <rect width={pw - 8 * k} height={3.6 * k} rx={1.8 * k} fill="#17130e" fillOpacity="0.8" />
              <rect width={(pw - 8 * k) * capture.frac} height={3.6 * k} rx={1.8 * k} fill={SIDE_C[capture.side]} />
            </g>
          )}
        </g>
      )}
      {!label && capture && (
        <g transform={`translate(-16,${plateY})`} pointerEvents="none">
          <rect width={32} height={4} rx={2} fill="#17130e" fillOpacity="0.8" />
          <rect width={32 * capture.frac} height={4} rx={2} fill={SIDE_C[capture.side]} />
        </g>
      )}
      <ellipse rx={P + 8} ry={(P + 8) * 0.62} cy={-P * 0.2} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

export const UnitMark = memo(function UnitMark({ u, t, night = 0, selected, hovered, target, dim, label, zoomK, draggable, onDown, onEnter, onLeave }) {
  const r = 11 * zoomK;
  const Icon = glyph(u.glyph);
  const color = SIDE_C[u.side];
  const air = u.mobility === 'air';
  const moving = !!(u.leg || u.airTo);
  const flash = u.ruleFlash != null && t - u.ruleFlash < 2;
  const lift = air ? 9 : 0;
  return (
    <g transform={`translate(${u.pos.x},${u.pos.y})`} opacity={dim ? 0.4 : 1} style={{ transition: 'transform 0.68s linear, opacity 0.25s' }}>
      <ellipse cx={air ? 6 : 1.5} cy={air ? 10 : r * 0.85} rx={r * 0.95} ry={r * 0.36} fill="#120d06" opacity={air ? 0.28 : 0.35} />
      {moving && night > 0.3 && u.side !== 'npc' && <path d={`M0,0 L${Math.cos(u.heading - 0.35) * 50},${Math.sin(u.heading - 0.35) * 50} L${Math.cos(u.heading + 0.35) * 50},${Math.sin(u.heading + 0.35) * 50} Z`} fill="#fff4cf" opacity={0.22 * night} />}
      {u.clash != null && t - u.clash < 2 && (
        <g>
          <circle r={r + 10} fill="none" stroke="#ff5b1f" strokeWidth="2" className="th-pulse" />
          <path d={`M${r * 0.6},${-r * 1.6} l3,5 l-3,0 l3,5`} stroke="#ffd27d" strokeWidth="1.6" fill="none" className="wm-sparkle" />
        </g>
      )}
      <g transform={`translate(0,${-lift})`} className={air ? 'wm-bob' : undefined}>
        {moving && <path d={`M${Math.cos(u.heading) * (r + 5)},${Math.sin(u.heading) * (r + 5)} l${Math.cos(u.heading + 2.5) * 6},${Math.sin(u.heading + 2.5) * 6} M${Math.cos(u.heading) * (r + 5)},${Math.sin(u.heading) * (r + 5)} l${Math.cos(u.heading - 2.5) * 6},${Math.sin(u.heading - 2.5) * 6}`} stroke={color} strokeWidth="2.6" strokeLinecap="round" />}
        <path d={framePath(u.side, r)} fill="#0e1118" transform="translate(0,1.6)" opacity="0.6" />
        <path d={framePath(u.side, r)} fill={color} stroke="#0e1118" strokeWidth="1.8" />
        <path d={framePath(u.side, r * 0.78)} fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
        <Icon x={-r * 0.58} y={-r * 0.58} width={r * 1.16} height={r * 1.16} color="#ffffff" strokeWidth={2.6} />
        {u.task && (
          <circle r={r * 1.42} fill="none" stroke="#ffffff" strokeWidth="2.4" strokeDasharray={`${(u.task.prog / u.task.total) * 2 * Math.PI * r * 1.42} 999`} transform="rotate(-90)" strokeLinecap="round" />
        )}
        {u.doctrine && (
          <g transform={`translate(${r * 1.15},${-r * 1.05})`}>
            <circle r="5.5" fill={flash ? '#fff' : '#17130e'} stroke="#fff" strokeWidth="1" />
            <text textAnchor="middle" y="3" fontSize="7.5" className="mod-mono" fill={flash ? '#17130e' : '#fff'}>
              ƒ
            </text>
          </g>
        )}
        {selected && <circle r={r * 1.7} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="4 3" />}
        {target && <circle r={r * 1.7} fill="none" stroke="var(--target)" strokeWidth="2.6" className="th-pulse" />}
        <g transform={`translate(${-r},${r + 4})`}>
          <rect width={r * 2} height={3.4} rx={1.7} fill="#17130e" fillOpacity="0.85" />
          <rect width={r * 2 * Math.max(0, u.strength / 100)} height={3.4} rx={1.7} fill={u.strength < 35 ? '#ff5b1f' : u.side === 'player' ? '#62ffb6' : color} />
        </g>
      </g>
      {label && (
        <g transform={`translate(0,${r + 12 - lift})`} pointerEvents="none">
          <rect x={-(u.name.length * 3.3 + 6) * Math.min(1.2, zoomK)} y={0} width={(u.name.length * 6.6 + 12) * Math.min(1.2, zoomK)} height={14 * Math.min(1.2, zoomK)} rx={3} fill="#17130e" fillOpacity="0.8" />
          <text x={0} y={10.5 * Math.min(1.2, zoomK)} textAnchor="middle" fontSize={10.5 * Math.min(1.2, zoomK)} fontWeight="700" fill="#fff8ea">
            {u.name}
          </text>
        </g>
      )}
      <circle r={r + 9} cy={-lift} fill="transparent" className={draggable ? 'th-drag' : 'th-hit'} onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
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
