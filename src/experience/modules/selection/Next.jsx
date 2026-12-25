// PLATFORM · Selection, new Lab version: a hand of cards.
//
// The options are cards in your hand and the world is a row of rings above
// them. Slide a thumb along the hand: the card under it stands up and the rings
// show what it would do. Push it up (or touch it again) and it is played.
// Titles are the only text on the table; everything else is said in the caption
// while its card is up. Same model and output as Surface.jsx.

import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, Lock, Undo2 } from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { glyph } from '../kit/glyphs';
import { CommitBar } from '../kit/Frame';
import { Caption, Native, Print, Rings, dangerOf, healthOf, useBox, useCalm, useCaption } from '../native/kit';
import { actionData, clampV, effectsFor, fmt, normalize, slotWeight, withOption } from './model';
import './next.css';

const PUSH = 64; // px a card has to rise to be played

export default function Next({ pack, onComplete }) {
  const m = useMemo(() => normalize(pack), [pack]);
  const calm = useCalm();
  const cap = useCaption(m.prompt);
  const [ids, setIds] = useState([]);
  const [up, setUp] = useState(null); // the card standing up
  const [pull, setPull] = useState(null); // { dx, dy } while a finger holds it
  const [done, setDone] = useState(false);
  const [no, setNo] = useState(null);
  const changes = useRef(0);
  const grip = useRef(null);
  const sent = useRef(false);
  const [box, { w, h }] = useBox();

  const opt = (id) => m.options.find((o) => o.id === id);
  const hand = m.options.filter((o) => !ids.includes(o.id));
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
      setTimeout(() => setNo(null), 420);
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

  /* ── the hand: one surface, the card is wherever the thumb is ─────── */
  const n = hand.length;
  const cw = Math.min(136, Math.max(86, ((w - 8) / Math.max(1, m.options.length)) * 1.05));
  const step = n > 1 ? Math.min(cw * 1.04, (w - cw - 6) / (n - 1)) : 0;
  const x0 = (w - (step * (n - 1) + cw)) / 2;
  const ch = Math.min(cw * 1.62, h ? h * 0.42 : 150);
  const rise = Math.min(ch * 0.46, 84); // clear of the thumb
  const seen = Math.min(cw, n > 1 ? step : cw) - 11; // the part of a card its neighbour leaves uncovered
  const at = (clientX) => {
    const x = clientX - box.current.getBoundingClientRect().left - x0 - cw / 2;
    return hand[Math.max(0, Math.min(n - 1, Math.round(step ? x / step : 0)))]?.id ?? null;
  };
  const down = (e) => {
    if (done || !n) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const id = at(e.clientX);
    grip.current = { x: e.clientX, y: e.clientY, id, was: up === id, moved: false };
    raise(id);
  };
  const move = (e) => {
    const g = grip.current;
    if (!g) {
      if (e.pointerType === 'mouse' && !done) raise(at(e.clientX));
      return;
    }
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (Math.hypot(dx, dy) > 8) g.moved = true;
    if (dy > -26) {
      // still along the hand: looking, not playing
      const id = at(e.clientX);
      if (id !== g.id) { g.id = id; g.was = false; raise(id); }
      setPull(null);
    } else setPull({ dx: e.clientX - g.x, dy, go: dy < -PUSH });
  };
  const upEv = (e) => {
    const g = grip.current;
    grip.current = null;
    if (!g) return;
    if (e.clientY - g.y < -PUSH || (!g.moved && (g.was || (e.pointerType === 'mouse')))) play(g.id);
    else setPull(null);
  };

  const ready = ids.length >= m.min;
  const sw = Math.min(cw * 0.94, (w - 16) / Math.max(1, m.max) - 10);
  const words = (id) => {
    const v = m.vitals.find((x) => x.id === id);
    const now = clampV(v, v.value + (plan[id] ?? 0));
    const e = look ? effectsFor(m, withOption(m, ids, look))[id] ?? 0 : null;
    const then = e == null ? null : clampV(v, v.value + e);
    return `${v.label} ${fmt(v, now)}${then != null && then !== now ? ` jadi ${fmt(v, then)}` : ''} ${v.unit ?? ''}`;
  };

  return (
    <Native
      title={m.title}
      cap={cap}
      about={m.prompt}
      className="hc"
      foot={
        m.mode === 'single' ? <p className="hc-hint">{done ? '' : 'Dorong satu kartu ke meja'}</p> : (
          <CommitBar ready={ready && !done} hint={!ids.length ? 'Dorong kartunya ke meja' : <span className="hc-count">{Array.from({ length: m.max }, (_, i) => <i key={i} data-on={i < ids.length || undefined} />)}</span>} label="Lakukan" onCommit={() => finish(ids)} />
        )
      }
    >
      <Rings items={items} ghost={ghost} cap={cap} words={words} />
      <Caption cap={cap} />

      <div className="hc-table" ref={box}>
        <div className="hc-felt" aria-hidden />
        <div className="hc-slots" aria-label="Yang akan kamu lakukan">
          {Array.from({ length: m.max }, (_, i) => {
            const o = opt(ids[i]);
            const G = o && glyph(o.glyph);
            return (
              <div key={i} className="hc-slot" data-next={(i === ids.length && !!up) || undefined} data-go={(i === ids.length && pull?.go) || undefined} style={{ width: sw, height: sw * 1.3, '--w': slotWeight(m, i) }}>
                {m.mode === 'ranked' && <b aria-hidden>{i + 1}</b>}
                {!o && i === ids.length && <ChevronUp className="hc-here" aria-hidden />}
                <AnimatePresence>
                  {o && (
                    <motion.button key={o.id} type="button" className="hc-card nv-paper hc-played" onClick={() => back(o.id)} disabled={done} aria-label={`${o.label}. Ketuk untuk mengambil kembali.`}
                      initial={calm ? false : { y: 130, scale: 1.12, rotate: 3 }} animate={{ y: 0, scale: 1, rotate: 0 }} exit={{ y: 120, opacity: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 30 }}>
                      <G className="hc-pic" aria-hidden />
                      <span className="hc-name">{o.label}</span>
                      {!done && <Undo2 className="hc-undo" aria-hidden />}
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="hc-hand" style={{ height: ch + 34 }} onPointerDown={down} onPointerMove={move} onPointerUp={upEv} onPointerCancel={() => { grip.current = null; setPull(null); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !grip.current) setUp(null); }} role="group" aria-label="Kartu di tanganmu">
          {w > 0 && hand.map((o, i) => {
            const mid = i - (n - 1) / 2;
            const on = up === o.id;
            const j = hand.findIndex((x) => x.id === up);
            const away = j < 0 || on ? 0 : Math.sign(i - j) * Math.max(0, 15 - Math.abs(i - j) * 4);
            const G = glyph(o.glyph);
            return (
              <motion.div
                key={o.id}
                role="button"
                tabIndex={0}
                aria-disabled={!!o.disabled || undefined}
                aria-label={`${o.label}. ${o.disabled ?? o.description}`}
                className="hc-card nv-paper"
                data-up={on || undefined}
                data-off={o.disabled ? '' : undefined}
                data-no={no === o.id || undefined}
                style={{ width: cw, height: ch, zIndex: on ? 20 : i }}
                initial={calm ? false : { x: w / 2 - cw / 2, y: ch + 80, rotate: 0 }}
                animate={{ x: x0 + i * step + away + (on && pull ? pull.dx * 0.9 : 0), y: on ? (pull ? pull.dy - rise : -rise) : 18 + mid * mid * 3.4, rotate: on ? 0 : mid * 3.2, scale: on ? 1.16 : done ? 0.94 : 1, opacity: done ? 0.35 : 1 }}
                transition={on && pull ? { duration: 0 } : { type: 'spring', stiffness: 430, damping: 32, delay: grip.current || up ? 0 : 0 }}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && raise(o.id)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(o.id); } }}
              >
                <G className="hc-pic" aria-hidden />
                <span className="hc-name" style={{ maxWidth: on || i === n - 1 ? undefined : seen }}>{o.label}</span>
                {o.disabled ? <Lock className="h-4 w-4" aria-hidden /> : <Print room={on || i === n - 1 ? cw - 16 : seen} order={m.vitals} deltas={o.effects} scale={scale} />}
              </motion.div>
            );
          })}
        </div>
      </div>
    </Native>
  );
}
