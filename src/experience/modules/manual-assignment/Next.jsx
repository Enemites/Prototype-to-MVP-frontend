// PLATFORM · Manual Assignment, new Lab version: people carry their work.
//
// A load is a thing with a weight. Everybody carries their tasks on their head;
// a block is as tall as it is heavy, and the board behind them is as tall as
// what they can carry. What rises over the board turns red and the face under
// it says the rest. Nobody has to read "12/8". Pick a block up and whoever
// cannot take it looks away. A block's name is said while you hold it. Same
// model and output as Surface.jsx.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { useCalm, useCaption } from '../native/kit';
import Face, { deal } from '../native/Face';
import Stamp, { inkOf } from '../native/Stamp';
import World from '../native/World';
import { actionData, derive, fmt, normalize, tryMove, trySplit } from './model';
import './next.css';

const ROOM = ['#CABDF2', '#B1A1E6', '#33256B'];
const COATS = ['#D94A34', '#17806A', '#2C4FC9', '#7A3FB8', '#0E6F86', '#C23A78'];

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
  const geo = useRef(null);
  const cast = useMemo(() => deal(m.actors), [m]);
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
  const actorAt = (e) => { const [x, y] = local(e), g = geo.current; return y > g.floor ? 'floor' : m.actors[Math.floor((x - g.x0) / g.col)]?.id ?? null; };
  const point = (e) => { const [x, y] = local(e); return { x, y: y - 30 }; };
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
      if (q) setHand((o) => ({ ...q, tilt: o ? Math.max(-12, Math.min(12, (q.x - o.x) * 1.5)) : 0 }));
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
  const wait = d.pool.length ? `${d.pool.length} masih di bawah` : d.hard.length ? 'Pisahkan yang merah' : 'Turunkan yang berlebih';
  const splits = movable && !hand && m.task[hp.aid].splittable > 0 && pieces.filter((x) => x.aid === hp.aid).length < m.task[hp.aid].splittable;

  return (
    <World room={ROOM} title={m.title} about={m.prompt} cap={cap} className="mc"
      foot={<CommitBar ready={d.ready && !done} hint={wait} label="Selesai dibagi" onCommit={commit} quiet={d.over.length > 0} />}>
      {(api) => {
        const g = (geo.current = layout(api, m, d));
        const onto = hover && hover !== 'floor' && may?.[hover]?.next ? hover : null;
        return (
          <div className="mc-box" style={{ height: api.h - api.bottom }} data-done={done || undefined} onPointerDown={() => held && !grip.current && setHeld(null)}>
            <div className="mc-ground" style={{ top: g.floor, bottom: 0 }} />
            {m.actors.map((a, i) => {
              const st = d.stats[a.id], x = g.x0 + i * g.col;
              const ask = movable ? may?.[a.id] : null; // undefined: the one who holds it now
              const can = !!ask?.next, cannot = !!movable && !!ask && !ask.next;
              const over = st.status === 'over' || st.hard;
              const press = Math.min(1, Math.max(0, st.util - 0.55) * 1.2);
              const mood = no === a.id ? -1 : cannot ? -0.6 : over ? -1 : st.status === 'full' ? -0.25 : can ? 0.55 : 0.35;
              const after = can && (onto === a.id) ? ask.preview.stats[a.id].load : null;
              return (
                <button key={a.id} type="button" className="mc-who" data-pick={can || undefined} data-cannot={cannot || undefined} data-no={no === a.id || undefined} style={{ left: x, width: g.col, height: g.floor + 34 }} disabled={done}
                  onPointerDown={(e) => held && e.stopPropagation()}
                  onClick={() => { if (movable && a.id !== hp.at) put(held, { type: 'actor', id: a.id }); else cap.tell([a.role, a.note].filter(Boolean).join('. ') || a.name, { by: a.name }); }}
                  aria-label={`${a.name}, ${a.role}, memikul ${fmt(st.load)} dari ${fmt(a.capacity)} ${m.unit}${movable ? '. Ketuk untuk menaruh di sini' : ''}`}>
                  <span className="mc-board" style={{ bottom: 34 + g.tops[i], height: Math.max(5, a.capacity * g.u), width: g.bw + 12 }} />
                  {after != null && <span className="mc-then" data-bad={after > a.capacity || undefined} style={{ bottom: 34 + g.tops[i] + st.load * g.u, height: (after - st.load) * g.u, width: g.bw }} />}
                  {a.kind === 'person'
                    ? <Face i={cast[i]} coat={COATS[i % COATS.length]} mood={mood} load={press} gaze={cannot ? (i % 2 ? 1 : -1) : 0} style={{ position: 'absolute', left: '50%', bottom: 34, width: g.face, marginLeft: -g.face / 2 }} />
                    : <span className="mc-thing" data-over={over || undefined} style={{ width: g.wides[i], height: g.tops[i], bottom: 34 }}><Stamp fit id={a.glyph} lit={cannot ? '#8F80C4' : COATS[i % COATS.length]} dim={cannot ? '#7C6DB2' : shade(COATS[i % COATS.length])} style={{ width: '100%', height: '100%' }} /></span>}
                  <span className="wd-name mc-name">{a.name}</span>
                </button>
              );
            })}
            {movable && movable.at && <button type="button" className="mc-floor" style={{ top: g.floor + 34, bottom: 0 }} aria-label="Taruh di bawah" onPointerDown={(e) => e.stopPropagation()} onClick={() => put(held, { type: 'pool' })} />}
            {pieces.map((p) => {
              const t = m.task[p.aid], on = held === p.pid, a = p.at && m.actor[p.at], r = { ...g.at[p.pid] }, lock = m.locked.has(p.aid);
              if (on && hand) { r.x = hand.x; r.y = hand.y; r.a = hand.tilt; }
              else if (on) r.y -= 9;
              const red = r.red || bad.has(p.pid);
              return (
                <button key={p.pid} type="button" className="mc-block" data-held={on || undefined} data-drag={(on && !!hand) || undefined} data-lock={lock || undefined} data-red={red || undefined}
                  style={{ width: r.w, height: r.h, transform: `translate(${(r.x - r.w / 2).toFixed(1)}px, ${(r.y - r.h / 2).toFixed(1)}px) rotate(${r.a ?? 0}deg)`, zIndex: on ? 40 : 10, pointerEvents: on && hand ? 'none' : undefined }}
                  onPointerDown={(e) => down(e, p)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (on) setHeld(null); else if (movable && p.at && p.at !== hp.at) put(held, { type: 'actor', id: p.at }); else lift(p); } }} disabled={done}
                  aria-label={`${t.label}, ${fmt(p.load)} ${m.unit}, ${a ? `dipikul ${a.name}` : 'belum dipikul siapa pun'}`}>
                  <Stamp id={lock ? 'lock' : t.glyph} lit={lock ? '#CABDF2' : red ? '#fff' : '#1B1830'} dim={null} style={{ width: Math.max(13, Math.min(r.h * 0.74, r.w * 0.52, 44)) }} />
                </button>
              );
            })}
            {splits && (() => {
              const r = g.at[held];
              return <button type="button" className="mc-cut" style={{ left: Math.min(api.w - 56, Math.max(56, r.x)), top: Math.max(28, r.y - r.h / 2 - 38) }} onPointerDown={(e) => e.stopPropagation()} onClick={() => cut(held)} aria-label={`Belah ${m.task[hp.aid].label} jadi dua`}><Stamp id="scissors" lit="#fff" dim={null} />Belah</button>;
            })()}
          </div>
        );
      }}
    </World>
  );
}
const shade = (h) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.74).toString(16).padStart(2, '0')).join('')}`;

/** One scale for everybody: a unit of load is as tall on one head as on another. */
function layout({ w, h, bottom }, m, d) {
  const n = m.actors.length, end = h - bottom;
  const W = Math.min(w, 190 * n + 40), x0 = (w - W) / 2, col = W / n;
  const pool = h < 620 ? 56 : 74, floor = end - pool - 34;
  const face = Math.min(col * 1.02, floor * 0.3, 128), headTop = face * 1.2 * 0.83, bw = Math.min(col * 0.8, 112);
  // a person carries on the head, a truck on its roof
  const wides = m.actors.map((a) => { if (a.kind === 'person') return face; const k = inkOf(a.glyph); return Math.min(bw + 4, (headTop * k.w) / k.h); });
  const tops = m.actors.map((a, i) => { if (a.kind === 'person') return headTop; const k = inkOf(a.glyph); return (wides[i] * k.h) / k.w + 1; });
  const tall = Math.max(...m.actors.map((a) => Math.max(a.capacity, d.stats[a.id].load)), ...m.assignables.map((t) => t.load), 1);
  const u = Math.min(46, (floor - headTop - 26) / tall);
  const at = {};
  m.actors.forEach((a, i) => {
    const st = d.stats[a.id], cx = x0 + (i + 0.5) * col;
    // it leans to the middle of the screen, never out of it
    const lean = st.status === 'over' ? Math.min(4, 1.6 + (st.util > 5 ? 2.4 : (st.util - 1) * 5)) : 0, way = i < n / 2 ? 1 : -1, foot = floor - tops[i];
    let y = foot, sum = 0;
    [...st.pieces].sort((p, q) => q.load - p.load).forEach((p, j) => {
      const hh = p.load * u;
      sum += p.load;
      at[p.pid] = { x: cx + Math.sin((lean * Math.PI) / 180) * (foot - y + hh / 2) * way, y: y - hh / 2, w: bw, h: Math.max(12, hh - 2.5), a: lean * way * (j ? 1.2 : 0.7), red: sum > a.capacity + 1e-9 };
      y -= hh;
    });
  });
  const k = d.pool.length, pw = Math.min(bw, (w - 24) / Math.max(1, k) - 6);
  d.pool.forEach((p, i) => { at[p.pid] = { x: w / 2 + (i - (k - 1) / 2) * (pw + 6), y: end - pool / 2 - 3, w: pw, h: Math.min(pool - 14, Math.max(34, p.load * u)), a: 0 }; });
  return { floor, x0, col, face, tops, wides, bw, u, at };
}
