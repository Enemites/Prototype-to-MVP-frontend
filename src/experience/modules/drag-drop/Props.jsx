// PLATFORM · Drag and Drop props — the object that stands at the back of each
// target pad, drawn in the Pabrik Hidup register (warm metal, lit windows,
// one lamp). Content only names the target's semantic `kind`; the platform
// owns the artwork:
//   zone → flag post on a marked plot     container → small depot with door
//   actor → desk with a person and screen  lane → conveyor/road with barrier
//   location → beacon tower on a hex tile   slot → rack with bays
//   category → drawer cabinet
// The lamp lights in the fit tone while a token is in hand, and in the
// target's own state (ok / bonus / clash) otherwise.

import { memo } from 'react';

const P = {
  wall: '#5a4f43',
  side: '#3f372f',
  roof: '#7a6f61',
  steel: '#a39d90',
  dark: '#231e1a',
  inner: '#120f0d',
  edge: 'rgba(237,232,221,0.22)',
  paper: '#ece6d8',
  win: '#ffd88a',
  winOff: '#2b2520',
  lampOff: '#3a332c',
};

export const TONE = { good: '#62ffb6', ink: '#ede8dd', warn: '#ffc24b', bad: '#ff5b1f', info: '#8fb3ff', off: '#5f564c' };

function Lamp({ x, y, on, tone, blink }) {
  return (
    <g>
      {on && <circle cx={x} cy={y} r="9" fill={tone} opacity="0.3" />}
      <circle cx={x} cy={y} r="3.8" fill={on ? tone : P.lampOff} stroke="rgba(0,0,0,0.5)" className={blink ? 'wm-blink' : undefined} />
    </g>
  );
}

function Zone({ lit, tone, blink, n }) {
  return (
    <g>
      <polygon points="12,58 30,46 86,46 68,58" fill="#2f2924" stroke={P.edge} strokeWidth="0.6" />
      <polygon points="12,58 68,58 68,62 12,62" fill={P.dark} />
      <polygon points="68,58 86,46 86,50 68,62" fill="#1a1613" />
      {[[16, 56], [64, 56], [32, 47.5], [82, 47.5]].map(([x, y], i) => (
        <path key={i} d={`M${x - 4},${y} h8`} stroke="#ffc24b" strokeWidth="1.6" opacity="0.55" />
      ))}
      <line x1="48" y1="52" x2="48" y2="12" stroke={P.steel} strokeWidth="1.8" />
      <path className="wm-flag" d="M48.5,13 l20,4 l-20,5 z" fill={lit ? tone : '#c9bfa9'} opacity={lit ? 0.95 : 0.8} />
      <Lamp x={48} y={10} on={lit} tone={tone} blink={blink} />
      {n > 0 && <ellipse cx="48" cy="52.5" rx={6 + Math.min(n, 6)} ry="2.4" fill="rgba(0,0,0,0.35)" />}
    </g>
  );
}

function Container({ lit, tone, blink, n }) {
  return (
    <g>
      <polygon points="14,30 30,18 82,18 66,30" fill={P.roof} />
      <rect x="14" y="30" width="52" height="30" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="66,30 82,18 82,48 66,60" fill={P.side} />
      <rect x="22" y="38" width="22" height="22" fill={P.dark} />
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1="22" y1={41 + i * 4} x2="44" y2={41 + i * 4} stroke="rgba(237,232,221,0.12)" />
      ))}
      <rect x="49" y="36" width="11" height="8" rx="1" fill={n > 0 || lit ? P.win : P.winOff} opacity={n > 0 || lit ? 0.9 : 1} className="wm-house" />
      <rect x="70" y="30" width="6" height="7" fill={n > 1 ? P.win : P.winOff} opacity="0.75" className="wm-house" transform="skewY(-36)" style={{ transformBox: 'fill-box', transformOrigin: 'left top' }} />
      <line x1="74" y1="22" x2="74" y2="10" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={74} y={9} on={lit} tone={tone} blink={blink} />
    </g>
  );
}

function Actor({ lit, tone, blink, n }) {
  return (
    <g>
      <circle cx="40" cy="20" r="7.5" fill="#c9bfa9" />
      <path d="M27,40 q13,-16 26,0 z" fill="#8d8270" />
      <polygon points="12,44 26,36 84,36 70,44" fill={P.roof} />
      <rect x="12" y="44" width="58" height="16" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="70,44 84,36 84,52 70,60" fill={P.side} />
      <rect x="54" y="20" width="22" height="14" rx="1.5" fill={P.dark} stroke={P.steel} strokeWidth="1" />
      <rect x="56.5" y="22.5" width="17" height="9" fill={lit || n > 0 ? '#8fb3ff' : P.winOff} opacity={lit || n > 0 ? 0.75 : 1} className="wm-house" />
      <line x1="65" y1="34" x2="65" y2="38" stroke={P.steel} strokeWidth="1.5" />
      <Lamp x={20} y={14} on={lit} tone={tone} blink={blink} />
      <line x1="20" y1="18" x2="20" y2="36" stroke={P.steel} strokeWidth="1.2" />
    </g>
  );
}

function Lane({ lit, tone, blink }) {
  return (
    <g>
      <polygon points="6,60 26,40 92,40 72,60" fill="#2a2420" stroke={P.edge} strokeWidth="0.6" />
      <polygon points="6,60 72,60 72,64 6,64" fill={P.dark} />
      <path className="wm-march" d="M18,52 L82,48" stroke="#ffc24b" strokeWidth="2" strokeDasharray="6 8" opacity="0.6" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${30 + i * 16},45 l6,4 l-6,4`} fill="none" stroke="rgba(237,232,221,0.35)" strokeWidth="1.6" />
      ))}
      <rect x="76" y="20" width="4" height="24" fill={P.steel} />
      <rect x="40" y="22" width="38" height="4" rx="1" fill={lit ? tone : '#c9bfa9'} opacity="0.85" transform={lit ? 'rotate(-28 78 24)' : undefined} style={{ transition: 'transform 0.4s' }} />
      <Lamp x={78} y={14} on={lit} tone={tone} blink={blink} />
    </g>
  );
}

function Location({ lit, tone, blink, n }) {
  return (
    <g>
      <polygon points="20,52 32,44 64,44 76,52 64,60 32,60" fill="#3a332c" stroke={P.edge} strokeWidth="0.6" />
      <polygon points="20,52 32,60 64,60 76,52 76,56 64,64 32,64 20,56" fill={P.dark} />
      <polygon points="42,50 46,14 50,14 54,50" fill={P.side} />
      <polygon points="46,14 50,14 54,50 50,50" fill={P.wall} />
      {[24, 32, 40].map((y) => (
        <line key={y} x1={44.6 + (y - 14) * 0.11} y1={y} x2={51.4 - (y - 14) * -0.11} y2={y} stroke="rgba(0,0,0,0.35)" />
      ))}
      <rect x="44" y="40" width="8" height="6" fill={n > 0 || lit ? P.win : P.winOff} opacity="0.85" className="wm-house" />
      <Lamp x={48} y={11} on={lit || n > 0} tone={lit ? tone : '#ffc24b'} blink={blink || (!lit && n > 0)} />
      {lit && <circle cx="48" cy="11" r="15" fill="none" stroke={tone} strokeOpacity="0.35" />}
    </g>
  );
}

function Slot({ lit, tone, blink, n }) {
  return (
    <g>
      <polygon points="24,16 34,8 72,8 62,16" fill={P.roof} />
      <rect x="24" y="16" width="38" height="44" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="62,16 72,8 72,52 62,60" fill={P.side} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="28" y={20 + i * 13} width="30" height="10" fill={P.inner} />
          <circle cx="54" cy={25 + i * 13} r="1.6" fill={i < n ? '#62ffb6' : P.lampOff} />
        </g>
      ))}
      <Lamp x={67} y={4} on={lit} tone={tone} blink={blink} />
    </g>
  );
}

function Category({ lit, tone, blink, n }) {
  return (
    <g>
      <polygon points="22,20 32,12 74,12 64,20" fill={P.roof} />
      <rect x="22" y="20" width="42" height="40" fill={P.wall} stroke={P.edge} strokeWidth="0.6" />
      <polygon points="64,20 74,12 74,52 64,60" fill={P.side} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="26" y={23 + i * 12} width="34" height="10" fill={P.dark} stroke="rgba(237,232,221,0.12)" />
          <rect x="37" y={26 + i * 12} width="12" height="4" fill={P.paper} opacity={i < n ? 0.95 : 0.45} />
        </g>
      ))}
      <Lamp x={69} y={8} on={lit} tone={tone} blink={blink} />
    </g>
  );
}

const BY_KIND = { zone: Zone, container: Container, actor: Actor, lane: Lane, location: Location, slot: Slot, category: Category };

/** The diorama object for a target kind. */
export const Prop = memo(function Prop({ kind, lit, tone = TONE.ink, blink, n = 0, className }) {
  const C = BY_KIND[kind] ?? Zone;
  return (
    <svg viewBox="0 0 96 68" className={className} aria-hidden="true">
      <ellipse cx="48" cy="63" rx="40" ry="5" fill="rgba(0,0,0,0.35)" />
      <C lit={lit} tone={tone} blink={blink} n={n} />
    </svg>
  );
});
