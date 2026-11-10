// PLATFORM · the whisper: a small cream note pinned to the target by a thread.
// Gestures: drag it onto the target = accept · fling it sideways = reject ·
// "Nanti" folds it into a tab on the target = defer · "Kenapa?" flips it = inspect.
// Every gesture has a button twin (keyboard / screen reader).

import { forwardRef, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowUp, Clock3, X, HelpCircle, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { sfx, haptic } from '../../sound';

/** Exit motion per response (AnimatePresence `custom` = { how, dir }). */
export const exitOf = ({ how, dir = 1 } = {}) =>
  how === 'accepted'
    ? { y: -110, scale: 0.2, opacity: 0, transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } }
    : how === 'deferred'
      ? { y: -70, scaleY: 0.06, scaleX: 0.35, opacity: 0, transition: { duration: 0.34 } }
      : how === 'rejected'
        ? { x: 520 * dir, y: 40, rotate: 26 * dir, opacity: 0, transition: { duration: 0.45, ease: [0.4, 0, 1, 1] } }
        : { opacity: 0, transition: { duration: 0.2 } };

export const Whisper = forwardRef(function Whisper(
  { items, index, onIndex, trigger, targetLabel, preview, onAccept, onReject, onDefer, onInspect, overTarget, onDragOver, onDragState, reduced, narrow, flipped, onFlip },
  pinRef
) {
  const s = items[index];
  const x = useMotionValue(0);
  const rot = useTransform(x, [-220, 0, 220], [-10, 0, 10]);
  const fade = useTransform(x, [-320, -160, 0, 160, 320], [0.35, 1, 1, 1, 0.35]);
  const [dragging, setDragging] = useState(false);
  const dir = useRef(1);
  const n = items.length;

  const end = (_, info) => {
    setDragging(false);
    onDragState?.(false);
    if (overTarget) return onAccept(s);
    if (Math.abs(info.offset.x) > 120 || Math.abs(info.velocity.x) > 700) {
      dir.current = info.offset.x < 0 ? -1 : 1;
      return onReject(s, dir.current);
    }
  };

  return (
    <motion.div
      className={`ps-whisper-wrap ${narrow ? 'ps-compact' : ''}`}
      style={{ x, rotate: rot, opacity: fade, touchAction: 'none' }}
      drag={!flipped}
      dragSnapToOrigin
      dragElastic={0.55}
      dragMomentum={false}
      onDragStart={() => {
        setDragging(true);
        onDragState?.(true);
        sfx.lift();
        haptic(5);
      }}
      onDrag={(e, info) => onDragOver?.(info.point)}
      onDragEnd={end}
      whileDrag={{ scale: 1.03, cursor: 'grabbing' }}
    >
      {n > 1 && !flipped && !dragging && (
        <>
          <div className="ps-deck ps-deck-2" aria-hidden />
          {n > 2 && <div className="ps-deck ps-deck-3" aria-hidden />}
        </>
      )}
      <motion.div
        className="ps-whisper xp-paper"
        data-over={overTarget || undefined}
        data-dragging={dragging || undefined}
        key={flipped ? 'back' : 'front'}
        initial={reduced ? false : { rotateY: 80, opacity: 0.4 }}
        animate={{ rotateY: 0, opacity: 1, scale: overTarget ? 0.56 : 1 }}
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 22 }}
        role="dialog"
        aria-label={`Bisikan: ${s.suggestion}`}
      >
        {/* FRONT */}
        {!flipped && (
        <div className="ps-face">
          <span ref={pinRef} className="ps-pin" aria-hidden />
          <div className="flex items-center gap-2 pl-5">
            <span className="xp-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
              Bisikan · {trigger.short}
            </span>
            {n > 1 && (
              <span className="ml-auto flex items-center gap-0.5" role="group" aria-label="Saran lain">
                <button type="button" className="ps-mini" aria-label="Saran sebelumnya" onClick={() => onIndex((index - 1 + n) % n)}>
                  <ChevronLeft size={14} />
                </button>
                <span className="xp-mono text-[10px] tabular-nums" style={{ color: 'var(--xp-paper-ink-2)' }} aria-live="polite">
                  {index + 1}/{n}
                </span>
                <button type="button" className="ps-mini" aria-label="Saran berikutnya" onClick={() => onIndex((index + 1) % n)}>
                  <ChevronRight size={14} />
                </button>
              </span>
            )}
          </div>
          <motion.p key={s.id} initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="xp-serif ps-say">
            {s.suggestion}
          </motion.p>
          {s.cost && (
            <p className="ps-cost">
              <span className="ps-cost-tag">harga</span> {s.cost}
            </p>
          )}
          {preview}
          <div className="ps-actions">
            <button type="button" className="ps-act ps-act-yes" onClick={() => onAccept(s)} aria-label={`Pakai saran ini di ${targetLabel}`}>
              <ArrowUp size={14} /> Pakai
            </button>
            <button type="button" className="ps-act" onClick={() => onDefer(s)}>
              <Clock3 size={13} /> Nanti
            </button>
            <button type="button" className="ps-act" onClick={() => onReject(s, 1)}>
              <X size={13} /> Buang
            </button>
            <button
              type="button"
              className="ps-act ps-act-why"
              onClick={() => {
                onInspect(s);
                onFlip(true);
              }}
            >
              <HelpCircle size={13} />
              {narrow ? <span className="sr-only">Kenapa?</span> : ' Kenapa?'}
            </button>
          </div>
          <p className="ps-hint xp-mono" aria-hidden>
            {overTarget ? `lepas untuk memakai di ${targetLabel}` : narrow ? 'seret ↑ ke sasaran = pakai · lempar ↔ = buang' : `seret ke ${targetLabel} untuk memakai · lempar ke samping untuk membuang`}
          </p>
        </div>
        )}

        {/* BACK (inspect) */}
        {flipped && (
        <div className="ps-face ps-back">
          <span ref={pinRef} className="ps-pin" aria-hidden />
          <div className="xp-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Kenapa bisikan ini muncul
          </div>
          <p className="mt-1.5 text-[13px]" style={{ color: 'var(--xp-paper-ink-2)' }}>
            Di <b style={{ color: 'var(--xp-paper-ink)' }}>{targetLabel}</b>, {trigger.label}.
          </p>
          {s.rationale && <p className="xp-serif text-[16px] leading-snug mt-2">{s.rationale}</p>}
          {s.cost && (
            <p className="ps-cost mt-2">
              <span className="ps-cost-tag">yang kamu lepas</span> {s.cost}
            </p>
          )}
          <p className="mt-2.5 xp-mono text-[10.5px] leading-relaxed" style={{ color: '#0f7a4d' }}>
            ✓ Tetap keputusanmu: memakai bisikan tidak memutuskan apa pun — kamu yang menahan untuk berkomitmen.
          </p>
          <div className="ps-actions">
            <button type="button" className="ps-act" onClick={() => onFlip(false)}>
              <RotateCcw size={13} /> Balik
            </button>
            <button
              type="button"
              className="ps-act ps-act-yes"
              onClick={() => {
                onFlip(false);
                onAccept(s);
              }}
            >
              <ArrowUp size={14} /> Pakai
            </button>
          </div>
        </div>
        )}
      </motion.div>
    </motion.div>
  );
});
