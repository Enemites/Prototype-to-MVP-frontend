// PLATFORM · Alternate Timeline — the pieces around the rail.
// Bench (the fork: your stamped choice + the paths not taken), Readout (both
// worlds at the playhead), Board (delta per metric), Lessons (markers that
// unlock as the playhead passes them). All drawing, no content.

import { AnimatePresence, motion } from 'framer-motion';
import { GitFork, Lock, Pin, PenLine } from 'lucide-react';
import { valueAt, bandAt, isGood, fmt, fmtDelta } from './model';

const pct = (metric, v) => `${Math.max(0, Math.min(100, ((v - metric.min) / Math.max(1e-9, metric.max - metric.min)) * 100))}%`;

export function Pips({ c, light }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`Kepastian: ${c.label}`}>
      <span className="inline-flex gap-[3px]" aria-hidden>
        {[1, 2, 3].map((i) => (
          <span key={i} className="at-pip" data-on={i <= c.pips ? 'true' : 'false'} data-light={light ? 'true' : 'false'} />
        ))}
      </span>
      <span className="xp-mono text-[9.5px] tracking-[0.12em] uppercase">{c.label}</span>
    </span>
  );
}

/* ── the fork bench ─────────────────────────────────────────────── */
export function Bench({ m, alt, viewed, onPick, landed, copy }) {
  return (
    <div>
      <div className="at-zone">Persimpangan</div>
      <div className="mt-3 flex gap-3 overflow-x-auto xp-noscroll -mx-1 px-1 pb-2 sm:pb-0 sm:overflow-visible sm:flex-wrap md:flex-nowrap items-stretch">
        <div className="xp-paper at-choice relative flex-none w-[228px] sm:w-[250px] px-4 py-3" aria-label={`${copy.mine}: ${m.committed.label}`}>
          <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {copy.mine}
            {m.committed.kicker ? ` · ${m.committed.kicker}` : ''}
          </div>
          <div className="xp-serif text-[17px] leading-tight mt-1 pr-16">{m.committed.label}</div>
          {m.committed.summary && (
            <p className="text-[12.5px] leading-snug mt-1.5 at-clamp2" style={{ color: 'var(--xp-paper-ink-2)' }}>
              {m.committed.summary}
            </p>
          )}
          <span className="at-stamp">{copy.stamp}</span>
        </div>
        <div className="hidden md:grid place-items-center flex-none w-8" aria-hidden style={{ color: '#d6b06a' }}>
          <GitFork className="h-5 w-5 rotate-90" />
        </div>
        <div role="radiogroup" aria-label="Jalan yang tak diambil" className="flex gap-3 items-stretch">
          {m.alternates.map((a) => {
            const on = alt?.id === a.id;
            const seen = viewed.includes(a.id);
            return (
              <motion.button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-on={on ? 'true' : 'false'}
                data-testid={`alt-${a.id}`}
                className="at-alt flex-none w-[228px] sm:w-[250px] px-4 py-3 text-left"
                animate={{ y: on ? -3 : 0 }}
                whileTap={landed ? {} : { scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                onClick={() => onPick(a.id)}
                disabled={landed}
                aria-label={`Jalan lain: ${a.label}. ${a.summary} Kepastian ${a.certainty.label}.`}
              >
                <div className="flex items-center justify-between gap-2" style={{ color: 'var(--xp-info)' }}>
                  <span className="xp-mono text-[9.5px] tracking-[0.16em] uppercase truncate">
                    {a.kicker || 'Jalan lain'}
                  </span>
                  <Pips c={a.certainty} />
                </div>
                <div className="xp-serif text-[17px] leading-tight mt-1" style={{ color: 'var(--xp-ink)' }}>
                  {a.label}
                </div>
                {a.summary && (
                  <p className="text-[12.5px] leading-snug mt-1.5 at-clamp2" style={{ color: 'var(--xp-ink-2)' }}>
                    {a.summary}
                  </p>
                )}
                <div className="xp-mono text-[9.5px] tracking-[0.14em] uppercase mt-2" style={{ color: on ? 'var(--xp-info)' : 'var(--xp-ink-4)' }}>
                  {on ? '● sedang diputar · ketuk untuk ulang' : seen ? '✓ sudah dilihat · putar lagi' : '○ ketuk untuk memutar'}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── both worlds at the playhead ────────────────────────────────── */
export function Readout({ m, alt, k, className = '', copy }) {
  const tick = m.ticks[k];
  const a = k === 0 ? { title: m.committed.label, text: m.committed.summary } : m.committed.segments[k - 1];
  const b = alt ? (k === 0 ? { title: alt.label, text: alt.summary } : alt.segments[k - 1]) : null;
  const split = alt?.splits.find((s) => s.at === k);
  return (
    <div className={className}>
      <div className="at-zone">Dua dunia · {tick?.label}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="xp-paper relative px-4 py-3 min-h-[104px]">
          <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase flex items-center gap-1.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
            <span className="h-2 w-2 rounded-[2px]" style={{ background: '#e0a640' }} /> {copy.real} · {tick?.label}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
              <div className="xp-serif text-[16px] leading-tight mt-1.5">{a?.title}</div>
              <p className="text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
                {a?.text}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="at-ghost relative px-4 py-3 min-h-[104px]" data-fog={alt?.certainty.key ?? 'none'}>
          <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase flex items-center justify-between gap-2" style={{ color: '#3c5a9e' }}>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[2px] border border-dashed" style={{ borderColor: '#3c5a9e' }} /> Dunia lain · {tick?.label}
            </span>
            {alt && <Pips c={alt.certainty} light />}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${alt?.id}-${k}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}>
              {b ? (
                <>
                  <div className="xp-serif text-[16px] leading-tight mt-1.5">{b.title}</div>
                  <p className="text-[13px] leading-snug mt-1" style={{ color: 'rgba(26,25,21,0.7)' }}>
                    {b.text}
                  </p>
                </>
              ) : (
                <p className="xp-serif text-[14px] leading-snug mt-2" style={{ color: 'rgba(26,25,21,0.55)' }}>
                  Belum ada dunia lain. Pilih satu jalan yang tak diambil di persimpangan.
                </p>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {split && (
          <motion.div key={`${alt.id}-${split.at}`} className="at-callout mt-3 px-3.5 py-2.5 flex gap-3 items-start" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            <span className="at-diamond flex-none mt-0.5" aria-hidden>
              <span>{split.n}</span>
            </span>
            <div className="min-w-0">
              <div className="xp-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: 'var(--xp-caution)' }}>
                Titik pisah {split.n}
              </div>
              <p className="xp-serif text-[14px] leading-snug mt-0.5" style={{ color: 'var(--xp-ink)' }}>
                {split.text}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── delta per metric ───────────────────────────────────────────── */
export function Board({ m, alt, t, className = '', landed }) {
  return (
    <div className={className}>
      <div className="at-zone">Selisih · dunia lain − kenyataan</div>
      <div className="mt-3 grid grid-cols-2 lg:grid-cols-1 gap-x-4 gap-y-3.5">
        {m.metrics.map((k) => {
          const a = valueAt(m.committed.frames, k.id, t);
          const b = alt ? valueAt(alt.frames, k.id, t) : a;
          const dlt = b - a;
          const band = bandAt(m, alt, k, t);
          const good = isGood(k, dlt);
          const zero = Math.abs(dlt) < 0.5 * 10 ** -k.decimals || !alt;
          const tone = zero ? 'var(--xp-ink-3)' : good ? 'var(--xp-stable)' : 'var(--xp-signal)';
          const lo = Math.min(a, b);
          const hi = Math.max(a, b);
          return (
            <div key={k.id} className="min-w-0" data-testid={`delta-${k.id}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[12px] truncate" style={{ color: 'var(--xp-ink-2)' }}>
                  {k.label}
                </span>
                <span className={`xp-mono text-[13px] flex-none ${landed && !zero ? 'wm-pop inline-block' : ''}`} style={{ color: tone }}>
                  {alt ? fmtDelta(k, dlt) : '—'}
                </span>
              </div>
              <div className="relative h-[10px] mt-1.5 rounded-full" style={{ background: 'rgba(237,232,221,0.07)' }} role="img" aria-label={`${k.label}: kenyataan ${fmt(k, a)}, dunia lain ${fmt(k, b)} ${k.unit}`}>
                <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(k, a), background: 'rgba(237,232,221,0.2)' }} />
                {alt && <div className="absolute inset-y-0 at-fog" style={{ left: pct(k, b - band), width: `calc(${pct(k, b + band)} - ${pct(k, b - band)})`, background: 'rgba(143,179,255,0.22)', borderRadius: 4 }} />}
                {alt && !zero && <div className="absolute -top-[2px] -bottom-[2px]" style={{ left: pct(k, lo), width: `calc(${pct(k, hi)} - ${pct(k, lo)})`, borderTop: `1.5px solid ${tone}`, borderBottom: `1.5px solid ${tone}`, opacity: 0.7 }} />}
                <div className="absolute -top-[4px] w-[3px] h-[18px] rounded-sm -ml-[1.5px]" style={{ left: pct(k, a), background: '#ede8dd' }} />
                {alt && <div className="absolute -top-[4px] h-[18px] -ml-[1px]" style={{ left: pct(k, b), borderLeft: '2px dashed #8fb3ff' }} />}
              </div>
              <div className="mt-1 xp-mono text-[10px] flex gap-2" style={{ color: 'var(--xp-ink-4)' }}>
                <span style={{ color: 'var(--xp-ink-2)' }}>{fmt(k, a)}</span>
                {alt && <span style={{ color: 'var(--xp-info)' }}>{fmt(k, b)}</span>}
                <span>{k.unit}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── lesson markers ─────────────────────────────────────────────── */
export function Lessons({ m, alt, reached, pick, onPick, custom, setCustom, landed, className = '', reduce }) {
  if (!alt) return null;
  const open = alt.lessons.filter((l) => reached >= l.at - 1e-6).length;
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <div className="at-zone">Penanda pelajaran</div>
        <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>
          {open}/{alt.lessons.length} terbuka
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Pilih satu pelajaran">
        {alt.lessons.map((l, i) => {
          const on = reached >= l.at - 1e-6;
          const sel = pick === l.id;
          if (!on)
            return (
              <div key={l.id} className="at-locked px-3.5 py-3 flex items-center gap-2.5" aria-disabled>
                <Lock className="h-3.5 w-3.5 flex-none" aria-hidden />
                <span className="xp-mono text-[10px] tracking-[0.12em] uppercase">Terbuka di {m.ticks[l.at]?.label}</span>
              </div>
            );
          return (
            <motion.button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={sel}
              data-on={sel ? 'true' : 'false'}
              data-testid={`lesson-${l.id}`}
              className={`xp-paper at-lesson relative px-3.5 py-3 text-left ${reduce ? '' : 'wm-pop'}`}
              initial={false}
              animate={{ rotate: sel ? 0 : i % 2 ? 0.8 : -0.8, y: sel ? -2 : 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              onClick={() => onPick(l.id)}
              disabled={landed}
            >
              <div className="xp-mono text-[9px] tracking-[0.16em] uppercase flex items-center justify-between" style={{ color: 'var(--xp-paper-ink-3)' }}>
                <span>{m.ticks[l.at]?.label}</span>
                {sel && <Pin className="h-3.5 w-3.5" style={{ color: '#c23a0c' }} aria-hidden />}
              </div>
              <p className="xp-serif text-[14px] leading-snug mt-1">{l.text}</p>
            </motion.button>
          );
        })}
        {m.allowCustom && (
          <div className={`at-own ${pick === 'custom' ? 'sm:col-span-2' : ''}`} data-on={pick === 'custom' ? 'true' : 'false'}>
            <button type="button" role="radio" aria-checked={pick === 'custom'} className="w-full px-3.5 py-3 flex items-center gap-2.5 text-left" onClick={() => onPick('custom')} disabled={landed}>
              <PenLine className="h-3.5 w-3.5 flex-none" aria-hidden />
              <span className="xp-mono text-[10px] tracking-[0.12em] uppercase">Tulis pelajaranmu sendiri</span>
            </button>
            {pick === 'custom' && (
              <textarea
                autoFocus
                value={custom}
                maxLength={180}
                rows={2}
                disabled={landed}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Apa yang dunia lain ajarkan padamu?"
                aria-label="Pelajaranmu sendiri"
                className="at-input block w-full px-3.5 pb-3 xp-serif text-[14px]"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
