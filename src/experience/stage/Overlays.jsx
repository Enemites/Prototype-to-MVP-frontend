import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { sfx } from '../sound';
import { voice } from '../voice/engine';
import { PLATFORM_LINES } from '../voice/plan';
import { Person as Figure } from '../people/Person';

/* ── the clock of an urgent decision: in the top bar, over nothing ─────── */

export function Timer({ countdown, active }) {
  const [now, setNow] = useState(Date.now());
  const warned = useRef(new Set());
  useEffect(() => {
    if (!countdown || !active) return undefined;
    warned.current = new Set();
    setNow(Date.now());
    voice.prime([PLATFORM_LINES.tenSeconds.text]);
    const iv = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(iv);
  }, [countdown, active]);
  const exp = countdown?.expiresAt ?? countdown?.expires_at;
  const expMs = typeof exp === 'number' ? exp : Date.parse(exp);
  const left = countdown ? Math.max(0, expMs - now) : NaN;
  const secs = Math.ceil(left / 1000);
  const frac = Math.max(0, Math.min(1, left / ((countdown?.total ?? 60) * 1000)));
  useEffect(() => {
    if (!active || secs !== 10 || warned.current.has(10)) return;
    warned.current.add(10);
    sfx.alarm();
    const { text, by, pri } = PLATFORM_LINES.tenSeconds;
    voice.say(text, { by, pri, delay: 180 });
  }, [secs, active]);
  if (!active || !countdown || !Number.isFinite(left)) return null;
  const hot = secs <= 10;
  return (
    <div className="xp-timer" data-hot={hot || undefined} role="timer" aria-label={`Sisa waktu ${secs} detik`}>
      <span className="xp-timer-n">
        {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
      </span>
      <span className="xp-timer-bar" aria-hidden>
        <i style={{ transform: `scaleX(${frac})` }} />
      </span>
    </div>
  );
}

/* ── events a live world or a live module reports ──────────────────────── */

const TIER_ID = {
  CRITICAL: 'Genting',
  COMEBACK: 'Bangkit lagi',
  'FIRST BLOOD': 'Langkah pertama',
  RAMPAGE: 'Beruntun',
  SAVAGE: 'Jauh di atas rata-rata',
  FLAWLESS: 'Tanpa celah',
  GODLIKE: 'Luar biasa',
};

/** Small, readable, out of the way: one notice at a time under the top bar. */
export function ExperienceLayer({ events = [], paused, advisor, onDone, onRendered }) {
  const event = paused ? null : (events[0] ?? null);
  const id = event?.id ?? event?.event_id;
  const seen = useRef(new Set());
  useEffect(() => {
    if (!event) return undefined;
    if (!seen.current.has(id)) {
      seen.current.add(id);
      onRendered?.(event);
      sfx[event.kind === 'stamp' && event.tone === 'bad' ? 'down' : 'up']();
    }
    const words = String(event.message ?? '').split(/\s+/).length;
    const t = setTimeout(() => onDone?.(id), Math.max(3200, 1400 + words * 330));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const mentor = event?.kind === 'support';
  const title = event?.kind === 'stamp' ? (TIER_ID[event.tier] ?? event.tier) : mentor ? event.who : event?.kind === 'comparison' ? 'Pemain lain' : (event?.type ?? 'Kabar');
  return (
    <div className="xp-notices" data-slot="experience-layer" aria-live="polite">
      <AnimatePresence mode="wait">
        {event && (
          <motion.div key={id} className="xp-notice" data-tone={event.tone} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
            {mentor && <Figure who={advisor?.name === event.who ? advisor : { name: event.who ?? 'Mentor' }} mood={0.2} size={36} round />}
            <p>
              <b>{title}</b>
              {event.message && <span>{event.message}</span>}
            </p>
            <button type="button" onClick={() => onDone?.(id)} aria-label="Tutup kabar">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── a sheet: from the bottom on a phone, from the side on a wide screen ─ */

export function Sheet({ open, onClose, title, wide, children }) {
  const box = useRef(null);
  const back = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    back.current = document.activeElement;
    box.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key !== 'Tab') return;
      const f = [...box.current.querySelectorAll('button,a[href],input,[tabindex="0"]')].filter((x) => !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) {
        e.preventDefault();
        f.at(-1).focus();
      } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
        e.preventDefault();
        f[0].focus();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      back.current?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="xp-sheet" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="xp-sheet-back" onClick={onClose} />
          <div ref={box} className="xp-sheet-box xp-scroll" data-wide={wide || undefined} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
            <div className="xp-sheet-head">
              <h2>{title}</h2>
              <button type="button" className="xp-btn xp-btn-ghost xp-icon-btn" onClick={onClose} aria-label="Tutup">
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
