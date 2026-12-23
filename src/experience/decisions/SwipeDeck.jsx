import { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, useAnimationControls, useReducedMotion } from 'framer-motion';
import { payloadOf, toneColor } from '../model';
import { sfx, haptic } from '../sound';
import { Person as Figure } from '../people/Person';

const DIRS = ['right', 'left', 'up', 'down'];
const FACE = { good: 0.6, info: 0.25, caution: -0.35, bad: -0.6 };

function normalizeActions(p) {
  if (Array.isArray(p.actions) && p.actions.length) return p.actions.map((a, i) => (typeof a === 'string' ? { id: a, label: a, dir: DIRS[i] } : { ...a, dir: a.dir ?? DIRS[i] }));
  if (p.direction_map) return Object.entries(p.direction_map).map(([dir, id]) => ({ id, label: id, dir }));
  return [
    { id: 'keep', label: 'Pertahankan', dir: 'right', tone: 'good' },
    { id: 'drop', label: 'Buang', dir: 'left', tone: 'bad' },
  ];
}

/**
 * Triage with the whole queue in view. Each row can be swiped (right / left)
 * or answered with its buttons, in any order, and changed at any time. The
 * scarce action has real places: when they are gone, the board says so, and
 * whatever is left falls to the default you can see on it.
 */
export function SwipeDeck({ module, onChange, onPreview }) {
  const p = payloadOf(module);
  const items = p.items ?? p.cards ?? [];
  const actions = normalizeActions(p);
  const slots = p.slots ?? null;
  const [picked, setPicked] = useState({});
  const [order, setOrder] = useState([]);
  const [undo, setUndo] = useState(0);
  const [full, setFull] = useState(null);
  const used = slots ? Object.values(picked).filter((a) => a === slots.action).length : 0;
  const slotsGone = slots && used >= slots.max;

  function decide(item, action) {
    const was = picked[item.id];
    const next = { ...picked };
    if (was === action.id) delete next[item.id];
    else {
      if (slots && action.id === slots.action && used >= slots.max) {
        setFull({ id: item.id, at: Date.now() });
        sfx.down();
        haptic([20, 30, 20]);
        return false;
      }
      next[item.id] = action.id;
    }
    const u = was ? undo + 1 : undo;
    const ord = [...order.filter((x) => x !== item.id), ...(next[item.id] ? [item.id] : [])];
    setFull(null);
    setPicked(next);
    setOrder(ord);
    setUndo(u);
    (next[item.id] ? sfx.swipe : sfx.drop)();
    haptic(6);
    const done = ord.map((id) => ({ item_id: id, action: next[id] }));
    const ready = done.length === items.length || (slots && Object.values(next).filter((a) => a === slots.action).length >= slots.max);
    const out = done.length ? { processed_items: done, undo_count: u, confirmed: true, ...(ready ? {} : { partial: true, left: slots ? null : items.length - done.length }) } : null;
    onChange?.(out);
    onPreview?.(out);
    return true;
  }

  return (
    <div className="w-full">
      {p.prompt && <p className="xp-kicker mb-2">{p.prompt}</p>}
      {slots && (
        <div className="xp-slots" data-full={full ? '' : undefined} role="status">
          <span className="xp-slots-pips" aria-hidden>
            {Array.from({ length: slots.max }, (_, i) => (
              <i key={i} data-on={i < used || undefined} />
            ))}
          </span>
          <span>{full ? `${slots.full}. Lepas satu dulu kalau mau menukar.` : slotsGone ? `${slots.label} ${used} dari ${slots.max}. Sisanya: ${actions.find((a) => a.id === p.fallback)?.label ?? ''}, atau ubah sendiri.` : `${slots.label} ${used} dari ${slots.max}`}</span>
        </div>
      )}
      <ul className="xp-queue">
        {items.map((it, i) => (
          <Row key={it.id} item={it} index={i} actions={actions} value={picked[it.id]} auto={slotsGone && !picked[it.id] ? p.fallback : null} blocked={slotsGone && slots.action} refuse={full?.id === it.id ? full.at : 0} onDecide={(a) => decide(it, a)} />
        ))}
      </ul>
    </div>
  );
}

function Row({ item, index, actions, value, auto, blocked, refuse, onDecide }) {
  const x = useMotionValue(0);
  const shake = useAnimationControls();
  const reduce = useReducedMotion();
  const drag = useRef(false);
  const [lean, setLean] = useState(null);
  const right = actions.find((a) => a.dir === 'right');
  const left = actions.find((a) => a.dir === 'left');
  const bg = useTransform(x, [-140, 0, 140], ['rgba(255,194,75,0.24)', 'rgba(0,0,0,0)', 'rgba(98,255,182,0.2)']);
  const now = actions.find((a) => a.id === value);
  const face = lean ?? now;
  const act = (a) => {
    if (!onDecide(a) && !reduce) shake.start({ x: [0, -7, 6, -3, 0], transition: { duration: 0.3 } });
  };
  return (
    <motion.li className="xp-queue-li" style={{ background: bg }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
      <motion.div
        className="xp-paper xp-queue-row"
        data-item={item.id}
        data-done={now ? '' : undefined}
        data-refuse={refuse || undefined}
        style={{ x }}
        animate={shake}
        drag="x"
        dragSnapToOrigin
        dragDirectionLock
        dragElastic={0.55}
        dragConstraints={{ left: 0, right: 0 }}
        onDragStart={() => {
          drag.current = true;
        }}
        onDrag={(e, info) => {
          const a = info.offset.x > 46 ? right : info.offset.x < -46 ? left : null;
          if (a?.id !== lean?.id) {
            setLean(a);
            if (a) sfx.tick();
          }
        }}
        onDragEnd={(e, info) => {
          setLean(null);
          setTimeout(() => (drag.current = false), 60);
          const far = Math.abs(info.offset.x) > 84 || Math.abs(info.velocity.x) > 700;
          const a = info.offset.x > 0 ? right : left;
          if (far && a && a.id !== value) act(a);
        }}
      >
        <div className="xp-queue-text">
          <span className="xp-queue-face" aria-hidden>
            <Figure who={{ id: item.id, name: item.label, role: item.meta }} mood={face ? (FACE[face.tone] ?? 0.1) : -0.2} size={44} round />
          </span>
          <div className="min-w-0">
            <h3 className="xp-queue-label">{item.label}</h3>
            {item.meta && <p className="xp-queue-meta">{item.meta}</p>}
            <p className="xp-queue-does">{item.description}</p>
          </div>
        </div>
        <div className="xp-seg" role="radiogroup" aria-label={`Keputusan untuk ${item.label}`}>
          {actions.map((a) => {
            const on = value === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-on={on || undefined}
                data-auto={auto === a.id || undefined}
                data-blocked={(blocked === a.id && !on) || undefined}
                data-lean={lean?.id === a.id || undefined}
                onClick={() => !drag.current && act(a)}
                style={{ '--tone': toneColor[a.tone] }}
              >
                {a.label}
              </button>
            );
          })}
        </div>
      </motion.div>
    </motion.li>
  );
}
