// PLATFORM · Selection, new Lab version: a hand of cards.
//
// The options are cards in your hand, the world is the rods above them. Slide a
// thumb along the cards: the one under it is lifted and the beads show what it
// would do. Push it up (or touch it again) and it is played. Card names sit in
// the upper left corner, as on real cards, so an overlapped hand still reads.
// Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { CommitBar } from '../kit/Frame';
import { dangerOf, healthOf, useCalm, useCaption } from '../native/kit';
import Stamp from '../native/Stamp';
import World from '../native/World';
import { actionData, clampV, effectsFor, fmt, normalize, slotWeight, withOption } from './model';
import './next.css';

const ROOM = ['#1F9D78', '#17805F', '#0B3F32'];
const PUSH = 52; // px a card has to rise to be played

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
  const geo = useRef(null);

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
  const at = (e) => {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const { homes } = geo.current;
    return hand.map((id, i) => [Math.abs(homes[i].x - x), id]).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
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
    if (dy > -20) {
      // still along the hand: looking, not playing
      const id = at(e);
      if (id !== g.id) { g.id = id; g.was = false; raise(id); }
      if (pull) setPull(null);
      return;
    }
    setPull({ dx, dy, tilt: Math.max(-14, Math.min(14, (e.clientX - (g.lx ?? e.clientX)) * 1.4)) });
    g.lx = e.clientX;
  };
  const upEv = (e) => {
    const g = grip.current;
    grip.current = null;
    if (!g) return;
    if (e.clientY - g.y < -PUSH || (!g.moved && (g.was || e.pointerType === 'mouse'))) play(g.id);
    else setPull(null);
  };

  const ready = ids.length >= m.min;
  const words = (id) => {
    const v = m.vitals.find((x) => x.id === id);
    const now = clampV(v, v.value + (plan[id] ?? 0));
    const e = look ? effectsFor(m, withOption(m, ids, look))[id] ?? 0 : null;
    const then = e == null ? null : clampV(v, v.value + e);
    return `${v.label} ${fmt(v, now)}${then != null && then !== now ? ` jadi ${fmt(v, then)}` : ''} ${v.unit ?? ''}`;
  };
  const left = m.max - ids.length;

  return (
    <World room={ROOM} items={items} ghost={ghost} words={words} title={m.title} about={m.prompt} cap={cap} className="hc"
      foot={m.mode === 'single' ? null : <CommitBar ready={ready && !done} hint={!ids.length ? 'Dorong kartu ke atas' : `${left} kartu lagi`} label="Lakukan" onCommit={() => finish(ids)} />}
    >
      {(api) => {
        const g = (geo.current = layout(api, m, hand.length, m.options.length));
        const over = pull && pull.dy < -PUSH;
        const next = ids.length >= m.max ? m.max - 1 : ids.length;
        return (
          <>
            {g.slots.map((s, i) => <span key={i} className="hc-slot" data-on={(over && i === next) || undefined} style={{ left: s.x - (g.cw * s.k) / 2, top: s.y - (g.ch * s.k) / 2, width: g.cw * s.k, height: g.ch * s.k, borderRadius: g.cw * s.k * 0.12 }} aria-hidden />)}
            {m.options.map((o) => {
              const i = hand.indexOf(o.id), j = ids.indexOf(o.id), lifted = up === o.id && i >= 0;
              const p = j >= 0 ? { ...g.slots[j], r: 0 } : { ...g.homes[i], k: 1 };
              if (lifted) { p.y -= g.rise; p.k = g.grow; p.r = 0; p.x = Math.max(g.cw * g.grow * 0.5 + 6, Math.min(api.w - g.cw * g.grow * 0.5 - 6, p.x)); }
              if (lifted && pull) { p.x += pull.dx; p.y += pull.dy; p.r = pull.tilt; }
              return (
                <div key={o.id} className="hc-card" data-up={lifted || undefined} data-held={(lifted && !!pull) || undefined} data-off={!!o.disabled || undefined} data-no={no === o.id || undefined} data-down={j >= 0 || undefined}
                  style={{ width: g.cw, height: g.ch, zIndex: lifted ? 4 : j >= 0 ? 1 : 2, borderRadius: g.cw * 0.12, fontSize: Math.max(12.5, g.cw / 8.6), transform: `translate(${(p.x - g.cw / 2).toFixed(1)}px, ${(p.y - g.ch / 2).toFixed(1)}px) rotate(${p.r}deg) scale(${p.k})` }} aria-hidden>
                  <b className="wd-name" lang="id" style={{ width: lifted || j >= 0 ? undefined : g.see, fontSize: fit(o.label, g) }}>{o.label}</b>
                  <span className="hc-art">
                    <Stamp id={o.glyph} lit="#fff" dim="#FFC3B2" />
                    <i>{marksOf(o).map((d, k) => <u key={k} data-d={Math.sign(d)} style={{ height: `${Math.round(Math.abs(d) * 48)}%` }} />)}</i>
                  </span>
                </div>
              );
            })}
            <div className="hc-hand" style={{ top: g.handTop, bottom: api.bottom }} role="group" aria-label="Kartu di tanganmu"
              onPointerDown={down} onPointerMove={move} onPointerUp={upEv} onPointerCancel={() => { grip.current = null; setPull(null); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !grip.current) setUp(null); }}>
              {hand.map((id) => (
                <button key={id} type="button" className="sr-only" data-card={id} aria-disabled={!!opt(id).disabled || undefined} aria-label={`${opt(id).label}. ${opt(id).disabled ?? opt(id).description}`}
                  onFocus={(e) => e.currentTarget.matches(':focus-visible') && raise(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(id); } }} />
              ))}
            </div>
            {ids.map((id, i) => {
              const s = g.slots[i];
              return <button key={id} type="button" className="hc-back" style={{ left: s.x - (g.cw * s.k) / 2, top: s.y - (g.ch * s.k) / 2, width: g.cw * s.k, height: g.ch * s.k }} onClick={() => back(id)} disabled={done} aria-label={`${opt(id).label}. Ketuk untuk mengambil kembali.`} />;
            })}
          </>
        );
      }}
    </World>
  );
}

/** Where the slots and the cards lie. The hand sinks behind the sheet when the screen is short. */
function layout({ w, h, top, bottom, room }, m, n, all) {
  const floor = h - bottom;
  const ks = Array.from({ length: m.max }, (_, i) => (m.mode === 'ranked' ? 0.72 + 0.28 * (slotWeight(m, i) / slotWeight(m, 0)) : 1));
  const sum = ks.reduce((s, k) => s + k, 0);
  const cw = Math.min(172, w * 0.31, Math.max(96, (w - 16) / (1 + (all - 1) * 0.8)), (w - 32 - 12 * (m.max - 1)) / sum, (room - 34) / 2.62);
  const ch = cw * 1.42;
  const gap = Math.min(22, cw * 0.14);
  const sink = Math.max(0, ch * 2 + 46 - room); // what does not fit slides under the sheet
  const mid = Math.max(0, (room - ch * 2 - 46) / 3);
  let x = (w - sum * cw - gap * (m.max - 1)) / 2;
  const slots = ks.map((k) => { const s = { x: x + (k * cw) / 2, y: top + 14 + mid + ch / 2, k }; x += k * cw + gap; return s; });
  const step = n > 1 ? Math.min(cw + 14, (w - cw - 14) / (n - 1)) : cw;
  const fan = step < cw ? 1 : 0.35;
  const homes = Array.from({ length: n }, (_, i) => { const t = n > 1 ? i - (n - 1) / 2 : 0; return { x: w / 2 + t * step, y: floor - ch / 2 - 10 - mid + Math.min(sink, ch * 0.34) + t * t * 2.6 * fan, r: t * 3 * fan }; });
  return { cw, ch, slots, homes, see: Math.min(cw, step), rise: ch * 0.13 + Math.min(sink, ch * 0.34) * 0.8, grow: 1.12, handTop: floor - ch - 18 - mid + Math.min(sink, ch * 0.34) };
}
/** The longest word decides the size of a name: no word is ever broken in two for the sake of a bigger letter. */
const fit = (label, g) => Math.max(11.5, Math.min(Math.max(12.5, g.cw / 8.6), g.see / (Math.max(...label.split(/[\s-]+/).map((x) => x.length)) * 0.56 + 1.32)));
