import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { sfx, haptic } from '../sound';

const HIT = 110; // the blow lands, then the world moves: long enough to feel, too short to wait

/**
 * One tap decides. Choosing and deciding are already two different touches, so
 * nothing asks "are you sure?" and nothing fills up while the player waits.
 */
export function useCommit({ ready, onCommit }) {
  const [done, setDone] = useState(false);
  const fired = useRef(false);
  const timer = useRef(0);
  const cb = useRef(onCommit);
  cb.current = onCommit;
  const fire = useCallback(() => {
    if (!ready || fired.current) return;
    fired.current = true;
    setDone(true);
    sfx.commit();
    haptic([14, 30, 22]);
    timer.current = setTimeout(() => cb.current?.(), HIT);
  }, [ready]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // a surface that is asked again (replay, one more round) gets its button back
  useEffect(() => {
    if (!ready) {
      fired.current = false;
      setDone(false);
    }
  }, [ready]);
  return { done, fire };
}

/** Where the finger is, in the button: the ink spreads from there. */
export const inkFrom = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--ix', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--iy', `${e.clientY - r.top}px`);
};

export function HoldToCommit({ ready, label = 'Putuskan', hint, onCommit, global = true, quiet }) {
  const { done, fire } = useCommit({ ready, onCommit });
  const reduce = useReducedMotion();
  // older content says "Tahan untuk …": a tap does it, so the button names the act only
  const act = String(label).replace(/^Tahan (untuk |lalu )?/i, '').replace(/^./, (c) => c.toUpperCase());

  useEffect(() => {
    if (!global) return undefined;
    const typing = (e) => /^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
    const down = (e) => {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || typing(e)) return;
      if (e.target?.closest?.('button,a,[role="radio"],[role="option"],[role="button"],[role="slider"],summary')) return;
      e.preventDefault();
      fire();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [global, fire]);

  return (
    <motion.button
      type="button"
      data-commit="true"
      data-done={done || undefined}
      data-quiet={quiet || undefined}
      aria-disabled={!ready}
      aria-label={ready ? act : hint}
      onPointerDown={inkFrom}
      onClick={fire}
      onContextMenu={(e) => e.preventDefault()}
      className="xp-commit touch-none"
      whileTap={ready && !reduce ? { scale: 0.965 } : undefined}
      transition={{ type: 'spring', stiffness: 700, damping: 22 }}
    >
      <span className="xp-commit-ink" aria-hidden />
      <span className="xp-commit-text">{ready ? act : (hint ?? act)}</span>
    </motion.button>
  );
}
