// PLATFORM · Theatre symbology. Frame shape = side (engine-owned),
// glyph = type (content-supplied, from the approved set), colour = side.

import { memo } from 'react';
import { glyph } from '../kit/glyphs';
import { geographyOf, findRoute } from './engine';
import { along, footprints } from './terrain';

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

function Arc({ r, frac, color, width = 2 }) {
  const c = 2 * Math.PI * r;
  return <circle r={r} fill="none" stroke={color} strokeWidth={width} strokeDasharray={`${Math.max(0, frac) * c} ${c}`} transform="rotate(-90)" strokeLinecap="round" />;
}

function Brackets({ r, color }) {
  const k = r + 6;
  const l = 5;
  return (
    <g stroke={color} strokeWidth="1.6" fill="none">
      <path d={`M${-k},${-k + l} V${-k} H${-k + l}`} />
      <path d={`M${k - l},${-k} H${k} V${-k + l}`} />
      <path d={`M${k},${k - l} V${k} H${k - l}`} />
      <path d={`M${-k + l},${k} H${-k} V${k - l}`} />
    </g>
  );
}

const LIT = '#ffcf7a';

/** Illustrated site skins (platform-owned). Content picks a skin by key. */
function Skin({ site, night, uid }) {
  const kind = site.skin ?? (site.kind === 'hub' ? 'depot' : site.kind === 'slot' ? 'slot' : (site.size ?? 1) >= 3 ? 'city' : (site.size ?? 1) <= 1 ? 'village' : 'town');
  const day = 1 - night;
  const wall = night > 0.5 ? '#3a3024' : '#e6d8ba';
  const roof = night > 0.5 ? '#2c241b' : '#cdbb97';
  const owned = site.owner && site.owner !== 'npc';
  if (kind === 'slot')
    return (
      <g>
        <rect x={-14} y={-10} width={28} height={20} fill="none" stroke="#f1e3c4" strokeOpacity="0.8" strokeDasharray="3 3" />
        {[[-14, -10], [14, -10], [14, 10], [-14, 10]].map(([x, y], i) => (
          <rect key={i} x={x - 1.5} y={y - 1.5} width={3} height={3} fill="#f1e3c4" />
        ))}
        <path d="M-5,-4 L5,4 M5,-4 L-5,4" stroke="#f1e3c4" strokeOpacity="0.7" />
      </g>
    );
  if (['city', 'town', 'village'].includes(kind)) {
    const f = footprintsOf(site, kind);
    return (
      <g>
        {night > 0.15 && <circle r={f.r * 1.5} fill={`url(#${uid}-glow)`} opacity={Math.min(1, night * 1.1)} />}
        {f.blocks.map((q, i) => (
          <g key={i} transform={`rotate(${q.rot} ${q.x - site.pos.x} ${q.y - site.pos.y})`}>
            <rect x={q.x - site.pos.x - q.w / 2 + 0.8} y={q.y - site.pos.y - q.h / 2 + 0.8} width={q.w} height={q.h} fill="#1d160e" opacity="0.5" />
            <rect x={q.x - site.pos.x - q.w / 2} y={q.y - site.pos.y - q.h / 2} width={q.w} height={q.h} fill={q.tall ? roof : wall} opacity={0.9} />
            {night > 0.2 && q.lit < 0.35 + night * 0.5 && <rect x={q.x - site.pos.x - 1} y={q.y - site.pos.y - 1} width={2} height={2} fill={LIT} opacity={0.6 + night * 0.4} />}
          </g>
        ))}
      </g>
    );
  }
  if (kind === 'market')
    return (
      <g>
        {night > 0.15 && <circle r={28} fill={`url(#${uid}-glow)`} opacity={night} />}
        <rect x={-20} y={-13} width={40} height={26} fill="#1d160e" opacity="0.35" />
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`translate(${-15 + (i % 4) * 10},${-7 + Math.floor(i / 4) * 12})`}>
            <rect x={-4} y={-3} width={8} height={6} fill={wall} />
            <path d="M-4.5,-3 L0,-6 L4.5,-3 Z" fill={['#e7b866', '#d98b5f', '#efe3c8', '#9fb7a0'][i % 4]} opacity={0.4 + day * 0.5} />
          </g>
        ))}
      </g>
    );
  if (kind === 'depot')
    return (
      <g>
        <rect x={-26} y={-18} width={52} height={36} fill="#1d160e" opacity="0.35" stroke="#f1e3c4" strokeOpacity="0.35" strokeDasharray="2 3" />
        {[-10, 0, 10].map((y) => (
          <g key={y}>
            <rect x={-20} y={y - 3.2} width={30} height={6.4} fill={wall} />
            <line x1={-20} x2={10} y1={y} y2={y} stroke={roof} strokeWidth="0.8" />
          </g>
        ))}
        <rect x={14} y={-8} width={6} height={3.5} fill={owned ? `var(--side-${site.owner})` : '#c9bda3'} />
        <rect x={14} y={2} width={6} height={3.5} fill={owned ? `var(--side-${site.owner})` : '#c9bda3'} />
        {night > 0.3 && <circle cx={17} cy={-6} r={6} fill={`url(#${uid}-glow)`} />}
      </g>
    );
  if (kind === 'port')
    return (
      <g>
        {[-12, 0, 12].map((x) => (
          <rect key={x} x={x - 2} y={2} width={4} height={22} fill="#c9bda3" opacity="0.85" />
        ))}
        <rect x={-16} y={-12} width={32} height={12} fill={wall} />
        <path d="M18,-14 V6 M18,-14 H30 M30,-14 V-6" stroke="#e7b866" strokeWidth="1.6" fill="none" />
        {night > 0.3 && <circle r={20} fill={`url(#${uid}-glow)`} />}
      </g>
    );
  if (kind === 'base')
    return (
      <g>
        <rect x={-26} y={-20} width={52} height={40} fill="#1d160e" opacity="0.35" stroke="#f1e3c4" strokeOpacity="0.6" strokeDasharray="1.5 2.5" />
        <rect x={-20} y={-14} width={16} height={9} fill={wall} />
        <rect x={-20} y={-2} width={16} height={9} fill={wall} />
        <circle cx={10} cy={2} r={8} fill="none" stroke="#efe3c8" strokeOpacity="0.8" />
        <text x={10} y={5.5} textAnchor="middle" fontSize="9" className="mod-mono" fill="#efe3c8">
          H
        </text>
        {night > 0.3 && <circle cx={-12} cy={-4} r={14} fill={`url(#${uid}-glow)`} opacity="0.7" />}
      </g>
    );
  if (kind === 'radar')
    return (
      <g>
        <rect x={-8} y={4} width={16} height={8} fill={wall} />
        <circle r={7} fill="none" stroke="#efe3c8" strokeWidth="1.6" />
        <line x1={0} y1={0} x2={0} y2={6} stroke="#efe3c8" />
        {owned && (
          <g>
            <path d="M0,0 L44,-10 A45,45 0 0 1 44,10 Z" fill={`var(--side-${site.owner})`} opacity="0.2" />
            <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="4s" repeatCount="indefinite" />
          </g>
        )}
      </g>
    );
  if (kind === 'tower')
    return (
      <g>
        <path d="M-7,10 L0,-16 L7,10 M-4.5,0 H4.5 M-3,-7 H3 M-6,6 L4,-3 M6,6 L-4,-3" stroke="#efe3c8" strokeWidth="1.2" fill="none" />
        <circle cy={-17} r={2.4} fill="var(--bad)" className="th-pulse" />
      </g>
    );
  return <circle r={6} fill={wall} />;
}

const FP = new WeakMap();
function footprintsOf(site, kind) {
  const key = site.pos;
  if (FP.has(key)) return FP.get(key);
  const seed = [...site.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const f = footprints(site.pos.x, site.pos.y, site.size ?? 1, seed, kind);
  FP.set(key, f);
  return f;
}

export const SiteMark = memo(function SiteMark({ site, capture, selected, hovered, target, label, dim, zoomK, night, uid, onDown, onEnter, onLeave }) {
  const side = site.owner ?? (site.kind === 'slot' ? 'slot' : 'free');
  const color = SIDE_C[side] ?? 'var(--side-free)';
  const Icon = glyph(site.glyph);
  const R = site.kind === 'slot' ? 16 : 18 + (site.size ?? 1) * 7;
  const b = 8.5 * zoomK; // badge radius
  const by = -R * 0.55 - 14;
  return (
    <g transform={`translate(${site.pos.x},${site.pos.y})`} opacity={dim ? 0.4 : 1} style={{ transition: 'opacity 0.25s' }}>
      {site.range && site.owner === 'enemy' && (hovered || selected) && <circle r={site.range} fill="var(--side-enemy)" fillOpacity="0.05" stroke="var(--side-enemy)" strokeDasharray="5 5" strokeOpacity="0.7" />}
      {site.owner && site.owner !== 'npc' && <circle r={R + 4} fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="1 3" />}
      <Skin site={site} night={night ?? 0} uid={uid} />
      {/* pennant: who holds it (shape + colour) and what it is (glyph) */}
      <line x1={0} y1={0} x2={0} y2={by + b} stroke="#f1e3c4" strokeOpacity="0.7" strokeWidth="1" />
      <g transform={`translate(0,${by})`}>
        {site.kind === 'slot' && !site.owner ? (
          <path d={framePath('free', b)} fill="#1d160e" stroke="#f1e3c4" strokeDasharray="2 2" />
        ) : (
          <>
            <path d={framePath(side === 'free' ? 'free' : side, b)} fill="#1d160e" stroke={color} strokeWidth={side === 'free' ? 1.2 : 1.8} strokeDasharray={side === 'free' ? '3 2' : undefined} />
            <Icon x={-b * 0.62} y={-b * 0.62} width={b * 1.24} height={b * 1.24} color={side === 'free' ? '#d8c9a9' : color} strokeWidth={2.3} />
          </>
        )}
        {site.owner && site.owner !== 'npc' && <Arc r={b * 1.3 + 3} frac={site.strength / (site.maxStrength ?? 100)} color={color} width={1.6} />}
        {site.fort > 0 && <circle r={b * 1.3 + 7} fill="none" stroke={color} strokeOpacity="0.6" strokeDasharray="2 3" />}
        {capture && <Arc r={b * 1.3 + 7} frac={capture.frac} color={SIDE_C[capture.side]} width={3} />}
        {label && (
          <text x={b + 7} y={4} fontSize={12.5 * Math.min(1.15, zoomK)} fill={selected || hovered ? '#ffffff' : '#f4ecd8'} stroke="#1d160e" strokeWidth="3.2" paintOrder="stroke" style={{ fontFamily: 'var(--xp-sans)', fontWeight: 600 }}>
            {site.name}
          </text>
        )}
      </g>
      {selected && <Brackets r={R + 4} color="var(--sel)" />}
      {target && <Brackets r={R + 7} color="var(--target)" />}
      <circle r={R + 6} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
      <circle cy={by} r={b + 6} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

export const UnitMark = memo(function UnitMark({ u, t, night = 0, selected, hovered, target, dim, label, zoomK, draggable, onDown, onEnter, onLeave }) {
  const r = 10 * zoomK;
  const Icon = glyph(u.glyph);
  const color = SIDE_C[u.side];
  const air = u.mobility === 'air';
  const moving = !!(u.leg || u.airTo);
  const flash = u.ruleFlash != null && t - u.ruleFlash < 2;
  return (
    <g transform={`translate(${u.pos.x},${u.pos.y})`} opacity={dim ? 0.35 : 1} style={{ transition: 'transform 0.68s linear, opacity 0.25s' }}>
      {air && <ellipse cx={4} cy={9} rx={r} ry={r * 0.35} fill="#000" opacity="0.35" />}
      {moving && night > 0.3 && u.side !== 'npc' && <path d={`M0,0 L${Math.cos(u.heading - 0.35) * 46},${Math.sin(u.heading - 0.35) * 46} L${Math.cos(u.heading + 0.35) * 46},${Math.sin(u.heading + 0.35) * 46} Z`} fill="#ffe7a8" opacity={0.16 * night} />}
      {moving && <line x1={0} y1={0} x2={Math.cos(u.heading) * (r + 12)} y2={Math.sin(u.heading) * (r + 12)} stroke={color} strokeWidth="1.4" strokeOpacity="0.8" />}
      {u.clash != null && t - u.clash < 2 && <circle r={r + 10} fill="none" stroke="var(--bad)" strokeWidth="1.5" className="th-pulse" />}
      <g transform={air ? 'translate(0,-4)' : undefined}>
        <path d={framePath(u.side, r)} fill="#1d160e" stroke={color} strokeWidth="1.9" />
        <Icon x={-r * 0.6} y={-r * 0.6} width={r * 1.2} height={r * 1.2} color={color} strokeWidth={2.4} />
        <Arc r={r * 1.3 + 3} frac={u.strength / 100} color={u.strength < 35 ? 'var(--bad)' : color} width={1.4} />
        {u.task && <Arc r={r * 1.3 + 7} frac={u.task.prog / u.task.total} color="var(--th-text)" width={2} />}
        {u.doctrine && (
          <g transform={`translate(${r * 1.3},${-r * 1.2})`}>
            <circle r="5.5" fill={flash ? 'var(--sel)' : 'var(--th-panel-3)'} stroke="var(--sel)" strokeWidth="1" />
            <text textAnchor="middle" y="3" fontSize="7.5" className="mod-mono" fill={flash ? 'var(--th-bg)' : 'var(--sel)'}>
              ƒ
            </text>
          </g>
        )}
        {selected && <Brackets r={r * 1.3} color="var(--sel)" />}
        {target && <Brackets r={r * 1.3 + 3} color="var(--target)" />}
      </g>
      {label && (
        <text x={0} y={r + 18} textAnchor="middle" className="mod-mono" fontSize={11 * Math.min(1.2, zoomK)} fill={color} stroke="var(--th-bg)" strokeWidth="3" paintOrder="stroke" pointerEvents="none">
          {u.name}
        </text>
      )}
      <circle r={r + 9} fill="transparent" className={draggable ? 'th-drag' : 'th-hit'} onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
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
          <g key={u.id} opacity={sel ? 1 : 0.4} pointerEvents={sel ? undefined : 'none'}>
            {geo.d && <path d={geo.d} stroke="#e8ecf0" strokeWidth={sel ? 1.6 : 1.1} strokeDasharray="5 4" fill="none" markerEnd={`url(#${uid}-arrow-plan)`} strokeLinejoin="round" />}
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
