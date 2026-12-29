// PLATFORM · Stake Wager, new Lab version: how far out do you walk?
//
// Confidence is a feeling before it is a percentage, and everybody already owns
// the feeling of standing on a plank over a drop. Evidence is the weight that
// holds the plank down on the near side; what speaks against you hangs off the
// far end. You walk out as far as you dare: two rods on top, one for being
// right and one for being wrong, fill up with every step on one scale. Past what
// the evidence can hold, the plank starts to tip, and the water below has company. Same model and output as Surface.jsx.

import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import Face from '../native/Face';
import World from '../native/World';
import { actionData, fmt, normalize, wager } from './model';
import './next.css';

const ROOM = ['#6CCBEE', '#4FB4DC', '#0F3D66'];
const WEIGHT = { strong: 3, medium: 2, weak: 1, against: 2 };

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
  const [out, setOut] = useState(false);
  const [why, setWhy] = useState(null);
  const [landed, setLanded] = useState(calm ? 99 : 0);
  const [lit, setLit] = useState(null);
  const geo = useRef(null);
  const grip = useRef(false);
  const tier = useRef(null);
  const free = useRef(false); // the player took over, the intro stops talking
  const wg = wager(m, c);
  const hold = useMemo(() => holdOf(m), [m]);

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

  const k = (c - m.conf.min) / (m.conf.max - m.conf.min || 1); // 0..1 along the plank
  const over = Math.max(0, k - hold) / Math.max(0.08, 1 - hold);

  // being right and being wrong share one ruler, so the eye compares them for free
  const top = useMemo(() => Math.max(...[m.conf.min, m.conf.max, ...m.tiers.map((t) => t.conf[1])].map((x) => { const q = wager(m, x); return Math.max(q.reward, q.penalty); })) || 1, [m]);
  const items = useMemo(() => [
    { id: 'up', label: moved ? `Benar  +${fmt(m, wg.reward)}` : 'Kalau benar', health: moved ? wg.reward / top : 0, danger: null, coat: 'up', quiet: true, now: `${fmt(m, wg.reward)} ${m.budget.unit}` },
    { id: 'down', label: moved ? `Salah  −${fmt(m, wg.penalty)}` : 'Kalau salah', health: moved ? wg.penalty / top : 0, danger: null, coat: 'down', quiet: true, now: `${fmt(m, wg.penalty)} ${m.budget.unit}` },
  ], [m, moved, wg.reward, wg.penalty, top]);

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
    const r = e.currentTarget.getBoundingClientRect();
    set(m.conf.min + ((e.clientX - r.left - geo.current.x0) / geo.current.L - 0.06) / 0.86 * (m.conf.max - m.conf.min));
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

  const needWhy = m.justification.required && m.justification.options.length > 0;

  const words = (id) => `${id === 'up' ? 'Kalau kamu benar, tambah' : 'Kalau kamu salah, kurang'} ${fmt(m, id === 'up' ? wg.reward : wg.penalty)} ${m.budget.unit}.`;
  return (
    <World room={ROOM} items={items} words={words} title={m.title} about={m.prompt} cap={cap} className="pw"
      foot={<CommitBar ready={moved && !out && (!needWhy || !!why)} hint={needWhy && moved ? 'Kenapa sejauh itu?' : 'Geser orangnya'} label="Berhenti di sini" onCommit={commit} />}
      aboveDock={needWhy && moved && !out && (
        <div className="pw-why" role="radiogroup" aria-label="Alasan">
          {m.justification.options.map((j) => <button key={j.id} type="button" role="radio" aria-checked={why === j.id} onClick={() => setWhy(j.id)}>{j.label}</button>)}
        </div>
      )}
    >
      {(api) => {
        const q = (geo.current = layout(api, m, k, moved ? over : 0));
        const me = q.on(0.06 + 0.86 * k);
        const S = q.S;
        const fear = moved ? Math.min(1, over * 1.5) : 0;
        return (
          <>
            <Pool q={q} hung={(id) => m.evidence.findIndex((e) => e.id === id) < landed} tiers={m.tiers.slice(1).map((t) => 0.06 + ((t.conf[0] - m.conf.min) / (m.conf.max - m.conf.min)) * 0.86)} fins={moved ? Math.ceil(over * 3) : 0} />
            <div className="pw-box" style={{ top: api.top, bottom: api.bottom, cursor: out ? 'default' : 'ew-resize' }}
              onPointerDown={(e) => { if (out) return; e.currentTarget.setPointerCapture?.(e.pointerId); grip.current = true; from(e); }}
              onPointerMove={(e) => grip.current && from(e)}
              onPointerUp={() => { grip.current = false; }}
              onPointerCancel={() => { grip.current = false; }}
              role="slider" tabIndex={0} aria-label="Seberapa yakin" aria-valuemin={m.conf.min} aria-valuemax={m.conf.max} aria-valuenow={wg.confidence} aria-valuetext={`${wg.confidence} persen, ${wg.tier.label}. Kalau benar tambah ${fmt(m, wg.reward)}, kalau salah kurang ${fmt(m, wg.penalty)} ${m.budget.unit}`}
              onKeyDown={(e) => { const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (d) { e.preventDefault(); set(c + d); } }}
            />
            <div className="pw-me" data-out={out || undefined} data-walk={moved ? Math.round(k * 24) % 2 : undefined} style={{ width: S, height: S * 1.9, transform: `translate(${me.x - S / 2}px, ${me.y - S * 1.9 + 3}px) rotate(${me.a * 0.35}deg)` }} aria-hidden>
              <svg viewBox="0 0 100 80" className="pw-body">
                <path d="M30 40 h16 v40 h-16 Z" fill="#33406B" className="pw-l1" /><path d="M54 40 h16 v40 h-16 Z" fill="#232C4D" className="pw-l2" />
                <path d="M2 0 H98 L88 48 H12 Z" fill="#FFC629" /><path d="M50 0 H98 L88 48 H50 Z" fill="#EBA70C" />
              </svg>
              <i style={{ transform: `rotate(${20 + fear * 118}deg)` }} /><i style={{ transform: `rotate(${-20 - fear * 118}deg)` }} />
              <Face i={6} coat="#FFC629" shade="#EBA70C" mood={0.5 - fear * 1.5} gaze={moved ? 0.6 : 1} talk={fear > 0.7} />
            </div>
            {!moved && <svg className="pw-hint" viewBox="0 0 64 20" style={{ left: me.x + S * 0.62, top: me.y - S * 0.75 }} aria-hidden><path d="M0 6 H40 V0 L64 10 L40 20 V14 H0 Z" fill="#FFC629" /></svg>}
            {m.evidence.map((e, i) => {
              const p = q.w[e.id], con = e.strength === 'against', here = i < landed;
              return (
                <button key={e.id} type="button" data-rock className="pw-rock" data-lit={lit === e.id || undefined} data-con={con || undefined} disabled={!here} onClick={() => rock(e)} aria-label={`${e.label}. ${e.detail}`}
                  style={{ width: p.w, height: p.h, transform: `translate(${p.x - p.w / 2}px, ${here ? p.y : p.y - (con ? -260 : 460)}px) rotate(${con ? 0 : p.a}deg)`, transitionDuration: here && !moved ? undefined : '0.12s' }}>
                  <svg viewBox="0 0 60 50" preserveAspectRatio="none" aria-hidden>
                    <path d="M20 14 a10 10 0 0 1 20 0 h-6 a4 4 0 0 0 -8 0 Z" fill={con ? '#C22D1E' : '#232C4D'} />
                    <path d="M14 13 H46 Q50 13 51 17 L59 45 Q60 50 55 50 H5 Q0 50 1 45 L9 17 Q10 13 14 13 Z" fill={con ? '#F0523F' : '#4C5C94'} />
                    <path d="M30 13 H46 Q50 13 51 17 L59 45 Q60 50 55 50 H30 Z" fill={con ? '#C22D1E' : '#364373'} />
                  </svg>
                </button>
              );
            })}
          </>
        );
      }}
    </World>
  );
}

const SIZE = { strong: 1, medium: 0.8, weak: 0.62, against: 0.72 };

/** The board turns around the edge of the deck; everything on it follows. */
function layout({ w, h, top, bottom, room }, m, k, over) {
  const wide = w > 700;
  const x0 = wide ? w * 0.27 : w * 0.3, L = wide ? w * 0.56 : w * 0.61, near = wide ? Math.min(260, w * 0.18) : x0 - 6;
  const y = top + room * (wide ? 0.5 : 0.52), sea = top + room * 0.78;
  const S = Math.min(wide ? 96 : 78, room * 0.22);
  const turn = Math.tan(((over * 13) * Math.PI) / 180), bend = 6 + k * k * room * 0.045;
  const on = (t) => ({ x: x0 + L * t, y: y + turn * L * t + bend * t * t, a: (Math.atan(turn + (2 * bend * t) / L) * 180) / Math.PI });
  const back = (d) => ({ x: x0 - d, y: y - turn * d, a: (Math.atan(turn) * 180) / Math.PI });
  // weights: a heap on the near end, heavy ones below; what speaks against you hangs off the far end
  const U = Math.min(wide ? 92 : 62, near * 0.62, room * 0.17), out = {};
  let row = 0, lift = 0, tall = 0;
  [...m.evidence].filter((e) => e.strength !== 'against').sort((a, b) => SIZE[b.strength] - SIZE[a.strength]).forEach((e) => {
    const ww = U * SIZE[e.strength], hh = ww * 0.84;
    if (row && row + ww > near) { row = 0; lift += tall; tall = 0; }
    const p = back(near - row - ww / 2);
    out[e.id] = { x: p.x, y: p.y - lift - hh - 1, a: p.a, w: ww, h: hh };
    row += ww + 2; tall = Math.max(tall, hh);
  });
  m.evidence.filter((e) => e.strength === 'against').forEach((e, i) => {
    const p = on(0.985 - i * 0.16), ww = U * 0.8, rope = 20 + (i % 2) * 14;
    out[e.id] = { x: p.x, y: p.y + rope, a: 0, w: ww, h: ww * 0.84, rope: [p.x, p.y, rope + 4, e.id] };
  });
  return { x0, L, y, sea, top, floor: h - bottom, near, S, on, back, ropes: Object.values(out).filter((o) => o.rope).map((o) => o.rope), wide, room, w: out, W: w };
}

/** A flat afternoon by the water: sky, one house, the deck, the board, the pool. */
function Pool({ q, tiers, fins, hung }) {
  const { x0, y, sea, floor, W, top, near, on, back, room, wide } = q;
  const a = back(near), p = on(0), c = on(0.5), z = on(1);
  const ctl = { x: 2 * c.x - (p.x + z.x) / 2, y: 2 * c.y - (p.y + z.y) / 2 };
  const T = 9;
  const hx = W * (wide ? 0.56 : 0.62), hw = W - hx + 10, hh = room * 0.2;
  const waves = [[0.08, 0.3, 40], [0.44, 0.24, 54], [0.8, 0.36, 36], [0.24, 0.62, 58], [0.62, 0.66, 44], [0.92, 0.74, 50]];
  const depth = floor - sea;
  return (
    <svg className="pw-pool" aria-hidden>
      <rect x="0" y={top} width={W} height={sea - top} fill={ROOM[0]} />
      {/* one house, two palms */}
      <g>
        <path d={`M${hx - 26} ${sea - hh - 9} H${W} V${sea - hh} H${hx - 26} Z`} fill="#fff" />
        <rect x={hx} y={sea - hh} width={hw} height={hh} fill="#F7A893" />
        <rect x={hx + hw * 0.2} y={sea - hh * 0.74} width={hw * 0.46} height={hh * 0.74} fill="#2E6F9E" />
        <path d={`M${hx + hw * 0.43} ${sea - hh * 0.74} h${hw * 0.23} v${hh * 0.74} h${-hw * 0.23} Z`} fill="#24587F" />
        <rect x={hx - 10} y={sea - 8} width={W - hx + 10} height="8" fill="#FBE3D8" />
      </g>
      {[[hx - 36, 1], [hx - 66, 0.72]].map(([px, s], i) => {
        const H = room * 0.42 * s, cy = sea - H;
        return <g key={i} fill="#1E7F62"><path d={`M${px - 3} ${cy} L${px + 3} ${cy} L${px + 5} ${sea} L${px - 4} ${sea} Z`} fill="#8E5B4A" />{[-160, -125, -55, -20, 18, 162].map((r) => <path key={r} d={`M0 0 Q${20 * s} ${-10 * s} ${42 * s} ${2 * s} Q${20 * s} ${2 * s} 0 0 Z`} transform={`translate(${px} ${cy}) rotate(${r})`} fill={Math.abs(r) < 90 ? '#15644D' : undefined} />)}</g>;
      })}
      <rect x="0" y={sea} width={W} height={depth} fill="#1C86CC" />
      <rect x="0" y={sea + depth * 0.52} width={W} height={depth} fill="#1570B4" />
      {waves.map(([wx, wy, ww], i) => <path key={i} d={`M${W * wx - ww / 2} ${sea + depth * wy} q${ww / 4} -6 ${ww / 2} 0 t${ww / 2} 0`} fill="none" stroke="#A8E2F7" strokeWidth="3.5" strokeLinecap="round" />)}
      {[0.5, 0.76, 0.33].map((fx, i) => (
        <g key={i} className="pw-fin" data-on={i < fins || undefined} style={{ transform: `translate(${x0 + (W - x0) * fx}px, ${sea + depth * (0.3 + i * 0.13)}px) ${i < fins ? '' : 'translateY(46px) scaleY(0)'}` }}>
          <g><path d="M-22 0 Q-6 -8 6 -36 Q12 -12 26 0 Z" fill="#50607F" /><path d="M6 -36 Q12 -12 26 0 H8 Q10 -18 6 -36 Z" fill="#35425E" /><path d="M-32 1 H36" stroke="#A8E2F7" strokeWidth="4" strokeLinecap="round" /></g>
        </g>
      ))}
      {/* the deck */}
      <rect x="0" y={y + T} width={x0} height={floor - y} fill="#F2735A" />
      <rect x={x0 - Math.min(34, x0 * 0.24)} y={y + T} width={Math.min(34, x0 * 0.24)} height={floor - y} fill="#CE5440" />
      <rect x="0" y={y + T} width={x0} height="10" fill="#FBE3D8" />
      {q.ropes.map(([rx, ry, len, id], i) => !hung(id) ? null : <path key={i} d={`M${rx} ${ry} v${len}`} stroke="#1B1830" strokeWidth="3" />)}
      {/* the board */}
      <path d={`M${a.x} ${a.y} L${p.x} ${p.y} Q${ctl.x} ${ctl.y} ${z.x} ${z.y} v${T} Q${ctl.x} ${ctl.y + T} ${p.x} ${p.y + T} L${a.x} ${a.y + T} Z`} fill="#C9C3DA" />
      <path d={`M${a.x} ${a.y} L${p.x} ${p.y} Q${ctl.x} ${ctl.y} ${z.x} ${z.y}`} fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      {tiers.map((t, i) => { const n = on(t); return <path key={i} d={`M${n.x} ${n.y - 3} v${T + 3}`} stroke="#1B1830" strokeWidth="3" />; })}
    </svg>
  );
}
