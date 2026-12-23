// PLATFORM · Crisis Interrupt — the interrupt dock and the committed ticket.
//
// Same grammar as the live shell's crisis dock (kit/Shell.jsx · Crisis): a
// dark slab with a signal edge, the event on the left, big cream response
// cards on the right, a draining timer. On top of that the standalone module
// shows the urgency level (and its escalations on the timer), what each
// response costs, and a forecast line for the response being looked at.

import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Siren, Clock, Hourglass } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { Person as Figure } from '../../people/Person';
import { LEVELS, levelIndex, levelLabel, fmtDelta, isGood } from './model';

const LEVEL_C = ['var(--xp-info)', 'var(--xp-caution)', 'var(--xp-signal)', 'var(--xp-signal)'];
const TONE = { good: 'var(--xp-stable)', warn: 'var(--xp-caution)', bad: 'var(--xp-signal)' };

export function Severity({ level, compact }) {
  const li = levelIndex(level);
  return (
    <span className="inline-flex items-center gap-1.5 flex-none" role="img" aria-label={`Urgensi ${levelLabel(level)}`}>
      <span className="flex items-end gap-[2px] h-3.5" aria-hidden>
        {LEVELS.map((l, i) => (
          <span key={l.id} className={i === li && li === 3 ? 'wm-blink' : ''} style={{ width: 4, height: 5 + i * 3, borderRadius: 1, background: i <= li ? LEVEL_C[li] : 'rgba(237,232,221,0.14)', transition: 'background 0.3s' }} />
        ))}
      </span>
      <span className="text-[12px]" style={{ color: LEVEL_C[li] }}>
        {compact ? levelLabel(level) : `Urgensi ${levelLabel(level).toLowerCase()}`}
      </span>
    </span>
  );
}

function CostChips({ m, o }) {
  const entries = Object.entries(o.cost);
  if (!entries.length)
    return (
      <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
        tanpa biaya
      </span>
    );
  return entries.map(([rid, n]) => {
    const r = m.resources.find((x) => x.id === rid);
    const I = glyph(r?.glyph);
    const short = r && n > r.have;
    return (
      <span key={rid} title={r?.label ?? rid} className="inline-flex items-center gap-1 rounded-full px-1.5 h-[20px] xp-mono text-[12px]" style={{ background: short ? 'rgba(217,67,12,0.14)' : 'rgba(26,25,21,0.07)', color: short ? '#b8380a' : 'var(--xp-paper-ink-2)' }}>
        <I className="h-3 w-3" aria-hidden />−{n}
      </span>
    );
  });
}

export function Dock({ m, left, pressure, pick, preview, onPick, onLook, shakeId, canHover, compact, reduce, dockRef, children }) {
  const total = m.seconds;
  const frac = Math.max(0, left / total);
  const cols = compact ? (m.options.length % 2 === 0 ? 2 : 1) : Math.min(4, m.options.length);
  const def = m.options.find((o) => o.id === m.defaultId);
  const ev = m.event;
  const EvI = glyph(ev.glyph);
  return (
    <motion.section
      ref={dockRef}
      tabIndex={-1}
      role="alertdialog"
      aria-labelledby="ci-title"
      aria-describedby="ci-body"
      className="relative rounded-[16px] border p-3 sm:p-4 outline-none"
      style={{ background: 'rgba(14,14,13,0.97)', borderColor: 'rgba(255,91,31,0.55)', boxShadow: '0 -20px 60px rgba(0,0,0,0.55)', outline: 'none' }}
      initial={reduce ? false : { y: 44, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={reduce ? { opacity: 0 } : { y: 24, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      data-testid="ci-dock"
    >
      {/* pressure: kicker, urgency level, timer with its escalation marks */}
      <div className="flex items-center gap-x-3 gap-y-2 flex-wrap">
        <span className="xp-chip flex-none" style={{ color: 'var(--xp-signal)', borderColor: 'var(--xp-signal)' }}>
          {ev.kicker}
        </span>
        <Severity level={pressure.level} compact={compact} />
        <div className="relative order-last w-full sm:order-none sm:w-auto sm:flex-1 h-1.5 rounded-full" style={{ background: 'var(--xp-line-2)' }} role="timer" aria-label={`${Math.ceil(left)} detik tersisa`}>
          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${frac * 100}%`, background: frac < 0.3 ? 'var(--xp-signal)' : 'var(--xp-ink-2)', transition: 'width 0.1s linear' }} />
          {m.escalations.map((e) => {
            const x = ((total - e.after) / total) * 100;
            const hit = pressure.passed.includes(e);
            return <span key={e.after} className="absolute -top-[3px] h-3 w-[2px] rounded" style={{ left: `${x}%`, background: hit ? 'var(--xp-signal)' : 'rgba(237,232,221,0.5)' }} title={`Eskalasi: ${levelLabel(e.level)}`} />;
          })}
        </div>
        <span className="ml-auto sm:ml-0 xp-mono text-[12px] tabular-nums flex items-center gap-1" style={{ color: frac < 0.3 ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }} aria-hidden>
          <Hourglass className="h-3 w-3" /> {Math.ceil(left)} dtk
        </span>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,2fr)] items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {/* whoever brings the news, in person: worried, and talking as they call it in */}
            <span className="relative flex-none -my-2" aria-hidden>
              <Figure who={{ id: `msg-${ev.id}`, name: ev.reporter ?? 'Petugas lapangan', role: ev.reporterRole ?? 'regu lapangan' }} mood={-0.7} talking={left > total - 3.5} size={compact ? 48 : 56} />
              <span className="absolute -right-1 bottom-1 grid place-items-center h-5 w-5 rounded-full" style={{ background: 'var(--xp-signal)', color: '#14110e' }}>
                <EvI className="h-3 w-3" />
              </span>
            </span>
            <h3 id="ci-title" className="xp-serif text-[19px] sm:text-[22px] leading-tight">
              {ev.title}
            </h3>
          </div>
          <p id="ci-body" className="xp-serif text-[14.5px] mt-1.5 leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
            {ev.body}
          </p>
          <AnimatePresence mode="wait">
            {pressure.cue && (
              <motion.p key={pressure.passed.length} className="mt-2 flex gap-1.5 text-[12.5px] leading-snug font-semibold" style={{ color: 'var(--xp-signal)' }} initial={reduce ? false : { opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <Siren className="h-3.5 w-3.5 mt-0.5 flex-none wm-blink" aria-hidden /> {pressure.cue}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="min-w-0">
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} role="group" aria-label="Respons yang tersedia">
            {m.options.map((o, i) => {
              const on = pick === o.id;
              const I = o.glyph ? glyph(o.glyph) : null;
              return (
                <motion.button
                  key={o.id}
                  type="button"
                  data-testid={`ci-opt-${o.id}`}
                  className={`xp-paper ci-card relative text-left px-3 pt-2.5 pb-2 flex flex-col ${o.disabled ? 'ci-hatch' : ''} ${shakeId === o.id ? 'ci-shake' : ''}`}
                  aria-pressed={on}
                  aria-disabled={!!o.disabled}
                  aria-label={`${i + 1}. ${o.label}. ${o.disabled ? `Terkunci: ${o.disabled}` : o.description}${Object.keys(o.cost).length ? `. Biaya: ${Object.entries(o.cost).map(([k, n]) => `${n} ${m.resources.find((r) => r.id === k)?.label ?? k}`).join(', ')}` : '. Tanpa biaya'}`}
                  onClick={() => onPick(o.id)}
                  onPointerEnter={() => canHover && onLook(o.id)}
                  onPointerLeave={() => canHover && onLook(null)}
                  onFocus={() => canHover && onLook(o.id)}
                  onBlur={() => canHover && onLook(null)}
                  animate={{ y: on ? -6 : 0, opacity: o.disabled ? 0.62 : pick && !on ? 0.66 : 1 }}
                  whileHover={o.disabled || reduce ? undefined : { y: on ? -6 : -2 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  style={{ outline: on ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3, cursor: o.disabled ? 'not-allowed' : 'pointer' }}
                >
                  <span className="relative z-[1] flex items-center justify-between gap-2">
                    <span className="text-[12px] flex items-center gap-1.5 min-w-0" style={{ color: 'var(--xp-paper-ink-3)' }}>
                      {canHover && (
                        <span className="grid place-items-center h-4 min-w-4 px-1 rounded border text-[12px]" style={{ borderColor: 'var(--xp-paper-line)' }} aria-hidden>
                          {i + 1}
                        </span>
                      )}
                      <span className="truncate">{o.kicker}</span>
                    </span>
                    {o.disabled ? (
                      <Lock className="h-3.5 w-3.5 flex-none" style={{ color: 'var(--xp-paper-ink-3)' }} aria-hidden />
                    ) : (
                      I && (
                        <span className="grid place-items-center h-6 w-6 rounded-full flex-none" style={{ background: on ? 'var(--xp-paper-ink)' : 'rgba(26,25,21,0.08)', color: on ? 'var(--xp-paper)' : 'var(--xp-paper-ink-2)', transition: 'background 0.2s' }}>
                          <I className="h-3.5 w-3.5" aria-hidden />
                        </span>
                      )
                    )}
                  </span>
                  <span className="relative z-[1] block text-[15px] font-extrabold leading-tight mt-1" style={{ fontVariationSettings: "'wdth' 80" }}>
                    {o.label}
                  </span>
                  <span className={`relative z-[1] block xp-serif leading-snug mt-1 ${compact && !on ? 'text-[13px] ci-clamp3' : 'text-[13px]'}`} style={{ color: o.disabled ? '#9a3a12' : 'var(--xp-paper-ink-2)' }}>
                    {o.disabled ? o.disabled : on && o.hint ? o.hint : o.description}
                  </span>
                  <span className="relative z-[1] mt-auto pt-2 flex flex-wrap items-center gap-1">
                    <CostChips m={m} o={o} />
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* forecast of the response being looked at */}
          <div className="mt-2.5 min-h-[44px]" aria-live="polite">
            <AnimatePresence mode="wait">
              {preview ? (
                <motion.div key={preview.id} className="flex flex-wrap items-center gap-1.5" initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                  <span className="xp-kicker mr-1">{preview.label}</span>
                  {Object.entries(preview.effect).map(([k, d]) => {
                    const v = m.vitals.find((x) => x.id === k);
                    if (!v) return null;
                    const good = isGood(v, d);
                    return (
                      <span key={k} className="xp-chip" style={{ color: good ? 'var(--xp-stable)' : 'var(--xp-signal)', borderColor: good ? 'rgba(98,255,182,0.35)' : 'rgba(255,91,31,0.4)' }}>
                        {v.label} {fmtDelta(v, d)}
                      </span>
                    );
                  })}
                  {preview.deferred && (
                    <span className="xp-chip" style={{ color: TONE[preview.deferred.tone] ?? 'var(--xp-info)', borderStyle: 'dashed', borderColor: 'currentColor' }}>
                      <Clock className="h-3 w-3" aria-hidden /> Nanti: {preview.deferred.label.toLowerCase()}
                    </span>
                  )}
                  {preview.risk && (
                    <span className="text-[12px]" style={{ color: 'var(--xp-caution)' }}>
                      Risiko: {preview.risk}
                    </span>
                  )}
                </motion.div>
              ) : (
                <motion.p key="none" className="text-[12px] leading-snug" style={{ color: 'var(--xp-ink-3)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  {canHover ? 'Arahkan ke satu respons untuk melihat akibatnya.' : 'Ketuk satu respons untuk melihat akibatnya.'}{' '}
                  {def && (
                    <span style={{ color: 'var(--xp-caution)' }}>
                      Kalau waktunya habis: <b>{def.label}</b>.
                    </span>
                  )}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      {children}
    </motion.section>
  );
}

/**
 * The Lab's version: the question is already the page title and the arena above
 * shows what each answer would do, so all that is left here is the clock and
 * the answers. The one that happens by itself says so.
 */
export function Choices({ m, left, pressure, pick, onPick, onLook, canHover, reduce, dockRef }) {
  const frac = Math.max(0, left / m.seconds);
  const low = frac < 0.3;
  return (
    <motion.section ref={dockRef} tabIndex={-1} className="ci-choices" initial={reduce ? false : { y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} data-testid="ci-dock">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 h-[5px] rounded-full overflow-hidden" style={{ background: 'var(--xp-line-2)' }} role="timer" aria-label={`${Math.ceil(left)} detik lagi`}>
          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${frac * 100}%`, background: low ? 'var(--xp-signal)' : 'var(--xp-ink)', transition: 'width 0.1s linear, background 0.3s' }} />
        </div>
        <span className="xp-mono text-[14px] tabular-nums w-[2.2em] text-right" style={{ color: low ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }} aria-hidden>
          {Math.ceil(left)}
        </span>
      </div>
      <AnimatePresence>
        {pressure.cue && (
          <motion.p key={pressure.passed.length} className="mt-2 text-[14px] leading-snug font-semibold" style={{ color: 'var(--xp-signal)' }} initial={reduce ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
            {pressure.cue}
          </motion.p>
        )}
      </AnimatePresence>
      <div className="ci-rows" style={{ '--n': m.options.length }} role="group" aria-label="Pilihan yang tersedia">
        {m.options.map((o) => {
          const on = pick === o.id;
          const I = o.glyph ? glyph(o.glyph) : null;
          return (
            <button
              key={o.id}
              type="button"
              className="xp-paper ci-row"
              data-testid={`ci-opt-${o.id}`}
              data-on={on || undefined}
              data-dim={(pick && !on) || undefined}
              aria-pressed={on}
              onClick={() => onPick(o.id)}
              onPointerEnter={() => canHover && onLook(o.id)}
              onPointerLeave={() => canHover && onLook(null)}
            >
              {I && (
                <span className="ci-row-icon">
                  <I className="h-[18px] w-[18px]" aria-hidden />
                </span>
              )}
              <span className="relative z-[1] min-w-0">
                <span className="block text-[17px] font-extrabold leading-tight" style={{ fontVariationSettings: "'wdth' 84" }}>
                  {o.label}
                </span>
                <span className="block text-[14px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
                  {on && o.hint ? o.hint : o.description}
                </span>
                {o.id === m.defaultId && (
                  <span className="flex items-center gap-1 text-[12.5px] mt-0.5" style={{ color: '#9a3a12' }}>
                    <Hourglass className="h-3 w-3" aria-hidden /> Terjadi sendiri kalau waktunya habis
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </motion.section>
  );
}

/** The committed reaction, as a ticket pinned over the arena. */
export function Ticket({ m, result, reduce }) {
  const o = result.opt;
  const tone = o?.outcome?.tone;
    return (
    <motion.section
      className="xp-paper relative px-4 py-3.5 sm:px-5"
      initial={reduce ? false : { y: 26, opacity: 0, rotate: -0.8 }}
      animate={{ y: 0, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      data-testid="ci-ticket"
      aria-live="polite"
    >
      <motion.span
        className="absolute right-3 top-3 z-[2] text-[12px] font-bold px-2 py-1 rounded border-2"
        style={{ color: result.timedOut ? '#b8380a' : 'var(--xp-paper-ink)', borderColor: 'currentColor', rotate: -6 }}
        initial={reduce ? false : { scale: 2.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.9 }}
        transition={{ delay: reduce ? 0 : 0.12, type: 'spring', stiffness: 500, damping: 18 }}
      >
        {result.timedOut ? 'Waktu habis' : 'Diputuskan'}
      </motion.span>
      <div className="relative z-[1] text-[12px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
        Kamu memilih
      </div>
      <div className="relative z-[1] mt-1 flex items-baseline gap-2 flex-wrap pr-24">
        <span className="xp-serif text-[22px] sm:text-[24px] leading-tight">{o?.label ?? 'Tidak ada respons'}</span>
        {tone && <span className="h-2 w-2 rounded-full flex-none" style={{ background: tone === 'good' ? '#1f9e66' : tone === 'bad' ? '#d9430c' : '#c98a10' }} aria-hidden />}
      </div>
      {o?.outcome?.text && (
        <p className="relative z-[1] xp-serif text-[14px] leading-snug mt-0.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
          {o.outcome.text}
        </p>
      )}
      {o?.deferred && (
        <div className="relative z-[1] mt-2 pt-2 border-t flex items-center gap-1.5 text-[12px]" style={{ borderColor: 'var(--xp-paper-line)' }}>
          <Clock className="h-3.5 w-3.5 flex-none" aria-hidden />
          <span>
            <b>Nanti.</b> {o.deferred.text || `di ${m.mission.stations[o.deferred.at_station]}`}
          </span>
        </div>
      )}
    </motion.section>
  );
}
