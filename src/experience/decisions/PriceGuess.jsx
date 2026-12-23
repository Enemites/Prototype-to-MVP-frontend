import { useEffect, useState } from 'react';
import { useCommitFill } from './HoldToCommit';

/**
 * "Apa yang akan paling memburuk?" — one tap that is both the prediction and
 * the decision. Saying what you expect before you see it is what makes the
 * consequence worth reading: a hit confirms the model in your head, a miss
 * points at the exact part that is wrong.
 */
export function PriceGuess({ options, onGuess, onSkip, first }) {
  const [held, setHeld] = useState(null);
  return (
    <div className="xp-guess" role="group" aria-label="Apa yang akan paling memburuk?">
      <p className="xp-guess-q">
        <b>Apa yang akan paling memburuk?</b>
        {first && <span> Tebakanmu sekaligus memutuskan.</span>}
      </p>
      <div className="xp-guess-row" data-n={options.length} style={{ '--n': options.length }}>
        {options.map((o) => (
          <GuessChip key={o.id} label={o.label} short={o.short} off={held != null && held !== o.id} onHeld={(on) => setHeld((h) => (on ? o.id : h === o.id ? null : h))} onCommit={() => onGuess(o.id)} />
        ))}
      </div>
      <button type="button" className="xp-guess-skip" onClick={onSkip}>
        Putuskan tanpa menebak
      </button>
    </div>
  );
}

function GuessChip({ label, short = label, off, onHeld, onCommit }) {
  const { progress, mode, press, release, click, cancel } = useCommitFill({ ready: !off, onCommit, auto: 650 });
  const live = mode === 'auto' || mode === 'hold';
  useEffect(() => {
    if (mode !== 'done') onHeld(live);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);
  return (
    <button
      type="button"
      className="xp-guess-chip"
      data-guess={label}
      aria-label={label}
      disabled={off}
      onPointerDown={(e) => {
        if (e.button > 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        press();
      }}
      onPointerUp={release}
      onPointerCancel={cancel}
      onClick={click}
      onKeyDown={(e) => e.key === 'Escape' && cancel()}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="xp-guess-fill" style={{ width: `${progress * 100}%` }} aria-hidden />
      <span style={{ color: progress > 0.5 ? 'var(--xp-bg)' : undefined }}>{mode === 'auto' ? 'Batal?' : short}</span>
      <span className="sr-only" role="status">
        {live ? `Menebak ${label} dan memutuskan. Ketuk lagi untuk batal.` : ''}
      </span>
    </button>
  );
}
