// PLATFORM · Spatial: the pieces on the board.
//
// Everything here is drawn in screen pixels around its own foot (0,0), so a
// place looks the same size on a phone and on a desk. Roofs and flags carry the
// owner's colour; walls stay cream for everyone.

import { memo } from 'react';
import { spatialGlyph } from './icons';

export const TONE = {
  player: { main: '#1f6fe5', dark: '#1550b0', tile: '#a9cdfb', soft: '#d3e5fd' },
  enemy: { main: '#e2452c', dark: '#ab2d19', tile: '#fbb3a2', soft: '#fdd8ce' },
  npc: { main: '#8257d6', dark: '#5f3ba8', tile: '#d3c3f3', soft: '#e8dffa' },
  free: { main: '#b3a78f', dark: '#8c8069', tile: '#f1ebd9', soft: '#f1ebd9' },
};
const WALL = '#fff9ec';
const SIDE = '#e2d6bd';
const GLASS = '#7f8ea3';

function Block({ x, w, h, y = 0, roof, wall = WALL, side = SIDE, d = 9, rows = 0 }) {
  const dx = d * 0.8;
  const dy = d * 0.55;
  return (
    <g>
      <path d={`M${x + w},${y} l${dx},${-dy} v${-h} l${-dx},${dy} z`} fill={side} />
      <rect x={x} y={y - h} width={w} height={h} fill={wall} />
      <path d={`M${x},${y - h} l${dx},${-dy} h${w} l${-dx},${dy} z`} fill={roof} className="bd-fill" />
      {Array.from({ length: rows }, (_, r) => (
        <rect key={r} x={x + 2.4} y={y - h + 3.4 + r * 5} width={w - 4.8} height="2.1" rx="0.5" fill={GLASS} className="bd-window" />
      ))}
    </g>
  );
}

function House({ x, w, h, y = 0, roof, dark, d = 9 }) {
  const dx = d * 0.8;
  const dy = d * 0.55;
  const r = w * 0.48;
  return (
    <g>
      <path d={`M${x + w},${y} l${dx},${-dy} v${-h} l${-dx},${dy} z`} fill={SIDE} />
      <path d={`M${x},${y} h${w} v${-h} l${-w / 2},${-r} l${-w / 2},${r} z`} fill={WALL} />
      <path d={`M${x + w / 2},${y - h - r} l${dx},${-dy} l${w / 2 + 1.4},${r + 0.8} l${-dx},${dy} z`} fill={roof} className="bd-fill" />
      <path d={`M${x - 1.4},${y - h + 0.8} l${w / 2 + 1.4},${-r - 0.8} l${w / 2 + 1.4},${r + 0.8}`} fill="none" stroke={dark} strokeWidth="2" strokeLinejoin="round" className="bd-line" />
      <rect x={x + w / 2 - 1.9} y={y - h * 0.68} width="3.8" height={h * 0.68} fill={GLASS} className="bd-window" />
    </g>
  );
}

const flag = (t, x, y) => (
  <g className="bd-flag" style={{ transformOrigin: `${x}px ${y}px` }}>
    <path d={`M${x},${y} v-15`} stroke="#5a5142" strokeWidth="1.6" strokeLinecap="round" />
    <path d={`M${x},${y - 15} l10.5,3.4 l-10.5,3.8 z`} fill={t.main} className="bd-fill" />
  </g>
);

const MODELS = {
  hub: (t) => (
    <>
      <Block x={-20} w={27} h={14} roof={t.main} d={13} />
      <rect x={-15.5} y={-9} width="7" height="9" fill={GLASS} />
      <rect x={-5.5} y={-9} width="7" height="9" fill={GLASS} />
      <Block x={9} y={2} w={10} h={9} roof={t.dark} d={8} />
      {flag(t, -8, -19)}
    </>
  ),
  city: (t) => (
    <>
      <Block x={-2} y={-5} w={11} h={34} roof={t.main} rows={5} />
      <Block x={-17} y={-1} w={11} h={22} roof={t.dark} rows={3} />
      <Block x={9} y={2} w={10} h={14} roof={t.main} rows={2} />
      <Block x={-5} y={4} w={9} h={8} roof={t.dark} rows={1} />
    </>
  ),
  town: (t) => (
    <>
      <House x={-1} y={-6} w={12} h={11} roof={t.main} dark={t.dark} />
      <House x={-19} y={0} w={14} h={10} roof={t.main} dark={t.dark} />
      <House x={4} y={4} w={11} h={8} roof={t.main} dark={t.dark} />
    </>
  ),
  village: (t) => (
    <>
      <House x={-15} y={-1} w={13} h={8} roof={t.main} dark={t.dark} />
      <House x={3} y={3} w={11} h={7} roof={t.main} dark={t.dark} />
    </>
  ),
  market: (t) => (
    <>
      <Block x={-18} w={30} h={11} roof={t.dark} d={11} />
      <path d="M-21,-10 h36 l-3,8 h-30 z" fill="#fff" />
      {[-21, -9, 3].map((x) => (
        <path key={x} d={`M${x},-10 h6 l-0.6,8 h-4.6 z`} fill={t.main} className="bd-fill" />
      ))}
      {flag(t, 10, -16)}
    </>
  ),
  tower: (t) => (
    <>
      <path d="M-8,0 l4,-34 h8 l4,34 z" fill={WALL} />
      <path d="M2,0 l0,-34 h2 l4,34 z" fill={SIDE} />
      <path d="M-6.8,-10 l0.9,-7 h11.8 l0.9,7 z" fill={t.main} className="bd-fill" />
      <rect x={-6.5} y={-42} width="13" height="8" rx="1.5" fill={GLASS} className="bd-window" />
      <path d="M-8.5,-42 l8.5,-8 l8.5,8 z" fill={t.main} className="bd-fill" />
    </>
  ),
  radar: (t) => (
    <>
      <Block x={-13} w={20} h={10} roof={t.dark} d={10} />
      <path d="M-2,-15 v-8" stroke="#5a5142" strokeWidth="2.6" />
      <path d="M-14,-33 a13,13 0 0 0 21,11 z" fill={WALL} />
      <path d="M-14,-33 a13,13 0 0 0 21,11" fill="none" stroke={t.main} strokeWidth="3" strokeLinecap="round" className="bd-line" />
      <circle cx="1.5" cy="-33" r="2.4" fill={t.main} className="bd-fill" />
    </>
  ),
  slot: (t) => (
    <>
      <path d="M-15,-3 l10,-7 h22 l-10,7 z" fill="rgba(255,255,255,0.75)" stroke={t.dark} strokeWidth="1.6" strokeDasharray="4 3.2" strokeLinejoin="round" />
      <path d="M1,-9 v8 M-3.6,-5 h9.2" stroke={t.dark} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
};
const SKIN = { depot: 'hub', base: 'hub', warehouse: 'hub', port: 'hub', hub: 'hub', city: 'city', town: 'town', village: 'village', farm: 'village', market: 'market', tower: 'tower', radar: 'radar', slot: 'slot' };
/** How tall each model stands, so a bubble can sit right above it. */
export const TALL = { hub: 36, city: 46, town: 34, village: 26, market: 34, tower: 52, radar: 38, slot: 16 };
export const modelOf = (x) => (x.kind === 'slot' && !x.owner ? 'slot' : SKIN[x.skin] === 'slot' ? 'hub' : SKIN[x.skin] ?? (x.kind === 'hub' ? 'hub' : 'town'));

/** One place: ground plate, model, name. */
export const Place = memo(function Place({ model, owner, name, size = 1, rise }) {
  const t = TONE[owner ?? 'free'];
  const lines = splitName(name);
  return (
    <>
      <ellipse cx="2" cy="3" rx={27 * size} ry={12.5 * size} fill="rgba(50,38,18,0.2)" />
      <ellipse cx="0" cy="0" rx={26 * size} ry={12 * size} fill={t.soft} stroke={t.main} strokeWidth="2.4" className="bd-fill bd-line" />
      <g transform={`scale(${size})`}>
        <g className={rise ? 'bd-rise' : undefined} key={rise || 'still'}>
          {MODELS[model](t)}
        </g>
      </g>
      <text className="bd-name" y={12 * size + 15}>
        {lines.map((l, i) => (
          <tspan key={l} x="0" dy={i ? 13.5 : 0}>
            {l}
          </tspan>
        ))}
      </text>
    </>
  );
});

function splitName(name = '') {
  const w = name.split(' ');
  if (name.length < 12 || w.length < 2) return [name];
  const mid = Math.ceil(w.length / 2);
  return [w.slice(0, mid).join(' '), w.slice(mid).join(' ')];
}

/** A team: a pin with its trade on it. Its tip marks where it stands. */
export function Pin({ glyph, side, small }) {
  const Icon = spatialGlyph(glyph);
  const t = TONE[side] ?? TONE.free;
  const r = small ? 14 : 18;
  const s = small ? 15 : 20;
  return (
    <>
      <path d={`M0,0 C-4,-7 ${-r},${-r * 0.72} ${-r},${-r * 1.55} a${r},${r} 0 1 1 ${r * 2},0 C${r},${-r * 0.72} 4,-7 0,0 z`} fill={t.main} stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <Icon x={-s / 2} y={-r * 1.55 - s / 2} width={s} height={s} color="#fff" strokeWidth={2.1} />
    </>
  );
}
