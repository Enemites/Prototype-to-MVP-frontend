import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { payloadOf } from '../model';
import { sfx } from '../sound';
import { Person as Figure } from '../people/Person';

/**
 * How the room takes an answer while it is written, in steps (so heads nod at
 * a threshold, not on every key): length, numbers, time and honest trade-offs.
 */
function roomMood(text) {
  const t = text.trim();
  if (!t) return 0;
  const words = t.split(/\s+/).length;
  let s = Math.min(0.45, (words / 45) * 0.45);
  if (/\d/.test(t)) s += 0.2;
  if (/hari|minggu|bulan|kuartal|besok|jam\b/i.test(t)) s += 0.15;
  if (/korban|tidak akan|risiko|trade|tapi|namun/i.test(t)) s += 0.2;
  return Math.round(Math.min(1, s) * 4) / 4;
}

const DEFAULT_CHIPS = ['Karena ', 'Risiko terbesar: ', 'Yang saya korbankan: ', 'Dalam 30 hari '];

/**
 * Text input as a statement to the room. The blank page is the enemy of
 * low cognitive cost, so stance chips seed the first words. Guidance shows
 * what strong answers contain — without pretending to grade on the client.
 */
export function Statement({ module, onChange, onPreview, people = [] }) {
  const p = payloadOf(module);
  const [value, setValue] = useState('');
  const [edits, setEdits] = useState(0);
  const ref = useRef(null);
  const min = p.min_length ?? 0;
  const max = p.max_length ?? 500;
  const chips = p.stance_chips ?? DEFAULT_CHIPS;
  const words = value.trim().split(/\s+/).filter(Boolean).length;
  const progress = min ? Math.min(1, value.trim().length / min) : 1;
  const ready = value.trim().length >= min && value.trim().length > 0;

  const publish = (text, e = edits + 1) => {
    setValue(text);
    setEdits(e);
    const out = { response: text, word_count: text.trim().split(/\s+/).filter(Boolean).length, edit_count: e };
    const ok = text.trim().length >= min && text.trim().length > 0;
    onChange?.(ok ? out : null);
    onPreview?.(text.trim() ? out : null);
  };

  function insert(chip) {
    const el = ref.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const sep = before && !/\s$/.test(before) ? (/[.!?]$/.test(before.trim()) ? ' ' : '. ') : '';
    const text = (before + sep + chip + value.slice(end)).slice(0, max);
    sfx.tick();
    publish(text);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = (before + sep + chip).length;
      el?.setSelectionRange(pos, pos);
    });
  }

  const room = roomMood(value);
  const listeners = people.slice(0, 4);
  return (
    <div className="w-full max-w-[760px] mx-auto px-4">
      {/* the room you are answering: their faces follow your answer as it takes shape */}
      {listeners.length > 0 && (
        <div className="mb-2 flex items-end justify-center gap-3" aria-label="Yang mendengarkan">
          {listeners.map((p, i) => (
            <div key={p.id} className="flex flex-col items-center w-[64px]">
              <Figure who={p} mood={value.trim() ? -0.3 + room * 1.05 - (i === listeners.length - 1 ? 0.2 : 0) : -0.05} size={54} />
              <span className="xp-mono text-[9px] text-center leading-tight mt-0.5 line-clamp-1" style={{ color: 'var(--xp-ink-3)' }}>
                {p.name}
              </span>
            </div>
          ))}
        </div>
      )}
      <motion.div initial={{ opacity: 0, y: 16, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: -0.3 }} className="xp-paper relative">
        <div className="relative z-[1] px-5 pt-4 pb-3">
          <div className="flex items-center justify-between">
            <span className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {p.prompt ?? 'Pernyataanmu'}
            </span>
            <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {words} kata
            </span>
          </div>
          <textarea
            ref={ref}
            className="xp-textarea mt-2"
            rows={4}
            value={value}
            maxLength={max}
            placeholder={p.placeholder ?? 'Tulis dengan kalimatmu sendiri…'}
            onChange={(e) => publish(e.target.value)}
            aria-label={p.prompt ?? 'Jawaban'}
          />
          <div className="mt-1 h-[3px] rounded-full overflow-hidden" style={{ background: 'var(--xp-paper-line)' }}>
            <motion.div className="h-full" style={{ background: ready ? '#0a7a4b' : 'var(--xp-paper-ink)' }} animate={{ width: `${progress * 100}%` }} />
          </div>
          {min > 0 && (
            <div className="mt-1.5 xp-mono text-[10px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {ready ? 'Cukup untuk diputuskan. Lebih tajam lebih baik.' : `${Math.max(0, min - value.trim().length)} karakter lagi`}
            </div>
          )}
        </div>
      </motion.div>
      <div className="mt-3 flex flex-wrap gap-1.5 justify-center" aria-label="Pembuka kalimat">
        {chips.map((c) => (
          <button key={c} type="button" className="xp-btn h-8 px-3 text-[12px] font-medium" onClick={() => insert(c)}>
            <span className="xp-serif italic">{c.trim().replace(/:$/, '')}…</span>
          </button>
        ))}
      </div>
      {p.signals?.length > 0 && (
        <p className="mt-3 text-center xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
          Jawaban kuat biasanya punya: {p.signals.join(' · ')}
        </p>
      )}
    </div>
  );
}
