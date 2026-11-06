// PLATFORM · Plant parts on the diorama.
// A node is an illustrated machine (skin) + couplings (ports) + a name plate
// + issue bubbles. A pipe is a physical run: supports, casing, fluid core.
// Colour is reserved for flow types and for trouble; everything else is the
// world itself (smoke, rotors, lights).

import { memo, useMemo } from 'react';
import { ZapOff, Snail, Droplet, Flame, ThermometerSun, PowerOff, Hourglass, Wrench, Star, Droplets } from 'lucide-react';
import { NODE_R, pointAt } from './layout';
import { Skin, FOOT, skinOf, mix, Ring } from './Skins';

export const FLOW_SLOTS = ['#5eead4', '#7dd3fc', '#c4b5fd', '#f9a8d4', '#bef264', '#fdba74'];
export const FLOW_GLYPH = ['circle', 'triangle', 'square', 'diamond', 'circle', 'square'];
const GOLD = '#f0c35a';

export function flowColor(pack, flowId) {
  const f = pack.flows?.find((x) => x.id === flowId);
  return FLOW_SLOTS[f?.slot ?? 0];
}

/** Display a volume in the pack's unit (e.g. 30 → "750" when vocab.scale = 25). */
export const fmtU = (v, vocab) => Math.round((v ?? 0) * (vocab?.scale ?? 1)).toLocaleString('id-ID');

/** What a node is telling the player right now: icons above it, worst first. */
export function issuesOf(n, sig) {
  const out = [];
  if (n.state === 'pending') out.push({ I: Hourglass, tone: 'info', k: 'menunggu persetujuan' });
  if (n.state === 'calibrating') out.push({ I: Wrench, tone: 'info', k: 'kalibrasi' });
  if (n.state === 'offline') out.push({ I: PowerOff, tone: 'bad', k: 'mati' });
  if (n.state === 'overheated') out.push({ I: Flame, tone: 'bad', k: 'kepanasan' });
  else if (n.heat > 60) out.push({ I: ThermometerSun, tone: 'warn', k: 'memanas' });
  if (n.role === 'source' && sig.level != null && sig.level < 0.15) out.push({ I: Droplets, tone: 'bad', k: 'cadangan menipis' });
  if (n.role === 'sink' && n.state !== 'pending') {
    if (sig.frac < 0.85) out.push({ I: ZapOff, tone: sig.frac < 0.5 ? 'bad' : 'warn', k: 'kurang pasokan' });
    if (sig.slow) out.push({ I: Snail, tone: 'warn', k: 'terlalu lambat' });
    if (sig.dirty) out.push({ I: Droplet, tone: 'warn', k: 'kurang bersih' });
    if (!out.length && n.inBox && (n.streak ?? 0) > 3) out.push({ I: Star, tone: 'gold', k: 'terkunci di target' });
  }
  return out.slice(0, 2);
}

const TONE = { bad: '#ff5b1f', warn: '#ffc24b', info: '#8fb3ff', gold: GOLD };

function Bubbles({ items, x = 0, y, column }) {
  if (!items.length) return null;
  const w = 26;
  return (
    <g transform={`translate(${column ? x : x - ((items.length - 1) * (w + 4)) / 2} ${y})`} pointerEvents="none">
      {items.map((b, i) => (
        <g key={b.k} transform={column ? `translate(0 ${i * 32})` : `translate(${i * (w + 4)} 0)`}>
          <g className="wm-bob" style={{ animationDelay: `${i * 0.3}s` }}>
            <title>{b.k}</title>
            <path d={`M${-w / 2},-24 h${w} a4,4 0 0 1 4,4 v14 a4,4 0 0 1 -4,4 h${-w / 2 + 5} l-5,6 l-5,-6 h${-w / 2 + 5} a4,4 0 0 1 -4,-4 v-14 a4,4 0 0 1 4,-4 z`} fill="#ece6d8" stroke={TONE[b.tone]} strokeWidth="1.6" />
            <b.I x={-7} y={-20} width={14} height={14} color={TONE[b.tone]} strokeWidth={2.4} />
          </g>
        </g>
      ))}
    </g>
  );
}

function Plate({ y, name, stat, tone, ghost, dim }) {
  return (
    <g pointerEvents="none" opacity={dim ? 0.55 : 1}>
      <text y={y} textAnchor="middle" fontSize="14" fontWeight="600" fill="#ede8dd" fillOpacity="0.92" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3.5, fontFamily: 'var(--xp-sans)' }}>
        {name}
      </text>
      {stat && (
        <text y={y + 16} textAnchor="middle" fontSize="11.5" className="mod-mono" fill={tone === 'bad' ? '#ff5b1f' : tone === 'warn' ? '#ffc24b' : tone === 'good' ? '#62ffb6' : 'rgba(237,232,221,0.62)'} style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3 }}>
          {stat}
          {ghost && <tspan fill="#8fb3ff"> {ghost}</tspan>}
        </text>
      )}
    </g>
  );
}

function statOf(n, sig, vocab, t) {
  const u = vocab?.unit ?? '';
  if (n.state === 'pending') return [`menunggu jawaban · ${Math.max(0, (n.until ?? t) - t)}`, 'info'];
  if (n.state === 'offline') return [`MATI · ${Math.max(0, (n.offlineUntil ?? t) - t)} langkah`, 'bad'];
  if (n.state === 'depleted') return ['habis', 'bad'];
  if (n.state === 'calibrating') return [`kalibrasi ${n.calib} langkah`, 'warn'];
  if (n.state === 'overheated') return ['kepanasan · kapasitas anjlok', 'bad'];
  if (n.role === 'source') {
    const base = `${fmtU(n.made, vocab)} / ${fmtU(n.rate, vocab)} ${u}`;
    return [n.reserve != null ? `${base} · cadangan ${Math.round((sig.level ?? 0) * 100)}%` : base, sig.level != null && sig.level < 0.25 ? 'warn' : null];
  }
  if (n.role === 'relay') return [`beban ${Math.round(sig.util * 100)}%${n.heat > 30 ? ` · ${Math.round(n.heat)}°` : ''}`, sig.util > 0.92 ? 'warn' : null];
  if (n.role === 'buffer') return [`isi ${Math.round((sig.level ?? 0) * 100)}%`, (sig.level ?? 0) < 0.12 ? 'warn' : null];
  if (n.role === 'transformer') return [sig.bypassed ? 'dilewati sebagian' : `${(vocab?.purity ?? 'kemurnian').toLowerCase()} +${Math.round((n.gain ?? 0.5) * 100)}%`, sig.bypassed ? 'warn' : null];
  // sink
  return [`${fmtU(n.got.vol, vocab)} / ${fmtU(n.need?.rate, vocab)} ${u}`, sig.frac < 0.5 ? 'bad' : sig.frac < 0.85 || sig.dirty || sig.slow ? 'warn' : 'good'];
}

export const NodeShape = memo(function NodeShape({ n, at, sig, night, flow, flow2, vocab, t, selected, hovered, drop, dim, onDown, onEnter, onLeave, onPortDown, portGlow, ghost }) {
  const skin = skinOf(n);
  const [x0, y0, x1, y1] = FOOT[skin];
  const off = n.state === 'offline' || n.state === 'depleted';
  const pending = n.state === 'pending';
  const calib = n.state === 'calibrating';
  const hot = n.state === 'overheated';
  const issues = issuesOf(n, sig);
  const [stat, tone] = statOf(n, sig, vocab, t);
  const r = NODE_R;
  const fcol = flow ?? '#8a94a1';
  return (
    <g transform={`translate(${at.x},${at.y})`} opacity={dim ? 0.4 : pending ? 0.62 : 1} style={{ transition: 'transform 0.5s cubic-bezier(.2,.8,.2,1), opacity 0.25s' }}>
      <ellipse cx={(x0 + x1) / 2} cy={y1 - 2} rx={(x1 - x0) / 2 + 4} ry="9" fill="rgba(0,0,0,0.28)" />
      {(selected || hovered || drop) && (
        <rect x={x0 - 10} y={y0 - 10} width={x1 - x0 + 20} height={y1 - y0 + 20} rx="16" fill={selected ? 'rgba(255,255,255,0.05)' : 'none'} stroke={drop ? GOLD : selected ? '#ffffff' : 'rgba(237,232,221,0.4)'} strokeWidth={selected ? 1.6 : 1} strokeDasharray={selected ? undefined : '5 5'} />
      )}
      <g style={{ filter: pending ? 'grayscale(0.7)' : undefined }}>
        <Skin skin={skin} n={n} night={night} util={sig.util} level={sig.level} frac={sig.frac} color={fcol} color2={flow2} dirty={sig.dirty} short={sig.frac < 0.85} hot={hot || n.heat > 70} off={off} busy={calib || pending} bypassed={sig.bypassed} sun={sig.sun} />
      </g>
      {pending && <rect x={x0 - 4} y={y0 - 4} width={x1 - x0 + 8} height={y1 - y0 + 8} rx="12" fill="none" stroke="#8fb3ff" strokeDasharray="4 4" />}
      {calib && (
        <g transform={`translate(${(x0 + x1) / 2} ${(y0 + y1) / 2})`}>
          <Ring r={Math.max(x1 - x0, y1 - y0) / 2 + 6} frac={1 - n.calib / (n.calibTotal || 1)} color="#8fb3ff" width={3} />
        </g>
      )}
      {n.oc > 0 && (
        <g transform={`translate(${-14} ${y0 - 8})`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={i * 10} y="0" width="8" height="5" rx="1.5" fill={i < n.oc ? (hot ? '#ff5b1f' : '#ffc24b') : 'rgba(237,232,221,0.15)'} />
          ))}
        </g>
      )}
      {n.shocked > 0 && <circle r={r + 18} fill="none" stroke="#ff5b1f" strokeWidth="2" className="th-ping" />}
      {n.role === 'sink' ? <Bubbles items={issues} x={x1 + 22} y={-2} column /> : <Bubbles items={issues} y={y0 + (n.oc > 0 ? -4 : 6)} />}
      <Plate y={y1 + 20} name={n.name} stat={stat} tone={tone} ghost={ghost} dim={off} />
      {n.vital && (
        <text y={y1 + 50} textAnchor="middle" className="mod-mono" fontSize="9" fill="#ff5b1f" letterSpacing="2" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3 }}>
          VITAL
        </text>
      )}
      {/* hit + couplings */}
      <rect x={x0 - 6} y={y0 - 6} width={x1 - x0 + 12} height={y1 - y0 + 12} fill="transparent" className="pl-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
      {n.role !== 'sink' && !pending && (
        <g transform={`translate(${r + 6},0)`}>
          <rect x="-6" y="-7" width="10" height="14" rx="2" fill={mix('#8a7a5a', '#4a4436', night)} />
          <circle r={hovered || selected ? 7.5 : 5.5} fill="#141413" stroke={fcol} strokeWidth="2" style={{ transition: 'r 0.15s' }} />
          <circle r="2.2" fill={fcol} />
          <circle r="16" fill="transparent" className="pl-port" onPointerDown={onPortDown}>
            <title>Tarik untuk menyambung</title>
          </circle>
        </g>
      )}
      {n.role !== 'source' && (
        <g transform={`translate(${-r - 6},0)`}>
          <rect x="-4" y="-7" width="10" height="14" rx="2" fill={mix('#8a7a5a', '#4a4436', night)} />
          <circle r={portGlow ? 9 : 4.5} fill={portGlow === 'ok' ? GOLD : portGlow === 'bad' ? '#ff5b1f' : '#141413'} stroke={portGlow ? 'none' : 'rgba(237,232,221,0.4)'} strokeWidth="1.4" style={{ transition: 'r 0.15s' }} />
        </g>
      )}
    </g>
  );
});

export function ClipDefs() {
  return (
    <defs>
      <filter id="pl-glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
    </defs>
  );
}

/** Physical run: supports, casing (capacity), fluid core (fill), state. Particles are on canvas. */
export const PipeShape = memo(function PipeShape({ r, p, color, night, motif, selected, hovered, drop, cut, dim, onDown, onEnter, onLeave }) {
  const cap = p.capacity ?? 20;
  const casing = cap >= 26 ? 15 : cap >= 16 ? 12 : 9;
  const core = Math.max(1.5, (casing - 4) * Math.min(1, p.util ?? 0));
  const hot = p.state === 'overheated';
  const building = p.state === 'building';
  const pressure = p.pressure > 0.6;
  const sparks = !building && (hot || p.heat > 70 || (p.util ?? 0) > 1.05);
  const supports = useMemo(() => {
    const out = [];
    for (let d = 34; d < r.len - 30; d += 58) {
      const a = pointAt(r, d);
      const b = pointAt(r, d + 2);
      out.push({ ...a, vert: Math.abs(b.x - a.x) < Math.abs(b.y - a.y) });
    }
    return out;
  }, [r]);
  const mid = useMemo(() => pointAt(r, r.len * 0.5), [r]);
  const valveAt = useMemo(() => pointAt(r, Math.min(r.len - 20, 30)), [r]);
  const metal = mix('#6e675c', '#2f333a', night);
  return (
    <g opacity={dim ? 0.32 : 1} style={{ transition: 'opacity 0.25s' }}>
      {(selected || hovered || drop) && <path d={r.d} stroke={drop ? GOLD : '#ffffff'} strokeOpacity={selected ? 0.4 : 0.22} strokeWidth={casing + 10} fill="none" strokeLinejoin="round" />}
      <path d={r.d} stroke="rgba(0,0,0,0.3)" strokeWidth={casing + 2} fill="none" strokeLinejoin="round" strokeLinecap="round" transform="translate(0 5)" />
      {supports.map((q, i) =>
        motif === 'terrain' ? (
          <g key={i} transform={`translate(${q.x} ${q.y})`}>
            <path d="M-5,10 L0,-2 L5,10 M-3,5 L3,5" stroke={mix('#7d7568', '#3a3e45', night)} strokeWidth="1.4" fill="none" />
          </g>
        ) : (
          <rect key={i} x={q.x - (q.vert ? casing / 2 + 3 : 2.5)} y={q.y - (q.vert ? 2.5 : casing / 2 + 3)} width={q.vert ? casing + 6 : 5} height={q.vert ? 5 : casing + 6} rx="1.5" fill={mix('#857c6c', '#3d4148', night)} />
        )
      )}
      <path d={r.d} stroke={hot ? '#6a2620' : metal} strokeWidth={casing} fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={building ? '7 5' : undefined} />
      <path d={r.d} stroke="#0f1110" strokeWidth={casing - 3.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {!building && <path d={r.d} stroke={color} strokeOpacity={0.2 + (p.pur ?? 0.8) * 0.32} strokeWidth={core} fill="none" strokeLinejoin="round" strokeLinecap="round" style={{ transition: 'stroke-width 0.6s' }} />}
      {night > 0.3 && !building && (p.util ?? 0) > 0.1 && <path d={r.d} stroke={color} strokeOpacity={0.18 * night} strokeWidth={casing + 6} fill="none" filter="url(#pl-glow)" strokeLinejoin="round" />}
      <path d={r.d} stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" fill="none" strokeLinejoin="round" transform={`translate(0 ${-casing / 2 + 2})`} />
      {building && <path d={r.d} stroke="#62ffb6" strokeWidth="2.5" fill="none" strokeDasharray="4 8" className="th-flow" strokeLinejoin="round" />}
      {p.oc > 0 && !building && <path d={r.d} stroke="#ffc24b" strokeOpacity={0.18 + p.oc * 0.08} strokeWidth={casing + 7} fill="none" strokeLinejoin="round" className="xp-breathe" />}
      {pressure && <path d={r.d} stroke="#ffc24b" strokeOpacity={Math.min(0.7, p.pressure - 0.3)} strokeWidth={casing + 2} fill="none" strokeDasharray="2 10" strokeLinejoin="round" className="th-flow" style={{ animationDirection: 'reverse' }} />}
      {hot && <path d={r.d} stroke="#ff5b1f" strokeWidth={casing + 3} strokeOpacity="0.35" fill="none" className="pl-shimmer" strokeLinejoin="round" />}
      {cut && <path d={r.d} stroke="#ff5b1f" strokeWidth={casing} strokeOpacity="0.6" fill="none" strokeDasharray="3 4" strokeLinejoin="round" />}
      {sparks && (
        <g transform={`translate(${mid.x} ${mid.y})`} pointerEvents="none">
          <path d="M-7,-3 L-1,1 L-4,5 L7,-3 L1,-1 L4,-6 Z" fill="#ffd27d" className="wm-sparkle" />
          <path d="M6,6 l3,-5 l-3,0 l3,-5" stroke="#ffd27d" strokeWidth="1.4" fill="none" className="wm-sparkle" style={{ animationDelay: '0.4s' }} />
        </g>
      )}
      {p.weight < 0.999 && !building && (
        <g transform={`translate(${valveAt.x} ${valveAt.y - casing / 2 - 9})`} pointerEvents="none">
          <circle r="7" fill="#141413" stroke="#c9573f" strokeWidth="2" />
          <line x1="-7" y1="0" x2="7" y2="0" stroke="#c9573f" strokeWidth="1.5" transform={`rotate(${p.weight * 90})`} />
          <text x="11" y="3.5" className="mod-mono" fontSize="9.5" fill="#ffc24b" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.8)', strokeWidth: 3 }}>
            {Math.round(p.weight * 100)}%
          </text>
        </g>
      )}
      <path d={r.d} stroke="transparent" strokeWidth={Math.max(20, casing + 10)} fill="none" className="pl-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** The speed × purity window for one sink: need = box, reality = dot with a tail. */
export function NeedWindow({ n, future, ghost, vocab }) {
  const S = 92;
  const vx = (v) => Math.max(0, Math.min(1, (v - 0.3) / 1.4)) * S;
  const py = (p) => S - Math.max(0, Math.min(1, (p - 0.4) / 0.6)) * S;
  const need = n.need ?? { speed: 1, purity: 0.7 };
  const box = { x: vx(need.speed ?? 0.3), y: py(1), w: S - vx(need.speed ?? 0.3), h: py(need.purity ?? 0.4) - py(1) };
  const fb = future && { x: vx(future.speed ?? need.speed), y: py(1), w: S - vx(future.speed ?? need.speed), h: py(future.purity ?? need.purity) - py(1) };
  const dot = { x: vx(n.got.vel), y: py(n.got.pur || 0.4) };
  const lock = n.inBox;
  const starving = (n.starve ?? 0) > 2;
  const trail = (n.trail ?? []).filter((q) => q.v > 0.05);
  return (
    <svg width={S + 40} height={S + 26} viewBox={`-26 -4 ${S + 40} ${S + 26}`} aria-label="Kecepatan × kemurnian">
      <rect x="0" y="0" width={S} height={S} fill="#11161c" stroke={starving ? '#ff5b1f' : lock ? GOLD : '#2a2f36'} />
      <path d={`M${S / 2},0 V${S} M0,${S / 2} H${S}`} stroke="#1c232b" />
      <rect x={box.x} y={box.y} width={Math.max(2, box.w)} height={Math.max(2, box.h)} fill={lock ? GOLD : '#e8ecf0'} fillOpacity={lock ? 0.18 : 0.07} stroke={lock ? GOLD : '#9aa3ad'} strokeWidth="1.2" style={{ transition: 'all 0.8s cubic-bezier(.2,.8,.2,1)' }} />
      {fb && <rect x={fb.x} y={fb.y} width={Math.max(2, fb.w)} height={Math.max(2, fb.h)} fill="none" stroke="#ffc24b" strokeDasharray="3 2" strokeWidth="1.2" />}
      {trail.length > 1 && <path d={trail.map((q, i) => `${i ? 'L' : 'M'}${vx(q.v).toFixed(1)},${py(q.p || 0.4).toFixed(1)}`).join(' ')} stroke="#e8ecf0" strokeOpacity="0.3" fill="none" />}
      {ghost && <circle cx={vx(ghost.v)} cy={py(ghost.p)} r="5" fill="none" stroke="#8fb3ff" strokeWidth="2" strokeDasharray="2 2" />}
      <circle cx={dot.x} cy={dot.y} r={lock ? 5.5 : 4.5} fill={lock ? GOLD : starving ? '#ff5b1f' : '#e8ecf0'} style={{ transition: 'cx 0.6s, cy 0.6s' }} />
      <text x={S / 2} y={S + 14} textAnchor="middle" className="mod-mono" fontSize="8.5" fill="#738091">
        {(vocab?.velocity ?? 'kecepatan').toLowerCase()} →
      </text>
      <text x={-8} y={S / 2} textAnchor="middle" className="mod-mono" fontSize="8.5" fill="#738091" transform={`rotate(-90 -8 ${S / 2})`}>
        {(vocab?.purity ?? 'kemurnian').toLowerCase()} →
      </text>
    </svg>
  );
}
