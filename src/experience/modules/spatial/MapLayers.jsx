// PLATFORM · Theatre base layers — a warm, illustrated topographic sheet.
// Everything is generated from the pack's abstract geography (terrain.js);
// nothing here is drawn by content.

import { memo, useMemo } from 'react';
import { pathOf } from './terrain';

const SIDE = { player: 'var(--side-player)', enemy: 'var(--side-enemy)', npc: 'var(--side-npc)' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ── the land picture (raster, generated once per pack) ────────────────────

const HYPS = [
  [0.0, [72, 66, 46]],
  [0.2, [86, 74, 47]],
  [0.4, [101, 83, 50]],
  [0.6, [112, 92, 62]],
  [0.8, [124, 110, 92]],
  [1.0, [170, 160, 146]],
];
function hyps(h) {
  for (let i = 1; i < HYPS.length; i++) {
    if (h <= HYPS[i][0]) {
      const [a, ca] = HYPS[i - 1];
      const [b, cb] = HYPS[i];
      const t = (h - a) / (b - a);
      return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
    }
  }
  return HYPS[HYPS.length - 1][1];
}
const hash = (x, y) => {
  let n = x * 374761393 + y * 668265263;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

const IMG = new WeakMap();
export function landImage(land) {
  if (IMG.has(land)) return IMG.get(land);
  const S = 2;
  const w = Math.round(land.W / S);
  const hgt = Math.round(land.H / S);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = hgt;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, hgt);
  const d = img.data;
  const ang = 0.55;
  for (let y = 0; y < hgt; y++)
    for (let x = 0; x < w; x++) {
      const wx = x * S;
      const wy = y * S;
      const k = land.cellOf(wx, wy);
      const wt = land.water[k];
      const h = land.heightAt(wx, wy);
      const gx = land.heightAt(wx + 5, wy) - land.heightAt(wx - 5, wy);
      const gy = land.heightAt(wx, wy + 5) - land.heightAt(wx, wy - 5);
      const shade = clamp(1 + (-gx - gy * 0.9) * 26, 0.42, 1.55);
      const edge = (hash(x * 3, y * 7) - 0.5) * 0.5;
      let c;
      if (wt === 1) {
        // sea: lighter shelf near the coast
        const shelf = clamp((h + 0.05) * 4 + 0.6);
        c = [20 + shelf * 14, 30 + shelf * 18, 38 + shelf * 18];
      } else if (wt === 2) c = [30, 46, 54];
      else {
        c = hyps(h);
        if (land.fieldAt(wx, wy) + edge > 0.5) {
          const u = wx * Math.cos(ang) + wy * Math.sin(ang);
          const v = -wx * Math.sin(ang) + wy * Math.cos(ang);
          const pid = hash(Math.floor(u / 26), Math.floor(v / 17));
          const dike = u % 26 < 1.4 || v % 17 < 1.2;
          c = dike ? [78, 70, 44] : pid < 0.33 ? [94, 92, 52] : pid < 0.66 ? [84, 82, 46] : [104, 98, 58];
        }
        if (land.forestAt(wx, wy) + edge > 0.5) {
          // canopy: clumps of crowns with a lit side and a shadow side
          const cx = Math.floor(wx / 6);
          const cy = Math.floor(wy / 6);
          const crown = hash(cx, cy);
          const lx = (wx % 6) - 3;
          const ly = (wy % 6) - 3;
          const lit = lx + ly < 0 ? 1.12 : 0.82;
          const tone = crown < 0.5 ? [52, 60, 36] : [62, 68, 40];
          c = [tone[0] * lit, tone[1] * lit, tone[2] * lit];
        }
        c = [c[0] * shade, c[1] * shade, c[2] * shade];
      }
      const n = (hash(x, y) - 0.5) * 7;
      const o = (y * w + x) * 4;
      d[o] = clamp(c[0] + n, 0, 255);
      d[o + 1] = clamp(c[1] + n, 0, 255);
      d[o + 2] = clamp(c[2] + n, 0, 255);
      d[o + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL('image/png');
  IMG.set(land, url);
  return url;
}

export const Defs = memo(function Defs({ uid }) {
  return (
    <defs>
      <marker id={`${uid}-arrow-threat`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--ln-threat)" />
      </marker>
      <marker id={`${uid}-arrow-plan`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#f4ecd8" />
      </marker>
      <marker id={`${uid}-arrow-intent`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--ln-threat)" />
      </marker>
      <pattern id={`${uid}-hatch-c`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4.5" height="9" fill="var(--side-player)" opacity="0.22" />
        <rect x="4.5" width="4.5" height="9" fill="var(--side-enemy)" opacity="0.22" />
      </pattern>
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="75%">
        <stop offset="0.62" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.5" />
      </radialGradient>
      <radialGradient id={`${uid}-cloud`}>
        <stop offset="0" stopColor="#c9d3dc" stopOpacity="0.32" />
        <stop offset="0.7" stopColor="#9aa7b3" stopOpacity="0.16" />
        <stop offset="1" stopColor="#9aa7b3" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
});

/** The sheet: picture, relief lines, water, peaks, and the printed frame. */
export const LandSheet = memo(function LandSheet({ geo, uid, pack }) {
  const { land } = geo;
  const href = useMemo(() => landImage(land), [land]);
  return (
    <g pointerEvents="none">
      <rect x={-900} y={-900} width={land.W + 1800} height={land.H + 1800} fill="#100f0d" />
      <image href={href} x={0} y={0} width={land.W} height={land.H} preserveAspectRatio="none" style={{ imageRendering: 'auto' }} />
      {/* contours */}
      <g fill="none">
        {land.contours.map((c, i) => (
          <path key={i} d={c.d} stroke={c.index ? 'rgba(28,18,8,0.55)' : 'rgba(28,18,8,0.3)'} strokeWidth={c.index ? 1.1 : 0.7} />
        ))}
      </g>
      {/* lakes */}
      {land.lakes.map((l, i) => (
        <g key={`l${i}`}>
          <text x={l.x} y={l.y + 4} textAnchor="middle" fontSize="11" fontStyle="italic" fill="#8fb4c4" style={{ fontFamily: 'var(--xp-serif)' }}>
            {l.name}
          </text>
        </g>
      ))}
      {/* rivers: widening downstream, gently flowing */}
      {land.rivers.map((r, i) => {
        const n = r.pts.length;
        const parts = [0, 0.33, 0.66].map((a, k) => r.pts.slice(Math.floor(a * n), Math.min(n, Math.floor((a + 0.34) * n) + 1)));
        const base = r.width ?? 1;
        return (
          <g key={`r${i}`}>
            {parts.map((p, k) => (
              <path key={k} d={pathOf(p, false)} stroke="#20343f" strokeWidth={(3 + k * 2.6) * base + 2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            {parts.map((p, k) => (
              <path key={`i${k}`} d={pathOf(p, false)} stroke="#4f7d92" strokeWidth={(3 + k * 2.6) * base} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            ))}
            <path d={pathOf(r.pts, false)} stroke="#9cc6d6" strokeOpacity="0.45" strokeWidth={1} strokeDasharray="3 14" fill="none" className="th-flow-slow" />
            <path id={`${uid}-river-${i}`} d={pathOf(r.pts, false)} fill="none" stroke="none" />
            {r.name && (
              <text fontSize="11.5" fontStyle="italic" fill="#9cc6d6" letterSpacing="1.5" style={{ fontFamily: 'var(--xp-serif)' }} dy="-8">
                <textPath href={`#${uid}-river-${i}`} startOffset="22%">
                  {r.name}
                </textPath>
              </text>
            )}
          </g>
        );
      })}
      {/* sea name */}
      {land.sea && <SeaLabel land={land} name={pack.world?.seaName ?? pack.world?.sea?.name} />}
      {/* peaks */}
      {land.peaks
        .filter((p) => p.name)
        .map((p, i) => (
          <g key={`p${i}`} transform={`translate(${p.x},${p.y})`}>
            <path d="M0,-7 L6,4 L-6,4 Z" fill="#2b2117" stroke="#e9dcc0" strokeWidth="1" />
            <text y="19" textAnchor="middle" fontSize="13" fontStyle="italic" fill="#f6ead0" style={{ fontFamily: 'var(--xp-serif)' }} stroke="#2a1f14" strokeWidth="3" paintOrder="stroke">
              {p.name}
            </text>
            <text y="32" textAnchor="middle" className="mod-mono" fontSize="10" fill="#e3d4b3" stroke="#2a1f14" strokeWidth="2.6" paintOrder="stroke">
              {p.m.toLocaleString('id-ID')} m
            </text>
          </g>
        ))}
    </g>
  );
});

function SeaLabel({ land, name }) {
  const s = land.sea;
  const pos = s.edge === 'south' ? { x: land.W * 0.32, y: land.H - 26 } : s.edge === 'north' ? { x: land.W * 0.5, y: 34 } : s.edge === 'west' ? { x: 34, y: land.H * 0.5 } : { x: land.W - 34, y: land.H * 0.5 };
  const rot = s.edge === 'west' || s.edge === 'east' ? -90 : 0;
  return (
    <text x={pos.x} y={pos.y} transform={`rotate(${rot} ${pos.x} ${pos.y})`} textAnchor="middle" fontSize="13" fontStyle="italic" letterSpacing="6" fill="#6f95a6" style={{ fontFamily: 'var(--xp-serif)' }}>
      {(name ?? 'L A U T').toUpperCase()}
    </text>
  );
}

/** Printed frame around the sheet: graticule ticks, scale, north. */
export const SheetFrame = memo(function SheetFrame({ geo, pack }) {
  const { W, H } = geo.land;
  const ticks = [];
  for (let x = 0; x <= W; x += 100) ticks.push(<line key={`t${x}`} x1={x} x2={x} y1={0} y2={x % 500 ? 6 : 12} />, <line key={`b${x}`} x1={x} x2={x} y1={H} y2={H - (x % 500 ? 6 : 12)} />);
  for (let y = 0; y <= H; y += 100) ticks.push(<line key={`l${y}`} x1={0} x2={y % 500 ? 6 : 12} y1={y} y2={y} />, <line key={`r${y}`} x1={W} x2={W - (y % 500 ? 6 : 12)} y1={y} y2={y} />);
  return (
    <g pointerEvents="none">
      <rect x={0} y={0} width={W} height={H} fill="none" stroke="#e9dcc0" strokeOpacity="0.55" strokeWidth="1.4" />
      <rect x={-6} y={-6} width={W + 12} height={H + 12} fill="none" stroke="#e9dcc0" strokeOpacity="0.25" />
      <g stroke="#e9dcc0" strokeOpacity="0.6" strokeWidth="1">{ticks}</g>
      <g transform={`translate(${W - 190},${H - 34})`}>
        <rect x="-10" y="-20" width="190" height="44" fill="#14110d" fillOpacity="0.78" stroke="#e9dcc0" strokeOpacity="0.3" />
        <rect x="0" y="0" width="40" height="5" fill="#efe3c8" />
        <rect x="40" y="0" width="40" height="5" fill="none" stroke="#efe3c8" />
        <rect x="80" y="0" width="40" height="5" fill="#efe3c8" />
        <text x="0" y="-6" className="mod-mono" fontSize="9" fill="#d8c9a9">
          {pack.world?.scale ?? '1 : 50.000'}
        </text>
        <text x="0" y="17" className="mod-mono" fontSize="8.5" fill="#a89a7e">
          0
        </text>
        <text x="120" y="17" textAnchor="middle" className="mod-mono" fontSize="8.5" fill="#a89a7e">
          5 km
        </text>
        <g transform="translate(160,-2)">
          <path d="M0,-12 L5,4 L0,0 L-5,4 Z" fill="#efe3c8" />
          <text y="16" textAnchor="middle" className="mod-mono" fontSize="9" fill="#efe3c8">
            U
          </text>
        </g>
      </g>
    </g>
  );
});

/** Areas: grown over the terrain. Control reads as a border that glows
 *  inward in the holder's colour — never a flat slab over the land. */
export function Areas({ geo, control, uid, lens, hoverRegion }) {
  const strong = lens === 'influence';
  return (
    <g pointerEvents="none" clipPath={`url(#${uid}-sheet)`}>
      <defs>
        <clipPath id={`${uid}-sheet`}>
          <rect x={0} y={0} width={geo.land.W} height={geo.land.H} />
        </clipPath>
        {geo.areas.areas.map((a) => (
          <clipPath key={a.id} id={`${uid}-area-${a.id}`}>
            <path d={a.d} />
          </clipPath>
        ))}
      </defs>
      {geo.areas.areas.map((a) => {
        const ctl = control[a.id];
        const owner = ctl?.owner;
        const contested = owner === 'contested';
        const color = contested ? 'var(--ln-threat)' : owner ? SIDE[owner] : null;
        const dom = owner && !contested ? Math.max(ctl[owner] ?? 0.5, 0.4) : 0.5;
        return (
          <g key={a.id}>
            {color && (
              <g clipPath={`url(#${uid}-area-${a.id})`}>
                {contested && <path d={a.d} fill={`url(#${uid}-hatch-c)`} fillOpacity={strong ? 0.9 : 0.45} />}
                {!contested && <path d={a.d} fill={color} fillOpacity={strong ? 0.12 + dom * 0.1 : 0.03 + dom * 0.03} style={{ transition: 'fill-opacity 0.8s' }} />}
                <path d={a.d} fill="none" stroke={color} strokeOpacity={(strong ? 0.42 : 0.24) * (0.6 + dom * 0.6)} strokeWidth={strong ? 34 : 24} strokeLinejoin="round" style={{ transition: 'stroke-opacity 0.8s' }} />
                <path d={a.d} fill="none" stroke={color} strokeOpacity={strong ? 0.95 : 0.75} strokeWidth="2.6" strokeLinejoin="round" strokeDasharray={contested ? '6 4' : undefined} />
              </g>
            )}
            <path d={a.d} fill="none" stroke="#f4ecd8" strokeOpacity={hoverRegion === a.id ? 0.9 : 0.5} strokeWidth={hoverRegion === a.id ? 1.6 : 1} strokeDasharray="8 4 1.5 4" strokeLinejoin="round" />
          </g>
        );
      })}
    </g>
  );
}

export function RegionLabels({ pack, geo, control, zoom }) {
  return (
    <g pointerEvents="none">
      {pack.regions.map((g) => {
        const ctl = control[g.id];
        const owner = ctl?.owner;
        const color = owner && owner !== 'contested' ? SIDE[owner] : owner === 'contested' ? 'var(--ln-threat)' : '#d9c9a8';
        const fs = Math.max(11, 14 / Math.sqrt(zoom));
        const at = geo.areas.areas.find((a) => a.id === g.id)?.label ?? { x: g.at[0], y: g.at[1] };
        return (
          <g key={g.id} transform={`translate(${at.x},${at.y})`}>
            <text textAnchor="middle" fontSize={fs} letterSpacing="3.5" fill="#f4ecd8" fillOpacity="0.9" stroke="#1d160e" strokeWidth="3" strokeOpacity="0.75" paintOrder="stroke" style={{ fontFamily: 'var(--xp-sans)', fontWeight: 600, fontVariationSettings: "'wdth' 110" }}>
              {g.name.toUpperCase()}
            </text>
            <text y={fs + 2} textAnchor="middle" className="mod-mono" fontSize={fs * 0.72} fill={color} stroke="#1d160e" strokeWidth="2.6" paintOrder="stroke">
              {owner === 'contested' ? 'DIPEREBUTKAN' : owner ? `${Math.round((ctl[owner] ?? 0) * 100)}% ${owner === 'player' ? 'KITA' : owner === 'enemy' ? 'LAWAN' : 'NETRAL'}` : 'BELUM DIPEGANG'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

const ROAD = {
  highway: { w: 3, c: '#e7b866', casing: 6.4, cc: '#2a1d10' },
  road: { w: 1.9, c: '#efe3c8', casing: 4.4, cc: '#2a1d10' },
  track: { w: 1.2, c: '#d8c9a9', casing: 0, dash: '4 3' },
  rail: { w: 1.6, c: '#c9bda3', casing: 4, cc: '#2a1d10' },
  sea: { w: 1.4, c: '#8fb4c4', casing: 0, dash: '8 6' },
  air: { w: 1.1, c: '#c9bda3', casing: 0, dash: '2 5' },
};

/** Paths: the only always-on lines. Bridges where they cross water. */
export function Roads({ geo, highlight }) {
  const edges = Object.values(geo.edges);
  return (
    <g pointerEvents="none">
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        return st.casing ? <path key={`c${e.id}`} d={e.geo.d} stroke={st.cc} strokeOpacity="0.85" strokeWidth={st.casing} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null;
      })}
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        const hot = highlight?.has(e.id);
        return <path key={e.id} d={e.geo.d} stroke={hot ? '#ffffff' : st.c} strokeWidth={hot ? st.w + 1 : st.w} strokeDasharray={st.dash} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'stroke 0.2s' }} />;
      })}
      {edges.flatMap((e) =>
        e.bridges.map((b, i) => (
          <g key={`${e.id}-b${i}`} transform={`translate(${b.x},${b.y}) rotate(${(b.ang * 180) / Math.PI})`}>
            <rect x={-b.len / 2} y={-4.2} width={b.len} height={8.4} fill="#2a1d10" />
            <rect x={-b.len / 2} y={-2.6} width={b.len} height={5.2} fill={e.kind === 'highway' ? '#e7b866' : '#efe3c8'} />
            <path d={`M${-b.len / 2 - 3},-5.5 L${-b.len / 2},-4 H${b.len / 2} L${b.len / 2 + 3},-5.5 M${-b.len / 2 - 3},5.5 L${-b.len / 2},4 H${b.len / 2} L${b.len / 2 + 3},5.5`} stroke="#efe3c8" strokeWidth="0.9" fill="none" />
          </g>
        ))
      )}
    </g>
  );
}

/** Evening and night: the land darkens, settlements light up above it. */
export function Night({ geo, night }) {
  if (!night) return null;
  return <rect x={-900} y={-900} width={geo.land.W + 1800} height={geo.land.H + 1800} fill="#101a36" opacity={night * 0.42} style={{ mixBlendMode: 'multiply', transition: 'opacity 2s' }} pointerEvents="none" />;
}

/** A moving weather front (rain, valley fog). */
export function Weather({ w, uid }) {
  if (!w) return null;
  const drops = Array.from({ length: 26 }, (_, i) => ({ x: ((i * 73) % 100) / 100 - 0.5, y: ((i * 37) % 100) / 100 - 0.5 }));
  return (
    <g transform={`translate(${w.x},${w.y})`} style={{ transition: 'transform 0.68s linear' }} pointerEvents="none">
      <ellipse rx={w.r * 1.15} ry={w.r * 0.85} fill={`url(#${uid}-cloud)`} />
      <ellipse rx={w.r * 0.7} ry={w.r * 0.5} cx={w.r * 0.2} cy={-w.r * 0.1} fill={`url(#${uid}-cloud)`} />
      {/fog|kabut/i.test(w.name ?? '') ? null : (
        <g stroke="#cfe0ea" strokeOpacity="0.35" strokeWidth="1.1">
          {drops.map((d, i) => (
            <line key={i} x1={d.x * w.r * 1.6} y1={d.y * w.r * 1.2} x2={d.x * w.r * 1.6 - 5} y2={d.y * w.r * 1.2 + 13} className="th-rain" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />
          ))}
        </g>
      )}
      <text y={-w.r * 0.62} textAnchor="middle" className="mod-mono" fontSize="10" letterSpacing="2" fill="#dce8ef" stroke="#14110d" strokeWidth="2.6" paintOrder="stroke">
        {(w.name ?? 'CUACA').toUpperCase()}
      </text>
    </g>
  );
}

/** Fog of sight: what your sensors can see is cut out of the dimness — the
 *  holes follow the terrain, so ridges throw visible shadows. */
export function Fog({ geo, views, uid, night }) {
  return (
    <g pointerEvents="none">
      <mask id={`${uid}-fog`}>
        <rect x={-900} y={-900} width={geo.land.W + 1800} height={geo.land.H + 1800} fill="#fff" />
        {views.map((v) => (
          <path key={v.id} d={pathOf(v.pts, true)} fill="#000" />
        ))}
      </mask>
      <rect x={-900} y={-900} width={geo.land.W + 1800} height={geo.land.H + 1800} fill="#0c0905" opacity={0.2 + (night ?? 0) * 0.12} mask={`url(#${uid}-fog)`} />
      {views.map((v) => (
        <path key={`o${v.id}`} d={pathOf(v.pts, true)} fill="none" stroke="var(--side-player)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 5" />
      ))}
    </g>
  );
}
