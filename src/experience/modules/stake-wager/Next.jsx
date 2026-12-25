// PLATFORM · Stake Wager, new Lab version: how far out do you walk?
//
// Confidence is a feeling before it is a percentage, and everybody already owns
// the feeling of standing on a plank over a drop. Evidence is the weight that
// holds the plank down on the near side; what speaks against you hangs off the
// far end. You walk out as far as you dare: the prize above your head and the
// fall under your feet grow with every step, on one scale. Past what the
// evidence can hold, the plank starts to tip. Same model and output as Surface.jsx.

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useSpring } from 'framer-motion';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { Figurine } from '../../people/Figurine';
import { Caption, Native, useBox, useCalm, useCaption } from '../native/kit';
import { actionData, fmt, normalize, wager } from './model';
import './next.css';

const WEIGHT = { strong: 3, medium: 2, weak: 1, against: 2 };
const YOU = { id: 'you', name: 'Kamu', presents: 'm' };

/** How far the evidence can carry you: 0..1 of the plank. */
const holdOf = (m) => {
  const pro = m.evidence.filter((e) => e.strength !== 'against').reduce((s, e) => s + WEIGHT[e.strength], 0);
  const con = m.evidence.filter((e) => e.strength === 'against').reduce((s, e) => s + WEIGHT.against, 0);
  return pro + con ? Math.max(0.12, pro / (pro + con)) : 0.6;
};

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [c, setC] = useState(m.conf.start);
  const [moved, setMoved] = useState(false);
  const [walk, setWalk] = useState(false);
  const [out, setOut] = useState(false);
  const [why, setWhy] = useState(null);
  const [landed, setLanded] = useState(calm ? 99 : 0);
  const [lit, setLit] = useState(null);
  const [box, { w, h }] = useBox();
  const grip = useRef(false);
  const tier = useRef(null);
  const free = useRef(false); // the player took over, the intro stops talking
  const wg = wager(m, c);
  const hold = useMemo(() => holdOf(m), [m]);
  const pro = m.evidence.filter((e) => e.strength !== 'against');
  const con = m.evidence.filter((e) => e.strength === 'against');

  /* the evidence falls into place, one piece and one sentence at a time */
  useEffect(() => {
    if (calm) return undefined;
    const ts = [];
    let at = 1500;
    m.evidence.forEach((e, i) => {
      ts.push(setTimeout(() => {
        setLanded(i + 1);
        e.strength === 'against' ? sfx.loss() : sfx.thud();
        haptic(e.strength === 'strong' ? 24 : 12);
        if (!free.current) { setLit(e.id); cap.tell(e.label, { tone: e.strength === 'against' ? 'bad' : undefined }); }
      }, at));
      at += 900 + e.label.length * 34;
    });
    ts.push(setTimeout(() => { if (!free.current) setLit(null); }, at + 400));
    return () => ts.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, calm]);

  /* geometry, in px */
  const x0 = Math.max(92, w * 0.27);
  const y0 = h * 0.5;
  const len = w - x0 - 30;
  const k = (c - m.conf.min) / (m.conf.max - m.conf.min || 1); // 0..1 along the plank
  const px = 0.05 + k * 0.92;
  const over = Math.max(0, k - hold) / Math.max(0.08, 1 - hold);
  const D = h - y0;
  const lean = Math.min(13, (Math.asin(Math.min(1, 74 / Math.max(80, len))) * 180) / Math.PI);
  const tilt = out ? 0 : over ** 0.85 * lean - (1 - k) * 0.6;
  const bend = px ** 1.6 * (over > 0 ? 24 : 17);
  const yAt = (t) => bend * t * t;
  const spring = calm ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 15 };
  const rot = useSpring(tilt, { stiffness: 190, damping: 11 });
  useEffect(() => { calm ? rot.jump(tilt) : rot.set(tilt); }, [tilt, rot, calm]);
  const beam = useRef(null);
  const upright = useRef(null);
  useMotionValueEvent(rot, 'change', (r) => {
    beam.current?.setAttribute('transform', `rotate(${r})`);
    upright.current?.setAttribute('transform', `rotate(${-r * 0.8})`); // you try to stay on your feet
  });

  // reward and penalty share one ruler, so the eye compares them for free
  const top = useMemo(() => Math.max(...[m.conf.min, m.conf.max, ...m.tiers.map((t) => t.conf[1])].map((x) => { const q = wager(m, x); return Math.max(q.reward, q.penalty); })), [m]);
  const room = Math.max(36, Math.min(y0 - 152, h - y0 - 38 - Math.min(74, len * 0.225) - 44));
  const upH = 14 + (wg.reward / top) * room;
  const dnH = 14 + (wg.penalty / top) * room;

  // near the edge the figures step aside, so they are never cut
  const nudge = Math.min(0, w - 74 - (x0 + px * len));
  const sink = yAt(px) + px * len * Math.sin((Math.max(0, tilt) * Math.PI) / 180); // how far your feet have gone down
  const under = sink + 14;
  const unitOf = <tspan className="pw-unit" dx="4">{m.budget.unit}</tspan>;

  const set = (x) => {
    if (out) return;
    const s = m.conf.step || 1;
    const v = Math.max(m.conf.min, Math.min(m.conf.max, Math.round(x / s) * s));
    if (v === c && moved) return;
    if (!free.current) { free.current = true; setLit(null); }
    setMoved(true);
    setC(v);
    const q = wager(m, v);
    if (tier.current !== q.tier.id) {
      tier.current = q.tier.id;
      sfx.gain(Math.min(3, q.tier.index));
      haptic(10);
      cap.tell(q.tier.label, { tone: (v - m.conf.min) / (m.conf.max - m.conf.min) > hold ? 'bad' : undefined });
    } else sfx.tick();
  };
  const from = (e) => {
    const r = box.current.getBoundingClientRect();
    set(m.conf.min + ((e.clientX - r.left - x0) / len - 0.05) / 0.92 * (m.conf.max - m.conf.min));
  };
  const rock = (e) => {
    free.current = true;
    setLit(lit === e.id ? null : e.id);
    sfx.lift();
    cap.tell([e.label, e.detail], { tone: e.strength === 'against' ? 'bad' : undefined });
  };

  const commit = () => {
    if (out) return;
    setOut(true);
    sfx.stamp();
    setTimeout(() => onComplete?.({ module_type: 'stake_wager', feature_type: 'experimental_candidate', action_data: actionData(m, wg, why), captured_at: new Date().toISOString() }), calm ? 200 : 700);
  };

  // stones sit on the near end, the heaviest nearest the edge of the cliff
  let sx = x0 - 16;
  const stones = pro.map((e) => ({ e, r: 11 + WEIGHT[e.strength] * 5.5 })).sort((a, b) => b.r - a.r).map((s) => { sx -= s.r; const x = sx; sx -= s.r - 1; return { ...s, x: x - x0 }; });
  const squeeze = stones.length ? Math.min(1, (x0 - 24) / Math.max(1, -(stones.at(-1).x - stones.at(-1).r))) : 1;
  const plank = `M${-(x0 - 6)},0 Q0,0 0,0 Q${len * 0.55},${bend * 0.1} ${len},${bend}`;
  const mood = !moved ? 0.2 : over > 0 ? -0.35 - over * 0.65 : 0.55 - k * 0.3;
  const needWhy = m.justification.required && m.justification.options.length > 0;

  return (
    <Native title={m.title} cap={cap} about={m.prompt} className="pw" foot={<CommitBar ready={moved && !out && (!needWhy || !!why)} hint={needWhy && moved ? 'Kenapa sejauh itu?' : 'Geser orangnya'} label="Berhenti di sini" onCommit={commit} />}>
      <Caption cap={cap} />
      {needWhy && moved && !out && (
        <div className="pw-why" role="radiogroup" aria-label="Alasan">
          {m.justification.options.map((j) => <button key={j.id} type="button" role="radio" aria-checked={why === j.id} onClick={() => setWhy(j.id)}>{j.label}</button>)}
        </div>
      )}
      <div className="pw-box" ref={box}
        onPointerDown={(e) => { if (out || e.target.closest('[data-rock]')) return; e.currentTarget.setPointerCapture?.(e.pointerId); grip.current = true; setWalk(true); from(e); }}
        onPointerMove={(e) => grip.current && from(e)}
        onPointerUp={() => { grip.current = false; setWalk(false); }}
        onPointerCancel={() => { grip.current = false; setWalk(false); }}
        role="slider" tabIndex={0} aria-label="Seberapa yakin" aria-valuemin={m.conf.min} aria-valuemax={m.conf.max} aria-valuenow={wg.confidence} aria-valuetext={`${wg.confidence} persen, ${wg.tier.label}. Kalau benar tambah ${fmt(m, wg.reward)}, kalau salah kurang ${fmt(m, wg.penalty)} ${m.budget.unit}`}
        onKeyDown={(e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); set(c + d); } }}
      >
        {w > 0 && h > 0 && (
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
            <defs>
              <linearGradient id="pw-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6d5442" /><stop offset="0.3" stopColor="#4a3c36" /><stop offset="0.62" stopColor="#2b2a2c" /></linearGradient>
                <linearGradient id="pw-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3c4a55" /><stop offset="0.5" stopColor="#a8764d" /><stop offset="0.62" stopColor="#3a2a22" /><stop offset="1" stopColor="#0c0a09" /></linearGradient>
              <linearGradient id="pw-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7a624c" /><stop offset="0.5" stopColor="#4a3a2d" /><stop offset="1" stopColor="#1a1411" /></linearGradient>
              <linearGradient id="pw-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9a869" /><stop offset="1" stopColor="#8f6335" /></linearGradient>
              <radialGradient id="pw-stone" cx="0.35" cy="0.25" r="0.9"><stop offset="0" stopColor="#f4ecdb" /><stop offset="0.6" stopColor="#c3b498" /><stop offset="1" stopColor="#7d6f59" /></radialGradient>
              <radialGradient id="pw-sack" cx="0.35" cy="0.25" r="0.9"><stop offset="0" stopColor="#ff9462" /><stop offset="1" stopColor="#a8330d" /></radialGradient>
              <linearGradient id="pw-up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#62ffb6" stopOpacity="0.15" /><stop offset="1" stopColor="#62ffb6" stopOpacity="0.85" /></linearGradient>
              <linearGradient id="pw-dn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5b1f" stopOpacity="0.15" /><stop offset="1" stopColor="#ff5b1f" stopOpacity="0.95" /></linearGradient>
              <clipPath id="pw-clip"><rect width={w} height={h} rx="20" /></clipPath>
            </defs>
            <g clipPath="url(#pw-clip)">
              <rect width={w} height={h} fill="url(#pw-sky)" />
              <circle cx={w * 0.76} cy={y0 - 34} r="30" fill="#ffd9a0" opacity="0.85" />
              <path d={`M0,${y0 - 40} L${w * 0.16},${y0 - 96} L${w * 0.3},${y0 - 52} L${w * 0.47},${y0 - 118} L${w * 0.66},${y0 - 44} L${w * 0.84},${y0 - 84} L${w},${y0 - 38} V${h} H0 Z`} fill="#63534a" />
              <path d={`M0,${y0 - 8} L${w * 0.24},${y0 - 40} L${w * 0.52},${y0 - 14} L${w * 0.74},${y0 - 46} L${w},${y0 - 4} V${h} H0 Z`} fill="#41342d" />
              <g fill="#ffe9cc" opacity="0.13"><ellipse cx={w * 0.3} cy={h * 0.13} rx={w * 0.2} ry="11" /><ellipse cx={w * 0.42} cy={h * 0.15} rx={w * 0.16} ry="9" /><ellipse cx={w * 0.84} cy={h * 0.22} rx={w * 0.17} ry="9" /></g>
              {/* the depth: walls closing in on a river too far down to hear */}
              <rect y={y0 + 6} width={w} height={h} fill="url(#pw-deep)" />
              <path d={`M${w},${y0 - 12} L${w * 0.86},${y0 + 14} L${w * 0.9},${y0 + D * 0.24} L${w * 0.8},${y0 + D * 0.4} L${w * 0.83},${y0 + D * 0.66} L${w * 0.72},${y0 + D * 0.92} L${w * 0.7},${h} H${w} Z`} fill="#4b382c" />
              <path d={`M${w},${y0 + D * 0.2} L${w * 0.93},${y0 + D * 0.34} L${w * 0.95},${y0 + D * 0.6} L${w * 0.86},${y0 + D * 0.84} L${w * 0.85},${h} H${w} Z`} fill="#33261e" />
              <path d={`M${x0 - 40},${y0 + D * 0.3} L${w * 0.36},${y0 + D * 0.52} L${w * 0.33},${y0 + D * 0.74} L${w * 0.44},${h} H0 V${y0 + D * 0.3} Z`} fill="#33261e" />
              <path d={`M${w * 0.6},${y0 + D * 0.7} Q${w * 0.55},${y0 + D * 0.8} ${w * 0.61},${y0 + D * 0.87} T${w * 0.55},${h} H${w * 0.69} Q${w * 0.72},${y0 + D * 0.9} ${w * 0.63},${y0 + D * 0.82} T${w * 0.612},${y0 + D * 0.7} Z`} fill="#7fb4c4" opacity="0.75" />
              <g fill="#ffe9cc" opacity="0.1"><ellipse className="pw-mist" cx={w * 0.62} cy={y0 + D * 0.6} rx={w * 0.34} ry="13" /><ellipse className="pw-mist" cx={w * 0.52} cy={y0 + D * 0.67} rx={w * 0.26} ry="9" /></g>
              <g fill="none" stroke="#fff1d8" strokeWidth="1.8" strokeLinecap="round" opacity="0.5"><path d={`M${w * 0.5},${y0 + D * 0.38} q5,-5 9,0 q5,-5 9,0`} /><path d={`M${w * 0.56},${y0 + D * 0.43} q4,-4 7,0 q4,-4 7,0`} /></g>
              {/* near cliff */}
              <path d={`M-4,${y0 + 6} H${x0 + 4} L${x0 - 8},${y0 + 44} L${x0 - 2},${y0 + 92} L${x0 - 26},${y0 + 150} L${x0 - 20},${h + 4} H-4 Z`} fill="url(#pw-rock)" />
              <path d={`M-4,${y0 + 6} H${x0 + 4} L${x0 - 2},${y0 + 15} H-4 Z`} fill="#8f7658" />
              {/* what is at stake, both ways, on one ruler */}
              <g transform={`translate(${x0} ${y0})`}>
                {moved && (
                  <motion.g initial={false} animate={{ x: px * len }} transition={spring}>
                    <motion.rect x="-15" width="30" rx="15" fill="url(#pw-up)" initial={false} animate={{ y: sink - 112 - upH, height: upH }} transition={spring} />
                    <motion.rect x="-15" width="30" rx="15" fill="url(#pw-dn)" initial={false} animate={{ y: under, height: dnH }} transition={spring} />
                    <motion.g initial={false} animate={{ y: sink - 112 - upH - 9 }} transition={spring}><text x={nudge} textAnchor="middle" className="pw-num" fill="#8dffcb" style={{ fontSize: 17 + (wg.reward / top) * 17 }}>+{fmt(m, wg.reward)}{unitOf}</text></motion.g>
                    <motion.g initial={false} animate={{ y: Math.min(h - y0 - 12, under + dnH + 24) }} transition={spring}><text x={nudge} textAnchor="middle" className="pw-num" fill="#ff8a5c" style={{ fontSize: 17 + (wg.penalty / top) * 17 }}>−{fmt(m, wg.penalty)}{unitOf}</text></motion.g>
                  </motion.g>
                )}
              </g>
              <g transform={`translate(${x0} ${y0})`}>
                <g ref={beam}>
                  <motion.path d={plank} animate={{ d: plank }} initial={false} transition={spring} fill="none" stroke="#5b3d1f" strokeWidth="13" strokeLinecap="round" />
                  <motion.path d={plank} animate={{ d: plank }} initial={false} transition={spring} fill="none" stroke="url(#pw-wood)" strokeWidth="8" strokeLinecap="round" transform="translate(0 -2)" style={{ stroke: '#cf9d5f' }} />
                  {/* where the way of standing changes */}
                  {m.tiers.slice(1).map((t) => { const q = 0.05 + ((t.conf[0] - m.conf.min) / (m.conf.max - m.conf.min)) * 0.92; return <path key={t.id} d={`M${q * len},${yAt(q) - 7} v9`} stroke="#5b3d1f" strokeWidth="2.5" />; })}
                  {/* evidence for you holds the plank down */}
                  {stones.map(({ e, r, x }) => {
                    const i = m.evidence.indexOf(e);
                    const q = r * squeeze;
                    return i < landed && (
                      <motion.g key={e.id} data-rock role="button" tabIndex={0} aria-label={`${e.label}. ${e.detail}`} className="pw-rock" data-on={lit === e.id || undefined} onClick={() => rock(e)} onKeyDown={(ev) => { if (ev.key === 'Enter') rock(e); }} initial={calm ? false : { y: -240, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 480, damping: 24 }}>
                        <circle cx={x * squeeze} cy={-6 - q} r={Math.max(24, q + 6)} fill="transparent" />
                        <path d={`M${x * squeeze - q * 0.92},-6 l${-q * 0.1},${-q * 0.8} l${q * 0.42},${-q * 0.86} l${q * 0.74},${-q * 0.2} l${q * 0.62},${q * 0.54} l${q * 0.24},${q * 0.8} l${-q * 0.16},${q * 0.52} Z`} strokeLinejoin="round" strokeWidth="4" stroke="url(#pw-stone)" fill="url(#pw-stone)" />
                      </motion.g>
                    );
                  })}
                  {/* what speaks against you hangs from the far end */}
                  {con.map((e, j) => {
                    const i = m.evidence.indexOf(e);
                    const q = 1 - j * 0.12;
                    return i < landed && (
                      <motion.g key={e.id} data-rock role="button" tabIndex={0} aria-label={`${e.label}. ${e.detail}`} className="pw-rock" data-on={lit === e.id || undefined} onClick={() => rock(e)} onKeyDown={(ev) => { if (ev.key === 'Enter') rock(e); }} initial={calm ? false : { opacity: 0, y: -40 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
                          <g transform={`translate(${q * len - 5} ${yAt(q)})`}>
                            <circle cx="0" cy="44" r="27" fill="transparent" />
                            <path d="M0,0 V26" stroke="#d7c3a0" strokeWidth="2.5" />
                            <path d="M-6,26 H6 L16,44 C20,62 -20,62 -16,44 Z" fill="url(#pw-sack)" />
                            <path d="M-7,28 H7" stroke="#d7c3a0" strokeWidth="3" />
                          </g>
                      </motion.g>
                    );
                  })}
                  {/* you */}
                  <motion.g initial={false} animate={{ x: px * len, y: yAt(px) - 5 }} transition={spring}>
                    <g ref={upright}>
                      <g transform="scale(0.31)"><Figurine who={YOU} mood={mood} pose={out ? 'cheer' : over > 0.25 ? 'worry' : walk ? 'shrug' : 'idle'} /></g>
                    </g>
                  </motion.g>
                </g>
                <path d="M-9,16 L0,2 L9,16 Z" fill="#8f7658" />
              </g>
              {!moved && landed >= m.evidence.length && (
                <g transform={`translate(${x0 + px * len + 26} ${y0 - 44})`} className="pw-go" aria-hidden><path d="M0,0 H46 M34,-11 L46,0 L34,11" fill="none" stroke="#fff6e4" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></g>
              )}
            </g>
          </svg>
        )}
      </div>
    </Native>
  );
}
