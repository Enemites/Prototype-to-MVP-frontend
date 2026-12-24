import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { payloadOf } from '../model';
import { sfx } from '../sound';

/**
 * Pertanggungjawaban: your own decisions on the table, each with what came of
 * it. Which one cost the most? The room holds the same record, so the answer
 * can be checked. A server may ask more than one part; each is its own set.
 */
export function Reckoning({ module, onChange }) {
  const p = payloadOf(module);
  const parts = p.parts ?? [];
  const [answers, setAnswers] = useState({});

  const answer = (part, id) => {
    const next = { ...answers, [part.id]: id };
    setAnswers(next);
    sfx.lift();
    const left = parts.length - Object.keys(next).length;
    onChange?.({ answers: next, ...(left ? { partial: true, left } : {}) });
  };

  return (
    <div className="xp-reckon">
      {parts.map((part) => (
        <div key={part.id} data-part={part.id}>
          {parts.length > 1 && <p className="xp-kicker mb-2">{part.lead}</p>}
          <div className="xp-cards xp-reckon-opts" data-n={part.options.length} role="radiogroup" aria-label={part.lead}>
            {part.options.map((o, i) => {
              const on = answers[part.id] === o.id;
              return (
                <motion.button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className="xp-paper xp-choice"
                  data-on={on || undefined}
                  data-dim={(answers[part.id] && !on) || undefined}
                  onClick={() => answer(part, o.id)}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: i * 0.04 }}
                >
                  <span className="xp-choice-top">
                    <span className="xp-choice-label">{o.label}</span>
                    <span className="xp-choice-tick" aria-hidden>
                      {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                  </span>
                  {o.note && <span className="xp-choice-does">{o.note}</span>}
                  {o.meta && <span className="xp-choice-meta text-[13px]">{o.meta}</span>}
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
