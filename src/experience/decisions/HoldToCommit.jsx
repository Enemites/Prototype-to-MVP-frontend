import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { sfx, haptic } from '../sound';

/**
 * Commit = a short hold. One gesture, near-zero thinking, but it carries
 * weight: you feel the decision land. Accidental taps never commit.
 * Hold Enter/Space anywhere (outside text fields) does the same.
 */
export function HoldToCommit({ ready, label = 'Tahan untuk memutuskan', hint, onCommit, duration = 650, global = true }) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const raf = useRef(0);
  const start = useRef(0);
  const holding = useRef(false);

  const stop = useCallback(() => {
    holding.current = false;
    cancelAnimationFrame(raf.current);
    setProgress((p) => (p >= 1 ? p : 0));
  }, []);

  const begin = useCallback(() => {
    if (!ready || done || holding.current) return;
    holding.current = true;
    start.current = performance.now();
    sfx.charge();
    const step = (now) => {
      if (!holding.current) return;
      const p = Math.min(1, (now - start.current) / duration);
      setProgress(p);
      if (p >= 1) {
        holding.current = false;
        setDone(true);
        sfx.commit();
        haptic([12, 40, 20]);
        onCommit?.();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, [ready, done, duration, onCommit]);

  useEffect(() => {
    if (!global) return;
    const typing = (e) => /^(TEXTAREA|INPUT|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
    const down = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !typing(e)) {
        if (e.target?.tagName === 'BUTTON' && e.target.dataset.commit !== 'true') return;
        e.preventDefault();
        begin();
      }
    };
    const up = (e) => {
      if (e.key === 'Enter' || e.key === ' ') stop();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [global, begin, stop]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return (
    <div className="flex flex-col items-center gap-2 w-full">
      <motion.button
        type="button"
        data-commit="true"
        aria-disabled={!ready}
        aria-label={ready ? `${label}. Tahan selama setengah detik.` : hint}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          begin();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        className="relative overflow-hidden rounded-full select-none w-full max-w-[420px] h-[52px] border touch-none"
        style={{
          borderColor: ready ? 'var(--xp-ink)' : 'var(--xp-line-2)',
          background: ready ? 'rgba(237,232,221,0.06)' : 'transparent',
          cursor: ready ? 'pointer' : 'not-allowed',
        }}
        animate={ready && !done ? { boxShadow: ['0 0 0 0 rgba(237,232,221,0)', '0 0 0 6px rgba(237,232,221,0.06)', '0 0 0 0 rgba(237,232,221,0)'] } : { boxShadow: '0 0 0 0 rgba(0,0,0,0)' }}
        transition={{ duration: 2.2, repeat: Infinity }}
        whileTap={ready ? { scale: 0.985 } : {}}
      >
        <span className="absolute inset-y-0 left-0" style={{ width: `${progress * 100}%`, background: 'var(--xp-ink)' }} />
        <span className="relative z-[1] flex h-full items-center justify-center gap-3 px-5">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <circle cx="10" cy="10" r="8" fill="none" stroke={progress > 0.5 ? 'var(--xp-bg)' : 'var(--xp-line-3)'} strokeWidth="1.5" />
            <circle
              cx="10"
              cy="10"
              r="8"
              fill="none"
              stroke={progress > 0.5 ? 'var(--xp-bg)' : 'var(--xp-ink)'}
              strokeWidth="2"
              strokeDasharray={`${progress * 50.3} 50.3`}
              transform="rotate(-90 10 10)"
              strokeLinecap="round"
            />
          </svg>
          <span
            className="text-[14px] font-semibold tracking-[0.01em]"
            style={{ color: progress > 0.5 ? 'var(--xp-bg)' : ready ? 'var(--xp-ink)' : 'var(--xp-ink-3)', fontVariationSettings: "'wdth' 92" }}
          >
            {done ? 'Diputuskan' : progress > 0 ? 'Tahan…' : ready ? label : hint ?? label}
          </span>
        </span>
      </motion.button>
      {ready && !done && (
        <span className="hidden sm:block xp-mono text-[10px] tracking-[0.08em]" style={{ color: 'var(--xp-ink-4)' }}>
          tahan <span className="xp-kbd">⏎</span> atau klik-tahan
        </span>
      )}
    </div>
  );
}
