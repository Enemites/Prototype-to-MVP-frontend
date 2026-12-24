// PLATFORM · what the player sees of the voice layer.
//   <VoiceCaption/>  a small "who is speaking" chip while a line is heard
//                    (mounted once in App). It docks in the page's `data-voice-slot`.
//   <VoiceButton/>   the voice-over control for a HUD: cycles Semua → Penting →
//                    Mati on tap; long-press / right-click opens speed + history.
//   <ReadButton/>    the read-aloud toggle ("Bacakan layar"): the device voice
//                    reads what the screen needs read; separate from the voice-over.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Speech, Megaphone, Subtitles, Radio, RotateCcw, X, BookOpen, BookOpenText } from 'lucide-react';
import { voice } from './engine';
import { reader } from './reader';
import { useVoiceState, useReaderState } from './useVoice';
import './voice.css';

const LEVEL = {
  all: { label: 'Suara: semua', short: 'Semua', Icon: Speech },
  key: { label: 'Suara: penting saja', short: 'Penting', Icon: Megaphone },
  off: { label: 'Suara mati (teks saja)', short: 'Mati', Icon: Subtitles },
};

const TONE = {
  announcer: 'var(--xp-signal, #ff5b1f)',
  radio: 'var(--xp-caution, #ffc24b)',
  system: 'var(--xp-info, #8fb3ff)',
  whisper: 'var(--xp-info, #8fb3ff)',
  character: 'var(--xp-stable, #62ffb6)',
  mentor: 'var(--xp-stable, #62ffb6)',
  coach: 'var(--xp-stable, #62ffb6)',
};

function Badge({ by, name }) {
  const c = TONE[by] ?? 'var(--xp-ink-2, #cfc9bd)';
  if (by === 'radio') return <Radio className="vx-badge-ic" style={{ color: c }} aria-hidden />;
  if (by === 'announcer') return <Megaphone className="vx-badge-ic" style={{ color: c }} aria-hidden />;
  const initials = String(name || '')
    .replace(/^(Pak|Bu|Ibu|Bapak)\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();
  return (
    <span className="vx-badge" style={{ borderColor: c, color: c }} aria-hidden>
      {by === 'narrator' ? <Speech className="h-3 w-3" /> : initials || '·'}
    </span>
  );
}

/**
 * px the chip moves down to clear what a host marks `data-vx-avoid` (a timer
 * pill at the top centre…) while both are on screen. Measured before paint,
 * then every 250 ms while a chip shows.
 */
function useClearance(on, wrap) {
  const [dy, setDy] = useState(0);
  const cur = useRef(0);
  useLayoutEffect(() => {
    if (!on) return undefined;
    const measure = () => {
      const w = wrap.current;
      const chip = w?.lastElementChild;
      if (!chip) return;
      const box = w.getBoundingClientRect();
      const c = chip.getBoundingClientRect();
      const top = box.top - cur.current; // the chip's own spot, unmoved
      const bottom = top + c.height;
      let need = 0;
      document.querySelectorAll('[data-vx-avoid]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.height && r.top < bottom && r.bottom > top && r.left < c.right && r.right > c.left) need = Math.max(need, Math.ceil(r.bottom + 6 - top));
      });
      if (Math.abs(need - cur.current) > 3 || (!need && cur.current)) setDy((cur.current = need));
    };
    measure();
    const iv = setInterval(measure, 250);
    return () => clearInterval(iv);
  }, [on, wrap]);
  return dy;
}

/**
 * Who is speaking: a small chip at the top while a line is heard. Every voiced
 * line is already on screen as text (voice sits on top of text), so the chip
 * names the speaker instead of repeating the words; `caption: 'full'` on a
 * say() adds the words for a line that is not shown anywhere else.
 */
export function VoiceCaption() {
  const { current } = useVoiceState();
  const [host, setHost] = useState(null);
  const wrap = useRef(null);
  // a page with a header offers `data-voice-slot`: the chip stands in for the page title
  // while the line plays, so it never lies over anything that can be read or tapped
  useLayoutEffect(() => setHost(document.querySelector('[data-voice-slot]') ?? document.body), [current?.id]);
  const show = Boolean(host && current && current.caption);
  const docked = Boolean(host && host !== document.body);
  const dy = useClearance(show && !docked, wrap);
  if (!host?.isConnected) return null;
  return createPortal(
    <div ref={wrap} className={docked ? 'vx-cap-dock' : 'vx-cap-wrap'} style={dy ? { transform: `translateY(${dy}px)` } : undefined} aria-live="polite">
      <AnimatePresence>
        {show && (
          <motion.div
            key={current.id}
            className={`vx-cap vx-cap-${current.by}`}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.16 } }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <Badge by={current.by} name={current.name} />
            <span className="vx-cap-name">{current.name}</span>
            {current.caption === 'full' && <span className="vx-cap-text">{current.text}</span>}
            <span className="sr-only">{current.text}</span>
            <span className="vx-bars" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {/* the player's own skip: the one way to stop a line mid-sentence
                (it fades at once); only the line this chip shows */}
            <button type="button" className="vx-skip" data-vx-control onClick={() => voice.cut(current.id)} aria-label="Lewati suara ini">
              <X className="h-3 w-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    host,
  );
}

/**
 * Voice control for a HUD. `className` lets it match the host's buttons
 * (xp-btn xp-icon-btn, mod-icon…); `size` is the icon size class.
 */
export function VoiceButton({ className = 'mod-icon', size = 'h-3.5 w-3.5', align = 'right' }) {
  const { level, rate, history } = useVoiceState();
  const [open, setOpen] = useState(false);
  const press = useRef(0);
  const wrap = useRef(null);
  const L = LEVEL[level] ?? LEVEL.all;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (!wrap.current?.contains(e.target)) setOpen(false);
    };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  // button and menu are voice controls: pressing them is not a touch on the world
  return (
    <span ref={wrap} className="vx-ctl" data-vx-control>
      <button
        type="button"
        className={`${className} vx-btn vx-btn-${level}`}
        aria-label={`${L.label}. Ketuk untuk ganti, tahan untuk pengaturan.`}
        title={`${L.label} · tahan: pengaturan`}
        onPointerDown={() => {
          clearTimeout(press.current);
          press.current = setTimeout(() => {
            press.current = -1;
            setOpen(true);
          }, 450);
        }}
        onPointerUp={() => clearTimeout(press.current)}
        onPointerLeave={() => clearTimeout(press.current)}
        onContextMenu={(e) => {
          e.preventDefault();
          setOpen(true);
        }}
        onClick={() => {
          if (press.current === -1) {
            press.current = 0;
            return;
          }
          voice.cycleLevel();
        }}
      >
        <L.Icon className={size} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className={`vx-menu vx-menu-${align}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
            role="dialog"
            aria-label="Pengaturan suara"
          >
            <div className="vx-menu-k">Suara narator &amp; tokoh</div>
            <div className="vx-seg" role="radiogroup" aria-label="Tingkat suara">
              {Object.entries(LEVEL).map(([k, v]) => (
                <button key={k} type="button" role="radio" aria-checked={level === k} className={level === k ? 'on' : ''} onClick={() => voice.setLevel(k)}>
                  {v.short}
                </button>
              ))}
            </div>
            <div className="vx-menu-k">Kecepatan</div>
            <div className="vx-seg" role="radiogroup" aria-label="Kecepatan bicara">
              {[1, 1.2].map((r) => (
                <button key={r} type="button" role="radio" aria-checked={rate === r} className={rate === r ? 'on' : ''} onClick={() => voice.setRate(r)}>
                  {r === 1 ? '1×' : '1,2×'}
                </button>
              ))}
            </div>
            <div className="vx-menu-k">Barusan terdengar</div>
            {history.length ? (
              <ul className="vx-hist">
                {history.slice(0, 5).map((h) => (
                  <li key={h.id}>
                    <button type="button" onClick={() => voice.replay(h)} aria-label={`Putar ulang: ${h.text}`}>
                      <RotateCcw className="h-3 w-3 flex-none" />
                      <span>
                        <b>{h.who}</b> {h.text}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="vx-empty">Belum ada.</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

/**
 * Read-aloud toggle ("Bacakan layar"): on, the device voice reads what each
 * screen needs read (situation, question, consequence), after the voice-over.
 * Disabled when the device has no Indonesian voice.
 */
export function ReadButton({ className = 'mod-icon', size = 'h-3.5 w-3.5' }) {
  const { on, available, ready, speaking } = useReaderState();
  const none = ready && !available;
  const label = none
    ? 'Bacakan layar tidak tersedia: perangkat ini tidak punya suara Bahasa Indonesia'
    : on
      ? 'Bacakan layar: nyala. Ketuk untuk mematikan.'
      : 'Bacakan layar: mati. Ketuk agar teks di layar dibacakan.';
  const Icon = on ? BookOpenText : BookOpen;
  return (
    <span className="vx-ctl" data-vx-control>
      <button type="button" className={`${className} vx-read${on ? ' on' : ''}${speaking ? ' reading' : ''}`} aria-pressed={on} aria-label={label} title={label} disabled={none} onClick={() => reader.toggle()}>
        <Icon className={size} />
      </button>
    </span>
  );
}
