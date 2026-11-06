// PLATFORM · Theatre map layers, in the game-map register.
//
// Bottom to top: painted land (canvas, see paint.js) → water life → hex grid
// and region borders → territory (fills, glowing holder borders, flip waves)
// → roads and bridges → land labels → region names → fog → weather.
// Every layer is generic: it draws whatever geography and holders the
// content and the engine produce.

import { memo, useEffect, useMemo, useRef } from 'react';
import { paintLand, paintedLand, PAINT_K } from './paint';
import { territoryPaths } from './hex';
import { pathOf } from './terrain';

const SIDE = { player: 'var(--side-player)', enemy: 'var(--side-enemy)', npc: 'var(--side-npc)' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const Defs = memo(function Defs({ uid }) {
  return (
    <defs>
      <marker id={`${uid}-arrow-threat`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--ln-threat)" />
      </marker>
      <marker id={`${uid}-arrow-plan`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="#ffffff" />
      </marker>
      <marker id={`${uid}-arrow-intent`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 Z" fill="var(--side-enemy)" />
      </marker>
      <pattern id={`${uid}-hatch-c`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="5" height="10" fill="var(--side-player)" fillOpacity="0.32" />
        <rect x="5" width="5" height="10" fill="var(--side-enemy)" fillOpacity="0.32" />
      </pattern>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.85" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="75%">
        <stop offset="0.7" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.32" />
      </radialGradient>
      <radialGradient id={`${uid}-cloud`}>
        <stop offset="0" stopColor="#ffffff" stopOpacity="0.92" />
        <stop offset="0.7" stopColor="#eef2f6" stopOpacity="0.75" />
        <stop offset="1" stopColor="#dfe6ee" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-shadow`}>
        <stop offset="0" stopColor="#0b1a26" stopOpacity="0.35" />
        <stop offset="1" stopColor="#0b1a26" stopOpacity="0" />
      </radialGradient>
      <filter id={`${uid}-soft`} x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
});

/**
 * The painted land as an HTML canvas behind the SVG, moved with a CSS
 * transform so panning and zooming never re-encode an image. Night and dusk
 * tint the paint itself, so everything drawn above it stays crisp.
 */
export function LandCanvas({ land, tf, night = 0 }) {
  const ref = useRef(null);
  const nq = Math.round(night * 20) / 20;
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const src = paintLand(land);
    const ctx = cv.getContext('2d');
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(src, 0, 0);
    const dusk = nq > 0 && nq < 0.85 ? clamp(1 - Math.abs(nq - 0.38) / 0.4) : 0;
    if (dusk > 0) {
      ctx.fillStyle = `rgba(255,150,70,${dusk * 0.14})`;
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
    if (nq > 0) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(42,58,112,${nq * 0.72})`;
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = 'source-over';
    }
  }, [land, nq]);
  return (
    <canvas
      ref={ref}
      width={Math.round(land.W * PAINT_K)}
      height={Math.round(land.H * PAINT_K)}
      aria-hidden
      className="absolute left-0 top-0 pointer-events-none"
      style={{ width: land.W, height: land.H, transformOrigin: '0 0', transform: tf, boxShadow: '0 0 0 2px rgba(0,0,0,0.5), 0 30px 80px rgba(0,0,0,0.55)' }}
    />
  );
}

/** Small moving things on the water: wave ticks on the sea, a slow current on rivers. */
export const WaterLife = memo(function WaterLife({ geo, night = 0 }) {
  const { land } = geo;
  const waves = useMemo(() => {
    const { landDist } = paintedLand(land);
    const out = [];
    let n = 0;
    for (let y = 30; y < land.H && out.length < 46; y += 52)
      for (let x = 20; x < land.W && out.length < 46; x += 64) {
        n++;
        const jx = x + ((n * 37) % 30);
        const jy = y + ((n * 53) % 24);
        if (land.isWater(jx, jy) !== 1) continue;
        const d = landDist[land.cellOf(jx, jy)];
        if (d < 1.6 || d > 12) continue;
        out.push({ x: jx, y: jy, k: n });
      }
    return out;
  }, [land]);
  return (
    <g pointerEvents="none" opacity={1 - night * 0.5}>
      {waves.map((w) => (
        <path key={w.k} d={`M${w.x},${w.y} q4,-3.5 8,0 t8,0`} fill="none" stroke="#f2fbff" strokeWidth="1.4" strokeLinecap="round" className="wm-wave" style={{ animationDelay: `${(w.k % 9) * 0.55}s` }} />
      ))}
      {land.rivers.map((r, i) => (
        <path key={i} d={pathOf(r.pts, false)} fill="none" stroke="#e6f7ff" strokeOpacity="0.55" strokeWidth="1.1" className="wm-river" />
      ))}
    </g>
  );
});

/** Names on the land: peaks, rivers, lakes, the sea. */
export const LandLabels = memo(function LandLabels({ geo, pack, uid }) {
  const { land } = geo;
  const water = { fill: '#f1fbff', stroke: '#2a6a8e', strokeWidth: 3, paintOrder: 'stroke', fontStyle: 'italic', style: { fontFamily: 'var(--xp-serif)' } };
  const sea = land.sea;
  const seaName = pack.world?.seaName ?? sea?.name;
  const seaPos = sea && (sea.edge === 'south' ? { x: land.W * 0.3, y: land.H - 24, r: 0 } : sea.edge === 'north' ? { x: land.W * 0.5, y: 30, r: 0 } : sea.edge === 'west' ? { x: 30, y: land.H * 0.5, r: -90 } : { x: land.W - 30, y: land.H * 0.5, r: 90 });
  return (
    <g pointerEvents="none">
      {land.rivers.map((r, i) =>
        r.name ? (
          <g key={`r${i}`}>
            <path id={`${uid}-river-${i}`} d={pathOf(r.pts, false)} fill="none" stroke="none" />
            <text fontSize="12" letterSpacing="1.5" dy="-9" {...water}>
              <textPath href={`#${uid}-river-${i}`} startOffset="24%">
                {r.name}
              </textPath>
            </text>
          </g>
        ) : null
      )}
      {land.lakes.map((l, i) =>
        l.name ? (
          <text key={`l${i}`} x={l.x} y={l.y + 4} textAnchor="middle" fontSize="12" {...water}>
            {l.name}
          </text>
        ) : null
      )}
      {seaName && seaPos && (
        <text x={seaPos.x} y={seaPos.y} transform={seaPos.r ? `rotate(${seaPos.r} ${seaPos.x} ${seaPos.y})` : undefined} textAnchor="middle" fontSize="16" letterSpacing="7" {...water} strokeWidth="3.5">
          {seaName}
        </text>
      )}
      {land.peaks
        .filter((p) => p.name)
        .map((p, i) => (
          <g key={`p${i}`} transform={`translate(${p.x},${p.y})`}>
            <text y="30" textAnchor="middle" fontSize="12" fontWeight="700" letterSpacing="1.2" fill="#fffaf0" stroke="#3b2c1c" strokeWidth="3.2" paintOrder="stroke">
              {p.name}
            </text>
            <text y="43" textAnchor="middle" className="mod-mono" fontSize="9.5" fill="#f3e7cf" stroke="#3b2c1c" strokeWidth="2.6" paintOrder="stroke">
              {p.m.toLocaleString('id-ID')} m
            </text>
          </g>
        ))}
    </g>
  );
});

/** The board: a faint hex grid on land and dashed region borders. */
export const HexGrid = memo(function HexGrid({ board, night = 0 }) {
  return (
    <g pointerEvents="none">
      <path d={board.grid} fill="none" stroke="#ffffff" strokeOpacity={0.07 - night * 0.03} strokeWidth="0.7" />
      <path d={board.regionEdges} fill="none" stroke="#2b2014" strokeOpacity="0.55" strokeWidth="3.4" strokeLinecap="round" />
      <path d={board.regionEdges} fill="none" stroke="#fff6e0" strokeOpacity="0.85" strokeWidth="1.4" strokeDasharray="6 5" strokeLinecap="round" />
    </g>
  );
});

/**
 * Territory: who holds which hexes. A soft fill, a glowing border where one
 * holder meets another, and a flash wave over hexes that just changed hands.
 */
export function Territory({ board, own, flips = [], uid, night = 0, hoverRegion }) {
  const paths = useMemo(() => territoryPaths(board, own), [board, own]);
  const order = ['npc', 'enemy', 'player'];
  const hov = hoverRegion && board.regions[hoverRegion];
  return (
    <g pointerEvents="none">
      {order.map((o) => paths.fill[o] && <path key={`f${o}`} d={paths.fill[o]} fill={SIDE[o]} fillOpacity={0.15 + night * 0.05} />)}
      {paths.fill.contested && <path d={paths.fill.contested} fill={`url(#${uid}-hatch-c)`} />}
      {hov && <path d={hov.fill} fill="#ffffff" fillOpacity="0.12" />}
      {order.map((o) => paths.edge[o] && <path key={`g${o}`} d={paths.edge[o]} fill="none" stroke={SIDE[o]} strokeOpacity="0.55" strokeWidth="11" strokeLinecap="round" filter={`url(#${uid}-soft)`} />)}
      {order.map((o) => paths.edge[o] && <path key={`c${o}`} d={paths.edge[o]} fill="none" stroke="#0e1118" strokeOpacity="0.55" strokeWidth="5.6" strokeLinecap="round" />)}
      {order.map((o) => paths.edge[o] && <path key={`e${o}`} d={paths.edge[o]} fill="none" stroke={SIDE[o]} strokeWidth="3.2" strokeLinecap="round" />)}
      {order.map((o) => paths.edge[o] && <path key={`h${o}`} d={paths.edge[o]} fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.9" strokeLinecap="round" />)}
      {paths.edge.contested && <path d={paths.edge.contested} fill="none" stroke="#ffe08a" strokeWidth="2.4" strokeDasharray="5 4" strokeLinecap="round" />}
      {hov && <path d={hov.edge} fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />}
      {flips.map((f) => (
        <path key={f.key} d={board.poly(board.hexes[f.i])} fill={SIDE[f.o] ?? '#ffe08a'} className="th-flip" style={{ animationDelay: `${f.delay}ms` }} />
      ))}
    </g>
  );
}

/** Region names, game style: caps on the land, holder underneath. */
export function RegionLabels({ pack, geo, control, zoom, sideLabel }) {
  const k = clamp(1.25 / Math.sqrt(Math.max(0.5, zoom)), 0.75, 1.3);
  return (
    <g pointerEvents="none">
      {pack.regions.map((g) => {
        const a = geo.areas.areas.find((x) => x.id === g.id);
        const p = a?.label ?? { x: g.at[0], y: g.at[1] };
        const c = control[g.id];
        const o = c?.owner;
        const holder = o === 'contested' ? 'diperebutkan' : o ? sideLabel(o) : 'belum dikuasai';
        const col = o === 'contested' ? '#ffe08a' : o ? SIDE[o] : '#f6eedb';
        const stars = Math.max(1, Math.round((g.value ?? 1) * 2) / 2);
        return (
          <g key={g.id} transform={`translate(${p.x},${p.y}) scale(${k})`} opacity={zoom > 2.2 ? 0.55 : 0.95}>
            <text textAnchor="middle" fontSize="15" fontWeight="800" letterSpacing="3.2" fill="#fffaf0" stroke="#2a2016" strokeWidth="4" paintOrder="stroke" style={{ fontVariationSettings: "'wdth' 92" }}>
              {g.name.toUpperCase()}
            </text>
            <g transform="translate(0,15)">
              <text textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#fff8ea" stroke="#1c160f" strokeWidth="3" paintOrder="stroke">
                <tspan fill="#ffd36a">{'★'.repeat(Math.floor(stars))}{stars % 1 ? '☆' : ''}</tspan>
                <tspan dx="5" fill={col}>■</tspan>
                <tspan dx="3">{holder}</tspan>
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}

const ROAD = {
  highway: { w: 5, c: '#f6c76a', casing: 8.6, cc: '#5b3d1d' },
  road: { w: 3.4, c: '#f4e7c2', casing: 6, cc: '#6b5233' },
  track: { w: 2, c: '#f2e3b8', casing: 3.8, cc: 'rgba(90,66,34,0.55)', dash: '5 4' },
  rail: { w: 2, c: '#d9cbb0', casing: 5, cc: '#4b3a26' },
  sea: { w: 1.6, c: '#e8f6ff', casing: 0, dash: '9 7' },
  air: { w: 1.4, c: '#ffffff', casing: 0, dash: '2 6' },
};

/** Roads: the only always-on lines. Units move on them; bridges cross rivers. */
export function Roads({ geo, highlight, night = 0 }) {
  const edges = Object.values(geo.edges);
  return (
    <g pointerEvents="none" opacity={1 - night * 0.3}>
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        return st.casing ? <path key={`c${e.id}`} d={e.geo.d} stroke={st.cc} strokeOpacity="0.9" strokeWidth={st.casing} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={e.kind === 'track' ? st.dash : undefined} /> : null;
      })}
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        const hot = highlight?.has(e.id);
        return (
          <g key={e.id}>
            {hot && <path d={e.geo.d} stroke="#ffffff" strokeOpacity="0.55" strokeWidth={st.w + 7} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <path d={e.geo.d} stroke={hot ? '#ffffff' : st.c} strokeWidth={hot ? st.w + 1 : st.w} strokeDasharray={st.dash} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'stroke 0.2s' }} />
            {e.kind === 'highway' && !hot && <path d={e.geo.d} stroke="#fff3cf" strokeOpacity="0.8" strokeWidth="0.9" strokeDasharray="7 8" fill="none" />}
          </g>
        );
      })}
      {edges.flatMap((e) =>
        e.bridges.map((b, i) => (
          <g key={`${e.id}-b${i}`} transform={`translate(${b.x},${b.y}) rotate(${(b.ang * 180) / Math.PI})`}>
            <rect x={-b.len / 2 - 1} y={-6.2} width={b.len + 2} height={12.4} rx="2" fill="#3b2a18" opacity="0.5" transform="translate(1.5,2)" />
            <rect x={-b.len / 2} y={-5.2} width={b.len} height={10.4} rx="1.5" fill={e.kind === 'highway' ? '#d9cbb0' : '#b07d45'} stroke="#4a3220" strokeWidth="1" />
            {Array.from({ length: Math.max(2, Math.floor(b.len / 4)) }, (_, k) => (
              <line key={k} x1={-b.len / 2 + 2 + k * 4} x2={-b.len / 2 + 2 + k * 4} y1={-4.4} y2={4.4} stroke="#6b4a2a" strokeWidth="0.7" opacity="0.7" />
            ))}
            <path d={`M${-b.len / 2},-5.2 H${b.len / 2} M${-b.len / 2},5.2 H${b.len / 2}`} stroke="#f6ead0" strokeWidth="1.1" />
          </g>
        ))
      )}
    </g>
  );
}

/** A moving weather front: cloud bank with a ground shadow; rain unless it is fog. */
export function Weather({ w, uid }) {
  if (!w) return null;
  const fog = /fog|kabut/i.test(w.name ?? '');
  const drops = Array.from({ length: 30 }, (_, i) => ({ x: ((i * 73) % 100) / 100 - 0.5, y: ((i * 37) % 100) / 100 - 0.5 }));
  const puffs = [
    [0, 0, 0.62],
    [-0.42, 0.08, 0.46],
    [0.44, 0.1, 0.5],
    [-0.15, -0.22, 0.48],
    [0.22, -0.18, 0.44],
  ];
  return (
    <g transform={`translate(${w.x},${w.y})`} style={{ transition: 'transform 0.68s linear' }} pointerEvents="none">
      <ellipse cx={w.r * 0.18} cy={w.r * 0.3} rx={w.r * 1.05} ry={w.r * 0.7} fill={`url(#${uid}-shadow)`} />
      {!fog && (
        <g stroke="#dbeaf5" strokeOpacity="0.55" strokeWidth="1.3">
          {drops.map((d, i) => (
            <line key={i} x1={d.x * w.r * 1.6} y1={d.y * w.r * 1.2 + w.r * 0.15} x2={d.x * w.r * 1.6 - 5} y2={d.y * w.r * 1.2 + w.r * 0.15 + 13} className="th-rain" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />
          ))}
        </g>
      )}
      <g opacity={fog ? 0.55 : 0.68}>
        {puffs.map(([x, y, r], i) => (
          <circle key={i} cx={x * w.r} cy={y * w.r - w.r * 0.1} r={r * w.r} fill={`url(#${uid}-cloud)`} />
        ))}
      </g>
      <text y={-w.r * 0.55} textAnchor="middle" className="mod-mono" fontSize="11" letterSpacing="2" fill="#ffffff" stroke="#29404f" strokeWidth="3" paintOrder="stroke">
        {(w.name ?? 'CUACA').toUpperCase()}
      </text>
    </g>
  );
}

/** Fog of sight: what your sensors see is cut out of a cool dimness; ridges throw shadows. */
export function Fog({ geo, views, uid, night }) {
  return (
    <g pointerEvents="none">
      <mask id={`${uid}-fog`}>
        <rect x={-900} y={-900} width={geo.land.W + 1800} height={geo.land.H + 1800} fill="#fff" />
        {views.map((v) => (
          <path key={v.id} d={pathOf(v.pts, true)} fill="#000" />
        ))}
      </mask>
      <rect x={0} y={0} width={geo.land.W} height={geo.land.H} fill="#14202e" opacity={0.15 + (night ?? 0) * 0.14} mask={`url(#${uid}-fog)`} />
      {views.map((v) => (
        <path key={`o${v.id}`} d={pathOf(v.pts, true)} fill="none" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1.1" strokeDasharray="2 5" />
      ))}
    </g>
  );
}
