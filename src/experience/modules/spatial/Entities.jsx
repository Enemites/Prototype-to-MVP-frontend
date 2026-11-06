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

export const SiteMark = memo(function SiteMark({ site, capture, selected, hovered, target, label, dim, zoomK, onDown, onEnter, onLeave }) {
  const side = site.owner ?? (site.kind === 'slot' ? 'slot' : 'free');
  const r = (site.kind === 'slot' ? 8 : 11 + (site.size ?? 1) * 2) * zoomK;
  const Icon = glyph(site.glyph);
  const color = SIDE_C[side] ?? 'var(--side-free)';
  const g = r * 1.05;
  return (
    <g transform={`translate(${site.pos.x},${site.pos.y})`} opacity={dim ? 0.32 : 1} style={{ transition: 'opacity 0.25s' }}>
      {site.range && site.owner === 'enemy' && (hovered || selected) && <circle r={site.range} fill="var(--side-enemy)" fillOpacity="0.04" stroke="var(--side-enemy)" strokeDasharray="5 5" strokeOpacity="0.7" />}
      {site.kind === 'slot' && !site.owner ? (
        <g>
          <path d={`M${-r},${-r} H${r} V${r} H${-r} Z`} fill="var(--th-bg)" fillOpacity="0.6" stroke="var(--th-text-3)" strokeDasharray="3 3" />
          <path d={`M${-r * 0.5},0 H${r * 0.5} M0,${-r * 0.5} V${r * 0.5}`} stroke="var(--th-text-3)" strokeWidth="1.2" />
        </g>
      ) : (
        <g>
          <path d={framePath(side === 'free' ? 'free' : side, r)} fill="var(--th-panel-3)" stroke={color} strokeWidth={side === 'free' ? 1.2 : 1.7} strokeDasharray={side === 'free' ? '3 2.5' : undefined} />
          <Icon x={-g / 2} y={-g / 2} width={g} height={g} color={side === 'free' ? '#9aa3ad' : color} strokeWidth={2.2} />
          {site.owner && site.owner !== 'npc' && <Arc r={r * 1.25 + 4} frac={site.strength / (site.maxStrength ?? 100)} color={color} width={1.6} />}
          {site.fort > 0 && <circle r={r * 1.25 + 8} fill="none" stroke={color} strokeOpacity="0.5" strokeDasharray="2 3" />}
        </g>
      )}
      {capture && <Arc r={r * 1.25 + 8} frac={capture.frac} color={SIDE_C[capture.side]} width={3} />}
      {selected && <Brackets r={r * 1.25} color="var(--sel)" />}
      {target && <Brackets r={r * 1.25 + 3} color="var(--target)" />}
      {label && (
        <g pointerEvents="none">
          <line x1={r * 0.9} y1={-r * 0.9} x2={r + 8} y2={-r - 8} stroke="#5c6672" strokeWidth="0.8" />
          <text x={r + 10} y={-r - 9} className="mod-mono" fontSize={12.5 * Math.min(1.2, zoomK)} fill={selected || hovered ? '#e8ecf0' : '#aab3be'} stroke="var(--th-bg)" strokeWidth="3" paintOrder="stroke">
            {site.name}
          </text>
        </g>
      )}
      <circle r={r + 8} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

export const UnitMark = memo(function UnitMark({ u, t, selected, hovered, target, dim, label, zoomK, draggable, onDown, onEnter, onLeave }) {
  const r = 10 * zoomK;
  const Icon = glyph(u.glyph);
  const color = SIDE_C[u.side];
  const air = u.mobility === 'air';
  const moving = !!(u.leg || u.airTo);
  const flash = u.ruleFlash != null && t - u.ruleFlash < 2;
  return (
    <g transform={`translate(${u.pos.x},${u.pos.y})`} opacity={dim ? 0.35 : 1} style={{ transition: 'transform 0.68s linear, opacity 0.25s' }}>
      {air && <ellipse cx={4} cy={9} rx={r} ry={r * 0.35} fill="#000" opacity="0.35" />}
      {moving && <line x1={0} y1={0} x2={Math.cos(u.heading) * (r + 12)} y2={Math.sin(u.heading) * (r + 12)} stroke={color} strokeWidth="1.4" strokeOpacity="0.8" />}
      {u.clash != null && t - u.clash < 2 && <circle r={r + 10} fill="none" stroke="var(--bad)" strokeWidth="1.5" className="th-pulse" />}
      <g transform={air ? 'translate(0,-4)' : undefined}>
        <path d={framePath(u.side, r)} fill="#0e1216" stroke={color} strokeWidth="1.8" />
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
