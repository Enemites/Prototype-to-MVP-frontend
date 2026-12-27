// PLATFORM · Selection, new Lab version: a hand of cards on a real table.
//
// The options are cards lying in front of you, the world is an abacus above
// them. Slide a thumb along the cards: the one under it is lifted and the beads
// show what it would do. Push it onto the mat (or touch it again) and it is
// played. Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { dangerOf, healthOf, useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { V } from '../native/stage';
import { actionData, clampV, effectsFor, fmt, normalize, slotWeight, withOption } from './model';
import { CH, CW, buildScene } from './scene';

const PUSH = 58; // px a card has to rise to be played

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [ids, setIds] = useState([]);
  const [up, setUp] = useState(null); // the card in the air
  const [pull, setPull] = useState(null); // where a finger carries it
  const [done, setDone] = useState(false);
  const [no, setNo] = useState(null);
  const changes = useRef(0);
  const grip = useRef(null);
  const sent = useRef(false);
  const world = useRef(null);

  const opt = (id) => m.options.find((o) => o.id === id);
  const hand = useMemo(() => m.options.filter((o) => !ids.includes(o.id)).map((o) => o.id), [m, ids]);
  const plan = useMemo(() => effectsFor(m, ids), [m, ids]);
  const items = useMemo(
    () => m.vitals.map((v) => {
      const x = clampV(v, v.value + (plan[v.id] ?? 0));
      return { id: v.id, label: v.label, health: healthOf(v, x), danger: dangerOf(v), now: `${fmt(v, x)} ${v.unit ?? ''}` };
    }),
    [m, plan],
  );
  const look = up && !done && !ids.includes(up) && !opt(up)?.disabled ? up : null;
  const ghost = useMemo(() => {
    if (!look) return null;
    const e = effectsFor(m, withOption(m, ids, look));
    return Object.fromEntries(m.vitals.map((v) => [v.id, healthOf(v, clampV(v, v.value + (e[v.id] ?? 0)))]));
  }, [m, ids, look]);
  const scale = useMemo(() => Object.fromEntries(m.vitals.map((v) => [v.id, Math.max(0.001, ...m.options.map((o) => Math.abs(o.effects[v.id] ?? 0)))])), [m]);
  const marksOf = (o) => m.vitals.map((v) => { const d = o.effects[v.id] ?? 0; return d ? ((v.invert ? -d : d) / scale[v.id]) * 0.85 + Math.sign(v.invert ? -d : d) * 0.15 : 0; });

  const raise = (id) => {
    if (id === up) return;
    setUp(id);
    if (!id) return;
    const o = opt(id);
    sfx.lift();
    haptic(6);
    cap.tell(o.disabled ? o.disabled : [o.description, o.hint].filter(Boolean).slice(0, 1), { tone: o.disabled ? 'bad' : undefined });
  };
  const finish = (list) => {
    if (sent.current) return;
    sent.current = true;
    setDone(true);
    setUp(null);
    setTimeout(() => onComplete?.({ module_type: 'selection', feature_type: 'selection', action_data: actionData(m, list, changes.current, true), captured_at: new Date().toISOString() }), calm ? 200 : 620);
  };
  const play = (id) => {
    const o = opt(id);
    if (!o || done) return;
    setPull(null);
    if (o.disabled) {
      sfx.loss();
      haptic([8, 30, 8]);
      setNo(id);
      setTimeout(() => setNo(null), 300);
      return;
    }
    const next = withOption(m, ids, id);
    if (ids.length >= m.max) changes.current += 1;
    setIds(next);
    setUp(null);
    sfx.drop();
    sfx.commit();
    haptic([10, 20, 16]);
    if (m.mode === 'single') finish(next);
  };
  const back = (id) => {
    if (done) return;
    changes.current += 1;
    setIds(ids.filter((x) => x !== id));
    sfx.swipe();
    raise(id);
  };

  /* the hand is one surface: the card is wherever the thumb is */
  const local = (e) => { const r = e.currentTarget.closest('.wd-in').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const at = (e) => {
    const { stage, scene } = world.current;
    const x = local(e).x;
    return hand.map((id, i) => { const h = scene.homeOf(hand, i); return [Math.abs(stage.toScreen(V(h.x, 0, h.z)).x - x), id]; }).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
  };
  const down = (e) => {
    if (done || !hand.length) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const id = at(e);
    grip.current = { x: e.clientX, y: e.clientY, id, was: up === id, moved: false };
    raise(id);
  };
  const move = (e) => {
    const g = grip.current;
    if (!g) {
      if (e.pointerType === 'mouse' && !done) raise(at(e));
      return;
    }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 8) g.moved = true;
    if (dy > -24) {
      // still along the hand: looking, not playing
      const id = at(e);
      if (id !== g.id) { g.id = id; g.was = false; raise(id); }
      if (pull) setPull(null);
      return;
    }
    const p = local(e);
    const q = world.current.stage.onPlane(p.x, p.y - 34, 3.6);
    if (q) setPull({ x: q.x, z: q.z, vx: q.x - (g.lx ?? q.x) });
    g.lx = q?.x;
  };
  const upEv = (e) => {
    const g = grip.current;
    grip.current = null;
    if (!g) return;
    if (e.clientY - g.y < -PUSH || (!g.moved && (g.was || e.pointerType === 'mouse'))) play(g.id);
    else setPull(null);
  };

  const ready = ids.length >= m.min;
  const state = useMemo(() => ({ ids, hand, up: done ? null : up, pull, done, no }), [ids, hand, up, pull, done, no]);
  const words = (id) => {
    const v = m.vitals.find((x) => x.id === id);
    const now = clampV(v, v.value + (plan[id] ?? 0));
    const e = look ? effectsFor(m, withOption(m, ids, look))[id] ?? 0 : null;
    const then = e == null ? null : clampV(v, v.value + e);
    return `${v.label} ${fmt(v, now)}${then != null && then !== now ? ` jadi ${fmt(v, then)}` : ''} ${v.unit ?? ''}`;
  };
  const left = m.max - ids.length;

  return (
    <World
      make={(stage) => buildScene(stage, { options: m.options, max: m.max, ranked: m.mode === 'ranked', weight: (i) => slotWeight(m, i), marksOf })}
      state={state} items={items} ghost={ghost} words={words} title={m.title} about={m.prompt} cap={cap}
      foot={m.mode === 'single' ? null : <CommitBar ready={ready && !done} hint={!ids.length ? 'Dorong kartu ke atas' : `${left} kartu lagi`} label="Lakukan" onCommit={() => finish(ids)} />}
    >
      {(api) => {
        world.current = api;
        const a = api.px(V(0, 0, api.scene.homeOf(hand, 0).z - CH / 2 - 0.6));
        return (
          <>
            <div className="hc-hand" style={{ position: 'absolute', zIndex: 5, left: 0, right: 0, top: a.top, bottom: api.bottom, touchAction: 'none', cursor: 'grab' }} role="group" aria-label="Kartu di depanmu"
              onPointerDown={down} onPointerMove={move} onPointerUp={upEv} onPointerCancel={() => { grip.current = null; setPull(null); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !grip.current) setUp(null); }}>
              {hand.map((id) => (
                <button key={id} type="button" className="sr-only" data-card={id} aria-disabled={!!opt(id).disabled || undefined} aria-label={`${opt(id).label}. ${opt(id).disabled ?? opt(id).description}`}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && raise(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(id); } }} />
              ))}
            </div>
            {ids.map((id, i) => {
              const s = api.scene.slotOf(i);
              const p = api.px(V(s.x, 0.1, s.z)), c1 = api.px(V(s.x - CW / 2, 0.1, s.z - CH / 2)), c2 = api.px(V(s.x + CW / 2, 0.1, s.z + CH / 2));
              return <button key={id} type="button" className="wd-hit" style={{ ...p, width: c2.left - c1.left, height: c2.top - c1.top }} onClick={() => back(id)} disabled={done} aria-label={`${opt(id).label}. Ketuk untuk mengambil kembali.`} />;
            })}
          </>
        );
      }}
    </World>
  );
}
