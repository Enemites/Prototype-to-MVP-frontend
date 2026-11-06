import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { payloadOf } from '../model';
import { sfx } from '../sound';
import { Whisper } from '../stage/Narrative';

const finePointer = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches;

/**
 * Selection as a hand of cards.
 *   tap/1-4  → lift (preview only — the world shows its forecast)
 *   hold     → commit (via the dock)
 *   flick up → play the card directly (desktop)
 * Supports single / multi / ranked modes from the canonical payload.
 */
export function CardHand({ module, vitals = [], onChange, onPreview, onPlay, initialOutput }) {
  const p = payloadOf(module);
  const options = p.options ?? [];
  const mode = p.selection_mode ?? p.variant ?? 'single';
  const [ids, setIds] = useState(initialOutput?.selected_option_ids ?? []);
  const [changes, setChanges] = useState(0);
  const [hover, setHover] = useState(null);
  const canDrag = useMemo(finePointer, []);
  const oid = (o) => o.action_id ?? o.id;

  const output = (next, ch = changes) => ({
    selected_option_ids: next,
    selection_mode: mode,
    changed_before_confirm: ch > 0,
    confirmed: true,
  });

  function choose(id, { silent } = {}) {
    const opt = options.find((o) => oid(o) === id);
    if (!opt || opt.disabled || opt.disabled_state) return;
    let next;
    if (mode === 'single') next = ids[0] === id ? [] : [id];
    else next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    const ch = ids.length ? changes + 1 : changes;
    setIds(next);
    setChanges(ch);
    if (!silent) (next.includes(id) ? sfx.lift : sfx.drop)();
    const out = output(next, ch);
    onChange?.(next.length ? out : null);
    onPreview?.(next.length ? out : null);
    return out;
  }

  useEffect(() => {
    const key = (e) => {
      if (/^(TEXTAREA|INPUT)$/.test(e.target?.tagName)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length) choose(oid(options[n - 1]));
      if (e.key === 'Escape' && ids.length) {
        setIds([]);
        onChange?.(null);
        onPreview?.(null);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  // Hover previews the forecast too — looking is free, deciding is a hold.
  useEffect(() => {
    if (ids.length) return;
    onPreview?.(hover ? output([hover]) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hover]);

  const n = options.length;
  return (
    <div className="w-full">
      {p.prompt && (
        <div className="flex items-center justify-center gap-3 mb-3">
          <span className="xp-kicker">{p.prompt}</span>
          {mode !== 'single' && <span className="xp-chip">{mode === 'ranked' ? 'urutkan' : 'boleh lebih dari satu'}</span>}
        </div>
      )}
      <div
        className="flex gap-3 overflow-x-auto xp-noscroll snap-x snap-mandatory px-4 pb-3 pt-8 -mt-6 lg:justify-center lg:overflow-visible lg:px-2"
        role="listbox"
        aria-multiselectable={mode !== 'single'}
        aria-label={p.prompt ?? 'Pilihan'}
      >
        {options.map((o, i) => {
          const id = oid(o);
          const lifted = ids.includes(id);
          const dim = ids.length > 0 && !lifted;
          const disabled = !!(o.disabled || o.disabled_state);
          const rot = n > 1 && canDrag ? (i - (n - 1) / 2) * 1.6 : 0;
          return (
            <motion.div
              key={id}
              role="option"
              aria-selected={lifted}
              aria-disabled={disabled}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !lifted) {
                  e.preventDefault();
                  e.stopPropagation();
                  choose(id);
                }
              }}
              className="xp-paper xp-card relative shrink-0 snap-center cursor-pointer select-none outline-none"
              style={{ zIndex: lifted ? 5 : hover === id ? 4 : 1, touchAction: canDrag ? 'none' : 'pan-x' }}
              initial={{ opacity: 0, y: 60, rotate: rot * 3 }}
              animate={{
                opacity: disabled ? 0.45 : dim ? 0.55 : 1,
                y: lifted ? -26 : hover === id ? -8 : 0,
                rotate: lifted ? 0 : rot,
                scale: lifted ? 1.035 : 1,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0 }}
              onHoverStart={() => setHover(id)}
              onHoverEnd={() => setHover((h) => (h === id ? null : h))}
              onTap={() => !disabled && choose(id)}
              drag={canDrag && !disabled && mode === 'single' ? 'y' : false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.7, bottom: 0.1 }}
              dragSnapToOrigin
              onDragStart={() => !lifted && choose(id, { silent: true })}
              onDragEnd={(e, info) => {
                if (info.offset.y < -120 || info.velocity.y < -900) {
                  const out = output([id]);
                  onChange?.(out);
                  onPlay?.(out);
                }
              }}
              whileDrag={{ scale: 1.06, rotate: 0 }}
            >
              <div className="relative z-[1] flex h-full min-h-[208px] flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    {o.kicker ?? `Opsi ${String.fromCharCode(65 + i)}`}
                  </span>
                  <span className="xp-kbd hidden lg:inline-grid" style={{ color: 'var(--xp-paper-ink-2)' }}>
                    {mode === 'ranked' && lifted ? ids.indexOf(id) + 1 : i + 1}
                  </span>
                </div>
                <h3 className="mt-2.5 text-[20px] font-extrabold leading-[1.02] tracking-[-0.01em]" style={{ fontVariationSettings: "'wdth' 80" }}>
                  {o.label}
                </h3>
                {o.description && (
                  <p className="xp-serif mt-2 text-[13.5px] leading-[1.4]" style={{ color: 'var(--xp-paper-ink-2)' }}>
                    {o.description}
                  </p>
                )}
                <div className="flex-1" />
                <Signals forecast={o.forecast} vitals={vitals} />
                {o.tags?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {o.tags.map((t) => (
                      <span key={t} className="xp-mono text-[10px] rounded px-1.5 py-0.5 border" style={{ borderColor: 'var(--xp-paper-line)', color: 'var(--xp-paper-ink-2)' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {o.disabled_state && (
                  <p className="mt-2 xp-mono text-[10.5px]" style={{ color: 'var(--xp-signal)' }}>
                    {String(o.disabled_state.reason ?? o.disabled_state)}
                  </p>
                )}
                <AnimatePresence>{lifted && o.hint && <Whisper text={o.hint} onPaper />}</AnimatePresence>
              </div>
              {lifted && (
                <motion.span
                  layoutId={`lift-${module.module_instance_id ?? module.module_id}`}
                  className="absolute -inset-[3px] rounded-[16px] pointer-events-none"
                  style={{ border: '2px solid var(--xp-ink)' }}
                />
              )}
            </motion.div>
          );
        })}
      </div>
      {canDrag && mode === 'single' && !ids.length && (
        <p className="text-center xp-mono text-[10px] tracking-[0.08em] mb-1" style={{ color: 'var(--xp-ink-4)' }}>
          arahkan untuk mengintip akibat · klik untuk mengangkat · lempar ke atas untuk memainkan
        </p>
      )}
    </div>
  );
}

/** Up to three arrows hinting what a card pushes — not numbers, direction. */
function Signals({ forecast, vitals }) {
  if (!forecast || !vitals.length) return null;
  const items = Object.entries(forecast)
    .map(([id, r]) => {
      const v = vitals.find((x) => x.id === id);
      if (!v) return null;
      const mid = (r[0] + r[1]) / 2;
      const weight = Math.abs(mid) / (v.max - v.min || 1);
      const good = v.invert ? mid < 0 : mid > 0;
      return { id, label: v.label, up: mid > 0, good, weight };
    })
    .filter(Boolean)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3);
  if (!items.length) return null;
  return (
    <ul className="mt-3 pt-2.5 border-t space-y-1" style={{ borderColor: 'var(--xp-paper-line)' }} aria-label="Arah dampak">
      {items.map((s) => (
        <li key={s.id} className="flex items-center justify-between xp-mono text-[10.5px]">
          <span style={{ color: 'var(--xp-paper-ink-2)' }}>{s.label}</span>
          <span style={{ color: s.good ? '#0a7a4b' : '#c23a0c' }} aria-label={s.up ? 'naik' : 'turun'}>
            {(s.up ? '▲' : '▼').repeat(s.weight > 0.12 ? 2 : 1)}
          </span>
        </li>
      ))}
    </ul>
  );
}
