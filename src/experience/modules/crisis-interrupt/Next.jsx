// PLATFORM · Crisis Interrupt, new Lab version: the stick.
//
// Reading against a clock is the worst thing to ask of anyone, so the clock
// yields: while a finger rests on the desk the world runs in slow motion. One
// stick stands in the middle, an answer lies at the end of every slot. Lean the
// stick towards one and the abacus shows where it leads; push it all the way,
// or touch the plate again, and it is done. The lamps go out towards the answer
// that happens by itself. Same model and output as Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { dangerOf, healthOf, useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { V } from '../native/stage';
import { actionData, fmtVal, normalize, pressureAt, valuesWith } from './model';
import { buildScene } from './scene';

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
  const world = useRef(null);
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
    return world.current.stage.onPlane(e.clientX - r.left, e.clientY - r.top, 0) ?? { x: 0, z: 0 };
  };
  const hit = (p) => { const i = world.current.scene.slotAt(p.x, p.z); return i == null ? null : m.options[i].id; };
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
    if (g.current.moved) { see(hit(p)); setPull({ x: p.x, z: p.z }); }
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
  const lamps = Math.round(burn * 48) / 48;
  const state = useMemo(() => ({ look, did, pull, burn: lamps, on, use: o?.cost ?? {}, no }), [look, did, pull, lamps, on, o, no]);
  const words = (id) => { const v = m.vitals.find((x) => x.id === id); return `${v.label} ${fmtVal(v, now[id])}${then ? ` jadi ${fmtVal(v, then[id])}` : ''} ${v.unit}`; };

  return (
    <World make={(stage) => buildScene(stage, { options: m.options, defaultId: m.defaultId, resources: m.resources })} state={state} items={items} ghost={ghost} words={words} title={m.title ?? m.event.title} about={m.event.body} cap={cap}>
      {(api) => {
        world.current = api;
        return (
          <div style={{ position: 'absolute', zIndex: 5, left: 0, right: 0, top: 0, bottom: api.bottom, touchAction: 'none', cursor: did ? 'default' : 'grab' }} data-pad onPointerDown={down} onPointerMove={move} onPointerUp={up}
            onPointerCancel={() => { g.current = null; setHeld(false); setPull(null); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !g.current && !did) see(null); }}>
            {m.options.map((x, i) => {
              const p = api.scene.plateAt(i);
              return (
                <button key={x.id} type="button" className="wd-hit" data-opt={x.id} style={{ ...api.px(V(p.x, 0.2, p.z)), width: 96, height: 50, pointerEvents: 'none' }} aria-label={`${x.label}. ${x.disabled ?? x.description}${x.id === m.defaultId ? ' Ini yang terjadi kalau waktunya habis.' : ''}`}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && see(x.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(x.id); } }} />
              );
            })}
          </div>
        );
      }}
    </World>
  );
}
