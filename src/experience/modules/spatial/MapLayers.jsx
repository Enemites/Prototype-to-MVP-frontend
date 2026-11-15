// PLATFORM · Theatre map layers, in the game-map register.
//
// Bottom to top: painted land (canvas, see paint.js) → water life → hex grid
// and region borders → territory (fills, glowing holder borders, flip waves)
// → roads and bridges → land labels → region names → fog → weather.
// Every layer is generic: it draws whatever geography and holders the
// content and the engine produce.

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
        <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.85" />
        <stop offset="1" stopColor="#ffcf7a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="75%">
        <stop offset="0.7" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.32" />
      </radialGradient>
      <radialGradient id={`${uid}-cloud`}>
        <stop offset="0" stopColor="#d9d1c2" stopOpacity="0.6" />
        <stop offset="0.7" stopColor="#bdb5a7" stopOpacity="0.4" />
        <stop offset="1" stopColor="#a8a092" stopOpacity="0" />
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

/** Paint `src` and the light of the hour (dusk glow, night multiply) into a 2d context. */
function tint(ctx, src, nq) {
  const { width: w, height: h } = ctx.canvas;
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(src, 0, 0);
  const dusk = nq > 0 && nq < 0.85 ? clamp(1 - Math.abs(nq - 0.38) / 0.4) : 0;
  if (dusk > 0) {
    ctx.fillStyle = `rgba(255,150,70,${dusk * 0.14})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (nq > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgba(42,58,112,${nq * 0.72})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// A static picture is best shown as a bitmap: a 2d canvas is re-uploaded to
// the compositor on every frame something else on the map animates (~10 ms a
// frame on a mid phone for this 2400×1500 sheet); a bitmaprenderer canvas is
// handed its pixels once and then composited like an image.
const BITMAP = typeof window !== 'undefined' && 'ImageBitmapRenderingContext' in window && typeof window.createImageBitmap === 'function';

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
    if (!cv) return undefined;
    const src = paintLand(land);
    const out = BITMAP && cv.getContext('bitmaprenderer');
    if (!out) {
      tint(cv.getContext('2d'), src, nq);
      return undefined;
    }
    let live = true;
    if (typeof OffscreenCanvas === 'function') {
      // synchronous: the tinted land lands in the same frame, as before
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
      style={{ width: land.W, height: land.H, transformOrigin: '0 0', transform: tf, boxShadow: '0 0 0 1px rgba(237,232,221,0.06)' }}
    />
  );
}

/**
 * A world-sized vector sheet stacked over the canvas and moved with the same
 * transform. Each sheet is its own compositor layer, so the cars, flags and
 * units animating in the sheet above never re-raster the heavy, slow-changing
 * drawing below them (contours, zones, roads), and panning just slides the
 * layer. `clip` keeps the drawing inside the world rect (the old clip group);
 * without it the sheet paints past the edge like the map svg does.
 */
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

/**
 * Relief, the minimal way: contour lines over the painted relief. A thin
 * line every step, a heavier index line every fifth, so valleys and rises
 * read at a glance and the woods sit on a slope instead of floating on a
 * flat colour. Vector (crisp at any zoom), computed once per land, two
 * paths in total so panning stays cheap.
 */
export const Contours = memo(function Contours({ geo, night = 0 }) {
  const { land } = geo;
  const { thin, index } = useMemo(() => {
    const { relief } = paintedLand(land);
    const a = [];
    const b = [];
    let n = 0;
    for (let lv = 0.035; lv < 0.99; lv += 0.032, n++) {
      for (const l of isolines(relief, land.gw, land.gh, lv)) {
        if (l.pts.length < 5) continue;
        (n % 5 === 4 ? b : a).push(pathOf(chaikin(l.pts, l.closed, 1), l.closed));
      }
    }
    return { thin: a.join(' '), index: b.join(' ') };
  }, [land]);
  const k = 1 - night * 0.3;
  return (
    <g pointerEvents="none" fill="none" strokeLinejoin="round">
      <path d={thin} stroke="#0b0a08" strokeOpacity={0.3 * k} strokeWidth="1.5" transform="translate(0.5,0.8)" />
      <path d={thin} stroke="#efe6d2" strokeOpacity={0.2 * k} strokeWidth="0.75" />
      <path d={index} stroke="#0b0a08" strokeOpacity={0.42 * k} strokeWidth="2.6" transform="translate(0.7,1.1)" />
      <path d={index} stroke="#efe6d2" strokeOpacity={0.38 * k} strokeWidth="1.25" />
    </g>
  );
});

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
        <path key={w.k} d={`M${w.x},${w.y} q4,-3.5 8,0 t8,0`} fill="none" stroke="rgba(143,193,216,0.55)" strokeWidth="1.2" strokeLinecap="round" className="wm-wave" style={{ animationDelay: `${(w.k % 9) * 0.55}s` }} />
      ))}
      {land.rivers.map((r, i) => (
        <path key={i} d={pathOf(r.pts, false)} fill="none" stroke="#8fc1d8" strokeOpacity="0.5" strokeWidth="1" className="wm-river" />
      ))}
    </g>
  );
});

/** Names on the land: peaks, rivers, lakes, the sea. */
export const LandLabels = memo(function LandLabels({ geo, pack, uid }) {
  const { land } = geo;
  const water = { fill: 'rgba(143,193,216,0.8)', stroke: 'rgba(10,10,9,0.7)', strokeWidth: 3, paintOrder: 'stroke', fontStyle: 'italic', style: { fontFamily: 'var(--xp-serif)' } };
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
            <text y="30" textAnchor="middle" fontSize="12" fontWeight="600" letterSpacing="1.2" fill="rgba(237,232,221,0.7)" stroke="rgba(10,10,9,0.75)" strokeWidth="3" paintOrder="stroke" fontStyle="italic" style={{ fontFamily: 'var(--xp-serif)' }}>
              {p.name}
            </text>
            <text y="43" textAnchor="middle" className="mod-mono" fontSize="9.5" fill="rgba(237,232,221,0.45)" stroke="rgba(10,10,9,0.75)" strokeWidth="2.6" paintOrder="stroke">
              {p.m.toLocaleString('id-ID')} m
            </text>
          </g>
        ))}
    </g>
  );
});

/**
 * Regions as yards on the board (the plant's zones, grown from the terrain):
 * a dashed outline when free; when held, a faint wash of the holder's colour
 * and a soft inner glow along the border. Contested regions are hatched.
 */
export function Zones({ geo, control, uid, night = 0, hoverRegion }) {
  const areas = geo.areas.areas;
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id={`${uid}-hatch-c`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="5" height="10" fill="var(--side-player)" fillOpacity="0.32" />
          <rect x="5" width="5" height="10" fill="var(--side-enemy)" fillOpacity="0.32" />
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
            {o && o !== 'contested' && <path d={a.d} fill={col} fillOpacity={0.06 + night * 0.03} style={{ transition: 'fill 0.8s, fill-opacity 0.8s' }} />}
            {o === 'contested' && <path d={a.d} fill={`url(#${uid}-hatch-c)`} opacity="0.55" />}
            {o && <path d={a.d} fill="none" stroke={col} strokeOpacity="0.26" strokeWidth="24" clipPath={`url(#${uid}-z-${a.id})`} style={{ transition: 'stroke 0.8s' }} />}
            <path
              d={a.d}
              fill="none"
              stroke={o ? col : 'rgba(237,232,221,0.16)'}
              strokeOpacity={o ? 0.9 : 1}
              strokeWidth={o ? 1.6 : 1.2}
              strokeDasharray={o && o !== 'contested' ? undefined : '5 6'}
              clipPath={`url(#${uid}-z-${a.id})`}
              style={{ transition: 'stroke 0.8s' }}
            />
            {hov && <path d={a.d} fill="rgba(237,232,221,0.04)" stroke="rgba(237,232,221,0.55)" strokeWidth="1.6" clipPath={`url(#${uid}-z-${a.id})`} />}
          </g>
        );
      })}
    </g>
  );
}

/** Region names in the plant's zone voice: spaced mono caps, holder underneath. */
export function RegionLabels({ pack, geo, control, zoom, sideLabel }) {
  const k = clamp(1.2 / Math.sqrt(Math.max(0.5, zoom)), 0.8, 1.25);
  return (
    <g pointerEvents="none">
      {pack.regions.map((g) => {
        const a = geo.areas.areas.find((x) => x.id === g.id);
        const p = a?.label ?? { x: g.at[0], y: g.at[1] };
        const o = control[g.id]?.owner;
        const holder = o === 'contested' ? 'diperebutkan' : o ? sideLabel(o) : 'belum dikuasai';
        const col = o === 'contested' ? '#ffe08a' : o ? SIDE[o] : 'rgba(237,232,221,0.4)';
        return (
          // at the first view the region names are a whisper and their numbers stay hidden: the places carry the story
          <g key={g.id} transform={`translate(${p.x},${p.y}) scale(${k})`} opacity={zoom > 2.2 ? 0.5 : zoom > 1.25 ? 1 : 0.55}>
            <text textAnchor="middle" className="mod-mono" fontSize="11" letterSpacing="3.4" fill="rgba(237,232,221,0.58)" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.7)', strokeWidth: 3 }}>
              {g.name.toUpperCase()}
            </text>
            {zoom > 1.25 && <text y="14" textAnchor="middle" className="mod-mono" fontSize="9.5" letterSpacing="1" fill={col} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.7)', strokeWidth: 3 }}>
              {o ? '● ' : '○ '}
              {holder} · nilai {String(g.value ?? 1).replace('.', ',')}
            </text>}
          </g>
        );
      })}
    </g>
  );
}

/**
 * Roads like the plant's service road: asphalt band, dashed centre, lamps,
 * traffic. Drawn in three layers — beds, traffic, bridges — so the moving
 * cars sit on their own sheet, in the same order as one road layer.
 */
const groundOf = (geo) => Object.values(geo.edges).filter((e) => e.kind !== 'sea' && e.kind !== 'air');

/** Road beds: casing, asphalt, centre dashes, sea/air lanes, the dragged route, lamps. */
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
        <path key={`c${e.id}`} d={e.geo.d} stroke="rgba(0,0,0,0.42)" strokeWidth={e.kind === 'highway' ? 12 : e.kind === 'road' ? 8 : 4} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={e.kind === 'track' ? '3 4' : undefined} />
      ))}
      {ground.map((e) => (
        <path key={`s${e.id}`} d={e.geo.d} stroke={e.kind === 'highway' ? '#3b342d' : '#35302a'} strokeWidth={e.kind === 'highway' ? 8 : e.kind === 'road' ? 5 : 0} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {ground.map((e) => (
        <path key={`m${e.id}`} d={e.geo.d} stroke="rgba(237,232,221,0.22)" strokeWidth={e.kind === 'track' ? 1.2 : 0.9} strokeDasharray={e.kind === 'highway' ? '8 10' : e.kind === 'road' ? '5 9' : '2 5'} fill="none" />
      ))}
      {edges
        .filter((e) => e.kind === 'sea' || e.kind === 'air')
        .map((e) => (
          <path key={`x${e.id}`} d={e.geo.d} stroke="rgba(143,193,216,0.45)" strokeWidth="1.3" strokeDasharray={e.kind === 'sea' ? '9 7' : '2 6'} fill="none" />
        ))}
      {edges.map((e) =>
        highlight?.has(e.id) ? (
          <g key={`h${e.id}`}>
            <path d={e.geo.d} stroke="#ffe08a" strokeOpacity="0.25" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d={e.geo.d} stroke="#ffe08a" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : null
      )}
      {lamps.map((l) => (
        <g key={l.key} transform={`translate(${l.x + Math.sin(l.ang) * 8},${l.y - Math.cos(l.ang) * 8})`}>
          {night > 0.3 && <circle r="9" fill="#ffd27d" opacity={0.13 * night} />}
          <circle r="1.5" fill={night > 0.3 ? '#ffd27d' : 'rgba(237,232,221,0.35)'} />
        </g>
      ))}
    </g>
  );
});

/** Traffic: the board is lived in. */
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

/** Bridges over the rivers, above the traffic. */
export const Bridges = memo(function Bridges({ geo }) {
  const edges = Object.values(geo.edges);
  return (
    <g pointerEvents="none">
      {edges.flatMap((e) =>
        e.bridges.map((b, i) => (
          <g key={`${e.id}-b${i}`} transform={`translate(${b.x},${b.y}) rotate(${(b.ang * 180) / Math.PI})`}>
            <rect x={-b.len / 2 - 1} y={-6} width={b.len + 2} height={12} rx="1.5" fill="#000" opacity="0.4" transform="translate(1.5,2)" />
            <rect x={-b.len / 2} y={-5} width={b.len} height={10} rx="1.2" fill="#4a4137" stroke="#1d1914" strokeWidth="0.8" />
            <path d={`M${-b.len / 2},-5 H${b.len / 2} M${-b.len / 2},5 H${b.len / 2}`} stroke="#8f897d" strokeWidth="1.1" />
            {Array.from({ length: Math.max(2, Math.floor(b.len / 5)) }, (_, k) => (
              <line key={k} x1={-b.len / 2 + 2 + k * 5} x2={-b.len / 2 + 2 + k * 5} y1={-5} y2={-8} stroke="#8f897d" strokeWidth="0.8" />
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
      <text y={-w.r * 0.55} textAnchor="middle" className="mod-mono" fontSize="11" letterSpacing="2" fill="rgba(237,232,221,0.75)" stroke="rgba(10,10,9,0.7)" strokeWidth="3" paintOrder="stroke">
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
      <rect x={0} y={0} width={geo.land.W} height={geo.land.H} fill="#0a0908" opacity={0.18 + (night ?? 0) * 0.12} mask={`url(#${uid}-fog)`} />
      {views.map((v) => (
        <path key={`o${v.id}`} d={pathOf(v.pts, true)} fill="none" stroke="var(--side-player)" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="2 5" />
      ))}
    </g>
  );
}
