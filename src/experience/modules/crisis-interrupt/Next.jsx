// PLATFORM · Crisis Interrupt, new Lab version: the wheel.
//
// Reading against a clock is the worst thing to ask of anyone, so the clock
// yields: while a finger rests on the wheel the world runs in slow motion.
// The crisis sits in the middle with its fuse burning around it. The answers
// lie around it, always in the same place. Touch one and the rings show where it
// leads; let go on it, or touch it again, and it is done. The fuse ends in the
// answer that happens by itself. Same model and output as Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Ban, Check } from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { glyph } from '../kit/glyphs';
import { Caption, Native, Rings, dangerOf, healthOf, useBox, useCalm, useCaption } from '../native/kit';
import { actionData, fmtVal, normalize, pressureAt, valuesWith } from './model';
import './next.css';

const SLOW = 0.1;
const TAU = Math.PI * 2;
const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const wedge = (r0, r1, a0, a1) => {
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = polar(r1, a0), [x1, y1] = polar(r1, a1), [x2, y2] = polar(r0, a1), [x3, y3] = polar(r0, a0);
  return `M${x0},${y0} A${r1},${r1} 0 ${big} 1 ${x1},${y1} L${x2},${y2} A${r0},${r0} 0 ${big} 0 ${x3},${y3} Z`;
};

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.event.body);
  const [on, setOn] = useState(false); // the crisis has landed
  const [look, setLook] = useState(null);
  const [held, setHeld] = useState(false);
  const [t, setT] = useState(0); // seconds of the world, not of the wall
  const [did, setDid] = useState(null);
  const [no, setNo] = useState(null);
  const [box, size] = useBox();
  const st = useRef({ t: 0, seen: [], changes: 0, over: false, slow: false });
  st.current.slow = look != null || held;

  const n = m.options.length;
  const S = Math.max(0, Math.min(size.w, size.h, 470));
  const r1 = S / 2 - 6;
  const r0 = S * 0.18;
  const angle = (i) => -Math.PI / 2 + (TAU / n) * i;
  const opt = (id) => m.options.find((o) => o.id === id);
  const pr = pressureAt(m, t);

  const decide = useCallback((o, timedOut = false) => {
    const s = st.current;
    if (s.over || !o) return;
    s.over = true;
    setDid(o.id);
    setLook(null);
    setHeld(false);
    timedOut ? sfx.loss(true) : sfx.commit();
    haptic([14, 40, 24]);
    if (o.outcome.text) cap.tell(o.outcome.text, { tone: o.outcome.tone === 'bad' ? 'bad' : o.outcome.tone === 'good' ? 'good' : undefined });
    const out = { module_type: 'crisis_interrupt', feature_type: 'experimental_candidate', action_data: actionData(m, o, { elapsed: s.t, timedOut, changes: s.changes, considered: s.seen }), captured_at: new Date().toISOString() };
    setTimeout(() => onComplete?.(out), calm ? 300 : 1250);
  }, [m, cap, calm, onComplete]);

  /* it lands, then the fuse burns */
  useEffect(() => {
    const k = setTimeout(() => { setOn(true); sfx.thud(); haptic([30, 40, 30]); }, calm ? 60 : 480);
    return () => clearTimeout(k);
  }, [calm]);
  const act = useRef(decide);
  act.current = decide;
  useEffect(() => {
    if (!on || did) return undefined;
    let raf;
    let last = performance.now();
    let shown = -1;
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = st.current;
      if (!document.hidden) s.t += dt * (s.slow ? SLOW : 1);
      if (Math.abs(s.t - shown) > 0.05) { shown = s.t; setT(s.t); }
      if (s.t >= m.seconds) { act.current(opt(m.defaultId) ?? m.options.find((o) => !o.disabled), true); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, did, m]);
  // it got worse while you hesitated
  const worse = pr.passed.length;
  useEffect(() => {
    if (!worse) return;
    sfx.alarm();
    haptic([20, 30, 20]);
    if (look == null) cap.tell(pr.cue, { tone: 'bad' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worse]);

  const see = (id) => {
    if (id === look || did) return;
    setLook(id);
    if (!id) { cap.tell(m.event.body); return; }
    const o = opt(id);
    const s = st.current;
    if (!s.seen.includes(id)) s.seen.push(id);
    else s.changes += 1;
    sfx.lift();
    haptic(7);
    const cost = Object.entries(o.cost).map(([k, x]) => `${x} ${m.resources.find((r) => r.id === k)?.label ?? k}`).join(' dan ');
    cap.tell(o.disabled ? o.disabled : [o.description, cost && `Memakai ${cost}.`].filter(Boolean), { tone: o.disabled ? 'bad' : undefined });
  };
  const choose = (id) => {
    const o = opt(id);
    if (!o || did) return;
    if (o.disabled) { sfx.loss(); setNo(id); setTimeout(() => setNo(null), 420); return; }
    decide(o);
  };

  /* one touch surface: the answer is the direction of the finger */
  const g = useRef(null);
  const hit = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2;
    const y = e.clientY - b.top - b.height / 2;
    const d = Math.hypot(x, y);
    if (d < r0 * 0.96 || d > r1 * 1.25) return null;
    const a = (Math.atan2(y, x) + Math.PI / 2 + TAU + TAU / n / 2) % TAU;
    return m.options[Math.floor(a / (TAU / n)) % n].id;
  };
  const inside = (e) => {
    const b = box.current.querySelector('.cw-wheel').getBoundingClientRect();
    return Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < r0 * 1.1;
  };
  const down = (e) => {
    if (!on || did) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const id = hit(e);
    g.current = { from: id, was: id && id === look, x: e.clientX, y: e.clientY, moved: false };
    setHeld(true);
    if (id) see(id);
  };
  const move = (e) => {
    if (!on || did) return;
    if (!g.current) { if (e.pointerType === 'mouse' && !(look && inside(e))) see(hit(e)); return; }
    if (Math.hypot(e.clientX - g.current.x, e.clientY - g.current.y) > 12) g.current.moved = true;
    if (g.current.moved) see(hit(e));
  };
  const up = (e) => {
    const s = g.current;
    g.current = null;
    setHeld(false);
    if (!s || did) return;
    const id = hit(e);
    // the middle turns into the button of whatever is lit
    if (!id && !s.moved && look && inside(e)) choose(look);
    else if (id && (s.was || (s.moved && s.from !== id) || e.pointerType === 'mouse')) choose(id);
    else if (!id) see(null);
  };

  const o = look ? opt(look) : did ? opt(did) : null;
  const now = valuesWith(m, pr.bleed, did ? opt(did) : null);
  const key = JSON.stringify(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => m.vitals.map((v) => ({ id: v.id, label: v.label, health: healthOf(v, now[v.id]), danger: dangerOf(v), now: `${fmtVal(v, now[v.id])} ${v.unit}` })), [m, key]);
  const then = look && !o.disabled ? valuesWith(m, pr.bleed, o) : null;
  const ghost = then && Object.fromEntries(m.vitals.map((v) => [v.id, healthOf(v, then[v.id])]));
  const burn = Math.min(1, t / m.seconds);
  const E = glyph(m.event.glyph);
  const R = r0 + 7;
  // the fuse runs clockwise and ends in the answer that happens by itself
  const end = angle(Math.max(0, m.options.findIndex((x) => x.id === m.defaultId)));
  const tip = polar(R, end - TAU * (1 - burn));
  const words = (id) => { const v = m.vitals.find((x) => x.id === id); return `${v.label} ${fmtVal(v, now[id])}${then ? ` jadi ${fmtVal(v, then[id])}` : ''} ${v.unit}`; };

  return (
    <Native title={m.title ?? m.event.title} cap={cap} about={m.event.body} className="cw" tint={look ? 'slow' : burn > 0.6 ? 'hot' : undefined}>
      <Rings items={items} ghost={ghost} cap={cap} words={words} />
      {m.resources.length > 0 && (
        <div className="cw-res" aria-label="Persediaan">
          {m.resources.map((r) => {
            const G = glyph(r.glyph);
            const use = o?.cost[r.id] ?? 0;
            return <span key={r.id} aria-label={`${r.label}: ${r.have}`}>{Array.from({ length: Math.max(r.have, use) }, (_, i) => <G key={i} data-gone={i >= r.have - use && i < r.have ? '' : undefined} data-miss={i >= r.have || undefined} />)}</span>;
          })}
        </div>
      )}
      <Caption cap={cap} />
      <div className="cw-box" ref={box}>
        {S > 0 && (
          <motion.div className="cw-wheel" data-slow={(look != null || held) || undefined} data-did={did || undefined} style={{ width: S, height: S }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { g.current = null; setHeld(false); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !g.current && !did) see(null); }}
            initial={calm ? false : { scale: 0.7, opacity: 0 }} animate={on ? { scale: 1, opacity: 1 } : {}} transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
            <svg viewBox={`${-S / 2} ${-S / 2} ${S} ${S}`} width={S} height={S} aria-hidden>
              <defs>
                <radialGradient id="cw-paper" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r1}><stop offset="0.4" stopColor="#d8cdb6" /><stop offset="1" stopColor="#f7f1e4" /></radialGradient>
                <radialGradient id="cw-dark" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={r1}><stop offset="0.4" stopColor="#2d2620" /><stop offset="1" stopColor="#4a3e33" /></radialGradient>
              </defs>
              {m.options.map((x, i) => {
                const half = TAU / n / 2;
                const gap = 0.024;
                const active = look === x.id || did === x.id;
                return <path key={x.id} d={wedge(r0 + 17, active ? r1 + 5 : r1 - 3, angle(i) - half + gap, angle(i) + half - gap)} fill={active ? 'url(#cw-paper)' : 'url(#cw-dark)'} className="cw-wedge" data-off={x.disabled ? '' : undefined} data-out={did && did !== x.id ? '' : undefined} data-no={no === x.id || undefined} />;
              })}
              <circle r={R} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="9" />
              {!did && <circle r={R} fill="none" stroke={burn > 0.6 ? '#ff5b1f' : '#ffc24b'} strokeWidth="5" strokeLinecap="round" pathLength="1" strokeDasharray={`${1 - burn} 2`} transform={`rotate(${((end - TAU * (1 - burn)) * 180) / Math.PI})`} />}
              {!did && on && <g transform={`translate(${tip[0]} ${tip[1]})`} className="cw-spark"><circle r="11" fill="#ffc24b" opacity="0.3" /><circle r="5" fill="#fff3cf" /></g>}
            </svg>
            <div className="cw-core" style={{ width: r0 * 2, height: r0 * 2, '--beat': `${1.15 - burn * 0.7}s` }} data-hot={burn > 0.6 || undefined} data-go={(look && !held && !o.disabled) || undefined}>
              {did ? (() => { const G = glyph(opt(did).glyph); return <motion.span key="did" initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 24 }}><G /></motion.span>; })() : look && !held && !o.disabled ? <span><Check /></span> : <span className="cw-beat"><E /></span>}
            </div>
            {m.options.map((x, i) => {
              const [px, py] = polar(((r0 + 17 + r1) / 2) * (1 + (n === 4 ? 0.05 : 0) * Math.abs(Math.cos(angle(i)))), angle(i));
              const G = x.disabled ? Ban : glyph(x.glyph);
              const active = look === x.id || did === x.id;
              return (
                <button key={x.id} type="button" className="cw-opt" data-on={active || undefined} data-off={x.disabled ? '' : undefined} data-out={did && did !== x.id ? '' : undefined} style={{ width: Math.min(S * 0.27, 150), left: S / 2 + px, top: S / 2 + py }} aria-label={`${x.label}. ${x.disabled ?? x.description}${x.id === m.defaultId ? ' Ini yang terjadi kalau waktunya habis.' : ''}`}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && see(x.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(x.id); } }}>
                  <G aria-hidden />
                  <span>{x.label}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </div>
    </Native>
  );
}
