// PLATFORM · Manual Assignment, new Lab version: people carry their work.
//
// A load is a thing with a weight. Each person holds their tasks above their
// head; a block is as tall as it is heavy, a line marks what they can lift, and
// a body under too much sags, sweats and shakes. Nobody has to read "12/8".
// Pick a block up: whoever can take it lifts their arms, whoever cannot turns
// away. A block's name is said while you hold it. Same model and output as Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Lock, Scissors } from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { glyph } from '../kit/glyphs';
import { CommitBar } from '../kit/Frame';
import { Figurine } from '../../people/Figurine';
import { Caption, Native, useBox, useCalm, useCaption } from '../native/kit';
import { actionData, derive, fmt, normalize, tryMove, trySplit } from './model';
import './next.css';

/** Whoever is not a person: a small machine or a cart, with the same body language. */
function Machine({ a, over, dead, Icon }) {
  const unit = a.kind === 'unit';
  return (
    <g>
      <ellipse cy="-2" rx="78" ry="10" fill="rgba(0,0,0,0.35)" />
      {unit ? (
        <>
          <rect x="-92" y="-196" width="184" height="26" rx="7" fill="#b9a98c" />
          <rect x="-80" y="-170" width="160" height="104" rx="12" fill={dead ? '#4a4340' : '#6d7f86'} />
          <rect x="-80" y="-170" width="160" height="22" rx="10" fill="rgba(255,255,255,0.12)" />
          {[-46, 46].map((x) => <g key={x}><circle cx={x} cy="-34" r="33" fill="#191614" /><circle cx={x} cy="-34" r="14" fill="#8d8476" /></g>)}
        </>
      ) : (
        <>
          <path d="M-52,-150 L-66,-236 M52,-150 L66,-236" stroke="#5f6d74" strokeWidth="16" strokeLinecap="round" />
          <rect x="-58" y="-190" width="116" height="122" rx="24" fill="#7f9098" />
          <rect x="-44" y="-176" width="88" height="50" rx="14" fill="#16201f" />
          {over ? <path d="M-28,-160 l16,16 m0,-16 l-16,16 M12,-160 l16,16 m0,-16 l-16,16" stroke="#ff7a45" strokeWidth="6" strokeLinecap="round" /> : <g fill="#7dffd0"><circle cx="-20" cy="-152" r="8" /><circle cx="20" cy="-152" r="8" /></g>}
          <rect x="-40" y="-70" width="28" height="66" rx="9" fill="#5f6d74" /><rect x="12" y="-70" width="28" height="66" rx="9" fill="#5f6d74" />
        </>
      )}
      <Icon x={-24} y={unit ? -142 : -120} width="48" height="48" color={dead ? '#ff7a45' : '#f4ecdb'} strokeWidth={2} />
      {dead && <g className="mc-smoke" fill="rgba(210,200,185,0.45)"><circle cx="56" cy="-206" r="13" /><circle cx="72" cy="-236" r="18" /><circle cx="54" cy="-270" r="22" /></g>}
    </g>
  );
}

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [pieces, setPieces] = useState(m.initial);
  const [held, setHeld] = useState(null); // pid in the hand
  const [hover, setHover] = useState(null); // actor id under it
  const [hand, setHand] = useState(null); // { x, y } while dragging
  const [no, setNo] = useState(null);
  const [land, setLand] = useState(null);
  const [done, setDone] = useState(false);
  const [box, { w, h }] = useBox();
  const counts = useRef({ swaps: 0, reassigns: 0 });
  const grip = useRef(null);
  const d = useMemo(() => derive(m, pieces), [m, pieces]);

  /* one ruler for everybody */
  const n = m.actors.length;
  const col = w / n;
  const body = Math.min(150, Math.max(78, h * 0.235));
  const sc = body / 330;
  const floorH = d.pool.length || m.initial.some((p) => !p.at) ? 74 : 30;
  const base = h - floorH - 24; // where the feet are
  const headroom = base - body * 0.8 - 18;
  const tallest = Math.max(1, ...m.actors.map((a) => a.capacity * 1.12), ...m.actors.map((a) => m.initial.filter((p) => p.at === a.id).reduce((s, p) => s + p.load, 0)));
  const unit = Math.max(5, Math.min(34, headroom / tallest));
  const bw = Math.min(150, col - 12);
  const named = bw >= 104;
  const stackAt = base - body * 0.79;
  const high = (load) => Math.max(17, load * unit - 2);

  const say = useCallback((next) => {
    const q = derive(m, next);
    const v = q.hard[0];
    if (v) return cap.tell(v.reason, { tone: 'bad' });
    if (q.over.length) return cap.tell(`${m.actor[q.over[0]].name} memikul terlalu banyak.`, { tone: 'bad' });
    if (q.pool.length) return cap.tell(q.pool.length === 1 ? 'Satu lagi masih di lantai.' : `${q.pool.length} masih di lantai.`);
    const s = q.violations[0];
    if (s) return cap.tell(s.reason);
    return cap.tell('Semua terangkat.', { tone: 'good' });
  }, [cap, m]);

  const lift = (p) => {
    const t = m.task[p.aid];
    setHeld(p.pid);
    if (m.locked.has(p.aid)) return cap.tell(`${t.label} tidak bisa dipindah.`, { tone: 'bad' });
    sfx.lift();
    haptic(8);
    return cap.tell([t.label + (/[.!?]$/.test(t.label) ? '' : '.'), t.hint].filter(Boolean), { by: undefined });
  };
  const put = (pid, target) => {
    const r = tryMove(m, pieces, pid, target);
    setHeld(null);
    setHover(null);
    setHand(null);
    if (!r) return say(pieces);
    if (r.reject) {
      sfx.loss();
      haptic([8, 30, 8]);
      setNo(r.actor);
      setTimeout(() => setNo(null), 500);
      return cap.tell(r.reject, { tone: 'bad' });
    }
    if (r.kind === 'reassign') counts.current.reassigns += 1;
    if (r.kind === 'swap') counts.current.swaps += 1;
    const was = d;
    setPieces(r.next);
    setLand(r.to);
    setTimeout(() => setLand(null), 420);
    const q = derive(m, r.next);
    const relief = was.over.length + was.hard.length - q.over.length - q.hard.length;
    sfx.drop();
    if (relief > 0) sfx.take(Math.min(4, counts.current.reassigns));
    else if (relief < 0) sfx.loss(true);
    else sfx.commit();
    haptic(relief < 0 ? [20, 30, 20] : [10, 16]);
    return say(r.next);
  };
  const cut = (pid) => {
    const r = trySplit(m, pieces, pid);
    if (r.reject) { sfx.loss(); cap.tell(r.reject, { tone: 'bad' }); return; }
    sfx.spark();
    setPieces(r.next);
    setHeld(null);
    cap.tell('Terbelah dua.');
  };

  const actorAt = (e) => {
    const r = box.current.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (y > h - floorH + 6) return 'floor';
    return m.actors[Math.max(0, Math.min(n - 1, Math.floor(x / col)))].id;
  };
  const point = (e) => { const r = box.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e, p) => {
    if (done) return;
    e.stopPropagation();
    // with something in your hand, touching anyone's pile means "here", unless you start dragging it
    const onto = movable && p.at && p.at !== hp.at ? p.at : null;
    grip.current = { pid: p.pid, x: e.clientX, y: e.clientY, moved: false, was: held === p.pid, fixed: m.locked.has(p.aid), onto };
    if (!onto) lift(p);
  };
  useEffect(() => {
    const move = (e) => {
      const g = grip.current;
      if (!g || g.fixed) return;
      if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return;
      if (g.onto) { g.onto = null; lift(pieces.find((x) => x.pid === g.pid)); }
      g.moved = true;
      setHand(point(e));
      const id = actorAt(e);
      if (id !== g.over) {
        g.over = id;
        setHover(id);
        const p = pieces.find((x) => x.pid === g.pid);
        const r = id === 'floor' ? null : tryMove(m, pieces, g.pid, { type: 'actor', id });
        if (r?.reject) cap.tell(r.reject, { tone: 'bad' });
        else { cap.tell(m.task[p.aid].label); sfx.tick(); }
      }
    };
    const up = (e) => {
      const g = grip.current;
      grip.current = null;
      if (!g) return;
      if (!g.moved && g.onto) { put(held, { type: 'actor', id: g.onto }); return; }
      if (!g.moved) { if (g.was || g.fixed) setHeld(null); return; }
      const id = actorAt(e);
      put(g.pid, id === 'floor' ? { type: 'pool' } : { type: 'actor', id });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  });

  const commit = () => {
    if (done || !d.ready) return;
    setDone(true);
    setHeld(null);
    sfx.take(4);
    setTimeout(() => onComplete?.({ module_type: 'manual_assignment', feature_type: 'manual_assignment', action_data: actionData(m, pieces, counts.current, true), captured_at: new Date().toISOString() }), calm ? 200 : 700);
  };

  const hp = held && pieces.find((p) => p.pid === held);
  const movable = hp && !m.locked.has(hp.aid) ? hp : null;
  const may = movable && Object.fromEntries(m.actors.map((a) => [a.id, a.id === hp.at ? null : tryMove(m, pieces, held, { type: 'actor', id: a.id })]));
  const blocks = [];
  m.actors.forEach((a, i) => {
    let y = stackAt;
    // the heaviest is held lowest, so a stack reads at a glance
    [...d.stats[a.id].pieces].sort((p, q) => q.load - p.load).forEach((p) => { const H = high(p.load); if (hand && p.pid === held) { blocks.push({ p, a, x: 0, y: 0, H, w: bw, top: 0 }); return; } y -= H + 2; blocks.push({ p, a, x: col * i + (col - bw) / 2, y, H, w: bw, top: stackAt - y }); });
  });
  const pw = Math.min(170, (w - 12) / Math.max(1, d.pool.length) - 8);
  d.pool.forEach((p, i) => blocks.push({ p, a: null, x: (w - (pw + 8) * d.pool.length) / 2 + 4 + i * (pw + 8), y: h - 58, H: 48, w: pw }));
  const badOf = (p) => d.hard.some((v) => v.assignable_ids.includes(p.aid) && v.actor_id === p.at);
  const wait = d.pool.length ? `${d.pool.length} masih di lantai` : d.hard.length ? 'Pisahkan yang menyala' : 'Turunkan yang berlebih';

  return (
    <Native title={m.title} cap={cap} about={m.prompt} className="mc" foot={<CommitBar ready={d.ready && !done} hint={wait} label="Selesai dibagi" onCommit={commit} quiet={d.over.length > 0} />}>
      <Caption cap={cap} />
      <div className="mc-box" ref={box} onPointerDown={() => held && !grip.current && setHeld(null)}>
        {w > 0 && h > 0 && (
          <>
            <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="mc-scene" aria-hidden>
              <defs>
                <linearGradient id="mc-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#231d19" /><stop offset="1" stopColor="#54412f" /></linearGradient>
                <linearGradient id="mc-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7b5e43" /><stop offset="1" stopColor="#3a2b20" /></linearGradient>
                <clipPath id="mc-clip"><rect width={w} height={h} rx="20" /></clipPath>
              </defs>
              <g clipPath="url(#mc-clip)">
                <rect width={w} height={h} fill="url(#mc-wall)" />
                <rect y={base - 14} width={w} height={h - base + 14} fill="url(#mc-floor)" />
                {m.actors.map((a, i) => {
                  const s = d.stats[a.id];
                  const cx = col * (i + 0.5);
                  const r = may?.[a.id];
                  const cant = r?.reject;
                  const can = movable && r?.next;
                  const over = s.status === 'over';
                  const dead = a.capacity === 0;
                  const mood = no === a.id || cant ? -0.7 : over ? -0.95 : s.hard ? -0.5 : can ? 0.9 : s.load ? 0.55 : 0.05;
                  const sag = over ? 1 - Math.min(0.17, (s.util - 1) * 0.3) : 1;
                  const next = can && hover === a.id ? derive(m, r.next).stats[a.id] : null;
                  return (
                    <g key={a.id} opacity={cant ? 0.42 : 1} style={{ transition: 'opacity 0.2s' }}>
                      {(can || hover === a.id) && !cant && <rect x={col * i + 3} y={8} width={col - 6} height={base} rx="14" fill={hover === a.id ? 'rgba(255,246,228,0.14)' : 'rgba(255,246,228,0.05)'} />}
                      {next && <rect x={cx - bw / 2} y={stackAt - next.pieces.reduce((q, p) => q + high(p.load) + 2, 0)} width={bw} height={high(hp.load)} rx="8" fill={next.status === 'over' ? 'rgba(255,91,31,0.3)' : 'rgba(98,255,182,0.2)'} stroke={next.status === 'over' ? '#ff5b1f' : '#62ffb6'} strokeWidth="2" strokeDasharray="5 4" />}
                      <g transform={`translate(${cx} ${base})`}>
                        <g className={over ? 'mc-tremble' : undefined}>
                          <motion.g initial={false} animate={{ scaleY: land === a.id ? [sag, sag * 0.9, sag] : sag }} transition={{ duration: 0.34 }} style={{ originY: 1, transformBox: 'fill-box' }}>
                            <g transform={`scale(${sc})`}>
                              {a.kind === 'person'
                                ? <Figurine who={a} mood={mood} pose={s.load || can ? 'cheer' : cant ? 'crossed' : 'idle'} react={no === a.id ? 'shake' : null} />
                                : <Machine a={a} over={over} dead={dead} Icon={glyph(a.glyph)} />}
                            </g>
                          </motion.g>
                        </g>
                        {cant && hover === a.id && <Ban x={-17} y={-body - 34} width="34" height="34" color="#ff7a45" strokeWidth={2.6} />}
                      </g>
                    </g>
                  );
                })}
                <rect y={h - floorH} width={w} height={floorH} fill={hover === 'floor' ? 'rgba(255,246,228,0.16)' : 'rgba(0,0,0,0.2)'} />
              </g>
            </svg>
            {m.actors.map((a, i) => (
              <button key={a.id} type="button" className="mc-who" data-pick={(movable && may[a.id]?.next) || undefined} style={{ left: col * i, width: col, top: 0, height: base + 33 }} disabled={done}
                onPointerDown={(e) => held && e.stopPropagation()}
                onClick={() => { if (movable && a.id !== hp.at) put(held, { type: 'actor', id: a.id }); else cap.tell([a.role, a.note].filter(Boolean).join('. ') || a.name, { by: a.name }); }}
                aria-label={`${a.name}, ${a.role}, memikul ${fmt(d.stats[a.id].load)} dari ${fmt(a.capacity)} ${m.unit}${movable ? '. Ketuk untuk menaruh di sini' : ''}`}>
                <span>{a.name}</span>
              </button>
            ))}
            {/* what they can lift */}
            {m.actors.map((a, i) => a.capacity > 0 && <i key={a.id} className="mc-line" data-over={d.stats[a.id].status === 'over' || undefined} style={{ left: col * i + (col - bw) / 2 - 4, width: bw + 8, top: stackAt - a.capacity * unit - 1 }} aria-hidden />)}
            <AnimatePresence>
              {blocks.map(({ p, a, x, y, H, w: bwid, top }) => {
                const t = m.task[p.aid];
                const G = glyph(t.glyph);
                const on = held === p.pid;
                const drag = on && hand;
                const hot = a && a.capacity * unit < top - 3;
                const lbl = named || !a;
                return (
                  <motion.button key={p.pid} type="button" className="mc-block" data-held={on || undefined} data-hot={hot || undefined} data-bad={badOf(p) || undefined} data-lock={m.locked.has(p.aid) || undefined} data-cut={(t.splittable && !lbl) || undefined} data-small={H < 24 || undefined}
                    style={{ width: bwid, height: H, zIndex: on ? 40 : 10, pointerEvents: drag ? 'none' : undefined }}
                    initial={calm ? false : { x, y: y - 260, opacity: 0 }}
                    animate={drag ? { x: hand.x - bwid / 2, y: hand.y - H - 26, scale: 1.12, rotate: -2, opacity: 1 } : { x, y: on ? y - 8 : y, scale: on ? 1.07 : 1, rotate: 0, opacity: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={drag ? { type: 'spring', stiffness: 1400, damping: 70 } : { type: 'spring', stiffness: 420, damping: 27 }}
                    onPointerDown={(e) => down(e, p)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (on) setHeld(null); else if (movable && p.at && p.at !== hp.at) put(held, { type: 'actor', id: p.at }); else lift(p); } }} disabled={done}
                    aria-label={`${t.label}, ${fmt(p.load)} ${m.unit}, ${a ? `dipikul ${a.name}` : 'di lantai'}`}>
                    <G aria-hidden />
                    {lbl && <span>{t.label}</span>}
                    {m.locked.has(p.aid) && <Lock className="mc-lock" aria-hidden />}
                  </motion.button>
                );
              })}
            </AnimatePresence>
            {movable && !hand && m.task[hp.aid].splittable > 0 && pieces.filter((x) => x.aid === hp.aid).length < m.task[hp.aid].splittable && (() => {
              const b = blocks.find((x) => x.p.pid === held);
              return <button type="button" className="mc-cut" style={{ left: Math.min(w - 26, Math.max(26, b.x + b.w)), top: b.y - 6 }} onPointerDown={(e) => e.stopPropagation()} onClick={() => cut(held)} aria-label={`Belah ${m.task[hp.aid].label} jadi dua`}><Scissors /></button>;
            })()}
          </>
        )}
      </div>
    </Native>
  );
}
