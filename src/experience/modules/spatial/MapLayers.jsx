// PLATFORM · Theatre base layers. Everything here is generated from the
// pack's abstract geography; nothing is drawn by content.

import { memo } from 'react';
import { blobPath, polyPath, fabric } from './terrain';

const SIDE = { player: 'var(--side-player)', enemy: 'var(--side-enemy)', npc: 'var(--side-npc)' };

export const Defs = memo(function Defs({ uid }) {
  return (
    <defs>
      <pattern id={`${uid}-sea`} width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.9" fill="#16212b" />
      </pattern>
      <pattern id={`${uid}-hatch-c`} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="4.5" height="9" fill="var(--side-player)" opacity="0.13" />
        <rect x="4.5" width="4.5" height="9" fill="var(--side-enemy)" opacity="0.13" />
      </pattern>
      <marker id={`${uid}-arrow-threat`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--ln-threat)" />
      </marker>
      <marker id={`${uid}-arrow-plan`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#e8ecf0" />
      </marker>
      <marker id={`${uid}-arrow-intent`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="var(--ln-threat)" />
      </marker>
      <radialGradient id={`${uid}-fogHole`}>
        <stop offset="0.86" stopColor="#000" />
        <stop offset="1" stopColor="#fff" />
      </radialGradient>
      <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="75%">
        <stop offset="0.6" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.55" />
      </radialGradient>
    </defs>
  );
});

/** Sea, land (union of lobes via stroke-under), relief, graticule. Static per pack. */
export const Basemap = memo(function Basemap({ geo, uid }) {
  const { W, H, terrain } = geo;
  const lobes = terrain.lobes.map(blobPath);
  const islets = terrain.islets.map(blobPath);
  return (
    <g>
      <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill="var(--th-sea)" />
      <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill={`url(#${uid}-sea)`} />
      {terrain.inland ? (
        <rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill="var(--th-land)" />
      ) : (
        <>
          {/* coastal shelf glow */}
          <g opacity="0.6">
            {[...lobes, ...islets].map((d, i) => (
              <path key={`s${i}`} d={d} fill="none" stroke="#10202b" strokeWidth="34" strokeLinejoin="round" />
            ))}
          </g>
          {[...lobes, ...islets].map((d, i) => (
            <path key={`c${i}`} d={d} fill="none" stroke="var(--th-coast)" strokeWidth="3.4" />
          ))}
          {[...lobes, ...islets].map((d, i) => (
            <path key={`f${i}`} d={d} fill="var(--th-land)" />
          ))}
        </>
      )}
      <g clipPath={terrain.inland ? undefined : `url(#${uid}-land)`}>
        {terrain.relief.map((r, i) => (
          <path key={i} d={blobPath(r)} fill="none" stroke="var(--th-relief)" strokeWidth="1" />
        ))}
      </g>
    </g>
  );
});

export const LandClip = memo(function LandClip({ geo, uid }) {
  return (
    <clipPath id={`${uid}-land`}>
      {[...geo.terrain.lobes, ...geo.terrain.islets].map((l, i) => (
        <path key={i} d={blobPath(l)} />
      ))}
    </clipPath>
  );
});

/** Graticule with coordinate labels on the frame (MGRS-flavoured). */
export const Graticule = memo(function Graticule({ geo }) {
  const lines = [];
  for (let x = 0; x <= geo.W; x += 100) lines.push(<line key={`x${x}`} x1={x} x2={x} y1={0} y2={geo.H} />);
  for (let y = 0; y <= geo.H; y += 100) lines.push(<line key={`y${y}`} y1={y} y2={y} x1={0} x2={geo.W} />);
  return (
    <g>
      <g stroke="#ffffff" strokeOpacity="0.035" strokeWidth="0.8">{lines}</g>
      <g className="mod-mono" fontSize="9" fill="#4f5967">
        {Array.from({ length: Math.floor(geo.W / 200) + 1 }, (_, i) => (
          <text key={`tx${i}`} x={i * 200 + 4} y={12}>
            {`${(48 + i).toString().padStart(2, '0')}M ${String(i * 200).padStart(4, '0')}`}
          </text>
        ))}
        {Array.from({ length: Math.floor(geo.H / 200) + 1 }, (_, i) => (
          <text key={`ty${i}`} x={4} y={i * 200 - 4}>
            {i ? `N ${String(i * 200).padStart(4, '0')}` : ''}
          </text>
        ))}
      </g>
    </g>
  );
});

/** Territory: region cells clipped to land, tinted by who holds them. */
export function Territory({ pack, geo, control, uid, lens, hoverRegion, selectedRegion }) {
  const strong = lens === 'influence';
  return (
    <g clipPath={geo.terrain.inland ? undefined : `url(#${uid}-land)`}>
      {geo.vor.cells.map((c) => {
        const ctl = control[c.id];
        const owner = ctl?.owner;
        const dom = owner && owner !== 'contested' ? Math.max(ctl[owner] ?? 0.5, 0.4) : 0;
        const fill = owner === 'contested' ? `url(#${uid}-hatch-c)` : owner ? SIDE[owner] : 'transparent';
        const op = owner === 'contested' ? (strong ? 1 : 0.8) : owner ? (strong ? 0.16 + dom * 0.22 : 0.08 + dom * 0.1) : 0;
        const hot = hoverRegion === c.id || selectedRegion === c.id;
        return (
          <path
            key={c.id}
            d={polyPath(c.poly)}
            fill={fill}
            fillOpacity={op}
            style={{ transition: 'fill-opacity 0.8s, fill 0.8s' }}
            stroke={hot ? 'var(--th-text-2)' : 'none'}
            strokeWidth={hot ? 1.2 : 0}
          />
        );
      })}
      {geo.vor.borders.map((e, i) => (
        <line key={i} x1={e.a.x} y1={e.a.y} x2={e.b.x} y2={e.b.y} stroke="var(--th-border)" strokeWidth="1.3" strokeDasharray="6 5" />
      ))}
    </g>
  );
}

export function RegionLabels({ pack, control, zoom }) {
  return (
    <g pointerEvents="none">
      {pack.regions.map((g) => {
        const ctl = control[g.id];
        const owner = ctl?.owner;
        const color = owner && owner !== 'contested' ? SIDE[owner] : owner === 'contested' ? 'var(--side-unknown)' : '#738091';
        const fs = Math.max(11, 15 / Math.sqrt(zoom));
        return (
          <g key={g.id} transform={`translate(${g.at[0]},${g.at[1] - 78})`}>
            <text textAnchor="middle" className="mod-mono" fontSize={fs} letterSpacing="3" fill="#8c97a5" style={{ textTransform: 'uppercase' }} stroke="var(--th-bg)" strokeWidth="3" paintOrder="stroke">
              {g.name.toUpperCase()}
            </text>
            <text y={fs + 3} textAnchor="middle" className="mod-mono" fontSize={fs * 0.78} fill={color} stroke="var(--th-bg)" strokeWidth="3" paintOrder="stroke">
              {owner === 'contested' ? 'DIPEREBUTKAN' : owner ? `${Math.round((ctl[owner] ?? 0) * 100)}% ${owner === 'player' ? 'KITA' : owner === 'enemy' ? 'LAWAN' : 'NETRAL'}` : 'KOSONG'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Urban fabric around settlements — gives places a footprint. Static. */
export const Fabric = memo(function Fabric({ pack, geo }) {
  return (
    <g pointerEvents="none">
      {pack.sites.map((x, i) => {
        if (!x.size) return null;
        const p = geo.siteAt[x.id];
        const f = fabric(p.x, p.y, x.size, (pack.seed ?? 7) * 17 + i * 7);
        return (
          <g key={x.id}>
            <circle cx={p.x} cy={p.y} r={f.r * 1.15} fill="#202832" opacity="0.55" />
            {f.streets.map((d, k) => (
              <path key={k} d={d} stroke="#323b46" strokeWidth="1.1" fill="none" />
            ))}
            {f.blocks.map((b, k) => (
              <rect key={k} x={b.x - b.w / 2} y={b.y - b.h / 2} width={b.w} height={b.h} fill="#36404c" opacity={b.o} />
            ))}
          </g>
        );
      })}
    </g>
  );
});

const ROAD = {
  highway: { w: 3.4, c: '#8a93a3', casing: 7.5 },
  road: { w: 2, c: 'var(--th-road)', casing: 5.5 },
  rail: { w: 1.6, c: '#6b7485', casing: 4.5, dash: '1 0' },
  sea: { w: 1.6, c: '#3f6680', casing: 0, dash: '8 7' },
  air: { w: 1.2, c: '#4b5768', casing: 0, dash: '2 5' },
};

/** Paths: what units travel along. Always on — the only always-on lines. */
export function Roads({ geo, highlight, blocked }) {
  const edges = Object.values(geo.edges);
  return (
    <g pointerEvents="none">
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        return st.casing ? <path key={`c${e.id}`} d={e.geo.d} stroke="var(--th-bg)" strokeWidth={st.casing} fill="none" strokeLinecap="round" opacity="0.9" /> : null;
      })}
      {edges.map((e) => {
        const st = ROAD[e.kind] ?? ROAD.road;
        const hot = highlight?.has(e.id);
        return (
          <path
            key={e.id}
            d={e.geo.d}
            stroke={hot ? '#c9d1db' : st.c}
            strokeWidth={hot ? st.w + 0.8 : st.w}
            strokeDasharray={st.dash}
            fill="none"
            strokeLinecap="round"
            style={{ transition: 'stroke 0.2s' }}
          />
        );
      })}
      {edges
        .filter((e) => e.kind === 'rail')
        .map((e) => (
          <path key={`t${e.id}`} d={e.geo.d} stroke="#5a6270" strokeWidth="5" strokeDasharray="1 7" fill="none" />
        ))}
      {blocked?.map((id) => {
        const e = geo.edges[id];
        return e ? <path key={`b${id}`} d={e.geo.d} stroke="var(--bad)" strokeWidth="2" strokeDasharray="3 5" fill="none" /> : null;
      })}
    </g>
  );
}

/** Fog: everything outside player sensors is dimmed; sensors cut soft holes. */
export function Fog({ geo, sens, uid }) {
  return (
    <g pointerEvents="none">
      <mask id={`${uid}-fog`}>
        <rect x={-600} y={-600} width={geo.W + 1200} height={geo.H + 1200} fill="#fff" />
        {sens.map((q) => (
          <circle key={q.id} cx={q.x} cy={q.y} r={q.r} fill={`url(#${uid}-fogHole)`} />
        ))}
      </mask>
      <rect x={-600} y={-600} width={geo.W + 1200} height={geo.H + 1200} fill="#04060a" opacity="0.38" mask={`url(#${uid}-fog)`} />
      {sens.map((q) => (
        <circle key={`r${q.id}`} cx={q.x} cy={q.y} r={q.r} fill="none" stroke="var(--side-player)" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="2 6" />
      ))}
    </g>
  );
}
