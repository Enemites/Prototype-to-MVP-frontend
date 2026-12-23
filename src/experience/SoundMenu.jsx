import { useEffect, useRef, useState } from 'react';
import { Settings2 } from 'lucide-react';
import { sfx } from './sound';
import { voice } from './voice/engine';
import { reader } from './voice/reader';
import { useVoiceState, useReaderState } from './voice/useVoice';

const LEVELS = [
  ['all', 'Semua'],
  ['key', 'Penting saja'],
  ['off', 'Mati'],
];

/**
 * Every setting that used to be an unlabelled icon, in one place, in words:
 * sound effects, narrator, read-aloud, and (at a table) the time limit.
 */
export function SoundMenu({ timer, className = 'xp-btn xp-btn-ghost xp-icon-btn', size = 'h-5 w-5' }) {
  const [open, setOpen] = useState(false);
  const [fx, setFx] = useState(sfx.enabled);
  const { level } = useVoiceState();
  const read = useReaderState();
  const wrap = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => !wrap.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', out, true);
    window.addEventListener('keydown', esc);
    return () => {
      window.removeEventListener('pointerdown', out, true);
      window.removeEventListener('keydown', esc);
    };
  }, [open]);
  const noVoice = read.ready && !read.available;
  return (
    <span ref={wrap} className="xp-menu-wrap" data-vx-control>
      <button type="button" className={className} aria-label="Setelan suara dan waktu" title="Setelan" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <Settings2 className={size} />
      </button>
      {open && (
        <div className="xp-menu" role="dialog" aria-label="Setelan">
          <Toggle label="Efek suara" on={fx} onChange={() => (sfx.setEnabled(!fx), setFx(!fx))} />
          <div className="xp-menu-row" role="radiogroup" aria-label="Narator">
            <span>Narator</span>
            <span className="xp-menu-seg">
              {LEVELS.map(([id, label]) => (
                <button key={id} type="button" role="radio" aria-checked={level === id} data-on={level === id || undefined} onClick={() => voice.setLevel(id)}>
                  {label}
                </button>
              ))}
            </span>
          </div>
          <Toggle label="Bacakan teks di layar" note={noVoice ? 'Perangkat ini belum punya suara Bahasa Indonesia.' : null} on={read.on && !noVoice} disabled={noVoice} onChange={() => reader.toggle()} />
          {timer && <Toggle label="Batas waktu" note={timer.on ? 'Hanya di keputusan yang mendesak.' : 'Kamu bisa berpikir selama yang kamu mau.'} on={timer.on} onChange={() => timer.set(!timer.on)} />}
        </div>
      )}
    </span>
  );
}

function Toggle({ label, note, on, disabled, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} className="xp-menu-row" onClick={onChange}>
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <i className="xp-switch" data-on={on || undefined} aria-hidden />
    </button>
  );
}
