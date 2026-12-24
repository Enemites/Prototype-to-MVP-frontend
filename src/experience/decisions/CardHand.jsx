import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { payloadOf } from '../model';
import { sfx } from '../sound';
import { Whisper } from '../stage/Narrative';

const oid = (o) => o.action_id ?? o.id;

/**
 * Selection as paper cards that all fit in view: a list on a phone, a grid on
 * a wide screen, so choices are compared and never scrolled sideways past.
 * A card says what it buys. What it costs is asked, not told (PriceGuess).
 * Single / multi / ranked modes come from the canonical payload.
 */
export function CardHand({ module, vitals = [], onChange, onPreview, initialOutput }) {
  const p = payloadOf(module);
  const options = p.options ?? [];
  const mode = p.selection_mode ?? p.variant ?? 'single';
  const single = mode === 'single';
  const [ids, setIds] = useState(initialOutput?.selected_option_ids ?? []);
  const [changes, setChanges] = useState(0);

  function choose(id) {
    const opt = options.find((o) => oid(o) === id);
    if (!opt || opt.disabled || opt.disabled_state) return;
    const next = single ? (ids[0] === id ? ids : [id]) : ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    if (next === ids) return;
    const ch = ids.length ? changes + 1 : changes;
    setIds(next);
    setChanges(ch);
    (next.includes(id) ? sfx.lift : sfx.drop)();
    const out = next.length ? { selected_option_ids: next, selection_mode: mode, changed_before_confirm: ch > 0, confirmed: true } : null;
    onChange?.(out);
    onPreview?.(out);
  }

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT)$/.test(e.target?.tagName)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) choose(oid(options[n - 1]));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  const move = (e, i) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const list = e.currentTarget.parentElement.querySelectorAll('[data-card]');
    const to = (i + d + options.length) % options.length;
    list[to]?.focus();
    if (single) choose(oid(options[to]));
  };

  return (
    <div className="w-full">
      {(p.prompt || !single) && (
        <p className="xp-kicker mb-2">
          {p.prompt} {!single && (mode === 'ranked' ? 'Pilih sesuai urutan pentingnya.' : 'Boleh lebih dari satu.')}
        </p>
      )}
      <div className="xp-cards" data-n={options.length} role={single ? 'radiogroup' : 'group'} aria-label={p.prompt ?? 'Pilihan'}>
        {options.map((o, i) => {
          const id = oid(o);
          const on = ids.includes(id);
          const disabled = !!(o.disabled || o.disabled_state);
          return (
            <motion.button
              key={id}
              type="button"
              data-card={id}
              role={single ? 'radio' : 'checkbox'}
              aria-checked={on}
              aria-disabled={disabled}
              tabIndex={!single || on || (!ids.length && i === 0) ? 0 : -1}
              onClick={() => choose(id)}
              onKeyDown={(e) => move(e, i)}
              className="xp-paper xp-choice"
              data-on={on || undefined}
              data-dim={(single && ids.length > 0 && !on) || undefined}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: disabled ? 0.55 : 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.04 }}
            >
              <span className="xp-choice-top">
                <span className="xp-choice-label">{o.label}</span>
                <span className="xp-choice-tick" aria-hidden>
                  {on && (mode === 'ranked' ? ids.indexOf(id) + 1 : <Check className="h-3.5 w-3.5" strokeWidth={3} />)}
                </span>
              </span>
              {o.description && <span className="xp-choice-does">{o.description}</span>}
              <span className="xp-choice-foot">
                <Buys option={o} vitals={vitals} />
                {o.meta && <span className="xp-choice-meta">{o.meta}</span>}
                {o.tags?.map((t) => (
                  <span key={t} className="xp-choice-meta">
                    {t}
                  </span>
                ))}
              </span>
              {o.disabled_state && <span className="xp-choice-meta">{String(o.disabled_state.reason ?? o.disabled_state)}</span>}
              {on && o.hint && <Whisper text={o.hint} onPaper />}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/** What the card buys: direction and strength in shape and words, colour last. */
function Buys({ option, vitals }) {
  const list =
    option.buys ??
    // a live server may send its own forecast ranges instead
    Object.entries(option.forecast ?? {})
      .map(([vital, r]) => {
        const v = vitals.find((x) => x.id === vital);
        const mid = (r[0] + r[1]) / 2;
        return v && { vital, down: mid < 0, bad: v.invert ? mid > 0 : mid < 0, level: Math.abs(mid) / (v.max - v.min || 1) > 0.12 ? 2 : 1 };
      })
      .filter(Boolean)
      .slice(0, 3);
  if (!option.buys && !list.length) return null;
  if (!list.length) return <span className="xp-buy xp-buy-none">Tidak menambah apa pun sekarang</span>;
  return list.map((b) => {
    const v = vitals.find((x) => x.id === b.vital);
    if (!v) return null;
    const down = b.down ?? v.invert;
    return (
      <span key={b.vital} className="xp-buy" data-bad={b.bad || undefined}>
        <span aria-hidden>{(down ? '▼' : '▲').repeat(b.level)}</span> {v.label}
        <span className="sr-only">
          {down ? 'turun' : 'naik'} {b.level > 1 ? 'banyak' : 'sedikit'}
        </span>
      </span>
    );
  });
}
