// PLATFORM · Theatre map layers, Obsidian-Slate Architectural Tabletop register.
//
// Bottom to top: painted obsidian-slate land (canvas, see paint.js) → quiet
// water glints → whisper contours → hairline territory zones → satin roads and
// slate bridges → land labels → region names → atmospheric fog → weather.

import { memo, useEffect, useMemo, useRef } from 'react';
import { paintLand, paintedLand, PAINT_K } from './paint';
import { pathOf, along, isolines, chaikin } from './terrain';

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
      <radialGradient id={`${uid}-glow`}>
        <stop offset="0" stopColor="#ffe08a" stopOpacity="0.72" />
        <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="75%">
        <stop offset="0.72" stopColor="#04070c" stopOpacity="0" />
        <stop offset="1" stopColor="#04070c" stopOpacity="0.28" />
      </radialGradient>
      <radialGradient id={`${uid}-cloud`}>
        <stop offset="0" stopColor="#cdd8e6" stopOpacity="0.46" />
        <stop offset="0.7" stopColor="#9fb0c4" stopOpacity="0.28" />
        <stop offset="1" stopColor="#7c8ea4" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-shadow`}>
        <stop offset="0" stopColor="#050a12" stopOpacity="0.34" />
        <stop offset="1" stopColor="#050a12" stopOpacity="0" />
      </radialGradient>
      <filter id={`${uid}-soft`} x="-10%" y="-10%" width="120%" height="120%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
      <radialGradient id={`${uid}-tok-base`} cx="34%" cy="24%" r="76%">
        <stop offset="0%" stopColor="#1d2636" />
        <stop offset="100%" stopColor="#0d131d" />
      </radialGradient>
      <radialGradient id={`${uid}-tok-enemy`} cx="34%" cy="24%" r="76%">
        <stop offset="0%" stopColor="#281820" />
        <stop offset="100%" stopColor="#120b10" />
      </radialGradient>
      <linearGradient id={`${uid}-tok-sheen`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#e8f0fc" stopOpacity="0.16" />
        <stop offset="55%" stopColor="#e8f0fc" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
});

/** Paint `src` with gentle light-of-hour tint (keeps dawn/night maps luminous). */
function tint(ctx, src, nq) {
  const { width: w, height: h } = ctx.canvas;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(src, 0, 0);
  const dusk = nq > 0 && nq < 0.85 ? clamp(1 - Math.abs(nq - 0.38) / 0.4) : 0;
  if (dusk > 0) {
    ctx.fillStyle = `rgba(220,128,72,${dusk * 0.08})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (nq > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(34,52,92,${nq * 0.42})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

const BITMAP = typeof window !== 'undefined' && 'ImageBitmapRenderingContext' in window && typeof window.createImageBitmap === 'function';

/**
 * The painted land as an HTML canvas behind the SVG, moved with a CSS
 * transform so panning and zooming never re-encode an image.
 */
export function LandCanvas({ land, tf, night = 0 }) {
  const ref = useRef(null);
  const nq = Math.round(night * 20) / 20;
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return undefined;
    const src = paintLand(land);
    const out = BITMAP && cv.getContext('bitmaprenderer');
    if (!out) {
      tint(cv.getContext('2d'), src, nq);
      return undefined;
    }
    let live = true;
    if (typeof OffscreenCanvas === 'function') {
      const off = new OffscreenCanvas(cv.width, cv.height);
      const ctx = off.getContext('2d');
      if (ctx) {
        tint(ctx, src, nq);
        out.transferFromImageBitmap(off.transferToImageBitmap());
        return undefined;
      }
    }
    const tmp = document.createElement('canvas');
    tmp.width = cv.width;
    tmp.height = cv.height;
    tint(tmp.getContext('2d'), src, nq);
    window.createImageBitmap(tmp).then((bmp) => {
      if (live) out.transferFromImageBitmap(bmp);
      else bmp.close();
    });
    return () => {
      live = false;
    };
  }, [land, nq]);
  return (
    <canvas
      ref={ref}
      width={Math.round(land.W * PAINT_K)}
      height={Math.round(land.H * PAINT_K)}
      aria-hidden
      className="absolute left-0 top-0 pointer-events-none"
      style={{ width: land.W, height: land.H, transformOrigin: '0 0', transform: tf, boxShadow: '0 0 0 1px rgba(216,228,242,0.06)' }}
    />
  );
}

/** A world-sized vector sheet stacked over the canvas and moved with the same transform. */
export function Sheet({ geo, tf, clip = false, children }) {
  return (
    <svg
      aria-hidden
      className="absolute left-0 top-0 pointer-events-none"
      width={geo.W}
      height={geo.H}
      viewBox={`0 0 ${geo.W} ${geo.H}`}
      style={{ transformOrigin: '0 0', transform: tf, willChange: 'transform', overflow: clip ? 'hidden' : 'visible' }}
    >
      {children}
    </svg>
  );
}

/** Whisper-clean survey contours (half the density, zero dark drop-shadow noise). */
export const Contours = memo(function Contours({ geo, night = 0 }) {
  const { land } = geo;
  const { thin, index } = useMemo(() => {
    const { relief } = paintedLand(land);
    const a = [];
    const b = [];
    let n = 0;
    for (let lv = 0.05; lv < 0.98; lv += 0.06, n++) {
      for (const l of isolines(relief, land.gw, land.gh, lv)) {
        if (l.pts.length < 5) continue;
        (n % 4 === 3 ? b : a).push(pathOf(chaikin(l.pts, l.closed, 1), l.closed));
      }
    }
    return { thin: a.join(' '), index: b.join(' ') };
  }, [land]);
  const k = 1 - night * 0.25;
  return (
    <g pointerEvents="none" fill="none" strokeLinejoin="round">
      <path d={thin} stroke="#d8e4f2" strokeOpacity={0.055 * k} strokeWidth="0.7" />
      <path d={index} stroke="#d8e4f2" strokeOpacity={0.11 * k} strokeWidth="1.05" />
    </g>
  );
});

/** Quiet water glints: subtle wave ticks on the sea, soft current on rivers. */
export const WaterLife = memo(function WaterLife({ geo, night = 0 }) {
  const { land } = geo;
  const waves = useMemo(() => {
    const { landDist } = paintedLand(land);
    const out = [];
    let n = 0;
    for (let y = 30; y < land.H && out.length < 40; y += 56)
      for (let x = 20; x < land.W && out.length < 40; x += 72) {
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
    <g pointerEvents="none" opacity={1 - night * 0.4}>
      {waves.map((w) => (
        <path key={w.k} d={`M${w.x},${w.y} q4,-3 8,0 t8,0`} fill="none" stroke="rgba(143,193,216,0.28)" strokeWidth="1.1" strokeLinecap="round" className="wm-wave" style={{ animationDelay: `${(w.k % 9) * 0.55}s` }} />
      ))}
      {land.rivers.map((r, i) => (
        <path key={i} d={pathOf(r.pts, false)} fill="none" stroke="#8fc1d8" strokeOpacity="0.3" strokeWidth="0.9" className="wm-river" />
      ))}
    </g>
  );
});

/** Editorial land labels kept subordinate to clickable settlements. */
export const LandLabels = memo(function LandLabels({ geo, pack, uid }) {
  const { land } = geo;
  const water = { fill: 'rgba(154,198,226,0.44)', stroke: 'rgba(8,12,18,0.55)', strokeWidth: 2.4, paintOrder: 'stroke', fontStyle: 'italic', style: { fontFamily: 'var(--xp-serif)' } };
  const sea = land.sea;
  const seaName = pack.world?.seaName ?? sea?.name;
  const seaPos = sea && (sea.edge === 'south' ? { x: land.W * 0.3, y: land.H - 24, r: 0 } : sea.edge === 'north' ? { x: land.W * 0.5, y: 30, r: 0 } : sea.edge === 'west' ? { x: 30, y: land.H * 0.5, r: -90 } : { x: land.W - 30, y: land.H * 0.5, r: 90 });
  return (
    <g pointerEvents="none">
      {land.rivers.map((r, i) =>
        r.name ? (
          <g key={`r${i}`}>
            <path id={`${uid}-river-${i}`} d={pathOf(r.pts, false)} fill="none" stroke="none" />
            <text fontSize="11.5" letterSpacing="1.6" dy="-8" {...water}>
              <textPath href={`#${uid}-river-${i}`} startOffset="24%">
                {r.name}
              </textPath>
            </text>
          </g>
        ) : null
      )}
      {land.lakes.map((l, i) =>
        l.name ? (
          <text key={`l${i}`} x={l.x} y={l.y + 4} textAnchor="middle" fontSize="11.5" {...water}>
            {l.name}
          </text>
        ) : null
      )}
      {seaName && seaPos && (
        <text x={seaPos.x} y={seaPos.y} transform={seaPos.r ? `rotate(${seaPos.r} ${seaPos.x} ${seaPos.y})` : undefined} textAnchor="middle" fontSize="15" letterSpacing="7" {...water} strokeWidth="2.8">
          {seaName}
        </text>
      )}
      {land.peaks
        .filter((p) => p.name)
        .map((p, i) => (
          <g key={`p${i}`} transform={`translate(${p.x},${p.y})`}>
            <text y="24" textAnchor="middle" fontSize="11" fontWeight="500" letterSpacing="1.2" fill="rgba(218,228,242,0.44)" stroke="rgba(8,12,18,0.6)" strokeWidth="2.6" paintOrder="stroke" fontStyle="italic" style={{ fontFamily: 'var(--xp-serif)' }}>
              {p.name}
            </text>
            <text y="36" textAnchor="middle" className="mod-mono" fontSize="9" fill="rgba(218,228,242,0.32)" stroke="rgba(8,12,18,0.6)" strokeWidth="2.2" paintOrder="stroke">
              {p.m.toLocaleString('id-ID')} m
            </text>
          </g>
        ))}
    </g>
  );
});

/**
 * Serene territory zones: whisper-soft colour wash + crisp hairline borders
 * (thick 24px neon worms removed).
 */
export function Zones({ geo, control, uid, night = 0, hoverRegion }) {
  const areas = geo.areas.areas;
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id={`${uid}-hatch-c`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="10" fill="var(--side-player)" fillOpacity="0.22" />
          <rect x="5" width="5" height="10" fill="var(--side-enemy)" fillOpacity="0.22" />
        </pattern>
        {areas.map((a) => (
          <clipPath key={a.id} id={`${uid}-z-${a.id}`}>
            <path d={a.d} />
          </clipPath>
        ))}
      </defs>
      {areas.map((a) => {
        const o = control[a.id]?.owner;
        const col = o === 'contested' ? '#ffe08a' : SIDE[o];
        const hov = hoverRegion === a.id;
        return (
          <g key={a.id}>
            {o && o !== 'contested' && <path d={a.d} fill={col} fillOpacity={0.075 + night * 0.025} style={{ transition: 'fill 0.7s, fill-opacity 0.7s' }} />}
            {o === 'contested' && <path d={a.d} fill={`url(#${uid}-hatch-c)`} opacity="0.45" />}
            <path
              d={a.d}
              fill="none"
              stroke={o ? col : 'rgba(218,228,242,0.12)'}
              strokeOpacity={o ? 0.52 : 1}
              strokeWidth={o ? 1.2 : 0.9}
              strokeDasharray={o && o !== 'contested' ? undefined : '4 6'}
              clipPath={`url(#${uid}-z-${a.id})`}
              style={{ transition: 'stroke 0.7s' }}
            />
            {hov && <path d={a.d} fill="rgba(218,228,242,0.04)" stroke="rgba(230,238,248,0.45)" strokeWidth="1.4" clipPath={`url(#${uid}-z-${a.id})`} />}
          </g>
        );
      })}
    </g>
  );
}

/** Region names: quiet spaced mono caps. */
export function RegionLabels({ pack, geo, control, zoom, sideLabel }) {
  const k = clamp(1.2 / Math.sqrt(Math.max(0.5, zoom)), 0.8, 1.25);
  return (
    <g pointerEvents="none">
      {pack.regions.map((g) => {
        const a = geo.areas.areas.find((x) => x.id === g.id);
        const p = a?.label ?? { x: g.at[0], y: g.at[1] };
        const o = control[g.id]?.owner;
        const holder = o === 'contested' ? 'diperebutkan' : o ? sideLabel(o) : 'belum dikuasai';
        const col = o === 'contested' ? '#ffe08a' : o ? SIDE[o] : 'rgba(218,228,242,0.38)';
        return (
          <g key={g.id} transform={`translate(${p.x},${p.y}) scale(${k})`} opacity={zoom > 2.2 ? 0.45 : zoom > 1.25 ? 0.82 : 0.32}>
            <text textAnchor="middle" className="mod-mono" fontSize="10.5" letterSpacing="3.4" fill="rgba(226,234,244,0.6)" style={{ paintOrder: 'stroke', stroke: 'rgba(8,12,18,0.65)', strokeWidth: 2.6 }}>
              {g.name.toUpperCase()}
            </text>
            {zoom > 1.25 && (
              <text y="14" textAnchor="middle" className="mod-mono" fontSize="9.5" letterSpacing="1" fill={col} style={{ paintOrder: 'stroke', stroke: 'rgba(8,12,18,0.65)', strokeWidth: 2.6 }}>
                {o ? '● ' : '○ '}
                {holder} · nilai {String(g.value ?? 1).replace('.', ',')}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

const groundOf = (geo) => Object.values(geo.edges).filter((e) => e.kind !== 'sea' && e.kind !== 'air');

/** Clean satin road ribbons: recessed edge, smooth slate surface, crisp centerline. */
export const RoadBeds = memo(function RoadBeds({ geo, highlight, night = 0 }) {
  const edges = Object.values(geo.edges);
  const ground = groundOf(geo);
  const lamps = useMemo(() => {
    const out = [];
    for (const e of groundOf(geo)) {
      if (e.kind !== 'highway') continue;
      for (let d = 60; d < e.geo.length - 30; d += 120) out.push({ key: `${e.id}-${d}`, ...along(e.geo, d / e.geo.length) });
    }
    return out;
  }, [geo]);
  return (
    <g pointerEvents="none">
      {ground.map((e) => (
        <path key={`c${e.id}`} d={e.geo.d} stroke="rgba(6,9,14,0.52)" strokeWidth={e.kind === 'highway' ? 10.5 : e.kind === 'road' ? 7 : 3.5} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={e.kind === 'track' ? '3 4' : undefined} />
      ))}
      {ground.map((e) => (
        <path key={`s${e.id}`} d={e.geo.d} stroke={e.kind === 'highway' ? '#3b4452' : '#303846'} strokeWidth={e.kind === 'highway' ? 6.4 : e.kind === 'road' ? 4.2 : 0} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {ground.map((e) => (
        <path key={`m${e.id}`} d={e.geo.d} stroke={e.kind === 'highway' ? 'rgba(226,234,244,0.24)' : 'rgba(226,234,244,0.16)'} strokeWidth={e.kind === 'track' ? 1.1 : 0.85} strokeDasharray={e.kind === 'highway' ? '8 10' : e.kind === 'road' ? '5 9' : '2 5'} fill="none" />
      ))}
      {edges
        .filter((e) => e.kind === 'sea' || e.kind === 'air')
        .map((e) => (
          <path key={`x${e.id}`} d={e.geo.d} stroke="rgba(143,193,216,0.34)" strokeWidth="1.2" strokeDasharray={e.kind === 'sea' ? '9 7' : '2 6'} fill="none" />
        ))}
      {edges.map((e) =>
        highlight?.has(e.id) ? (
          <g key={`h${e.id}`}>
            <path d={e.geo.d} stroke="#ffe08a" strokeOpacity="0.22" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={e.geo.d} stroke="#ffe08a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null
      )}
      {lamps.map((l) => (
        <g key={l.key} transform={`translate(${l.x + Math.sin(l.ang) * 7.5},${l.y - Math.cos(l.ang) * 7.5})`}>
          {night > 0.3 && <circle r="8" fill="#ffe08a" opacity={0.12 * night} />}
          <circle r="1.4" fill={night > 0.3 ? '#ffe08a' : 'rgba(226,234,244,0.28)'} />
        </g>
      ))}
    </g>
  );
});

/** Decorative traffic kept exported for compatibility (omitted in Theatre). */
export const Traffic = memo(function Traffic({ geo, night = 0 }) {
  return (
    <g pointerEvents="none">
      {groundOf(geo)
        .filter((e) => e.kind !== 'track' && e.geo.length > 120)
        .map((e, i) => (
          <g key={`car${e.id}`}>
            <animateMotion dur={`${Math.max(9, e.geo.length / 26)}s`} repeatCount="indefinite" path={e.geo.d} rotate="auto" begin={`${-(i * 3.7) % 9}s`} keyPoints={i % 2 ? '1;0' : '0;1'} keyTimes="0;1" calcMode="linear" />
            {night > 0.25 && <path d="M5,-2 L22,-6 L22,6 L5,2 Z" fill="#fff4cf" opacity={0.18 * night} />}
            <rect x="-6" y="-2.6" width="11" height="5.2" rx="1.6" fill={i % 3 === 1 ? '#a5503f' : i % 3 === 2 ? '#5f6b78' : '#c9c1ae'} opacity="0.9" />
            <rect x="1" y="-2.2" width="3" height="4.4" rx="0.8" fill="rgba(0,0,0,0.4)" />
          </g>
        ))}
    </g>
  );
});

/** Clean slate bridges with crisp steel rails. */
export const Bridges = memo(function Bridges({ geo }) {
  const edges = Object.values(geo.edges);
  return (
    <g pointerEvents="none">
      {edges.flatMap((e) =>
        e.bridges.map((b, i) => (
          <g key={`${e.id}-b${i}`} transform={`translate(${b.x},${b.y}) rotate(${(b.ang * 180) / Math.PI})`}>
            <rect x={-b.len / 2 - 1} y={-5.5} width={b.len + 2} height={11} rx="1.5" fill="#05080d" opacity="0.45" transform="translate(1.5,2)" />
            <rect x={-b.len / 2} y={-4.5} width={b.len} height={9} rx="1.2" fill="#495464" stroke="#141922" strokeWidth="0.85" />
            <path d={`M${-b.len / 2},-4.5 H${b.len / 2} M${-b.len / 2},4.5 H${b.len / 2}`} stroke="#9aa8ba" strokeWidth="1.05" />
            {Array.from({ length: Math.max(2, Math.floor(b.len / 5.5)) }, (_, k) => (
              <line key={k} x1={-b.len / 2 + 2 + k * 5.5} x2={-b.len / 2 + 2 + k * 5.5} y1={-4.5} y2={-7.2} stroke="#9aa8ba" strokeWidth="0.75" />
            ))}
          </g>
        ))
      )}
    </g>
  );
});

/** A moving weather front: cloud bank with a ground shadow; rain unless it is fog. */
export function Weather({ w, uid }) {
  if (!w) return null;
  const fog = /fog|kabut/i.test(w.name ?? '');
  const drops = Array.from({ length: 28 }, (_, i) => ({ x: ((i * 73) % 100) / 100 - 0.5, y: ((i * 37) % 100) / 100 - 0.5 }));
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
        <g stroke="#d0e4f7" strokeOpacity="0.48" strokeWidth="1.2">
          {drops.map((d, i) => (
            <line key={i} x1={d.x * w.r * 1.6} y1={d.y * w.r * 1.2 + w.r * 0.15} x2={d.x * w.r * 1.6 - 5} y2={d.y * w.r * 1.2 + w.r * 0.15 + 13} className="th-rain" style={{ animationDelay: `${(i % 7) * 0.09}s` }} />
          ))}
        </g>
      )}
      <g opacity={fog ? 0.5 : 0.6}>
        {puffs.map(([x, y, r], i) => (
          <circle key={i} cx={x * w.r} cy={y * w.r - w.r * 0.1} r={r * w.r} fill={`url(#${uid}-cloud)`} />
        ))}
      </g>
      <text y={-w.r * 0.55} textAnchor="middle" className="mod-mono" fontSize="10.5" letterSpacing="2" fill="rgba(226,234,244,0.68)" stroke="rgba(8,12,18,0.65)" strokeWidth="2.8" paintOrder="stroke">
        {(w.name ?? 'CUACA').toUpperCase()}
      </text>
    </g>
  );
}

/** Atmospheric fog of sight with quiet sensor ring. */
export function Fog({ geo, views, uid, night }) {
  return (
    <g pointerEvents="none">
      <mask id={`${uid}-fog`}>
        <rect x={-900} y={-900} width={geo.land.W + 1800} height={geo.land.H + 1800} fill="#fff" />
        {views.map((v) => (
          <path key={v.id} d={pathOf(v.pts, true)} fill="#000" />
        ))}
      </mask>
      <rect x={0} y={0} width={geo.land.W} height={geo.land.H} fill="#070b12" opacity={0.25 + (night ?? 0) * 0.1} mask={`url(#${uid}-fog)`} />
      {views.map((v) => (
        <path key={`o${v.id}`} d={pathOf(v.pts, true)} fill="none" stroke="var(--side-player)" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 5" />
      ))}
    </g>
  );
}
