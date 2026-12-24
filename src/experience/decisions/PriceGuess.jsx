import { useState } from 'react';
import { inkFrom, useCommit } from './HoldToCommit';

/**
 * "Apa yang akan paling memburuk?" — one tap that is both the prediction and
 * the decision. Saying what you expect makes the consequence a reveal: the
 * page that follows answers the bet.
 */
export function PriceGuess({ options, onGuess, onSkip, first }) {
  const [held, setHeld] = useState(null);
  const { fire } = useCommit({ ready: true, onCommit: () => onGuess(held) });
  return (
    <div className="xp-guess" role="group" aria-label="Apa yang akan paling memburuk?">
      <p className="xp-guess-q">
        <b>Apa yang akan paling memburuk?</b>
        {first && <span> Tebakanmu sekaligus memutuskan.</span>}
      </p>
      <div className="xp-guess-row" data-n={options.length} style={{ '--n': options.length }}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            className="xp-guess-chip"
            data-guess={o.label}
            data-done={held === o.id || undefined}
            aria-label={o.label}
            disabled={held != null && held !== o.id}
            onPointerDown={inkFrom}
            onClick={() => {
              setHeld(o.id);
              fire();
            }}
          >
            <span className="xp-commit-ink" aria-hidden />
            <span>{o.short ?? o.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="xp-guess-skip" disabled={held != null} onClick={onSkip}>
        Putuskan tanpa menebak
      </button>
    </div>
  );
}
