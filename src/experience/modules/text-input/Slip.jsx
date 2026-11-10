// PLATFORM · Text Input — the paper slip you write on.
//
// A cream dispatch form (memo, wire, shift note — content names it) with
// ruled lines, a header that says who it goes to, and a rubber stamp that
// shows the *function* of what you write. The platform reads the draft live:
// cues for each interpretation target are underlined in the target's ink
// while you type (a mirror layer behind the transparent textarea).
//
// Exported for the family: the Prompt Suggestion module hosts its popup on
// this same slip.

import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TYPES, TYPE_LABEL } from './read';
import { LAMP_INK } from './Scene';
import { sfx } from '../../sound';

/** Stamp ink per response type (platform-owned). */
export const STAMP_INK = {
  answer: '#b8432a',
  question: '#2f5fa8',
  explanation: '#0f7a4d',
  hypothesis: '#9a6200',
  reflection: '#6d4aa8',
  clarification: '#1f6f78',
};

export function Stamp({ type, size = 'md', faded, slam, title }) {
  const ink = STAMP_INK[type] ?? '#1a1915';
  return (
    <motion.span
      key={`${type}-${slam ? 's' : 'n'}`}
      className={`ti-stamp ti-stamp-${size}`}
      style={{ color: ink, borderColor: ink, opacity: faded ? 0.55 : 1 }}
      initial={slam ? { scale: 2.4, opacity: 0, rotate: -18 } : { scale: 1.25, opacity: 0.3, rotate: -9 }}
      animate={{ scale: 1, opacity: faded ? 0.55 : 1, rotate: -6 }}
      transition={slam ? { type: 'spring', stiffness: 520, damping: 18 } : { type: 'spring', stiffness: 420, damping: 20 }}
      title={title}
    >
      {TYPE_LABEL[type] ?? type}
    </motion.span>
  );
}

/** The stamp on the slip + its tray of the six functions. */
function StampPicker({ type, auto, expected, onPick, disabled, sealed }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative flex-none">
      <button
        type="button"
        className="ti-stamp-btn"
        disabled={disabled}
        onClick={() => {
          sfx.tick();
          setOpen((o) => !o);
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Fungsi tulisan: ${TYPE_LABEL[type]}${auto ? ' (terbaca otomatis)' : ' (dipilih)'}. Ganti cap.`}
      >
        <Stamp type={type} slam={sealed} />
        {!sealed && (
          <span className="ti-stamp-note xp-mono" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {auto ? 'terbaca otomatis' : 'dipilih'}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Pilih cap fungsi"
            className="ti-tray"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            <div className="xp-kicker px-1 pb-1.5">Cap fungsi tulisanmu</div>
            <div className="grid grid-cols-2 gap-1.5">
              {TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="ti-tray-item"
                  data-on={t === type || undefined}
                  onClick={() => {
                    sfx.stamp();
                    onPick(t);
                    setOpen(false);
                  }}
                >
                  <span className="ti-handle" aria-hidden />
                  <span className="ti-tray-face" style={{ color: STAMP_INK[t], borderColor: STAMP_INK[t] }}>
                    {TYPE_LABEL[t]}
                  </span>
                  {t === expected && <span className="ti-tray-exp xp-mono">diminta</span>}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ti-tray-auto xp-mono"
              data-on={auto || undefined}
              onClick={() => {
                sfx.tick();
                onPick(null);
                setOpen(false);
              }}
            >
              ◎ Baca otomatis dari tulisanku
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Mirror({ text, marks, flash }) {
  const out = [];
  let at = 0;
  marks.forEach((m, k) => {
    if (m.a > at) out.push(text.slice(at, m.a));
    out.push(
      <mark key={k} className={`ti-mark ${flash === m.i ? 'ti-mark-flash' : ''}`} style={{ '--c': LAMP_INK[m.i % LAMP_INK.length] }}>
        {text.slice(m.a, m.b)}
      </mark>
    );
    at = m.b;
  });
  out.push(text.slice(at));
  out.push('​\n');
  return out;
}

/**
 * Controlled slip.
 * props: kind, number, to, from, ask (what is asked, mono), type, auto,
 * expected, onPickType, value, onChange(next), placeholder, maxChars, marks,
 * flash, sealed, readOnly, footer, compact, ariaLabel, minRows
 */
export const Slip = forwardRef(function Slip(
  { kind = 'Kawat', number = '0001', to, from, ask, type, auto = true, expected, onPickType, value, onChange, onKeyDown, placeholder, maxChars = 600, marks = [], flash, sealed, readOnly, footer, compact, ariaLabel, minRows = 3, children },
  ref
) {
  const ta = useRef(null);
  const mirror = useRef(null);
  const setRef = (el) => {
    ta.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value, compact]);
  return (
    <div className={`ti-slip xp-paper relative ${compact ? 'ti-compact' : ''}`} data-sealed={sealed || undefined}>
      <div className="ti-perf" aria-hidden />
      <header className="relative z-[1] flex items-start justify-between gap-3 px-4 sm:px-5 pt-3">
        <div className="min-w-0 leading-tight">
          <div className="xp-mono text-[10px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {kind} · No. {number}
          </div>
          <div className="mt-1 text-[12.5px] flex flex-wrap gap-x-3 gap-y-0.5">
            {to && (
              <span>
                <span className="ti-cap">Kepada</span> <b>{to}</b>
              </span>
            )}
            {from && (
              <span>
                <span className="ti-cap">Dari</span> <b>{from}</b>
              </span>
            )}
          </div>
          {ask && (
            <div className="mt-1 xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {ask}
            </div>
          )}
        </div>
        {type && <StampPicker type={type} auto={auto} expected={expected} onPick={onPickType ?? (() => {})} disabled={readOnly || sealed} sealed={sealed} />}
      </header>
      <div className="ti-body relative z-[1] mx-4 sm:mx-5 mt-2" style={{ '--rows': minRows }}>
        <div ref={mirror} className="ti-mirror" aria-hidden>
          <Mirror text={value} marks={marks} flash={flash} />
        </div>
        <textarea
          ref={setRef}
          className="ti-ta"
          rows={minRows}
          value={value}
          maxLength={Math.round(maxChars * 1.25)}
          placeholder={placeholder}
          readOnly={readOnly || sealed}
          onChange={(e) => onChange?.(e.target.value)}
          onKeyDown={onKeyDown}
          onScroll={(e) => mirror.current && (mirror.current.scrollTop = e.currentTarget.scrollTop)}
          aria-label={ariaLabel}
          spellCheck={false}
        />
      </div>
      {children}
      {footer && <footer className="relative z-[1] px-4 sm:px-5 pb-3 pt-2">{footer}</footer>}
    </div>
  );
});
