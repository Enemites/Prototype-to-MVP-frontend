// PLATFORM · Crisis Interrupt, new Lab version: lean towards an answer.
//
// Reading against a clock is the worst thing to ask of anyone, so the clock
// yields: while a finger rests on the tile the world runs in slow motion. The
// trouble itself is the black disc in the middle, tied to every answer by a
// thin line. Lean it towards one and the scales show where that leads; push it
// all the way, or touch the answer again, and it is done. Time is the light: it
// closes in on the answer that happens by itself. Same model and output as
// Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { dangerOf, healthOf, useCalm, useCaption } from '../native/kit';
import Stamp from '../native/Stamp';
import World from '../native/World';
import { actionData, fmtVal, normalize, pressureAt, valuesWith } from './model';
import './next.css';

const ROOM = ['#dccec7', '#b9a59c', '#1c1e22'];
const SLOW = 0.1;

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
  const [pull, setPull] = useState(null); // where the finger holds the stick
  const geo = useRef(null);
  const st = useRef({ t: 0, seen: [], changes: 0, over: false, slow: false });
  st.current.slow = look != null || held;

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
  const where = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const hit = (p) => { const i = slotAt(geo.current, p); return i == null ? null : m.options[i].id; };
  const down = (e) => {
    if (!on || did) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = where(e), id = hit(p);
    g.current = { from: id, was: id && id === look, x: e.clientX, y: e.clientY, moved: false };
    setHeld(true);
    if (id) see(id);
  };
  const move = (e) => {
    if (!on || did) return;
    const p = where(e);
    if (!g.current) { if (e.pointerType === 'mouse') see(hit(p)); return; }
    if (Math.hypot(e.clientX - g.current.x, e.clientY - g.current.y) > 12) g.current.moved = true;
    if (g.current.moved) { see(hit(p)); setPull(p); }
  };
  const up = (e) => {
    const s = g.current;
    g.current = null;
    setHeld(false);
    setPull(null);
    if (!s || did) return;
    const id = hit(where(e));
    if (!id && !s.moved && look) choose(look); // touching the stick itself pushes it where it leans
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
  const use = o?.cost ?? {};
  const words = (id) => { const v = m.vitals.find((x) => x.id === id); return `${v.label} ${fmtVal(v, now[id])}${then ? ` jadi ${fmtVal(v, then[id])}` : ''} ${v.unit}`; };

  return (
    <World room={ROOM} items={items} ghost={ghost} words={words} title={m.title ?? m.event.title} about={m.event.body} cap={cap} className="cr">
      {(api) => {
        const purse = m.resources.length ? 44 : 0;
        const q = (geo.current = layout(api, purse, m.options.length));
        const aim = did ?? look;
        const ai = aim ? m.options.findIndex((x) => x.id === aim) : -1;
        const end = q.at[Math.max(0, m.options.findIndex((x) => x.id === m.defaultId))];
        // the light: everything at first, in the end only what happens by itself
        const k = did ? 1 : burn;
        const to = did ? q.at[ai] : end;
        const eye = { x: q.cx + (to.x - q.cx) * k ** 1.6, y: q.cy + (to.y - q.cy) * k ** 1.6, r: q.far * (1 - k) + q.pw * 0.62 * k };
        const dusk = [0, api.w].some((x) => [0, api.h].some((y) => Math.hypot(x - eye.x, y - eye.y) > eye.r + 26)); // the dark has reached a corner
        let knob = { x: q.cx, y: q.cy };
        if (ai >= 0) {
          const p = q.at[ai], dx = p.x - q.cx, dy = p.y - q.cy, len = Math.hypot(dx, dy);
          const stop = Math.max(0.3, 1 - Math.min((q.pw / 2 + q.kr * 0.8) / Math.abs(dx || 1e-3), (q.ph / 2 + q.kr * 0.8) / Math.abs(dy || 1e-3))); // it never covers the words
          const t = pull ? Math.max(0.1, Math.min(stop, ((pull.x - q.cx) * dx + (pull.y - q.cy) * dy) / len / len)) : 0.24;
          // once chosen it settles into the answer, on its icon: the words stay readable
          knob = did ? { x: p.x - q.pw / 2 + 32, y: p.y, k: 20 / q.kr } : { x: q.cx + dx * t, y: q.cy + dy * t };
        }
        return (
          <div className="cr-pad" data-pad data-over={!!did || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up}
            onPointerCancel={() => { g.current = null; setHeld(false); setPull(null); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !g.current && !did) see(null); }}>
            <svg className="cr-light" data-over={!!did || undefined} aria-hidden>
              {dusk && <rect width="100%" height="100%" fill={ROOM[2]} />}
              <circle style={{ cx: eye.x, cy: eye.y, r: eye.r + 26 }} fill={ROOM[1]} />
              <circle style={{ cx: eye.x, cy: eye.y, r: eye.r }} fill={ROOM[0]} />
              {q.at.map((p, i) => <line key={i} x1={q.cx} y1={q.cy} x2={p.x} y2={p.y} data-on={i === ai || undefined} style={{ opacity: on ? 1 : 0 }} />)}
              <circle cx={q.cx} cy={q.cy} r="6" className="cr-pivot" />
            </svg>
            {purse > 0 && (
              <div className="cr-purse" style={{ height: purse }} aria-label={m.resources.map((r) => `${r.label} ${r.have}`).join(', ')}>
                {m.resources.map((r) => <span key={r.id}><em>{r.label}</em>{Array.from({ length: Math.min(8, r.have) }, (_, i) => <Stamp key={i} id={r.glyph} className={i >= r.have - (use[r.id] ?? 0) ? 'cr-gone' : undefined} />)}</span>)}
              </div>
            )}
            {m.options.map((x, i) => {
              const p = q.at[i];
              return (
                <button key={x.id} type="button" className="cr-plate" data-opt={x.id} data-look={aim === x.id || undefined} data-off={!!x.disabled || undefined} data-no={no === x.id || undefined} data-out={(!!did && did !== x.id) || undefined}
                  style={{ width: q.pw, height: q.ph, transform: on ? `translate(${p.x - q.pw / 2}px, ${p.y - q.ph / 2}px)` : `translate(${q.cx - q.pw / 2}px, ${q.cy - q.ph / 2}px) scale(0.2)`, transitionDelay: did ? '0s' : `${i * 45}ms` }}
                  aria-label={`${x.label}. ${x.disabled ?? x.description}${x.id === m.defaultId ? ' Ini yang terjadi kalau waktunya habis.' : ''}`}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && see(x.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(x.id); } }}>
                  <Stamp id={x.glyph} />
                  <span className="wd-name" lang="id">{x.label}</span>
                </button>
              );
            })}
            <div className="cr-knob" data-held={!!pull || undefined} data-on={on || undefined} data-shake={worse || undefined} key={`k${worse}`} style={{ width: q.kr * 2, height: q.kr * 2, transform: `translate(${knob.x - q.kr}px, ${knob.y - q.kr}px) scale(${knob.k ?? 1})` }} aria-hidden>
              <i /><Stamp id={m.event.glyph} />
            </div>
          </div>
        );
      }}
    </World>
  );
}

/** The trouble in the middle, the answers around it. */
function layout({ w, h }, purse, n) {
  const y0 = purse, y1 = h, H = y1 - y0;
  const cx = w / 2, cy = (y0 + y1) / 2;
  const wide = w > 700;
  const pw = Math.min(wide ? 250 : 172, (w - 34) / 2), ph = Math.min(wide ? 100 : 92, H * 0.27);
  const X = wide ? Math.min(w * 0.33, 400) : w / 2 - pw / 2 - 12, Y = H / 2 - ph / 2 - (wide ? 28 : purse ? 12 : 14);
  const spots = {
    1: [[0, -Y]], 2: wide ? [[-X, 0], [X, 0]] : [[0, -Y], [0, Y]], 3: [[-X, -Y], [X, -Y], [0, Y]], 4: [[-X, -Y], [X, -Y], [-X, Y], [X, Y]],
    5: [[-X, -Y], [X, -Y], [-X, Y], [X, Y], [0, wide ? Y : -Y - 0]],
  };
  let at = spots[n] ?? spots[4];
  if (n > 4) {
    // a ring for whatever is left
    at = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [Math.cos(a) * X, Math.sin(a) * Y]; });
  }
  return { cx, cy, pw, ph, kr: Math.min(wide ? 52 : 46, H * 0.12), far: Math.hypot(w / 2, H / 2 + 20), at: at.map(([x, y]) => ({ x: cx + x, y: cy + y })) };
}
/** Which slot a point aims at: on a plate, or in its direction from the middle. */
function slotAt(q, p) {
  const on = q.at.findIndex((a) => Math.abs(a.x - p.x) < q.pw / 2 && Math.abs(a.y - p.y) < q.ph / 2);
  if (on >= 0) return on;
  const dx = p.x - q.cx, dy = p.y - q.cy;
  if (Math.hypot(dx, dy) < q.kr * 0.8) return null;
  let best = null, top = 0.5;
  q.at.forEach((a, i) => { const ax = a.x - q.cx, ay = a.y - q.cy; const c = (ax * dx + ay * dy) / Math.hypot(ax, ay) / Math.hypot(dx, dy); if (c > top) { top = c; best = i; } });
  return best;
}
