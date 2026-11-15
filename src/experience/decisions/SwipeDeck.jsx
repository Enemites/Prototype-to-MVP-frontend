import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Undo2 } from 'lucide-react';
import { payloadOf, toneColor } from '../model';
import { sfx, haptic } from '../sound';
import { Person as Figure } from '../people/Person';

// how the person on the card takes the way you are leaning it
const LEAN_MOOD = { good: 0.7, info: 0.3, caution: -0.45, bad: -0.65 };

const ICON = { left: ArrowLeft, right: ArrowRight, up: ArrowUp, down: ArrowDown };
const KEY = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const FLY = { left: { x: -560, y: 40 }, right: { x: 560, y: 40 }, up: { x: 0, y: -520 }, down: { x: 0, y: 520 } };

function normalizeActions(p) {
  if (Array.isArray(p.actions) && p.actions.length) {
    const dirs = ['right', 'left', 'up', 'down'];
    return p.actions.map((a, i) =>
      typeof a === 'string' ? { id: a, label: a, dir: dirs[i] } : { ...a, dir: a.dir ?? dirs[i] }
    );
  }
  if (p.direction_map) return Object.entries(p.direction_map).map(([dir, id]) => ({ id, label: id, dir }));
  return [
    { id: 'keep', label: 'Pertahankan', dir: 'right', tone: 'good' },
    { id: 'drop', label: 'Buang', dir: 'left', tone: 'bad' },
  ];
}

/**
 * Swipe: elimination/triage as a physical deck.
 * Drag toward an edge (or arrow keys / buttons). Undo is always one tap away.
 */
export function SwipeDeck({ module, onChange, onPreview }) {
  const p = payloadOf(module);
  const items = p.items ?? p.cards ?? [];
  const actions = normalizeActions(p);
  const [processed, setProcessed] = useState([]);
  const [undo, setUndo] = useState(0);
  const [fly, setFly] = useState(null);
  const index = processed.length;
  const current = items[index];

  const out = (next, u = undo) => ({ processed_items: next, undo_count: u, confirmed: true });

  function decide(action) {
    if (!current || fly) return;
    const next = [...processed, { item_id: current.id, action: action.id }];
    setFly({ id: current.id, dir: action.dir });
    sfx.swipe();
    haptic(6);
    setTimeout(() => {
      setFly(null);
      setProcessed(next);
      const o = out(next);
      onChange?.(next.length === items.length ? o : { ...o, partial: true });
      onPreview?.(o);
    }, 230);
  }

  function back() {
    if (!processed.length || p.reversibility === false) return;
    const next = processed.slice(0, -1);
    setProcessed(next);
    setUndo(undo + 1);
    sfx.drop();
    const o = out(next, undo + 1);
    onChange?.(next.length ? { ...o, partial: true } : null);
    onPreview?.(next.length ? o : null);
  }

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT)$/.test(e.target?.tagName)) return;
      const dir = KEY[e.key];
      const a = dir && actions.find((x) => x.dir === dir);
      if (a) {
        e.preventDefault();
        decide(a);
      }
      if ((e.key === 'z' || e.key === 'Backspace') && !e.repeat) back();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const tentative = (a) => {
    if (!current) return;
    onPreview?.(a ? out([...processed, { item_id: current.id, action: a.id }]) : processed.length ? out(processed) : null);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {p.prompt && <p className="xp-kicker text-center mb-3 px-4">{p.prompt}</p>}
      <div className="relative w-[min(86vw,340px)] h-[218px]">
        <AnimatePresence>
          {items.slice(index, index + 3).reverse().map((item, ri, arr) => {
            const depth = arr.length - 1 - ri;
            return depth === 0 ? (
              <TopCard key={item.id} item={item} actions={actions} fly={fly?.id === item.id ? fly.dir : null} onDecide={decide} onTentative={tentative} position={`${index + 1}/${items.length}`} />
            ) : (
              <motion.div
                key={item.id}
                className="xp-paper absolute inset-0"
                initial={false}
                animate={{ y: depth * 9, scale: 1 - depth * 0.045, opacity: 1 - depth * 0.25 }}
                transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                style={{ zIndex: 3 - depth }}
                aria-hidden
              />
            );
          })}
        </AnimatePresence>
        {!current && (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 rounded-[14px] border border-dashed grid place-items-center text-center p-6" style={{ borderColor: 'var(--xp-line-3)' }}>
            <div>
              <div className="xp-serif text-[20px]">Antrean kosong.</div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {actions.map((a) => {
                  const c = processed.filter((x) => x.action === a.id).length;
                  return (
                    <span key={a.id} className="xp-chip" style={{ color: toneColor[a.tone] ?? 'var(--xp-ink-2)' }}>
                      {a.label} · {c}
                    </span>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="mt-4 flex items-center gap-2 flex-wrap justify-center">
        {actions.map((a) => {
          const Icon = ICON[a.dir] ?? ArrowRight;
          return (
            <button
              key={a.id}
              type="button"
              className="xp-btn h-9 px-3.5 text-[12.5px]"
              disabled={!current}
              onClick={() => decide(a)}
              onPointerEnter={() => tentative(a)}
              onPointerLeave={() => tentative(null)}
              style={{ borderColor: 'var(--xp-line-2)' }}
            >
              <Icon className="h-3.5 w-3.5" style={{ color: toneColor[a.tone] ?? 'var(--xp-ink)' }} />
              {a.label}
            </button>
          );
        })}
        <button type="button" className="xp-btn xp-btn-ghost xp-icon-btn" onClick={back} disabled={!processed.length || p.reversibility === false} aria-label="Urungkan geseran terakhir" title="Urungkan (Z)">
          <Undo2 className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 flex gap-1.5" aria-label={`${processed.length} dari ${items.length} diproses`}>
        {items.map((it, i) => {
          const done = processed[i];
          const a = done && actions.find((x) => x.id === done.action);
          return <span key={it.id} className="h-1 w-5 rounded-full" style={{ background: a ? toneColor[a.tone] ?? 'var(--xp-ink)' : i === index ? 'var(--xp-ink-2)' : 'var(--xp-line-2)' }} />;
        })}
      </div>
    </div>
  );
}

function TopCard({ item, actions, fly, onDecide, onTentative, position }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-300, 300], [-14, 14]);
  const [lean, setLean] = useState(null);
  const leanRef = useRef(null);

  const dirOf = (dx, dy) => {
    if (Math.abs(dx) < 40 && Math.abs(dy) < 40) return null;
    if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 'up' : 'down';
    return dx > 0 ? 'right' : 'left';
  };

  useEffect(() => {
    if (fly) {
      animate(x, FLY[fly].x, { duration: 0.24, ease: 'easeIn' });
      animate(y, FLY[fly].y, { duration: 0.24, ease: 'easeIn' });
    }
  }, [fly, x, y]);

  const leanAction = lean && actions.find((a) => a.dir === lean);

  return (
    <motion.div
      className="xp-paper absolute inset-0 cursor-grab active:cursor-grabbing touch-none"
      style={{ x, y, rotate, zIndex: 5 }}
      initial={{ scale: 0.95, opacity: 0, y: 12 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.1 } }}
      drag
      dragSnapToOrigin
      dragElastic={0.9}
      onDrag={(e, info) => {
        const d = dirOf(info.offset.x, info.offset.y);
        const valid = d && actions.some((a) => a.dir === d) ? d : null;
        if (valid !== leanRef.current) {
          leanRef.current = valid;
          setLean(valid);
          onTentative(valid ? actions.find((a) => a.dir === valid) : null);
          if (valid) sfx.tick();
        }
      }}
      onDragEnd={(e, info) => {
        const d = dirOf(info.offset.x * 1 + info.velocity.x * 0.15, info.offset.y + info.velocity.y * 0.15);
        const a = d && actions.find((x) => x.dir === d);
        const far = Math.abs(info.offset.x) > 110 || Math.abs(info.offset.y) > 100 || Math.hypot(info.velocity.x, info.velocity.y) > 800;
        leanRef.current = null;
        setLean(null);
        if (a && far) onDecide(a);
        else onTentative(null);
      }}
      role="group"
      aria-label={`${item.label}. ${item.description ?? ''}`}
    >
      <div className="relative z-[1] h-full p-5 flex flex-col">
        <div className="flex items-center justify-between">
          <span className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {item.meta ?? 'Item'}
          </span>
          <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {position}
          </span>
        </div>
        <h3 className="mt-3 text-[23px] font-extrabold leading-[1.02]" style={{ fontVariationSettings: "'wdth' 80" }}>
          {item.label}
        </h3>
        <p className="xp-serif mt-2 pr-14 text-[15px] leading-snug" style={{ color: 'var(--xp-paper-ink-2)' }}>
          {item.description}
        </p>
      </div>
      {/* the person behind the card: worried while they wait, and their face
          answers the way you lean it before you let go */}
      <span className="absolute right-1.5 bottom-0 z-[1] pointer-events-none" aria-hidden>
        <Figure who={{ id: item.id, name: item.label, role: item.meta }} mood={-0.25} ghost={leanAction ? LEAN_MOOD[leanAction.tone] ?? 0.2 : null} size={78} />
      </span>
      <AnimatePresence>
        {leanAction && (
          <div
            key={leanAction.id}
            className="absolute z-[2] pointer-events-none"
            style={{
              top: leanAction.dir === 'down' ? 18 : 'auto',
              bottom: leanAction.dir === 'down' ? 'auto' : 18,
              left: leanAction.dir === 'right' ? 18 : leanAction.dir === 'up' || leanAction.dir === 'down' ? '50%' : 'auto',
              right: leanAction.dir === 'left' ? 18 : 'auto',
              transform: `${leanAction.dir === 'up' || leanAction.dir === 'down' ? 'translateX(-50%) ' : ''}rotate(${leanAction.dir === 'right' ? -10 : leanAction.dir === 'left' ? 10 : 0}deg)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 1.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              className="xp-display text-[34px] px-3 pt-1.5 pb-1 rounded-md border-[3px] whitespace-nowrap"
              style={{
                color: leanAction.tone === 'good' ? '#0a7a4b' : leanAction.tone === 'caution' ? '#a86a00' : leanAction.tone === 'info' ? '#2c4fa8' : '#c23a0c',
                borderColor: 'currentColor',
                background: 'rgba(236,230,216,0.9)',
              }}
            >
              {leanAction.label}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
