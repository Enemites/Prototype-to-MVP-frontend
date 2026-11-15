// PLATFORM · Text Input — the little world your words travel through.
//
// A 3/4 diorama in the "Pabrik Hidup" register: your post on the left, a
// telegraph line on poles, and the recipient's building on the right. Every
// visual reads the draft, never decoration:
//   wire glow        = depth of what you have written (marches while you type)
//   bulbs on the sign = interpretation targets that show a cue
//   dashed windows   = forecast: how much of the building will light up
//   issue bubble     = what the recipient will miss (or ✓ / ? after sending)
//   packet           = the send itself, travelling the wire on commit
// Content only picks the recipient skin by key; it never ships artwork.

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Hash, Scale, Clock, FlaskConical, HelpCircle, Link2, Footprints, Check, Lightbulb } from 'lucide-react';
import { Person as Figure } from '../../people/Person';

export const LIGHT = '#ffd27d';
/** Lamp colours by target index: on the dark board, and as ink on paper. */
export const LAMP = ['#ffc24b', '#62ffb6', '#8fb3ff', '#ff9a6b', '#d7a6ff'];
export const LAMP_INK = ['#9a6200', '#0f7a4d', '#2f5fa8', '#b8432a', '#6d4aa8'];
export const DETECT_ICON = { number: Hash, contrast: Scale, time: Clock, test: FlaskConical, question: HelpCircle, reason: Link2, action: Footprints };
export const iconOf = (t) => DETECT_ICON[t?.detect?.[0]] ?? Lightbulb;

export const C = {
  wall: '#4a4138',
  side: '#342e28',
  roof: '#665c50',
  metal: '#7f796e',
  steel: '#958f83',
  dark: '#221e1a',
  concrete: '#6e675c',
  green: '#3a4c32',
  green2: '#2f3f29',
  edge: 'rgba(237,232,221,0.2)',
  ground: '#2c2622',
  road: '#38312b',
};

/* ── primitives ─────────────────────────────────────────────────────── */
export function Box({ x, y, w, h, d = 10, fill, roof, side, children }) {
  const s = d * 0.62;
  return (
    <g>
      <polygon points={`${x},${y} ${x + s},${y - d} ${x + w + s},${y - d} ${x + w},${y}`} fill={roof ?? C.roof} />
      <polygon points={`${x + w},${y} ${x + w + s},${y - d} ${x + w + s},${y + h - d} ${x + w},${y + h}`} fill={side ?? C.side} />
      <rect x={x} y={y} width={w} height={h} fill={fill ?? C.wall} stroke={C.edge} strokeWidth="0.6" />
      {children}
    </g>
  );
}

/** Window grid: the first `lit` share glows, the next `ghost` share is the forecast (dashed). */
export function Windows({ x, y, w, h, rows, cols, lit = 0, ghost = 0, seed = 1, delay = 0 }) {
  const gx = (w - 4) / cols;
  const gy = (h - 4) / rows;
  const n = rows * cols;
  const on = Math.round(lit * n);
  const gh = Math.round(Math.max(lit, ghost) * n);
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols);
    const k = i % cols;
    const order = (i * 7919 + seed * 13) % n;
    const isOn = order < on;
    const isGhost = !isOn && order < gh;
    out.push(
      <rect
        key={i}
        x={x + 2 + k * gx + gx * 0.2}
        y={y + 2 + r * gy + gy * 0.22}
        width={Math.max(1.6, gx * 0.6)}
        height={Math.max(1.8, gy * 0.56)}
        fill={isOn ? LIGHT : C.dark}
        fillOpacity={isOn ? 0.95 : 0.9}
        stroke={isGhost ? '#8fb3ff' : 'none'}
        strokeWidth={isGhost ? 0.9 : 0}
        strokeDasharray={isGhost ? '1.6 1.2' : undefined}
        className="ti-win"
        style={{ transitionDelay: isOn ? `${delay + order * 22}ms` : '0ms' }}
      />
    );
  }
  return <g>{out}</g>;
}

export const Tree = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="3" rx="11" ry="3.5" fill="rgba(0,0,0,0.28)" />
    <rect x="-1.2" y="-6" width="2.4" height="8" fill="#3b2f25" />
    <circle cx="-4" cy="-9" r="6.5" fill={C.green2} />
    <circle cx="4" cy="-10" r="7" fill={C.green} />
    <circle cx="0" cy="-15" r="6" fill="#465c3b" />
  </g>
);

export const LampPost = ({ x, y, on }) => (
  <g>
    <line x1={x} y1={y} x2={x} y2={y - 22} stroke="#4c4339" strokeWidth="1.6" />
    <line x1={x} y1={y - 22} x2={x + 5} y2={y - 22} stroke="#4c4339" strokeWidth="1.4" />
    <circle cx={x + 5} cy={y - 20.5} r="1.9" fill={on ? LIGHT : '#5a5048'} />
    {on && <ellipse cx={x + 5} cy={y + 1} rx="11" ry="3" fill={LIGHT} opacity="0.1" />}
  </g>
);

export function Label({ x, y, name, sub, anchor = 'middle', size = 14 }) {
  return (
    <g pointerEvents="none">
      <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight="600" fill="#ede8dd" fillOpacity="0.94" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3.5, fontFamily: 'var(--xp-sans)' }}>
        {name}
      </text>
      {sub && (
        <text x={x} y={y + size + 1} textAnchor={anchor} fontSize={size * 0.78} className="xp-mono" fill="rgba(237,232,221,0.6)" style={{ paintOrder: 'stroke', stroke: 'rgba(10,10,9,0.85)', strokeWidth: 3 }}>
          {sub}
        </text>
      )}
    </g>
  );
}

/* ── recipient skins (all anchored at base centre cx, by) ─────────────── */
// Each returns its art + where the wire hooks, where the sign and bubble go.
const SKIN = {
  office: { hook: [-46, -96], sign: [-12, -104], bubble: [40, -106] },
  hall: { hook: [-58, -78], sign: [-6, -96], bubble: [52, -92] },
  ward: { hook: [-52, -92], sign: [-22, -100], bubble: [44, -100] },
  post: { hook: [-30, -102], sign: [10, -64], bubble: [46, -82] },
  tower: { hook: [-30, -132], sign: [-4, -140], bubble: [42, -132] },
  lab: { hook: [-52, -80], sign: [-16, -88], bubble: [44, -94] },
};

export function Building({ skin, cx, by, lit, ghost, busy }) {
  const W = (p) => <Windows {...p} lit={lit} ghost={ghost} delay={120} />;
  switch (skin) {
    case 'hall':
      return (
        <g>
          <rect x={cx - 70} y={by - 6} width={124} height={6} fill={C.concrete} />
          <rect x={cx - 64} y={by - 11} width={112} height={5} fill="#7b7468" />
          <Box x={cx - 60} y={by - 62} w={104} h={51} d={12} fill="#5a5045">
            <W x={cx - 58} y={by - 56} w={100} h={38} rows={3} cols={8} seed={3} />
          </Box>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={cx - 58 + i * 19.5} y={by - 60} width={4.5} height={49} fill="#8d867a" />
          ))}
          <polygon points={`${cx - 64},${by - 62} ${cx - 8},${by - 84} ${cx + 48},${by - 62}`} fill="#7b7166" stroke={C.edge} strokeWidth="0.6" />
          <polygon points={`${cx + 48},${by - 62} ${cx - 8},${by - 84} ${cx},${by - 92} ${cx + 56},${by - 70}`} fill="#544b41" />
          <line x1={cx + 30} y1={by - 70} x2={cx + 30} y2={by - 104} stroke="#8f897d" strokeWidth="1.4" />
          <path className="wm-flag" d={`M${cx + 30},${by - 104} l14,3 l-14,4 z`} fill="#c9573f" />
        </g>
      );
    case 'ward':
      return (
        <g>
          <Box x={cx - 62} y={by - 76} w={66} h={76} d={14} fill="#5d554b">
            <W x={cx - 60} y={by - 70} w={62} h={66} rows={5} cols={5} seed={5} />
          </Box>
          <Box x={cx + 8} y={by - 48} w={52} h={48} d={12} fill="#51493f">
            <W x={cx + 10} y={by - 44} w={48} h={30} rows={2} cols={4} seed={9} />
          </Box>
          <rect x={cx + 24} y={by - 14} width={16} height={14} fill="#1d1916" />
          <g transform={`translate(${cx + 34} ${by - 60})`}>
            <circle r="6.5" fill="#ece6d8" />
            <rect x="-1.6" y="-4.2" width="3.2" height="8.4" fill="#d9483b" />
            <rect x="-4.2" y="-1.6" width="8.4" height="3.2" fill="#d9483b" />
          </g>
          <g transform={`translate(${cx - 82} ${by - 6})`}>
            <rect x="0" y="-10" width="22" height="10" rx="2" fill="#ddd6c6" />
            <rect x="14" y="-8" width="6" height="4" fill="#3a3530" />
            <rect x="2" y="-6" width="9" height="2" fill="#d9483b" />
            <circle cx="5" cy="0.5" r="2" fill="#151311" />
            <circle cx="17" cy="0.5" r="2" fill="#151311" />
            <rect x="6" y="-12.5" width="4" height="2.5" fill="#8fb3ff" className={busy ? 'wm-blink' : undefined} />
          </g>
        </g>
      );
    case 'post':
      return (
        <g>
          <polygon points={`${cx - 58},${by} ${cx - 22},${by - 44} ${cx + 14},${by}`} fill="#5b5a43" stroke={C.edge} strokeWidth="0.6" />
          <polygon points={`${cx + 14},${by} ${cx - 22},${by - 44} ${cx - 8},${by - 52} ${cx + 24},${by - 8}`} fill="#45452f" />
          <polygon points={`${cx - 30},${by} ${cx - 22},${by - 18} ${cx - 14},${by}`} fill={lit > 0.05 ? LIGHT : '#1d1b14'} opacity={lit > 0.05 ? 0.9 : 1} className="ti-win" />
          <Box x={cx + 18} y={by - 34} w={40} h={34} d={10} fill="#4d463c">
            <W x={cx + 20} y={by - 30} w={36} h={20} rows={2} cols={4} seed={7} />
          </Box>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse key={i} cx={cx - 64 + i * 9} cy={by - 2} rx="5" ry="3" fill="#7d7258" />
          ))}
          <line x1={cx - 30} y1={by - 44} x2={cx - 30} y2={by - 104} stroke="#8f897d" strokeWidth="1.6" />
          <circle cx={cx - 30} cy={by - 104} r="2.2" fill="#ff5b1f" className="wm-blink" />
        </g>
      );
    case 'tower':
      return (
        <g>
          <Box x={cx - 34} y={by - 124} w={54} h={124} d={14}>
            <W x={cx - 32} y={by - 118} w={50} h={110} rows={11} cols={4} seed={4} />
          </Box>
          <Box x={cx + 22} y={by - 44} w={36} h={44} d={10} fill="#433b33">
            <W x={cx + 24} y={by - 40} w={32} h={30} rows={3} cols={3} seed={8} />
          </Box>
          <line x1={cx - 10} y1={by - 132} x2={cx - 10} y2={by - 152} stroke="#8f897d" strokeWidth="1.4" />
          <circle cx={cx - 10} cy={by - 152} r="2" fill="#ff5b1f" className="wm-blink" />
        </g>
      );
    case 'lab':
      return (
        <g>
          <Box x={cx - 58} y={by - 62} w={92} h={62} d={12}>
            <path d={Array.from({ length: 6 }, (_, i) => `M${cx - 58 + i * 15.3},${by - 62} l7.6,-9 l7.6,9`).join(' ')} fill="#5f574c" stroke="#8f897d" strokeWidth="0.8" />
            <W x={cx - 56} y={by - 56} w={88} h={40} rows={3} cols={7} seed={6} />
          </Box>
          <rect x={cx + 40} y={by - 90} width={10} height={90} fill="#6f685d" />
          <rect x={cx + 40} y={by - 84} width={10} height={4} fill="#c9573f" opacity="0.8" />
          {busy && [0, 1, 2].map((i) => <circle key={i} cx={cx + 45} cy={by - 94} r="5" fill="#b9b2a4" className="wm-smoke" style={{ '--o': 0.5, animationDelay: `${i * 1.2}s` }} />)}
        </g>
      );
    default:
      return (
        <g>
          <Box x={cx - 52} y={by - 84} w={70} h={84} d={14}>
            <W x={cx - 50} y={by - 78} w={66} h={74} rows={6} cols={5} seed={2} />
          </Box>
          <Box x={cx + 20} y={by - 46} w={42} h={46} d={10} fill="#433b33">
            <W x={cx + 22} y={by - 42} w={38} h={30} rows={3} cols={3} seed={6} />
          </Box>
          <rect x={cx - 26} y={by - 12} width={14} height={12} fill="#1d1916" />
        </g>
      );
  }
}

/* ── the issue bubble (SimCity-style, cream with a tone stroke) ─────── */
function Bubble({ x, y, Icon, tone, label, ghost, pop }) {
  const col = tone === 'good' ? '#13a86b' : tone === 'info' ? '#2f5fa8' : tone === 'bad' ? '#d9483b' : '#c98a00';
  const w = 28;
  return (
    <g transform={`translate(${x} ${y})`} opacity={ghost ? 0.62 : 1} pointerEvents="none">
      <g className={`wm-bob ${pop ? 'wm-pop' : ''}`}>
        <title>{label}</title>
        <path d={`M${-w / 2},-26 h${w} a4,4 0 0 1 4,4 v15 a4,4 0 0 1 -4,4 h${-w / 2 + 5} l-5,6 l-5,-6 h${-w / 2 + 5} a4,4 0 0 1 -4,-4 v-15 a4,4 0 0 1 4,-4 z`} fill="#ece6d8" stroke={col} strokeWidth="1.8" strokeDasharray={ghost ? '3 2' : undefined} />
        <Icon x={-7.5} y={-22} width={15} height={15} color={col} strokeWidth={2.6} />
      </g>
    </g>
  );
}

/* ── the scene ─────────────────────────────────────────────────────── */
function layout(narrow) {
  if (narrow)
    return { W: 520, H: 228, base: 170, you: 66, mast: 104, mastTop: 70, poles: [206, 304], rx: 420, wireY: 82, scale: 0.86, trees: [[20, 128, 0.8], [168, 120, 0.7], [262, 124, 0.75], [500, 132, 0.8]], lamps: [150, 360] };
  return {
    W: 1000,
    H: 232,
    base: 174,
    you: 110,
    mast: 168,
    mastTop: 62,
    poles: [300, 432, 564, 692],
    rx: 846,
    wireY: 76,
    scale: 1,
    trees: [[34, 132, 1], [236, 124, 0.85], [372, 128, 0.9], [506, 120, 0.8], [624, 126, 0.95], [968, 136, 1], [760, 122, 0.7]],
    lamps: [250, 500, 760],
  };
}

function wirePath(pts, sag) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += ` Q${(x0 + x1) / 2},${(y0 + y1) / 2 + sag} ${x1},${y1}`;
  }
  return d;
}

/**
 * props: recipient {name, role, skin}, sender, narrow, depth (0..1), typing,
 * bulbs [{lit, color}], forecast (0..1), received (0..1 or null), bubble
 * {icon, tone, label, ghost}, sending (bool), reduced, onArrive.
 */
export const Scene = memo(function Scene({ recipient, sender = 'Kamu', narrow, depth = 0, typing, bulbs = [], forecast = 0, received = null, bubble, sending, reduced, onArrive }) {
  const L = useMemo(() => layout(narrow), [narrow]);
  const skin = SKIN[recipient.skin] ? recipient.skin : 'office';
  const S = SKIN[skin];
  const s = L.scale;
  const at = (dx, dy) => [L.rx + dx * s, L.base + dy * s];
  const hook = at(...S.hook);
  const pts = [[L.mast, L.mastTop + 4], ...L.poles.map((x) => [x, L.wireY]), hook];
  const d = wirePath(pts, narrow ? 10 : 12);
  const pathRef = useRef(null);
  const [pkt, setPkt] = useState(null);
  const arrived = useRef(false);

  useEffect(() => {
    if (!sending || arrived.current) return;
    const el = pathRef.current;
    const total = el?.getTotalLength?.() ?? 0;
    if (reduced || !total) {
      arrived.current = true;
      onArrive?.();
      return;
    }
    const dur = 1150;
    const t0 = performance.now();
    let raf = 0;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = el.getPointAtLength(e * total);
      setPkt({ x: p.x, y: p.y, k: e, total });
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        arrived.current = true;
        setPkt(null);
        onArrive?.();
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [sending, reduced, onArrive]);

  const lit = received ?? 0;
  const glow = received != null ? 0.85 : 0.12 + depth * 0.7;
  const signW = Math.max(1, bulbs.length) * 13 + 8;
  const [sx, sy] = at(...S.sign);
  const [bx, by] = at(...S.bubble);
  const arrivedNow = received != null;

  return (
    <svg viewBox={`0 ${skin === 'tower' ? 0 : 30} ${L.W} ${L.H - (skin === 'tower' ? 0 : 30)}`} className="w-full h-auto block select-none" role="img" aria-label={`Jalur kirim dari ${sender} ke ${recipient.name}`}>
      <defs>
        <radialGradient id="ti-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={LIGHT} stopOpacity="0.9" />
          <stop offset="100%" stopColor={LIGHT} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ti-slab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#332b26" />
          <stop offset="100%" stopColor={C.ground} />
        </linearGradient>
      </defs>

      {/* the board */}
      <path d={`M26,${L.base - 82} L${L.W - 26},${L.base - 82} Q${L.W - 12},${L.base - 82} ${L.W - 10},${L.base - 70} L${L.W - 4},${L.H - 30} Q${L.W - 3},${L.H - 22} ${L.W - 14},${L.H - 22} L14,${L.H - 22} Q3,${L.H - 22} 4,${L.H - 30} L10,${L.base - 70} Q12,${L.base - 82} 26,${L.base - 82} Z`} fill="url(#ti-slab)" />
      <path d={`M14,${L.H - 22} L${L.W - 14},${L.H - 22} Q${L.W - 3},${L.H - 22} ${L.W - 4},${L.H - 30} L${L.W - 4},${L.H - 18} Q${L.W - 4},${L.H - 10} ${L.W - 14},${L.H - 10} L14,${L.H - 10} Q4,${L.H - 10} 4,${L.H - 18} L4,${L.H - 30} Q3,${L.H - 22} 14,${L.H - 22} Z`} fill="#1b1714" />
      <line x1="28" y1={L.base - 81.5} x2={L.W - 28} y2={L.base - 81.5} stroke="rgba(237,232,221,0.07)" />
      {[0.18, 0.46, 0.74].map((f, i) => (
        <ellipse key={i} cx={L.W * f} cy={L.base - 40 + i * 6} rx={L.W * 0.09} ry="9" fill="#27211d" opacity="0.7" />
      ))}

      {/* service road between the two posts */}
      <path d={`M${L.you - 30},${L.base + 14} L${L.rx + 70 * s},${L.base + 14}`} stroke={C.road} strokeWidth={narrow ? 11 : 13} strokeLinecap="round" />
      <path d={`M${L.you - 20},${L.base + 14} L${L.rx + 60 * s},${L.base + 14}`} stroke="#5a5048" strokeWidth="1.4" strokeDasharray="7 10" />

      {L.trees.map(([x, y, k], i) => (
        <Tree key={i} x={x} y={y} s={k * (narrow ? 0.9 : 1)} />
      ))}
      {L.lamps.map((x, i) => (
        <LampPost key={i} x={x} y={L.base + 6} on />
      ))}

      {/* your post */}
      <g>
        <ellipse cx={L.you + 4} cy={L.base + 2} rx="44" ry="6" fill="rgba(0,0,0,0.3)" />
        <Box x={L.you - 34} y={L.base - 40} w={62} h={40} d={12} fill="#51473d">
          <rect x={L.you - 26} y={L.base - 30} width={20} height={13} fill={LIGHT} opacity={typing ? 1 : 0.72} className={typing ? 'wm-flicker' : undefined} />
          <rect x={L.you + 2} y={L.base - 22} width={12} height={22} fill="#1d1916" />
          <circle cx={L.you + 8} cy={L.base - 27} r="1.8" fill={LIGHT} />
        </Box>
        <ellipse cx={L.you - 16} cy={L.base + 3} rx="22" ry="4" fill={LIGHT} opacity={typing ? 0.14 : 0.07} />
        <line x1={L.mast} y1={L.base - 2} x2={L.mast} y2={L.mastTop} stroke="#8f897d" strokeWidth="2" />
        <line x1={L.mast - 7} y1={L.mastTop + 14} x2={L.mast + 7} y2={L.mastTop + 14} stroke="#8f897d" strokeWidth="1.4" />
        <line x1={L.mast - 5} y1={L.mastTop + 26} x2={L.mast + 5} y2={L.mastTop + 26} stroke="#8f897d" strokeWidth="1.2" />
        <circle cx={L.mast} cy={L.mastTop} r="2.4" fill="#ff5b1f" className="wm-blink" />
        {/* you, at your post: talking while you type */}
        <Figure who={{ id: 'sender', name: sender, role: 'pengirim', presents: 'f' }} mood={0.2} talking={typing} size={narrow ? 52 : 46} x={L.you - 34 - (narrow ? 50 : 44)} y={L.base - (narrow ? 50 : 44)} />
        <Label x={L.you} y={L.base + 31} name={sender} sub="pengirim" size={narrow ? 15 : 14} />
      </g>

      {/* poles */}
      {L.poles.map((x) => (
        <g key={x}>
          <ellipse cx={x + 3} cy={L.base - 6} rx="7" ry="2" fill="rgba(0,0,0,0.3)" />
          <line x1={x} y1={L.base - 6} x2={x} y2={L.wireY - 4} stroke="#5d4c3d" strokeWidth="3.4" />
          <line x1={x - 10} y1={L.wireY + 3} x2={x + 10} y2={L.wireY + 3} stroke="#5d4c3d" strokeWidth="2.2" />
          <circle cx={x - 7} cy={L.wireY + 1} r="1.6" fill="#a8c7c2" />
          <circle cx={x + 7} cy={L.wireY + 1} r="1.6" fill="#a8c7c2" />
        </g>
      ))}

      {/* the wire: base cable + depth glow (+ marching while you type) */}
      <path ref={pathRef} d={d} fill="none" stroke="#120f0d" strokeWidth="2.6" />
      <path d={d} fill="none" stroke={LIGHT} strokeOpacity={glow} strokeWidth="1.6" className={typing && !sending ? 'ti-wire-live' : undefined} style={{ transition: 'stroke-opacity 0.5s' }} />
      {pkt && (
        <g pointerEvents="none">
          <path d={d} fill="none" stroke={LIGHT} strokeWidth="3.2" strokeLinecap="round" strokeDasharray={`${pkt.total * 0.14} ${pkt.total}`} strokeDashoffset={-(pkt.k * pkt.total - pkt.total * 0.14)} opacity="0.75" />
          <circle cx={pkt.x} cy={pkt.y} r="16" fill="url(#ti-glow)" />
          <rect x={pkt.x - 7} y={pkt.y - 4.5} width="14" height="9" rx="2" fill="#ece6d8" stroke="#1a1915" strokeWidth="0.8" />
          <path d={`M${pkt.x - 7},${pkt.y - 4.5} l7,5 l7,-5`} fill="none" stroke="#1a1915" strokeWidth="0.8" />
        </g>
      )}

      {/* recipient */}
      <g>
        <ellipse cx={L.rx} cy={L.base + 2} rx={78 * s} ry="7" fill="rgba(0,0,0,0.32)" />
        {arrivedNow && <ellipse cx={L.rx} cy={L.base + 3} rx={70 * s} ry="9" fill={LIGHT} opacity={0.06 + lit * 0.14} />}
        <g transform={`translate(${L.rx} ${L.base}) scale(${s}) translate(${-L.rx} ${-L.base})`}>
          <Building skin={skin} cx={L.rx} by={L.base} lit={lit} ghost={received == null ? forecast : 0} busy={typing || arrivedNow} />
        </g>
        {/* the person who will read it, at the door: their face previews how it will land, then reacts */}
        <Figure
          who={{ id: 'recipient', name: recipient.name, role: recipient.role }}
          mood={received != null ? -0.35 + received * 1.25 : 0}
          ghost={received == null && depth > 0 ? -0.25 + forecast * 1.1 : null}
          size={narrow ? 56 : 50}
          x={L.rx - 72 * s - (narrow ? 56 : 50)}
          y={L.base - (narrow ? 54 : 48)}
        />
        <circle cx={hook[0]} cy={hook[1]} r="2.2" fill="#a8c7c2" />
        {arrivedNow && !reduced && <circle cx={hook[0]} cy={hook[1]} r="10" fill="none" stroke={LIGHT} strokeWidth="2" className="ti-ping" />}

        {/* the sign: one bulb per interpretation target */}
        {bulbs.length > 0 && (
          <g transform={`translate(${sx - signW / 2} ${sy})`}>
            <line x1={signW / 2} y1="10" x2={signW / 2} y2="20" stroke="#5d4c3d" strokeWidth="1.6" />
            <rect x="0" y="-7" width={signW} height="17" rx="3" fill="#1b1815" stroke="rgba(237,232,221,0.18)" />
            {bulbs.map((b, i) => (
              <g key={i} transform={`translate(${10 + i * 13} 1.5)`}>
                {b.lit && <circle r="8.5" fill={b.color} opacity="0.28" className="ti-bulb-glow" />}
                <circle r="4" fill={b.lit ? b.color : '#3a332d'} stroke={b.lit ? '#fff7' : 'rgba(237,232,221,0.15)'} strokeWidth="0.6" className={b.lit ? 'wm-pop' : undefined} />
              </g>
            ))}
          </g>
        )}
        {bubble && <Bubble x={bx} y={by} Icon={bubble.icon === 'check' ? Check : bubble.icon === 'ask' ? HelpCircle : bubble.icon ?? Lightbulb} tone={bubble.tone} label={bubble.label} ghost={bubble.ghost} pop={bubble.pop} />}
        <Label x={L.rx} y={L.base + 31} name={recipient.name} sub={recipient.role} size={narrow ? 15 : 14} />
      </g>
    </svg>
  );
});
