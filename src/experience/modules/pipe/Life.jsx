// PLATFORM · Pabrik Hidup — the life layer (revisi 6).
//
// Everything here reads engine state; content never draws or scripts it.
//   Sky       a backdrop band behind the yards: sun, dusk glow, moon, stars,
//             clouds and a far skyline whose windows light with the service
//   Crews     a van (plant) or a service drone (board, schematic) is sent to
//             every node or pipe that is calibrating, overheated, offline or
//             being laid, works there, and leaves when the job is done
//   Bursts    build moments: a district lights up again, a sink locks on
//             target, a new machine comes online, a new pipe carries its
//             first flow, all sinks locked at once
//   Nudge     "what next": when the player has been idle while a gap is open
//             or coming, the engine tries a handful of real orders on a copy
//             of the world and shows the best one as a ghost gesture
//   SinkStrip one dot per destination (its state, its lock), tap to go there

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, CornerUpLeft, Star } from 'lucide-react';
import { mix, LIGHT, FOOT, skinOf } from './Skins';
import { NODE_R, pointAt } from './layout';
import { canConnect, canBend, applyPipe } from './engine';

/** World units of sky above the yards (plant look only). */
export const SKY = 64;
export const LOCK = 15; // engine: a sink locks after 15 steps in its box

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (i, salt = 0) => ((Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 7, 40503)) >>> 0) % 1000 / 1000;

/** Hour of day for a 'time' clock (null for step clocks). */
export function hourOf(clock, t) {
  if (clock?.format !== 'time') return null;
  return (((clock.start ?? 0) + t * (clock.per ?? 1)) % 1440) / 60;
}

/* ── sky ──────────────────────────────────────────────────────────────── */

export const Sky = memo(function Sky({ W, band = SKY, padX = 0, padY = 0, night, hour, service = 1, seed = 7 }) {
  // band: the reserved top band (SKY or taller, to make room for the sink strip)
  const top = -band - padY - 4;
  const x0 = -padX - 40;
  const x1 = W + padX + 40;
  const k1 = clamp(night * 2);
  const k2 = clamp(night * 2 - 1);
  const skyTop = night < 0.5 ? mix('#2b313b', '#221f2b', k1) : mix('#221f2b', '#090a0f', k2);
  const skyLow = night < 0.5 ? mix('#6a5946', '#9a4f30', k1) : mix('#9a4f30', '#171822', k2);
  const dusk = 4 * night * (1 - night); // peaks at sunset
  const dayFrac = hour == null ? 0.62 : clamp((hour - 6) / 13);
  const sunX = W * (0.12 + 0.76 * dayFrac);
  const sunY = -8 - (band - 20) * clamp(1 - night * 1.8);
  const sunO = clamp((0.66 - night) / 0.16);
  const moonO = clamp((night - 0.5) / 0.25);
  const moonX = W * (0.16 + 0.18 * (hour == null ? 0.5 : clamp((hour - 18) / 8 + 0.2)));
  const moonY = -18 - 24 * clamp((night - 0.5) * 2);
  const starO = clamp((night - 0.45) * 2.2);
  const r = (i, s) => hash(i, seed * 13 + s);
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: x0 + r(i, 1) * (x1 - x0), y: top + 6 + r(i, 2) * (band + padY - 24), s: 0.5 + r(i, 3) * 1.1, tw: r(i, 4) > 0.7 }));
  // a far skyline behind the destination column; windows light with the service
  const sx0 = W * 0.64;
  const towers = [];
  for (let x = sx0, i = 0; x < x1 && i < 40; i++) {
    const w = 9 + r(i, 5) * 14;
    const h = 8 + r(i, 6) * 26 * (x < W * 0.8 ? 0.7 + (x - sx0) / (W * 0.5) : 1);
    towers.push({ x, w, h, i });
    x += w + 1 + r(i, 7) * 4;
  }
  const lit = night > 0.3 ? clamp((night - 0.3) / 0.4) : 0;
  const skyline = useMemo(() => {
    const t = [];
    const l = ['', '', '', ''];
    for (const tw of towers) {
      t.push(`M${tw.x.toFixed(1)},${(-tw.h - 4).toFixed(1)}h${tw.w.toFixed(1)}v${(tw.h + 4).toFixed(1)}h${(-tw.w).toFixed(1)}z`);
      const cols = Math.max(1, Math.floor(tw.w / 6));
      const n = Math.floor(tw.h / 6) * cols;
      for (let j = 0; j < n; j++) {
        if (hash(j, tw.i * 7 + seed) >= service * 0.85) continue;
        const b = Math.min(3, Math.floor(hash(j, tw.i) * 4));
        l[b] += `M${(tw.x + 2.5 + (j % cols) * 6).toFixed(1)},${(-tw.h + 1.5 + Math.floor(j / cols) * 6).toFixed(1)}h1.8v2.2h-1.8z`;
      }
    }
    return { towers: t.join(''), lit: l };
  }, [W, padX, seed, service]); // eslint-disable-line react-hooks/exhaustive-deps
  const hill = `M${x0},0 L${x0},-9 C${W * 0.08},-20 ${W * 0.18},-12 ${W * 0.27},-17 S${W * 0.45},-8 ${W * 0.55},-14 S${W * 0.68},-6 ${x1},-10 L${x1},0 Z`;
  const ridge = `M${x0},0 L${x0},-16 C${W * 0.1},-30 ${W * 0.22},-22 ${W * 0.34},-27 S${W * 0.5},-18 ${W * 0.62},-24 L${W * 0.62},0 Z`;
  return (
    <g pointerEvents="none" aria-hidden>
      <defs>
        <linearGradient id="pl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="1" stopColor={skyLow} />
        </linearGradient>
        <radialGradient id="pl-sunglow">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff8a4a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="pl-skyclip">
          <rect x={x0} y={top - 2000} width={x1 - x0} height={-top + 2000} />
        </clipPath>
      </defs>
      <rect x={x0} y={top - 2000} width={x1 - x0} height={2000} fill={skyTop} />
      <rect x={x0} y={top} width={x1 - x0} height={-top} fill="url(#pl-sky)" style={{ transition: 'fill 2s' }} />
      <g clipPath="url(#pl-skyclip)">
        {/* stars and moon */}
        {starO > 0 &&
          stars.map((st, i) => (
            <circle key={i} cx={st.x} cy={st.y} r={st.s} fill="#f4efe2" opacity={starO * (0.35 + st.s * 0.35)} className={st.tw ? 'pl-twinkle' : undefined} style={st.tw ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined} />
          ))}
        {moonO > 0 && (
          <g transform={`translate(${moonX} ${moonY})`} opacity={moonO}>
            <circle r="16" fill="#dfe6ff" opacity="0.08" />
            <circle r="7" fill="#e9ecf4" />
            <circle cx="3" cy="-2" r="6.2" fill={skyTop} opacity="0.92" />
          </g>
        )}
        {/* sun and the dusk glow on the horizon */}
        {dusk > 0.05 && <ellipse cx={sunX} cy="0" rx={W * 0.32} ry={band * 0.8} fill="url(#pl-sunglow)" opacity={dusk * 0.9} />}
        {sunO > 0 && (
          <g opacity={sunO}>
            <circle cx={sunX} cy={sunY} r="26" fill="url(#pl-sunglow)" />
            <circle cx={sunX} cy={sunY} r="9" fill={mix('#ffe3a6', '#ff8d4f', clamp(night * 1.7))} style={{ transition: 'cy 0.7s linear, cx 0.7s linear' }} />
          </g>
        )}
        {/* clouds drifting */}
        {[0, 1, 2, 3].map((i) => {
          const cx = x0 + (0.1 + i * 0.26 + r(i, 9) * 0.1) * (x1 - x0);
          const cy = top + 14 + r(i, 10) * (band * 0.45);
          const w = 40 + r(i, 11) * 50;
          const col = night < 0.5 ? mix('#8a8780', '#c27a58', k1) : mix('#c27a58', '#262833', k2);
          return (
            <g key={i} className="pl-drift" style={{ animationDuration: `${50 + i * 17}s`, animationDelay: `${-i * 13}s` }} opacity={0.22 + dusk * 0.18}>
              <ellipse cx={cx} cy={cy} rx={w / 2} ry="4" fill={col} />
              <ellipse cx={cx - w * 0.15} cy={cy - 3} rx={w * 0.22} ry="4.5" fill={col} />
              <ellipse cx={cx + w * 0.12} cy={cy - 2} rx={w * 0.18} ry="3.5" fill={col} />
            </g>
          );
        })}
        {/* birds at day and dusk */}
        {night < 0.75 &&
          [0, 1, 2].map((i) => (
            <g key={`b${i}`} className="pl-drift" style={{ animationDuration: `${34 + i * 9}s`, animationDelay: `${-i * 7}s` }} opacity={0.55 * (1 - night)}>
              <path d={`M${W * (0.3 + i * 0.05)},${-38 + i * 5} l3,-2 l3,2 l3,-2 l3,2`} stroke={mix('#2a2622', '#121216', night)} strokeWidth="0.9" fill="none" />
            </g>
          ))}
        {/* far ridge, hills and the skyline */}
        <path d={ridge} fill={mix('#4a4640', '#15161d', night)} opacity="0.55" />
        {/* the skyline as one path, its lit windows as a few paths (one per brightness): ~6 nodes, not ~200 */}
        <path d={skyline.towers} fill={mix('#3b3733', '#101117', night)} />
        {lit > 0 && skyline.lit.map((d, b) => (d ? <path key={b} d={d} fill={LIGHT} opacity={lit * (0.5 + (b + 0.5) * 0.1125)} /> : null))}
        <path d={hill} fill={mix('#3d3832', '#121318', night)} />
        {lit > 0 && <ellipse cx={(sx0 + x1) / 2} cy="0" rx={(x1 - sx0) / 2} ry="16" fill={LIGHT} opacity={0.07 * lit * service} />}
        {/* haze where the backdrop meets the table */}
        <rect x={x0} y="-7" width={x1 - x0} height="9" fill={skyLow} opacity="0.32" />
      </g>
    </g>
  );
});

/* ── crews ────────────────────────────────────────────────────────────── */

/** Jobs a crew is sent to: what the engine says is being built, overheated or down. */
export function jobsOf(s) {
  const out = [];
  for (const n of Object.values(s.nodes)) {
    if (n.state === 'calibrating') out.push({ id: `n:${n.id}`, kind: 'build', node: n.id });
    else if (n.state === 'overheated') out.push({ id: `n:${n.id}`, kind: 'cool', node: n.id });
    else if (n.state === 'offline') out.push({ id: `n:${n.id}`, kind: 'fix', node: n.id });
  }
  for (const p of Object.values(s.pipes)) {
    if (p.state === 'building') out.push({ id: `p:${p.id}`, kind: 'weld', pipe: p.id });
    else if (p.state === 'overheated') out.push({ id: `p:${p.id}`, kind: 'cool', pipe: p.id });
  }
  return out.slice(0, 5);
}

/** Keep crews across ticks: new jobs arrive, finished ones leave for a while. */
export function updateCrews(map, jobs, now) {
  const ids = new Set(jobs.map((j) => j.id));
  for (const j of jobs) {
    const c = map[j.id];
    if (!c || c.phase === 'out') map[j.id] = { ...j, phase: 'in', born: c?.phase === 'out' ? c.born : now };
    else c.kind = j.kind;
  }
  for (const id of Object.keys(map)) {
    const c = map[id];
    if (!ids.has(id) && c.phase !== 'out') {
      c.phase = 'out';
      c.left = now;
    }
    if (c.phase === 'out' && now - c.left > 2800) delete map[id];
  }
  return Object.values(map);
}

/** Where a crew works: beside the machine, or on the pipe being laid. */
export function crewSpot(c, L, routes, s) {
  if (c.pipe) {
    const r = routes[c.pipe];
    if (!r) return null;
    const q = pointAt(r, r.len / 2);
    return { x: q.x + 4, y: q.y + 16 };
  }
  const at = L.pos[c.node];
  const n = s.nodes[c.node];
  if (!at || !n) return null;
  const f = FOOT[skinOf(n)] ?? [-40, -40, 40, 30];
  return { x: at.x + f[2] + 6, y: at.y + f[3] - 2 };
}

const HAT = { build: '#8fb3ff', fix: '#ffc24b', cool: '#ffc24b', weld: '#ffc24b' };

function Worker({ kind }) {
  return (
    <g>
      <ellipse cx="0" cy="0.6" rx="5.5" ry="1.7" fill="rgba(0,0,0,0.35)" />
      <rect x="-2.7" y="-7" width="2.1" height="7" rx="0.8" fill="#2e3846" />
      <rect x="0.6" y="-7" width="2.1" height="7" rx="0.8" fill="#2e3846" />
      <rect x="-3.6" y="-14.4" width="7.2" height="8" rx="1.6" fill="#ff8a3d" />
      <rect x="-3.6" y="-11.2" width="7.2" height="1.2" fill="#f3efe4" opacity="0.85" />
      <circle cx="0" cy="-17" r="2.6" fill="#d8a77c" />
      <path d="M-3.4,-17.6 A3.4,3.4 0 0 1 3.4,-17.6 Z" fill={HAT[kind] ?? '#ffc24b'} />
      <rect x="-3.9" y="-17.9" width="7.8" height="0.9" rx="0.4" fill={HAT[kind] ?? '#ffc24b'} />
      {kind === 'cool' ? (
        <>
          <path d="M3,-12 L8,-14" stroke="#cfd4da" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8,-14 q-6,-22 -26,-20" stroke="#8fd3ff" strokeWidth="1.6" strokeDasharray="2 3" fill="none" className="wm-march" opacity="0.9" />
        </>
      ) : (
        <g className="pl-wrench">
          <path d="M3,-12 L9,-17" stroke="#cfd4da" strokeWidth="1.5" strokeLinecap="round" />
          {(kind === 'fix' || kind === 'weld') && <path d="M9,-17 l1.5,-3 l0.8,2.4 l2.6,-0.6 l-2,2 l1.8,1.8 l-2.6,-0.4 z" fill={kind === 'weld' ? '#e8f4ff' : '#ffd27d'} className="wm-sparkle" />}
        </g>
      )}
      {kind === 'build' && <path d="M-10,0 L-7.5,-7 L-5,0 Z" fill="#ff8a3d" stroke="#f3efe4" strokeWidth="0.6" />}
    </g>
  );
}

function Van({ night }) {
  return (
    <g>
      {night > 0.2 && <path d="M10,-3 L34,-9 L34,9 L10,3 Z" fill="#fff4cf" opacity={0.18 * night} />}
      <rect x="-11" y="-4.5" width="21" height="9" rx="2" fill={mix('#ece6d8', '#a29d92', night)} />
      <rect x="4" y="-4" width="5" height="8" rx="1" fill="rgba(0,0,0,0.38)" />
      <rect x="-9" y="-1" width="11" height="1.6" fill="#ff8a3d" />
      <circle cx="-2" cy="-5.5" r="1.6" fill="#ffc24b" className="wm-blink" />
    </g>
  );
}

function Drone({ kind }) {
  const led = kind === 'build' ? '#8fb3ff' : kind === 'cool' ? '#8fd3ff' : '#ffc24b';
  return (
    <g className="pl-hover">
      <path d="M-3,2 L-10,26 L10,26 L3,2 Z" fill={led} opacity="0.13" />
      <path d="M-11,-2 L11,-2" stroke="#2a2a28" strokeWidth="2" />
      <ellipse cx="-11" cy="-4" rx="5.5" ry="1.3" fill="rgba(237,232,221,0.55)" className="pl-rotor" />
      <ellipse cx="11" cy="-4" rx="5.5" ry="1.3" fill="rgba(237,232,221,0.55)" className="pl-rotor" />
      <rect x="-5.5" y="-4.5" width="11" height="6" rx="1.8" fill="#d9d4c8" stroke="rgba(0,0,0,0.4)" strokeWidth="0.5" />
      <circle cx="0" cy="-1.5" r="1.2" fill={led} className="wm-blink" />
    </g>
  );
}

/** One crew: drives (or flies) in from the edge, works, then leaves the other way. */
function Crew({ c, spot, look, night, roadY, x0w, x1w }) {
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setArrived(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  const out = c.phase === 'out';
  const here = arrived && !out;
  const move = (x, y) => ({ transform: `translate(${x}px, ${y}px)`, transition: 'transform 2.2s cubic-bezier(.45,0,.25,1)' });
  const fade = { opacity: here ? 1 : 0, transition: `opacity 0.5s ${here ? '1.6s' : '0s'}` };
  if (look === 'plant') {
    const vx = !arrived ? x0w : out ? x1w : spot.x;
    return (
      <g pointerEvents="none">
        <g className="pl-crew" style={move(vx, roadY + 3.5)}>
          <g transform="scale(1.25)">
            <Van night={night} />
          </g>
        </g>
        <g transform={`translate(${spot.x} ${spot.y})`} style={fade}>
          <g transform="scale(1.5)">
            <Worker kind={c.kind} />
          </g>
        </g>
      </g>
    );
  }
  const dx = !arrived ? x0w : out ? x1w : spot.x - 8;
  const dy = !arrived || out ? spot.y - 140 : spot.y - 34;
  return (
    <g pointerEvents="none">
      <g className="pl-crew" style={move(dx, dy)}>
        <Drone kind={c.kind} />
      </g>
      {(c.kind === 'fix' || c.kind === 'weld') && (
        <g transform={`translate(${spot.x - 8} ${spot.y - 8})`} style={fade}>
          <path d="M0,-4 l1.6,-3 l0.8,2.4 l2.6,-0.6 l-2,2 l1.8,1.8 l-2.6,-0.4 z" fill="#ffd27d" className="wm-sparkle" />
        </g>
      )}
    </g>
  );
}

export function Crews({ crews, L, routes, s, look, night, padX, padY }) {
  const roadY = L.H - 46 + Math.min(padY, 20);
  const x0w = -padX - 50;
  const x1w = L.W + padX + 50;
  return (
    <g pointerEvents="none">
      {crews.map((c) => {
        const spot = crewSpot(c, L, routes, s);
        if (!spot) return null;
        return <Crew key={`${c.id}:${c.born}`} c={c} spot={spot} look={look} night={night} roadY={roadY} x0w={x0w} x1w={x1w} />;
      })}
    </g>
  );
}

/* ── bursts: the build moments ────────────────────────────────────────── */

const PIECE = ['#f0c35a', '#ede8dd', '#62ffb6', '#ff8a5c', '#8fb3ff'];

function Confetti({ n = 16, color, spread = 60, up = 46, fall = 40, ring, delay = 0 }) {
  return Array.from({ length: n }, (_, i) => {
    const a = ring ? (i / n) * Math.PI * 2 : -Math.PI / 2 + (hash(i, 3) - 0.5) * 2.4;
    const d = ring ? spread : spread * (0.45 + hash(i, 4) * 0.6);
    const dx = Math.cos(a) * d;
    const dy = ring ? Math.sin(a) * d : -up * (0.5 + hash(i, 5) * 0.7);
    const fill = i % 3 === 0 && color ? color : PIECE[i % PIECE.length];
    const style = { '--dx': `${dx.toFixed(1)}px`, '--dy': `${dy.toFixed(1)}px`, '--fy': `${(dy + (ring ? 8 : fall)).toFixed(1)}px`, '--r': `${Math.round((hash(i, 6) - 0.5) * 720)}deg`, animationDelay: `${(delay + hash(i, 7) * 0.12).toFixed(2)}s` };
    return i % 2 ? <rect key={i} x="-2.2" y="-1.2" width="4.4" height="2.4" rx="0.6" fill={fill} className="pl-confetti" style={style} /> : <circle key={i} r={ring ? 1.9 : 1.6} fill={fill} className="pl-confetti" style={style} />;
  });
}

const BADGE = {
  lock: { text: '★ AMAN', fg: '#14120f', bg: '#f0c35a' },
  lit: { text: 'MENYALA', fg: '#14120f', bg: '#ffd27d' },
  online: { text: 'AKTIF', fg: '#0d1a14', bg: '#62ffb6' },
  approved: { text: 'DISETUJUI', fg: '#0d1a14', bg: '#62ffb6' },
  fixed: { text: 'PULIH', fg: '#0d1a14', bg: '#62ffb6' },
};

export function Bursts({ items, routes }) {
  return (
    <g pointerEvents="none">
      {items.map((b) => {
        if (b.kind === 'sweep') {
          const r = routes[b.pipe];
          if (!r) return null;
          return (
            <g key={b.id}>
              <path d={r.d} pathLength="100" className="pl-sweep" stroke={b.color} strokeWidth="9" strokeOpacity="0.5" fill="none" strokeLinecap="round" filter="url(#pl-glow)" />
              <path d={r.d} pathLength="100" className="pl-sweep" stroke="#fffbe8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </g>
          );
        }
        if (b.kind === 'firework') {
          return (
            <g key={b.id} transform={`translate(${b.x} ${b.y})`}>
              <circle r="10" fill="#fff4cf" className="pl-flash" style={{ animationDelay: `${b.delay ?? 0}s` }} />
              <Confetti n={18} color={b.color} spread={44} ring delay={b.delay ?? 0} />
            </g>
          );
        }
        const badge = BADGE[b.kind] ?? BADGE.online;
        const big = b.kind === 'lock' || b.kind === 'lit';
        const w = badge.text.length * 6.6 + 16;
        return (
          <g key={b.id} transform={`translate(${b.x} ${b.y})`}>
            {big && <ellipse cx={b.cx ?? 0} cy={b.cy ?? -16} rx={b.rx ?? 70} ry={b.ry ?? 42} fill={b.kind === 'lit' ? LIGHT : '#f0c35a'} className="pl-flash" />}
            <circle r={big ? 34 : 26} fill="none" stroke={badge.bg} strokeWidth={big ? 3 : 2} className="pl-burst-ring" />
            <Confetti n={big ? 18 : 10} color={b.color} spread={big ? 66 : 40} up={big ? 56 : 36} />
            <g transform={`translate(0 ${b.by ?? -64})`}>
              <g className="pl-badge">
                <rect x={-w / 2} y="-11" width={w} height="20" rx="10" fill={badge.bg} stroke="rgba(10,10,9,0.6)" strokeWidth="1" />
                <text y="3.6" textAnchor="middle" className="mod-mono" fontSize="12" fontWeight="700" fill={badge.fg}>
                  {badge.text}
                </text>
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/* ── nudge: the best next order, tried on a copy of the world ─────────── */

const NUDGE_STEPS = 45;

/**
 * Candidate orders around the neediest destinations (connect a node with
 * spare output, open a valve, push the feeding pipe, insert a cleaning stage),
 * each run forward on a copy of the world. Returns the best one, if it helps.
 */
/** Up to two orders of different kinds that would serve the city better, most useful first. */
export function* suggestOf(s, pack, project) {
  const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending' && n.state !== 'offline');
  if (!sinks.length) return null;
  const sig = (n) => {
    const need = n.need ?? { rate: 1 };
    const got = n.got ?? { vol: 0, pur: 1, vel: 1 };
    const frac = got.vol / Math.max(0.001, need.rate);
    return { frac, slow: got.vol > 0.05 && need.speed != null && got.vel < need.speed - 0.004, dirty: got.vol > 0.05 && need.purity != null && got.pur < need.purity - 0.004 };
  };
  const needy = sinks
    .map((n) => ({ n, g: sig(n), w: (1 - (n.sat ?? 0)) * (n.vital ? 1.6 : 1) }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 2);
  const cands = [];
  const seen = new Set();
  const add = (c) => {
    const key = JSON.stringify(c.a);
    if (!seen.has(key)) {
      seen.add(key);
      cands.push(c);
    }
  };
  for (const { n, g } of needy) {
    const ins = Object.values(s.pipes)
      .filter((p) => p.to === n.id && p.state !== 'building')
      .sort((a, b) => b.flow - a.flow);
    if (g.frac < 0.97) {
      Object.values(s.nodes)
        .filter((x) => x.role !== 'sink' && x.state === 'active' && x.id !== n.id && canConnect(s, x.id, n.id).ok)
        .slice(0, 5)
        .forEach((x) => add({ verb: 'connect', a: { type: 'connect', from: x.id, to: n.id }, sink: n.id, from: x.id }));
      ins.filter((p) => p.weight < 0.95).forEach((p) => add({ verb: 'valve', a: { type: 'valve', pipe: p.id, weight: 1 }, sink: n.id, pipe: p.id }));
    }
    const main = ins[0];
    if (main && main.state === 'active' && !main.oc && main.heat < 40 && (g.slow || g.frac < 0.85)) add({ verb: 'overclock', a: { type: 'overclock', pipe: main.id, level: 1 }, sink: n.id, pipe: main.id });
    if (main && g.dirty) {
      const spec = (pack.build ?? []).find((b) => b.kind === 'transformer' && !b.converts && s.budget >= (b.cost ?? 0));
      if (spec) add({ verb: 'build', a: { type: 'build', kind: spec.kind, onPipe: main.id }, sink: n.id, pipe: main.id, spec });
    }
  }
  // more supply, or a machine on the pipes that feed whoever is short
  for (const r of s.requests ?? []) if (r.status === 'available') add({ verb: 'request', a: { type: 'request', id: r.id }, sink: null, req: r });
  for (const { n } of needy) {
    const feed = Object.values(s.pipes).filter((p) => p.to === n.id && p.state === 'active').sort((a, b) => b.flow - a.flow)[0];
    const up = feed && Object.values(s.pipes).filter((p) => p.to === feed.from && p.state === 'active').sort((a, b) => b.flow - a.flow)[0];
    for (const pipe of [feed, up]) for (const spec of pack.build ?? []) if (pipe && s.budget >= (spec.cost ?? 0)) add({ verb: 'build', a: { type: 'build', kind: spec.kind, onPipe: pipe.id }, sink: n.id, pipe: pipe.id, spec });
  }
  // a stage that holds the flow (calibrating, overheated) can be bypassed for a while
  for (const p of Object.values(s.pipes)) {
    const t = s.nodes[p.to];
    if (!t || p.bypassShare > 0 || !(t.state === 'calibrating' || t.state === 'overheated')) continue;
    if (canBend(s, p.id).ok) add({ verb: 'bend', a: { type: 'bend', pipe: p.id, share: 0.5 }, sink: null, pipe: p.id, skip: t.id }); // the ≈ handle's first tap gives 50%
  }
  if (!cands.length) return null;
  const mean = (states) => (states.length ? states.reduce((a, st) => a + (st.metrics.service ?? 0), 0) / states.length : 0);
  let base;
  try {
    base = mean(project(NUDGE_STEPS));
  } catch {
    return null;
  }
  const good = [];
  for (const c of cands.slice(0, 18)) {
    if (c.verb === 'request') continue; // the answer is not known yet: offered below with its odds
    yield; // one trial per idle moment, so the world keeps moving
    try {
      const run = project(NUDGE_STEPS, (st) => applyPipe(st, c.a));
      const gain = mean(run) - base;
      if (gain >= 0.008) good.push({ ...c, gain, svc: run[Math.min(run.length - 1, 12)]?.metrics.service ?? null });
    } catch {
      /* a candidate the engine refuses is simply skipped */
    }
  }
  good.sort((a, b) => b.gain - a.gain);
  const first = good[0];
  const ask = cands.find((c) => c.verb === 'request');
  if (!first) return ask ? [ask] : null;
  const second = ask ?? good.find((g) => g.verb !== first.verb || (g.spec && g.spec.kind !== first.spec?.kind));
  return second ? [first, second] : [first];
}

/** Ghost of the suggested gesture on the plant. */
export function NudgeGhost({ nudge, L, routes }) {
  if (!nudge) return null;
  if (nudge.verb === 'connect') {
    const A = L.pos[nudge.from];
    const B = L.pos[nudge.sink];
    if (!A || !B) return null;
    const a = { x: A.x + NODE_R + 6, y: A.y };
    const b = { x: B.x - NODE_R - 6, y: B.y };
    const d = `M${a.x},${a.y} Q${(a.x + b.x) / 2},${Math.max(a.y, b.y) + 50} ${b.x},${b.y}`;
    return (
      <g pointerEvents="none" className="pl-nudge">
        <path d={d} stroke="#f0c35a" strokeWidth="3" strokeDasharray="7 6" fill="none" strokeLinecap="round" className="wm-march" opacity="0.8" />
        <circle cx={a.x} cy={a.y} r="12" fill="none" stroke="#f0c35a" strokeWidth="2" className="pl-ping" />
        <circle cx={b.x} cy={b.y} r="9" fill="#f0c35a" fillOpacity="0.35" stroke="#f0c35a" strokeWidth="1.5" />
        <g>
          <animateMotion dur="2.2s" repeatCount="indefinite" path={d} keyPoints="0;1;1" keyTimes="0;0.75;1" calcMode="linear" />
          <circle r="7" fill="#ede8dd" fillOpacity="0.9" stroke="#0d0d0c" strokeWidth="1.5" />
        </g>
      </g>
    );
  }
  const r = routes[nudge.pipe];
  if (!r) return null;
  const q = pointAt(r, r.len / 2);
  return (
    <g pointerEvents="none" className="pl-nudge">
      <path d={r.d} stroke="#f0c35a" strokeWidth="7" strokeOpacity="0.28" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform={`translate(${q.x} ${q.y})`}>
        <circle r="14" fill="none" stroke="#f0c35a" strokeWidth="2" className="pl-ping" />
        {nudge.verb === 'overclock' && <circle r="10" fill="none" stroke="#ffc24b" strokeWidth="3" strokeDasharray="63" className="pl-hold" />}
        <circle r="6.5" fill="#ede8dd" fillOpacity="0.9" stroke="#0d0d0c" strokeWidth="1.5" className={nudge.verb === 'overclock' ? undefined : 'pl-tap'} />
      </g>
    </g>
  );
}

/**
 * Candidate world points for the nudge card, best first: along the ghost
 * cable for a connect, along the pipe's run otherwise. Plant places the card
 * at the one whose card rectangle covers the fewest machines.
 */
export function nudgeAnchors(nudge, L, routes) {
  if (!nudge) return [];
  if (nudge.verb === 'connect') {
    const A = L.pos[nudge.from];
    const B = L.pos[nudge.sink];
    if (!A || !B) return [];
    const a = { x: A.x + NODE_R + 6, y: A.y };
    const b = { x: B.x - NODE_R - 6, y: B.y };
    const c = { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 50 };
    const at = (t) => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });
    return [0.5, 0.42, 0.58, 0.3, 0.7].map(at);
  }
  const r = routes[nudge.pipe];
  return r ? [0.5, 0.35, 0.65, 0.22, 0.78].map((f) => pointAt(r, r.len * f)) : [];
}

/** Who is short right now and of what, in the words of this world. */
function shortOf(s, pack) {
  const v = pack.vocab ?? {};
  const n = Object.values(s.nodes)
    .filter((x) => x.role === 'sink' && x.state !== 'pending')
    .sort((a, b) => (a.sat ?? 0) * (a.vital ? 0.6 : 1) - (b.sat ?? 0) * (b.vital ? 0.6 : 1))[0];
  if (!n) return null;
  const need = n.need ?? {};
  const got = n.got ?? {};
  if ((got.vol ?? 0) < (need.rate ?? 0) * 0.94) return [n.name, `kekurangan ${(v.flow ?? 'aliran').toLowerCase()}`];
  if (need.purity != null && (got.pur ?? 1) < need.purity - 0.004) return [n.name, `butuh ${(v.purity ?? 'kemurnian').toLowerCase()} lebih tinggi`];
  if (need.speed != null && (got.vel ?? 0) < need.speed - 0.004) return [n.name, 'dilayani terlalu lambat'];
  return null;
}

function orderText(o, s, pack) {
  const N = (id) => s.nodes[id]?.name ?? id;
  const v = pack.vocab ?? {};
  const to = o.pipe ? N(s.pipes[o.pipe]?.to) : N(o.sink);
  const price = (c) => (c ? `${Math.round(c)} ${v.budgetUnit ?? ''}`.trim() : null);
  if (o.verb === 'connect') return [`Sambungkan ${N(o.from)} ke ${to}`, price(s.costs?.connect)];
  if (o.verb === 'valve') return [`Buka penuh pipa ke ${to}`, null];
  if (o.verb === 'overclock') return [`${v.verbs?.overclock ?? 'Dorong'} ke ${to}`, 'cepat panas'];
  if (o.verb === 'bend') return [`Lewati ${N(o.skip)} sebentar`, null];
  if (o.verb === 'request') return [`Minta ${o.req.name}`, `peluang ${Math.round((o.req.odds ?? 0.6) * 100)}%`];
  return [`Pasang ${o.spec?.name ?? 'alat'} ke arah ${to}`, price(o.spec?.cost)];
}

/** Two things that would help, each one tap away. */
export function Orders({ list, s, pack, onPick }) {
  const who = shortOf(s, pack);
  return (
    <div className="pl-orders" role="group" aria-label="Yang bisa dilakukan sekarang" onPointerDown={(e) => e.stopPropagation()}>
      <p>{who ? <><b>{who[0]}</b> {who[1]}.</> : 'Sebentar lagi pasokannya kurang.'}</p>
      <div data-n={list.length}>
        {list.map((o) => {
          const [label, cost] = orderText(o, s, pack);
          return (
            <button key={JSON.stringify(o.a)} type="button" onClick={() => onPick(o)} data-testid="pipe-order">
              <span>{label}</span>
              <i>{[o.gain ? `+${Math.max(1, Math.round(o.gain * 100))}%` : null, cost].filter(Boolean).join(' · ')}</i>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── sink strip: every destination at a glance ────────────────────────── */

export function sinkState(n) {
  const need = n.need ?? { rate: 1 };
  const frac = n.state === 'pending' ? 0 : (n.got?.vol ?? 0) / Math.max(0.001, need.rate);
  if (n.state === 'pending') return 'idle';
  if ((n.streak ?? 0) >= LOCK && n.inBox) return 'locked';
  if (n.inBox) return 'box';
  if (frac < 0.5) return 'dark';
  return 'short';
}

const DOT = { locked: '#f0c35a', box: '#62ffb6', short: '#ffc24b', dark: '#ff5b1f', idle: '#5d5952' };

export function SinkStrip({ s, label, onPick, pop, onReturn, canReturn, offscreenCount = 0 }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const sinks = Object.values(s.nodes).filter((n) => n.role === 'sink' && n.state !== 'pending');
  const locked = sinks.filter((n) => sinkState(n) === 'locked').length;

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const reasonOf = (n, st) => {
    if (st === 'locked') return { text: 'Aman', color: '#f0c35a' };
    if (st === 'box') return { text: 'Di target', color: '#62ffb6' };
    const parts = [];
    const need = n.need ?? {};
    const got = n.got ?? {};
    if ((got.vol ?? 0) < (need.rate ?? 0) * 0.85) parts.push('pasokan');
    if (need.speed != null && (got.vel ?? 0) < need.speed - 0.004) parts.push('lambat');
    if (need.purity != null && (got.pur ?? 1) < need.purity - 0.004) parts.push('derau');
    if (st === 'dark') return { text: parts[0] ? `Kurang · ${parts[0]}` : 'Kosong', color: '#ff7a4a' };
    return { text: parts[0] ? `Kurang · ${parts[0]}` : 'Kurang', color: '#ffc24b' };
  };

  return (
    <div ref={rootRef} className={`absolute left-2 top-1.5 ${open ? 'z-[35]' : 'z-20'} flex flex-col items-start gap-1`} onPointerDown={(e) => e.stopPropagation()}>
      <div
        className="flex items-center gap-0.5 rounded-full pl-2.5 pr-1 py-0.5 border"
        style={{ background: 'rgba(13,13,12,0.9)', borderColor: locked ? 'rgba(240,195,90,0.55)' : offscreenCount > 0 ? 'rgba(143,179,255,0.55)' : 'var(--xp-line-2)', backdropFilter: 'blur(6px)' }}
      >
        <span className="text-[12px] mr-1 hidden sm:inline" style={{ color: 'var(--xp-ink-3)' }}>
          {label}
        </span>
        {sinks.map((n) => {
          const st = sinkState(n);
          const prog = st === 'box' ? clamp((n.streak ?? 0) / LOCK) : st === 'locked' ? 1 : 0;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                setOpen(false);
                onPick(n.id);
              }}
              className="grid place-items-center h-6 w-6 rounded-full hover:bg-white/10"
              aria-label={`${n.name}: ${st === 'locked' ? 'aman' : st === 'box' ? 'di dalam target' : st === 'dark' ? 'kelaparan' : 'belum cukup'}`}
              title={n.name}
            >
              <svg width="18" height="18" viewBox="-9 -9 18 18" aria-hidden>
                <circle r="7.5" fill="none" stroke="rgba(237,232,221,0.14)" strokeWidth="2" />
                {prog > 0 && <circle r="7.5" fill="none" stroke="#f0c35a" strokeWidth="2" strokeDasharray={`${prog * 47.1} 47.1`} transform="rotate(-90)" strokeLinecap="round" />}
                {st === 'locked' ? <path d="M0,-4.6 L1.35,-1.5 L4.6,-1.4 L2.1,0.7 L2.9,4 L0,2.2 L-2.9,4 L-2.1,0.7 L-4.6,-1.4 L-1.35,-1.5 Z" fill="#f0c35a" /> : <circle r={st === 'dark' ? 3.6 : 3.2} fill={DOT[st]} className={st === 'dark' ? 'pl-starve-dot' : undefined} />}
                {n.vital && <circle cx="6" cy="-6" r="1.8" fill="#ff5b1f" />}
              </svg>
            </button>
          );
        })}
        <button
          key={pop}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-haspopup="listbox"
          data-testid="pipe-targets-toggle"
          className={`xp-mono text-[12px] ml-0.5 mr-0.5 px-1.5 h-6 rounded-full flex items-center gap-0.5 hover:bg-white/10 transition-colors ${pop ? 'wm-pop' : ''}`}
          style={{ color: locked ? '#f0c35a' : offscreenCount > 0 ? '#8fb3ff' : 'var(--xp-ink-2)', background: open ? 'rgba(237,232,221,0.1)' : 'transparent' }}
          title={`Daftar ${label.toLowerCase()} (${locked}/${sinks.length})`}
        >
          <Star className="h-3 w-3" style={{ fill: locked ? '#f0c35a' : 'none' }} />
          {locked}/{sinks.length}
          <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label={`Daftar ${label}`}
          data-testid="pipe-targets-popover"
          className="w-[min(290px,calc(100vw-32px))] max-h-[260px] overflow-y-auto xp-noscroll rounded-[12px] border p-1.5 shadow-2xl grid gap-1"
          style={{ background: 'rgba(13,13,12,0.97)', borderColor: 'var(--xp-line-2)', backdropFilter: 'blur(8px)' }}
        >
          <div className="flex items-center justify-between px-2 py-0.5">
            <span className="text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
              {label} · {locked}/{sinks.length}
            </span>
            {canReturn && onReturn && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onReturn();
                }}
                className="inline-flex items-center gap-1 text-[12px] px-1.5 py-0.5 rounded hover:bg-white/10"
                style={{ color: '#8fb3ff' }}
              >
                <CornerUpLeft className="h-3 w-3" /> Rangkaian
              </button>
            )}
          </div>
          {sinks.map((n) => {
            const st = sinkState(n);
            const info = reasonOf(n, st);
            const satPct = Math.round((n.sat ?? 0) * 100);
            return (
              <button
                key={n.id}
                type="button"
                role="option"
                aria-selected={false}
                data-testid={`pipe-target-${n.id}`}
                onClick={() => {
                  setOpen(false);
                  onPick(n.id);
                }}
                className="w-full text-left flex items-center gap-2 rounded-[8px] px-2 py-2 hover:bg-white/10 transition-colors min-h-[44px]"
                style={{ background: 'rgba(237,232,221,0.03)' }}
              >
                <span className="relative h-5 w-5 grid place-items-center shrink-0" aria-hidden>
                  <svg width="16" height="16" viewBox="-9 -9 18 18">
                    <circle r="7.5" fill="none" stroke="rgba(237,232,221,0.18)" strokeWidth="2" />
                    {st === 'locked' ? <path d="M0,-4.6 L1.35,-1.5 L4.6,-1.4 L2.1,0.7 L2.9,4 L0,2.2 L-2.9,4 L-2.1,0.7 L-4.6,-1.4 L-1.35,-1.5 Z" fill="#f0c35a" /> : <circle r="3.4" fill={DOT[st]} />}
                    {n.vital && <circle cx="6" cy="-6" r="1.9" fill="#ff5b1f" />}
                  </svg>
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-[12px] font-semibold truncate">{n.name}</span>
                  <span className="block xp-mono text-[12px] mt-0.5" style={{ color: info.color }}>
                    {info.text}
                  </span>
                </span>
                <span className="xp-mono text-[12px] tabular-nums shrink-0" style={{ color: 'var(--xp-ink-2)' }}>
                  {satPct}%
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
