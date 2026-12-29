// PLATFORM · Manual Assignment, new Lab version: people carry their work.
//
// A load is a thing with a weight. Each doll carries its tasks on its head; a
// block is as tall as it is heavy, and the board behind them is as tall as what
// they can carry. A pile that rises over its board turns red and leans. Nobody
// has to read "12/8". Pick a block up and whoever cannot take it turns their
// back. A block's name is said while you hold it. Same model and output as Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import World from '../native/World';
import { V } from '../native/stage';
import { STAMPS } from '../native/stamps';
import { actionData, derive, fmt, normalize, tryMove, trySplit } from './model';
import { LOW, buildScene } from './scene';
import './next.css';

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [pieces, setPieces] = useState(m.initial);
  const [held, setHeld] = useState(null); // pid in the hand
  const [hover, setHover] = useState(null); // actor id under it
  const [hand, setHand] = useState(null); // { x, y } while dragging
  const [no, setNo] = useState(null);
  const [done, setDone] = useState(false);
  const world = useRef(null);
  const counts = useRef({ swaps: 0, reassigns: 0 });
  const grip = useRef(null);
  const d = useMemo(() => derive(m, pieces), [m, pieces]);

  const say = useCallback((next) => {
    const q = derive(m, next);
    const v = q.hard[0];
    if (v) return cap.tell(v.reason, { tone: 'bad' });
    if (q.over.length) return cap.tell(`${m.actor[q.over[0]].name} memikul terlalu banyak.`, { tone: 'bad' });
    if (q.pool.length) return cap.tell(q.pool.length === 1 ? 'Satu lagi masih di bawah.' : `${q.pool.length} masih di bawah.`);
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

  const local = (e) => { const r = document.querySelector('.mc .wd-in').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const actorAt = (e) => world.current.scene.who(...local(e));
  const point = (e) => { const [x, y] = local(e); const p = world.current.stage.onPlane(x, y - 26, 4.4, V(0, 0, 1)); return p ? { x: p.x, y: p.y } : null; };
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
      const q = point(e);
      if (q) setHand((o) => ({ ...q, vx: o ? q.x - o.x : 0 }));
      const id = actorAt(e);
      if (!id) return;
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
      put(g.pid, !id || id === 'floor' ? { type: 'pool' } : { type: 'actor', id });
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
  const may = useMemo(() => {
    const p = held && pieces.find((q) => q.pid === held);
    if (!p || m.locked.has(p.aid)) return null;
    return Object.fromEntries(m.actors.filter((a) => a.id !== p.at).map((a) => { const r = tryMove(m, pieces, held, { type: 'actor', id: a.id }); return [a.id, r && { ...r, preview: r.next && derive(m, r.next) }]; }));
  }, [m, pieces, held]);
  const bad = useMemo(() => new Set(pieces.filter((p) => d.hard.some((v) => v.assignable_ids.includes(p.aid) && v.actor_id === p.at)).map((p) => p.pid)), [d, pieces]);
  const state = useMemo(() => ({ d: { ...d, pieces }, held, hand, hover, may, no, bad, done }), [d, pieces, held, hand, hover, may, no, bad, done]);
  const wait = d.pool.length ? `${d.pool.length} masih di bawah` : d.hard.length ? 'Pisahkan yang merah' : 'Turunkan yang berlebih';
  const splits = movable && !hand && m.task[hp.aid].splittable > 0 && pieces.filter((x) => x.aid === hp.aid).length < m.task[hp.aid].splittable;

  return (
    <World make={(stage) => buildScene(stage, m)} state={state} title={m.title} about={m.prompt} cap={cap} className="mc"
      foot={<CommitBar ready={d.ready && !done} hint={wait} label="Selesai dibagi" onCommit={commit} quiet={d.over.length > 0} />}>
      {(api) => {
        world.current = api;
        const { scene, stage } = api;
        const at = scene.place(d);
        const floor = stage.toScreen(V(0, -2, 2.6)).y;
        return (
          <div className="mc-box" style={{ position: 'absolute', inset: 0, bottom: api.bottom, zIndex: 4, touchAction: 'none' }} onPointerDown={() => held && !grip.current && setHeld(null)}>
            {m.actors.map((a, i) => {
              const l = stage.toScreen(V(scene.cx(i) - scene.COL / 2, 0, 2)).x, r = stage.toScreen(V(scene.cx(i) + scene.COL / 2, 0, 2)).x;
              return (
                <button key={a.id} type="button" className="mc-who" data-pick={(movable && may?.[a.id]?.next && true) || undefined} style={{ position: 'absolute', left: l, width: r - l, top: 0, height: floor }} disabled={done}
                  onPointerDown={(e) => held && e.stopPropagation()}
                  onClick={() => { if (movable && a.id !== hp.at) put(held, { type: 'actor', id: a.id }); else cap.tell([a.role, a.note].filter(Boolean).join('. ') || a.name, { by: a.name }); }}
                  aria-label={`${a.name}, ${a.role}, memikul ${fmt(d.stats[a.id].load)} dari ${fmt(a.capacity)} ${m.unit}${movable ? '. Ketuk untuk menaruh di sini' : ''}`} />
              );
            })}
            {movable && movable.at && <button type="button" className="mc-floor" style={{ position: 'absolute', left: 0, right: 0, top: floor, height: stage.toScreen(V(0, LOW, 2.6)).y - floor }} aria-label="Taruh di bawah" onPointerDown={(e) => e.stopPropagation()} onClick={() => put(held, { type: 'pool' })} />}
            {pieces.map((p) => {
              const t = m.task[p.aid], on = held === p.pid, a = p.at && m.actor[p.at];
              const r = scene.rect(at[p.pid]);
              return (
                <button key={p.pid} type="button" className="wd-hit mc-block" data-held={on || undefined} data-lock={m.locked.has(p.aid) || undefined} style={{ ...r, zIndex: on ? 40 : 10, borderRadius: 4, touchAction: 'none', cursor: 'grab', pointerEvents: on && hand ? 'none' : undefined }}
                  onPointerDown={(e) => down(e, p)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (on) setHeld(null); else if (movable && p.at && p.at !== hp.at) put(held, { type: 'actor', id: p.at }); else lift(p); } }} disabled={done}
                  aria-label={`${t.label}, ${fmt(p.load)} ${m.unit}, ${a ? `dipikul ${a.name}` : 'belum dipikul siapa pun'}`} />
              );
            })}
            {splits && (() => {
              const r = scene.rect(at[held]);
              return <button type="button" className="mc-cut" style={{ left: Math.min(api.w - 52, Math.max(52, r.left)), top: Math.max(28, r.top - r.height / 2 - 24) }} onPointerDown={(e) => e.stopPropagation()} onClick={() => cut(held)} aria-label={`Belah ${m.task[hp.aid].label} jadi dua`}><svg viewBox="0 0 256 256" aria-hidden><path d={STAMPS.scissors} /></svg>Belah</button>;
            })()}
          </div>
        );
      }}
    </World>
  );
}
