import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { payloadOf } from '../model';
import { sfx } from '../sound';
import { Person as Figure } from '../people/Person';

/**
 * Pertanggungjawaban: three sentences about your own run, each with one blank
 * filled from memory. The room holds the same record, so every answer can be
 * checked without anyone judging how it is written.
 */
export function Reckoning({ module, people = [], onChange }) {
  const p = payloadOf(module);
  const parts = p.parts ?? [];
  const [answers, setAnswers] = useState({});
  const [open, setOpen] = useState(parts[0]?.id);
  const asker = people.find((x) => x.id === p.asker);

  const answer = (part, id) => {
    const next = { ...answers, [part.id]: id };
    setAnswers(next);
    sfx.tick();
    setOpen(parts.find((x) => !next[x.id])?.id ?? null);
    const left = parts.length - Object.keys(next).length;
    onChange?.({ answers: next, ...(left ? { partial: true, left } : {}) });
  };

  return (
    <div className="xp-reckon">
      {asker && (
        <span className="xp-reckon-face" aria-hidden>
          <Figure who={asker} mood={asker.mood} size={72} />
        </span>
      )}
      <ol className="xp-paper xp-reckon-paper">
        {parts.map((part, i) => {
          const said = part.options.find((o) => o.id === answers[part.id]);
          const on = open === part.id;
          const waiting = !said && !on;
          return (
            <li key={part.id} data-part={part.id} data-on={on || undefined} style={{ opacity: waiting ? 0.55 : 1 }}>
              <button type="button" className="xp-reckon-line" onClick={() => setOpen(part.id)} aria-expanded={on}>
                {part.lead} <span className="xp-blank">{said?.label ?? (on ? 'pilih di bawah' : '…')}</span>
              </button>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div className="overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
                    <div className="xp-reckon-opts" role="radiogroup" aria-label={part.lead}>
                      {part.options.map((o) => (
                        <button key={o.id} type="button" role="radio" aria-checked={answers[part.id] === o.id} data-on={answers[part.id] === o.id || undefined} onClick={() => answer(part, o.id)}>
                          {o.meta && <small>{o.meta}</small>}
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <span className="sr-only">{`Bagian ${i + 1} dari ${parts.length}`}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
