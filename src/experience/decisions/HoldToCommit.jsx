import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { sfx, haptic } from '../sound';

const TAP = 260; // released sooner than this is a tap, not a hold

/**
 * One gesture for "this is my decision", for every hand and every device:
 *   tap / click / Enter → the button fills by itself (0.9 s); tap again to stop
 *   press and hold      → fills faster; letting go early stops it
 * The fill is the last moment to change your mind, so nothing asks "are you
 * sure?". A synthetic click (assistive tech, automation) is a tap.
 */
export function useCommitFill({ ready, onCommit, duration = 650, auto = 900 }) {
  const [progress, setProgress] = useState(0);
  const [mode, setMode] = useState('idle'); // idle · hold · auto · done
  const st = useRef({ mode: 'idle', raf: 0, at: 0, len: duration, from: 0, down: 0, swallow: 0 });
  const cb = useRef(onCommit);
  cb.current = onCommit;
  const go = useCallback((m) => {
    st.current.mode = m;
    setMode(m);
  }, []);
  const cancel = useCallback(() => {
    const s = st.current;
    if (s.mode === 'done') return;
    cancelAnimationFrame(s.raf);
    go('idle');
    setProgress(0);
  }, [go]);
  const run = useCallback(
    (m, len, from = 0) => {
      const s = st.current;
      cancelAnimationFrame(s.raf);
      Object.assign(s, { at: performance.now(), len, from });
      go(m);
      const step = (now) => {
        const p = Math.min(1, s.from + (now - s.at) / s.len);
        setProgress(p);
        if (p < 1) {
          s.raf = requestAnimationFrame(step);
          return;
        }
        go('done');
        sfx.commit();
        haptic([12, 40, 20]);
        cb.current?.();
      };
      s.raf = requestAnimationFrame(step);
    },
    [go]
  );
  const press = useCallback(() => {
    const s = st.current;
    if (!ready || s.mode === 'done') return;
    if (s.mode === 'auto') {
      cancel();
      s.swallow = performance.now();
      return;
    }
    s.down = performance.now();
    sfx.charge();
    run('hold', duration);
  }, [ready, cancel, run, duration]);
  const release = useCallback(() => {
    const s = st.current;
    if (s.mode !== 'hold') return;
    s.swallow = performance.now();
    if (performance.now() - s.down < TAP) run('auto', auto, (performance.now() - s.at) / s.len);
    else cancel();
  }, [run, cancel, auto]);
  /** a click with no press before it: keyboard on a focused button, screen reader, script */
  const click = useCallback(() => {
    const s = st.current;
    if (!ready || s.mode === 'done' || performance.now() - s.swallow < 400) return;
    if (s.mode === 'auto') cancel();
    else if (s.mode === 'idle') {
      sfx.charge();
      run('auto', auto);
    }
  }, [ready, cancel, run, auto]);
  useEffect(() => () => cancelAnimationFrame(st.current.raf), []);
  useEffect(() => {
    if (!ready) cancel();
  }, [ready, cancel]);
  return { progress, mode, press, release, click, cancel };
}

export function HoldToCommit({ ready, label = 'Putuskan', hint, onCommit, duration = 650, global = true, autoStart }) {
  const { progress, mode, press, release, click, cancel } = useCommitFill({ ready, onCommit, duration });
  const reduce = useReducedMotion();
  // older content says "Tahan untuk …": a tap does it now, so the button names the act only
  const act = String(label).replace(/^Tahan (untuk |lalu )?/i, '').replace(/^./, (c) => c.toUpperCase());

  // the tap that led here already said "decide": the fill starts, one more tap stops it
  useEffect(() => {
    if (autoStart) click();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!global) return undefined;
    const typing = (e) => /^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
    const down = (e) => {
      if (e.key === 'Escape') return cancel();
      if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat || typing(e)) return undefined;
      const t = e.target;
      if (t?.dataset?.commit !== 'true' && t?.closest?.('button,a,[role="radio"],[role="option"],[role="button"],[role="slider"],summary')) return undefined;
      e.preventDefault();
      return press();
    };
    const up = (e) => (e.key === 'Enter' || e.key === ' ') && release();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [global, press, release, cancel]);

  const inked = progress > 0.5;
  const text = mode === 'done' ? 'Diputuskan' : mode === 'auto' ? 'Ketuk untuk batal' : ready ? act : (hint ?? act);
  return (
    <motion.button
      type="button"
      data-commit="true"
      aria-disabled={!ready}
      aria-label={ready ? act : hint}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        press();
      }}
      onPointerUp={release}
      onPointerCancel={cancel}
      onClick={click}
      onContextMenu={(e) => e.preventDefault()}
      className="relative overflow-hidden rounded-full select-none w-full max-w-[420px] mx-auto block min-h-[52px] border touch-none"
      style={{ borderColor: ready ? 'var(--xp-ink)' : 'var(--xp-line-2)', background: ready ? 'rgba(237,232,221,0.1)' : 'transparent', cursor: ready ? 'pointer' : 'default' }}
      whileTap={ready && !reduce ? { scale: 0.985 } : undefined}
    >
      <span className="absolute inset-y-0 left-0" style={{ width: `${progress * 100}%`, background: 'var(--xp-ink)' }} />
      <span className="relative z-[1] block px-5 py-3 text-[15px] font-semibold leading-tight" style={{ color: inked ? 'var(--xp-bg)' : ready ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }}>
        {text}
      </span>
      <span className="sr-only" role="status">
        {mode === 'auto' ? 'Memutuskan. Ketuk lagi untuk batal.' : ''}
      </span>
    </motion.button>
  );
}
