// PLATFORM · the `schematic` motif: circuit symbols on an IC layout canvas.
//
// Same engine, same gestures, same shell — only the world is drawn the way an
// EDA tool would show it:
//   ground  = substrate, placement grid, standard-cell rows (poly / M1), power
//             straps and a clock spine, silkscreen block labels, title block
//   nodes   = schematic symbols with labelled pins (Symbols.jsx)
//   pipes   = nets: Manhattan routing (layout.routeNets), via squares at layer
//             changes, junction dots where a net branches, bus slash + width
//   flow    = square-wave logic pulses travelling the net (canvas, drawPulses)
//   capacity = wire width and bus width · velocity = pulse spacing + slack label
//   purity  = glitch spikes and ringing · heat = thermal glow
// Content picks `motif: 'schematic'`, flow `kind` (data | clock | power),
// optional `design` (title block) and `timing` (slack scale and unit).

import { memo, useMemo } from 'react';
import { mix } from './Skins';
import { pointAt, COL, PADX, PADY, ROW } from './layout';
import { zoneName } from './Ground';

const GOLD = '#f0c35a';
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/** Bus width shown on a data net, from its capacity (drive / fan-out). */
export const busBits = (cap) => (cap < 8 ? 1 : cap < 14 ? 8 : cap < 22 ? 16 : cap < 30 ? 32 : 64);

/** Slack on a net into an output pin, propagation delay on an internal net. */
export function timingOf(s, p, pack) {
  const T = pack.timing ?? {};
  const unit = T.unit ?? 'ps';
  const to = s.nodes[p.to];
  if (to?.role === 'sink' && to.need?.speed && (to.got?.vol ?? 0) > 0.05) {
    const v = Math.round((to.got.vel - to.need.speed) * (T.scale ?? 100));
    return { text: `${v < 0 ? '−' : '+'}${Math.abs(v)} ${unit}`, tone: v < 0 ? 'bad' : 'good', slack: true };
  }
  if (p.state === 'building') return null;
  return { text: `${Math.round(((p.lag ?? 2) / (p.vel || 1)) * (T.step ?? 20))} ${unit}`, tone: 'info' };
}

/* ── ground: the layout canvas ─────────────────────────────────────────── */

export const SchematicGround = memo(function SchematicGround({ W, H, layers, night, pack, padX = 0, padY = 0 }) {
  const d = pack.design ?? {};
  const sub = mix('#1d1a17', '#0b0b0d', night);
  const ink = `rgba(237,232,221,${(0.46 - night * 0.1).toFixed(2)})`;
  const x0w = -padX - 40;
  const x1w = W + padX + 40;
  const regions = Array.from({ length: layers }, (_, i) => {
    const x = PADX + i * COL;
    const last = i === layers - 1;
    return { i, last, io: i === 0 || last, x0: last ? x - 64 : x - (i === 0 ? 106 : 92), x1: last ? x + 150 : x + 88 };
  });
  const straps = useMemo(() => {
    const out = [];
    for (let x = PADX - 131; x < W + 131; x += 131) out.push(x);
    return out;
  }, [W]);
  const title = [d.name, d.process, d.rev && `REV ${d.rev}`].filter(Boolean).join(' · ');
  // the clock spine runs between two rows, never through a symbol
  const spineY = PADY + 20 + (ROW / 2) * Math.round((H / 2 - PADY - 20) / (ROW / 2)) + ROW / 4;
  const spineX1 = PADX + (layers - 1) * COL - 70;
  return (
    <g pointerEvents="none">
      <defs>
        <pattern id="sx-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.85" fill="rgba(237,232,221,0.14)" />
        </pattern>
        {/* standard-cell rows: alternating rows, M1 rails (blue), poly gates (red), contacts */}
        <pattern id="sx-rows" width="12" height="24" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="rgba(237,232,221,0.03)" />
          <path d="M0,0.6 H12 M0,12.6 H12" stroke="rgba(143,179,255,0.16)" strokeWidth="1.1" />
          <path d="M3,2.5 V10 M8.5,2.5 V10" stroke="rgba(214,104,92,0.2)" strokeWidth="1" />
          <rect x="5" y="5" width="1.6" height="1.6" fill="rgba(237,232,221,0.2)" />
          <path d="M1,17 H5.5 M6.5,20.5 H11" stroke="rgba(143,179,255,0.12)" strokeWidth="1" />
          <path d="M3,14 V22.5" stroke="rgba(214,104,92,0.12)" strokeWidth="1" />
        </pattern>
        <pattern id="sx-pads" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect x="4" y="4" width="11" height="11" fill="none" stroke="rgba(216,177,90,0.14)" />
        </pattern>
      </defs>
      <rect x={-2000} y={-2000} width={W + 4000} height={H + 4000} fill={sub} style={{ transition: 'fill 2s' }} />
      <rect x={x0w} y={-padY - 40} width={x1w - x0w} height={H + 2 * padY + 80} fill="url(#sx-dots)" />
      {/* power straps (M7, vertical) alternating VDD / VSS */}
      {straps.map((x, i) => (
        <rect key={`st${i}`} x={x - 5} y={-padY - 40} width="10" height={H + 2 * padY + 80} fill={i % 2 ? 'rgba(143,179,255,0.035)' : 'rgba(216,177,90,0.04)'} />
      ))}
      {/* core rings */}
      <path d={`M${x0w},10 H${x1w}`} stroke="rgba(216,177,90,0.32)" strokeWidth="5" />
      <path d={`M${x0w},${H - 6} H${x1w}`} stroke="rgba(143,179,255,0.26)" strokeWidth="5" />
      <text x={Math.max(10, -padX + 10)} y={24} className="mod-mono" fontSize="8" letterSpacing="1.5" fill={ink}>
        VDD
      </text>
      <text x={Math.max(10, -padX + 10)} y={H - 12} className="mod-mono" fontSize="8" letterSpacing="1.5" fill={ink}>
        VSS
      </text>
      {/* regions: I/O columns carry pads, core columns carry standard-cell rows */}
      {regions.map(({ i, io, x0, x1 }) => {
        const label = zoneName(pack, i, layers).toUpperCase();
        return (
          <g key={i}>
            <rect x={x0} y={40} width={x1 - x0} height={H - 92} fill={io ? 'url(#sx-pads)' : 'url(#sx-rows)'} />
            <rect x={x0} y={40} width={x1 - x0} height={H - 92} fill="none" stroke="rgba(143,179,255,0.22)" strokeDasharray={io ? '2 4' : '8 4'} />
            <text x={x0 + 2} y={33} className="mod-mono" fontSize="10" letterSpacing="2.5" fill={ink}>
              {label}
            </text>
          </g>
        );
      })}
      {/* clock spine: a trunk across the core with a tap into every column */}
      <g stroke="rgba(196,181,253,0.2)" fill="none">
        <path d={`M${PADX + 40},${spineY} H${spineX1}`} strokeWidth="2.5" strokeDasharray="10 4" />
        {regions.slice(1, -1).map(({ i, x0 }) => (
          <path key={`ck${i}`} d={`M${x0 + 8},${spineY} V${spineY - 46} M${x0 + 8},${spineY} V${spineY + 46}`} strokeWidth="1.2" />
        ))}
      </g>
      <text x={spineX1} y={spineY - 5} textAnchor="end" className="mod-mono" fontSize="7" letterSpacing="1.5" fill="rgba(196,181,253,0.45)">
        CLK SPINE
      </text>
      {/* title block */}
      {(title || d.corner) && (
        <g transform={`translate(${W - 8} ${H - 40})`}>
          <rect x={-292} y={0} width={292} height={26} fill={sub} stroke={ink} strokeWidth="0.8" />
          <line x1={-292} y1={13} x2={0} y2={13} stroke={ink} strokeOpacity="0.5" strokeWidth="0.6" />
          <line x1={-58} y1={0} x2={-58} y2={26} stroke={ink} strokeOpacity="0.5" strokeWidth="0.6" />
          <text x={-288} y={10} className="mod-mono" fontSize="8" letterSpacing="1" fill={ink}>
            {title}
          </text>
          <text x={-288} y={23} className="mod-mono" fontSize="7.5" letterSpacing="1" fill={ink} fillOpacity="0.8">
            {d.corner ? `CORNER ${d.corner}` : ''}
          </text>
          <text x={-29} y={10} textAnchor="middle" className="mod-mono" fontSize="7" fill={ink}>
            LEMBAR
          </text>
          <text x={-29} y={23} textAnchor="middle" className="mod-mono" fontSize="8" fill={ink}>
            {d.sheet ?? '1/1'}
          </text>
        </g>
      )}
    </g>
  );
});

/* ── nets ──────────────────────────────────────────────────────────────── */

/** Glitch spikes hugging a net: seeded, perpendicular, amplitude `amp` (0..1). */
function spikesOf(r, amp, seed) {
  if (amp <= 0) return '';
  let h = seed;
  const rnd = () => {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    return h / 0x7fffffff;
  };
  const parts = [];
  for (let d = 14; d < r.len - 14; d += 11 + rnd() * 14) {
    if (rnd() > 0.35 + amp * 0.6) continue;
    const q = pointAt(r, d);
    const q2 = pointAt(r, d + 1);
    const vert = Math.abs(q2.x - q.x) < Math.abs(q2.y - q.y);
    const sz = (3 + rnd() * 6) * (0.5 + amp);
    const sg = rnd() > 0.5 ? 1 : -1;
    parts.push(vert ? `M${q.x.toFixed(1)},${(q.y - 1.5).toFixed(1)} l${(sg * sz).toFixed(1)},1.5 l${(-sg * sz).toFixed(1)},1.5` : `M${(q.x - 1.5).toFixed(1)},${q.y.toFixed(1)} l1.5,${(-sg * sz).toFixed(1)} l1.5,${(sg * sz).toFixed(1)}`);
  }
  return parts.join(' ');
}

/** First point 18 units into the first horizontal run (bus slash) and the middle of the last one (timing tag). */
function marks(r) {
  const pts = r.pts;
  let slash = null;
  for (let i = 1; i < pts.length && !slash; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.x - a.x) > 30) slash = { x: a.x + Math.sign(b.x - a.x) * 18, y: a.y };
  }
  let tag = null;
  for (let i = pts.length - 1; i > 0 && !tag; i--) {
    const a = pts[i - 1];
    const b = pts[i];
    if (Math.abs(a.y - b.y) < 0.5 && Math.abs(b.x - a.x) > 46) tag = { x: (a.x + b.x) / 2 + 6, y: a.y };
  }
  return { slash: slash ?? pointAt(r, 18), tag: tag ?? pointAt(r, r.len / 2) };
}

export const NetShape = memo(function NetShape({ r, p, color, night, kind = 'data', timing, selected, hovered, drop, cut, dim, onDown, onEnter, onLeave }) {
  const cap = p.capacity ?? 20;
  const power = kind === 'power';
  const clock = kind === 'clock';
  const w = power ? Math.max(6, Math.min(12, 3 + cap * 0.42)) : clock ? Math.max(2.4, Math.min(5, 1.4 + cap * 0.2)) : Math.max(3, Math.min(9, 1.4 + cap * 0.3));
  const bits = power || clock ? 1 : busBits(cap);
  const util = clamp01(p.util ?? 0);
  const hot = p.state === 'overheated';
  const building = p.state === 'building';
  const heat = clamp01(((p.heat ?? 0) - 15) / 85);
  const noise = !building && util > 0.03 ? clamp01((0.86 - (p.pur ?? 1)) / 0.3) : 0;
  const ampQ = Math.round(noise * 4) / 4; // quantised so the spikes are recomputed rarely
  const pressure = p.pressure > 0.6;
  const sparks = !building && (hot || p.heat > 70 || (p.util ?? 0) > 1.05);
  const corners = useMemo(() => r.pts.slice(1, -1), [r]);
  const spikes = useMemo(() => spikesOf(r, ampQ, p.id.length * 131 + Math.round(r.len)), [r, ampQ, p.id]);
  const at = useMemo(() => marks(r), [r]);
  const mid = useMemo(() => pointAt(r, r.len * 0.5), [r]);
  const gateAt = useMemo(() => pointAt(r, Math.min(r.len - 20, 30)), [r]);
  const layer = mix(color, '#191714', 0.5 + night * 0.15);
  const edge = mix(color, '#ede8dd', 0.35);
  const ink = '#ede8dd';
  return (
    <g opacity={dim ? 0.32 : 1} style={{ transition: 'opacity 0.25s' }}>
      {(selected || hovered || drop) && <path d={r.d} stroke={drop ? GOLD : '#ffffff'} strokeOpacity={selected ? 0.4 : 0.22} strokeWidth={w + 10} fill="none" strokeLinejoin="miter" />}
      {(heat > 0.02 || hot) && <path d={r.d} stroke="#ff5b1f" strokeWidth={w + 12} fill="none" filter="url(#pl-glow)" className="pl-thermal" style={{ '--h': hot ? 0.75 : 0.15 + heat * 0.55 }} />}
      {/* metal: dark clearance, layer fill, crisp edge */}
      <path d={r.d} stroke="rgba(8,8,7,0.75)" strokeWidth={w + 3} fill="none" strokeLinejoin="miter" strokeLinecap="square" />
      <path d={r.d} stroke={hot ? '#7a3322' : layer} strokeWidth={w} fill="none" strokeLinejoin="miter" strokeLinecap="square" strokeDasharray={building ? '6 5' : undefined} opacity={building ? 0.6 : 1} />
      {power && <path d={r.d} stroke={edge} strokeOpacity="0.22" strokeWidth={w - 3} fill="none" strokeDasharray="1.5 3" strokeLinejoin="miter" />}
      {/* volume: the driven core of the wire */}
      {!building && util > 0.02 && <path d={r.d} stroke={color} strokeOpacity={0.3 + (p.pur ?? 0.8) * 0.45} strokeWidth={Math.max(1, (w - 2) * util)} fill="none" strokeLinejoin="miter" style={{ transition: 'stroke-width 0.6s' }} />}
      {night > 0.3 && !building && util > 0.1 && <path d={r.d} stroke={color} strokeOpacity={0.14 * night} strokeWidth={w + 6} fill="none" filter="url(#pl-glow)" />}
      {heat > 0.3 && <path d={r.d} stroke="#ffb36b" strokeOpacity={heat * 0.5} strokeWidth={Math.max(1.2, w * 0.35)} fill="none" strokeLinejoin="miter" />}
      {/* signal integrity: glitch spikes off the wire */}
      {spikes && <path d={spikes} stroke={noise > 0.6 ? '#ffc24b' : ink} strokeOpacity={0.3 + noise * 0.6} strokeWidth="1.1" fill="none" className="pl-jitter" pointerEvents="none" />}
      {/* vias at every layer change */}
      {corners.map((v, i) => {
        const z = Math.max(5, Math.min(8, w * 0.8 + 2));
        return (
          <g key={i} transform={`translate(${v.x} ${v.y})`} pointerEvents="none">
            <rect x={-z / 2} y={-z / 2} width={z} height={z} fill={hot ? '#7a3322' : '#0f0e0d'} stroke={edge} strokeOpacity="0.8" strokeWidth="1" />
            <path d={`M${-z / 2 + 1.5},${-z / 2 + 1.5} L${z / 2 - 1.5},${z / 2 - 1.5} M${z / 2 - 1.5},${-z / 2 + 1.5} L${-z / 2 + 1.5},${z / 2 - 1.5}`} stroke={edge} strokeOpacity="0.45" strokeWidth="0.8" />
          </g>
        );
      })}
      {/* bus slash and width */}
      {bits > 1 && (
        <g transform={`translate(${at.slash.x} ${at.slash.y})`} pointerEvents="none">
          <line x1="-4" y1={w / 2 + 4} x2="4" y2={-w / 2 - 4} stroke={ink} strokeOpacity="0.85" strokeWidth="1.3" />
          <text x="3" y={-w / 2 - 5} className="mod-mono" fontSize="9" fill={ink} fillOpacity="0.8" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
            {bits}
          </text>
        </g>
      )}
      {/* timing: slack into an output pin, delay on internal nets */}
      {timing && !building && (
        <g transform={`translate(${at.tag.x} ${at.tag.y - w / 2 - 8})`} pointerEvents="none">
          {timing.slack ? (
            <>
              <rect x={-24} y={-8} width={48} height={14} rx="3" fill="#0d0d0c" stroke={timing.tone === 'bad' ? '#ff5b1f' : '#62ffb6'} strokeOpacity="0.7" />
              <text y="2.6" textAnchor="middle" className="mod-mono" fontSize="9.5" fontWeight="600" fill={timing.tone === 'bad' ? '#ff5b1f' : '#62ffb6'}>
                {timing.text}
              </text>
            </>
          ) : (
            <text y="2" textAnchor="middle" className="mod-mono" fontSize="8.5" fill={ink} fillOpacity="0.5" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
              {timing.text}
            </text>
          )}
        </g>
      )}
      {building && <path d={r.d} stroke="#62ffb6" strokeWidth="2" fill="none" strokeDasharray="3 7" className="th-flow" />}
      {p.oc > 0 && !building && <path d={r.d} stroke="#ffc24b" strokeOpacity={0.18 + p.oc * 0.08} strokeWidth={w + 7} fill="none" strokeLinejoin="miter" className="xp-breathe" />}
      {pressure && <path d={r.d} stroke="#ffc24b" strokeOpacity={Math.min(0.7, p.pressure - 0.3)} strokeWidth={w + 2} fill="none" strokeDasharray="2 10" className="th-flow" style={{ animationDirection: 'reverse' }} />}
      {hot && <path d={r.d} stroke="#ff5b1f" strokeWidth={w + 3} strokeOpacity="0.35" fill="none" className="pl-shimmer" />}
      {cut && <path d={r.d} stroke="#ff5b1f" strokeWidth={w} strokeOpacity="0.6" fill="none" strokeDasharray="3 4" />}
      {sparks && (
        <g transform={`translate(${mid.x} ${mid.y})`} pointerEvents="none">
          <path d="M-7,-3 L-1,1 L-4,5 L7,-3 L1,-1 L4,-6 Z" fill="#ffd27d" className="wm-sparkle" />
          <path d="M6,6 l3,-5 l-3,0 l3,-5" stroke="#ffd27d" strokeWidth="1.4" fill="none" className="wm-sparkle" style={{ animationDelay: '0.4s' }} />
        </g>
      )}
      {/* valve on a net = an enable gate */}
      {p.weight < 0.999 && !building && (
        <g transform={`translate(${gateAt.x} ${gateAt.y - w / 2 - 11})`} pointerEvents="none">
          <path d="M-7,-6 H0 A6,6 0 0 1 0,6 H-7 Z" fill="#141413" stroke="#c9573f" strokeWidth="1.5" />
          <text x="10" y="3.5" className="mod-mono" fontSize="9.5" fill="#ffc24b" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3 }}>
            EN {Math.round(p.weight * 100)}%
          </text>
        </g>
      )}
      <path d={r.d} stroke="transparent" strokeWidth={Math.max(20, w + 10)} fill="none" className="pl-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** Junction dots where nets branch or join. */
export function NetDots({ dots }) {
  return (
    <g pointerEvents="none">
      {dots.map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r="5" fill="#0d0d0c" />
          <circle cx={d.x} cy={d.y} r="3.6" fill={d.color ?? '#ede8dd'} />
        </g>
      ))}
    </g>
  );
}

/* ── particles: square-wave logic pulses (canvas) ─────────────────────── */

const hash = (j, salt) => {
  let h = (j * 2654435761 + salt * 40503) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

/**
 * Pulses along one net. Spacing grows with velocity (same clock, faster
 * propagation → longer wavelength); data nets carry a bit pattern whose
 * density is the volume; clock nets tick every period; power nets carry
 * current dashes. Impure nets ring after each edge and throw glitches.
 */
export function drawPulses(ctx, route, p, { color, kind, k, ox, oy, phase, frac, reduce, now, salt }) {
  const fill = Math.min(1, (p.util ?? 0) * 1.6) * frac;
  if (fill < 0.04) return;
  const vel = Math.max(0.5, Math.min(1.9, p.vel ?? 1));
  const pur = p.pur ?? 0.9;
  const X = (q) => ox + q.x * k;
  const Y = (q) => oy + q.y * k;
  if (kind === 'power') {
    // DC: short current dashes riding the strap
    const sp = 20;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * k;
    ctx.globalAlpha = 0.35 + fill * 0.4;
    for (let d = phase % sp; d < route.len; d += sp) {
      const a = pointAt(route, d - 5);
      const b = pointAt(route, d);
      ctx.beginPath();
      ctx.moveTo(X(a), Y(a));
      ctx.lineTo(X(b), Y(b));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    return;
  }
  const sp = (kind === 'clock' ? 20 : 28) * vel;
  const L = sp * (kind === 'clock' ? 0.5 : 0.42);
  const amp = (kind === 'clock' ? 3.6 : 4.6) * k;
  const j0 = Math.ceil(-phase / sp);
  const j1 = Math.floor((route.len - phase) / sp);
  ctx.lineJoin = 'miter';
  for (let j = j0; j <= j1 + 1; j++) {
    const head = j * sp + phase;
    const tail = head - L;
    if (tail < 0 || head > route.len) continue;
    if (kind !== 'clock' && hash(j, salt) > fill * 0.95 + 0.05) continue; // a '0' bit
    const glitch = hash(j, salt + 7) < (1 - pur) * 0.9;
    const T = pointAt(route, tail);
    const H = pointAt(route, head);
    if (Math.abs(T.x - H.x) > 0.5 && Math.abs(T.y - H.y) > 0.5) continue; // a corner inside the pulse
    const dx = Math.sign(H.x - T.x);
    const dy = Math.sign(H.y - T.y);
    const nx = dy * amp; // raised to the left of travel
    const ny = -dx * amp;
    if (glitch) {
      // a runt pulse with ringing: the edge overshoots and wobbles
      const m = pointAt(route, head - L * 0.3);
      const j2 = reduce ? 1 : 1 + 0.35 * Math.sin(now / 45 + j);
      ctx.strokeStyle = '#ffc24b';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 1.4 * k;
      ctx.beginPath();
      ctx.moveTo(X(m), Y(m));
      ctx.lineTo(X(m) + nx * 1.5 * j2, Y(m) + ny * 1.5 * j2);
      ctx.lineTo(X(m) + nx * 0.4 + dx * 2 * k, Y(m) + ny * 0.4 + dy * 2 * k);
      ctx.lineTo(X(m) + nx * 0.9 + dx * 3.5 * k, Y(m) + ny * 0.9 + dy * 3.5 * k);
      ctx.lineTo(X(H), Y(H));
      ctx.stroke();
      ctx.globalAlpha = 1;
      continue;
    }
    // high plateau between two edges
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(X(T), Y(T));
    ctx.lineTo(X(T) + nx, Y(T) + ny);
    ctx.lineTo(X(H) + nx, Y(H) + ny);
    ctx.lineTo(X(H), Y(H));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 1.5 * k;
    ctx.beginPath();
    ctx.moveTo(X(T), Y(T));
    ctx.lineTo(X(T) + nx, Y(T) + ny);
    ctx.lineTo(X(H) + nx, Y(H) + ny);
    ctx.lineTo(X(H), Y(H));
    ctx.stroke();
    // ringing on the leading edge when integrity is marginal
    if (pur < 0.82) {
      const r = (0.82 - pur) * 6;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1 * k;
      ctx.beginPath();
      ctx.moveTo(X(H) + nx, Y(H) + ny);
      ctx.lineTo(X(H) + nx * (1 + r * 0.25) + dx * 1.5 * k, Y(H) + ny * (1 + r * 0.25) + dy * 1.5 * k);
      ctx.lineTo(X(H) + nx * (1 - r * 0.15) + dx * 3 * k, Y(H) + ny * (1 - r * 0.15) + dy * 3 * k);
      ctx.stroke();
    }
    ctx.fillStyle = '#f6fffc';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(X(H) + nx - 1.1 * k, Y(H) + ny - 1.1 * k, 2.2 * k, 2.2 * k);
    ctx.globalAlpha = 1;
  }
}
