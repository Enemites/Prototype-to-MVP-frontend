// PLATFORM · Crisis Interrupt — the host scene.
//
// A small arena the interrupt breaks into: a mission rail (stations as lit
// 3/4 blocks, a token marching along), the vitals as tube meters and the
// resources as coins. Before the interrupt the rail marches; when it lands
// the token stops, a hazard drops onto the rail and the room turns red. While
// a response is looked at, the scene ghosts it (meters, coins at stake, the
// hazard's fate, a deferred marker further down the rail); after the commit
// it happens for real. Content only names things and gives numbers.

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, AlertTriangle } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { fmtDelta, fmtVal, inDanger, isGood } from './model';

const TONE = { good: 'var(--xp-stable)', warn: 'var(--xp-caution)', bad: 'var(--xp-signal)' };
const TONE_HEX = { good: '#62ffb6', warn: '#ffc24b', bad: '#ff5b1f' };

/* ── one station: a lit block in 3/4 view ─────────────────────────── */
function Block({ state, size }) {
  // state: past | here | next | hot | ahead
  const lit = state === 'past' || state === 'here';
  const hot = state === 'hot';
  return (
    <svg width={size} height={size * 0.95} viewBox="0 0 40 38" aria-hidden style={{ opacity: state === 'ahead' ? 0.55 : 1 }}>
      <ellipse cx="20" cy="34" rx="16" ry="3.5" fill="rgba(0,0,0,0.38)" />
      <path d="M20 4 L36 12 L20 20 L4 12 Z" fill="#ece6d8" />
      <path d="M4 12 L20 20 L20 34 L4 26 Z" fill="#cfc7b4" />
      <path d="M36 12 L20 20 L20 34 L36 26 Z" fill="#a9a08c" />
      <path d="M24 21.5 L32 17.5 L32 23.5 L24 27.5 Z" fill={hot ? '#ff5b1f' : lit ? '#ffc24b' : '#3a3530'} className={hot ? 'wm-blink' : state === 'here' ? 'wm-flicker' : ''} />
      <path d="M8 18 L15 21.5 L15 26 L8 22.5 Z" fill={hot ? '#ff8a5c' : lit ? '#ffd98a' : '#4a443c'} opacity="0.85" />
      {hot && <circle cx="20" cy="6" r="2.2" fill="#ff5b1f" className="wm-blink" />}
    </svg>
  );
}

/* ── the mission token ─────────────────────────────────────────────── */
function Token({ color, size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden>
      <ellipse cx="15" cy="26" rx="10" ry="2.6" fill="rgba(0,0,0,0.45)" />
      <ellipse cx="15" cy="18" rx="11" ry="6" fill="#8d846f" />
      <rect x="4" y="13" width="22" height="5" fill="#a9a08c" />
      <ellipse cx="15" cy="13" rx="11" ry="6" fill="#ece6d8" />
      <circle cx="15" cy="13" r="3.4" fill={color} style={{ transition: 'fill 0.4s' }} />
    </svg>
  );
}

/* ── one vital as a tube meter ─────────────────────────────────────── */
function Meter({ v, now, ghost, final, done, bleedTick, bleed, compact }) {
  const span = Math.max(1e-9, v.max - v.min);
  const pct = (x) => Math.max(0, Math.min(100, ((x - v.min) / span) * 100));
  const shown = done ? final : now;
  const target = done ? null : ghost;
  const d = done ? final - now : ghost != null ? ghost - now : 0;
  const has = Math.abs(d) > 1e-9;
  const good = isGood(v, d);
  const danger = inDanger(v, shown);
  const dz = v.danger;
  return (
    <div className="relative min-w-0" aria-label={`${v.label} ${fmtVal(v, shown)}${v.unit ? ` ${v.unit}` : ''}${has ? `, ${done ? 'berubah' : 'ramalan'} ${fmtDelta(v, d)}` : ''}`} role="img">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] leading-tight truncate" style={{ color: 'var(--xp-ink-2)' }}>
          {v.label}
        </span>
        {has && (
          <span className={`xp-mono text-[10.5px] leading-none flex-none ${done ? 'wm-pop' : ''}`} style={{ color: good ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
            {fmtDelta(v, d)}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1 mt-0.5">
        <span className={`xp-mono ${compact ? 'text-[16px]' : 'text-[19px]'} leading-none tabular-nums`} style={{ color: danger ? 'var(--xp-signal)' : 'var(--xp-ink)' }}>
          {fmtVal(v, shown)}
        </span>
        {target != null && has && (
          <span className="xp-mono text-[12px] leading-none" style={{ color: 'var(--xp-info)' }}>
            → {fmtVal(v, target)}
          </span>
        )}
        {v.unit && (
          <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-4)' }}>
            {v.unit}
          </span>
        )}
      </div>
      <div className="relative mt-1.5 h-[7px] rounded-full overflow-hidden" style={{ background: 'rgba(237,232,221,0.08)' }}>
        {dz?.below != null && <span className="absolute inset-y-0 left-0 ci-danger" style={{ width: `${pct(dz.below)}%` }} />}
        {dz?.above != null && <span className="absolute inset-y-0 right-0 ci-danger" style={{ width: `${100 - pct(dz.above)}%` }} />}
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct(shown)}%`, background: danger ? 'var(--xp-signal)' : 'rgba(237,232,221,0.78)', transition: 'width 0.8s cubic-bezier(.2,.9,.3,1.1), background 0.3s' }} />
        {target != null && has && (
          <span
            className="absolute inset-y-0"
            style={{
              left: `${Math.min(pct(now), pct(target))}%`,
              width: `${Math.abs(pct(target) - pct(now))}%`,
              background: good ? 'rgba(98,255,182,0.55)' : 'repeating-linear-gradient(-45deg, rgba(255,91,31,0.85) 0 3px, rgba(255,91,31,0.35) 3px 6px)',
              transition: 'left 0.2s, width 0.2s',
            }}
          />
        )}
        {target != null && has && <span className="absolute inset-y-[-2px] w-[2px]" style={{ left: `calc(${pct(target)}% - 1px)`, background: 'var(--xp-info)' }} />}
      </div>
      {bleed ? (
        <span key={bleedTick} className="wm-rise absolute right-0 top-3 xp-mono text-[12px] font-semibold pointer-events-none" style={{ color: 'var(--xp-signal)' }} aria-hidden>
          {fmtDelta(v, bleed)}
        </span>
      ) : null}
    </div>
  );
}

/* ── resources: coins you can spend ───────────────────────────────── */
function Coins({ r, cost, spent }) {
  const I = glyph(r.glyph);
  const left = r.have - (spent ?? 0);
  return (
    <div className="flex items-center gap-2 min-w-0" aria-label={`${r.label}: ${spent ? `${left} tersisa dari ${r.have}` : `${r.have}`}${cost ? `, respons ini memakai ${cost}` : ''}`} role="img">
      <span className="grid place-items-center h-6 w-6 rounded-md flex-none" style={{ background: 'rgba(237,232,221,0.08)', color: 'var(--xp-ink-2)' }}>
        <I className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <div className="text-[12px] leading-tight truncate" style={{ color: 'var(--xp-ink-3)' }}>
          {r.label}
        </div>
        <div className="flex items-center gap-[5px] mt-1">
          {Array.from({ length: r.have }, (_, i) => {
            const fromEnd = r.have - 1 - i;
            const state = spent != null ? (fromEnd < spent ? 'spent' : 'ok') : cost && fromEnd < cost ? 'at-stake' : 'ok';
            return <span key={i} className="ci-coin" data-state={state} />;
          })}
          {cost > r.have && (
            <span className="xp-mono text-[12px] ml-1" style={{ color: 'var(--xp-signal)' }}>
              butuh {cost}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function Scene({ m, phase, look, chosen, valuesNow, valuesLook, valuesFinal, pressure, compact, reduce, calmFor, padBottom = 16, plain }) {
  const n = m.mission.stations.length;
  const X = (i) => 6 + (Math.max(0, Math.min(n - 1, i)) / (n - 1)) * 88;
  const at = m.mission.at;
  const ev = m.event;
  const hz = ev.at_station - 0.32;
  const stopAt = Math.min(at + 0.42, hz - 0.2);
  const tone = chosen?.outcome?.tone;
  const pos = phase === 'calm' ? stopAt : phase === 'interrupt' ? stopAt : tone === 'good' ? ev.at_station - 0.12 : tone === 'warn' ? hz - 0.14 : Math.max(at + 0.12, stopAt - 0.18);
  const H = compact ? (plain ? 132 : 150) : plain ? 164 : 178;
  const TY = compact ? (plain ? 82 : 86) : plain ? 104 : 112;
  const BS = compact ? 30 : 40;
  const TS = compact ? 24 : 30;
  const ahead = phase === 'done' ? chosen : look;
  const deferred = ahead?.deferred;
  const hzTone = phase === 'done' ? tone : look?.outcome?.tone ?? null;
  const tokenColor = phase === 'calm' ? '#62ffb6' : phase === 'interrupt' ? '#ff5b1f' : TONE_HEX[tone] ?? '#8fb3ff';
  const stationState = (i) => {
    if (phase !== 'calm' && i === ev.at_station && !(phase === 'done' && tone === 'good')) return 'hot';
    if (i <= Math.floor(pos)) return i === Math.floor(pos) ? 'here' : 'past';
    return i === Math.floor(pos) + 1 ? 'next' : 'ahead';
  };
  const hzLabel = phase === 'done' ? chosen?.outcome?.text || ev.tag : ev.tag;
  const EvI = glyph(ev.glyph);
  const HzI = phase === 'done' ? (tone === 'good' ? Check : tone === 'bad' ? AlertTriangle : Clock) : EvI;
  const status =
    phase === 'calm'
      ? { text: m.mission.label, c: 'var(--xp-stable)' }
      : phase === 'interrupt'
        ? { text: 'Interupsi', c: 'var(--xp-signal)' }
        : { text: 'Reaksi terkunci', c: TONE[tone] ?? 'var(--xp-info)' };

  return (
    <motion.div
      className="ci-ground"
      data-phase={phase}
      animate={phase === 'interrupt' && !reduce ? { x: [0, -9, 8, -6, 4, -2, 0] } : { x: 0 }}
      transition={{ duration: 0.5 }}
    >
      <AnimatePresence>
        {phase === 'interrupt' && (
          <motion.div className="absolute inset-x-0 top-0 z-[2] ci-band" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} exit={{ opacity: 0 }} style={{ originX: 0 }} transition={{ duration: reduce ? 0 : 0.35 }} />
        )}
      </AnimatePresence>
      <div className="ci-vignette" style={{ opacity: phase === 'interrupt' ? 0.55 + 0.25 * Math.min(2, pressure.passed.length) : phase === 'done' && tone === 'bad' ? 0.35 : 0 }} />

      {/* top line: status, mission, objective */}
      {!plain && <div className="relative z-[1] flex items-center gap-2 px-3 sm:px-4 pt-3.5 flex-wrap">
        <span className="xp-chip h-[22px] flex-none" style={{ color: status.c, borderColor: status.c }}>
          <span className={`h-1.5 w-1.5 rounded-full ${phase === 'interrupt' ? 'wm-blink' : 'xp-breathe'}`} style={{ background: status.c }} /> {status.text}
        </span>
        {!compact && m.mission.objective && (
          <span className="text-[12px] truncate min-w-0 flex-1" style={{ color: 'var(--xp-ink-3)' }}>
            {m.mission.objective}
          </span>
        )}
        {phase === 'calm' && (
          <span className="ml-auto xp-mono text-[12px] flex items-center gap-1.5" style={{ color: 'var(--xp-ink-3)' }}>
            menuju {m.mission.stations[at + 1]}
            <span className="relative h-1 w-14 rounded-full overflow-hidden" style={{ background: 'rgba(237,232,221,0.1)' }}>
              <motion.span className="absolute inset-y-0 left-0" style={{ background: 'var(--xp-stable)' }} initial={{ width: '0%' }} animate={{ width: '62%' }} transition={{ duration: calmFor, ease: 'linear' }} />
            </span>
          </span>
        )}
      </div>}

      {/* the rail */}
      <div className="relative z-[1] mx-1 sm:mx-3" style={{ height: H }} aria-label={`Lintasan misi: ${m.mission.stations.join(', ')}`} role="img">
        <div className="absolute ci-dash" data-stopped={phase !== 'calm' && !(phase === 'done' && tone !== 'bad') ? 'true' : 'false'} style={{ left: `${X(0)}%`, width: `${X(n - 1) - X(0)}%`, top: TY - 1 }} />
        <motion.div
          className="absolute h-[3px] rounded-full"
          style={{ left: `${X(0)}%`, top: TY - 1.5, background: 'rgba(237,232,221,0.75)' }}
          initial={{ width: `${X(at + 0.05) - X(0)}%` }}
          animate={{ width: `${X(pos) - X(0)}%` }}
          transition={{ duration: phase === 'calm' && !reduce ? calmFor : reduce ? 0 : 0.9, ease: phase === 'calm' ? 'linear' : [0.2, 0.9, 0.3, 1] }}
        />

        {m.mission.stations.map((s, i) => {
          const st = stationState(i);
          return (
            <div key={s + i}>
              <div className="absolute" style={{ left: `${X(i)}%`, top: TY - BS * 0.95 + 2, marginLeft: -BS / 2 }}>
                <Block state={st} size={BS} />
              </div>
              <div
                className="absolute xp-mono text-[12px] whitespace-nowrap truncate text-center"
                style={{
                  left: `${X(i)}%`,
                  top: TY + 9,
                  width: compact ? 64 : 110,
                  marginLeft: compact ? -32 : -55,
                  color: st === 'hot' ? 'var(--xp-signal)' : st === 'here' || st === 'past' ? 'var(--xp-ink-2)' : 'var(--xp-ink-4)',
                }}
              >
                {s}
              </div>
            </div>
          );
        })}

        {/* the hazard the interrupt drops on the rail */}
        <AnimatePresence>
          {phase !== 'calm' && (
            <motion.div
              key="hz"
              className="absolute z-[3]"
              style={{ left: `${X(hz)}%`, top: TY }}
              initial={reduce ? false : { y: -60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 380, damping: 16 }}
            >
              <div className="relative" style={{ marginLeft: -13, marginTop: -13 }}>
                {phase === 'interrupt' && <span className="absolute inset-0 rounded-full ci-ring" style={{ border: `2px solid ${hzTone ? TONE_HEX[hzTone] : '#ff5b1f'}` }} />}
                <span
                  className="relative grid place-items-center h-[26px] w-[26px] rotate-45 rounded-[5px]"
                  style={{
                    background: phase === 'done' ? TONE_HEX[tone] ?? '#8fb3ff' : '#ff5b1f',
                    boxShadow: `0 0 0 3px #221d1a, 0 0 0 ${hzTone && phase !== 'done' ? '5px' : '3px'} ${hzTone ? TONE_HEX[hzTone] : 'transparent'}, 0 8px 18px rgba(0,0,0,0.5)`,
                    transition: 'background 0.4s, box-shadow 0.2s',
                  }}
                >
                  <HzI className="h-3.5 w-3.5 -rotate-45" style={{ color: '#1a1410' }} />
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence mode="wait">
          {phase !== 'calm' && (
            <div key={`bubble-${phase}`} className="absolute z-[4]" style={{ left: `${X(hz)}%`, bottom: H - TY + (compact ? 34 : 46), transform: 'translateX(-50%)' }}>
            <motion.div
              className="relative xp-paper px-2.5 py-1.5"
              style={{ maxWidth: compact ? 168 : 240, width: 'max-content', borderRadius: 10 }}
              initial={reduce ? false : { opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20, delay: phase === 'interrupt' && !reduce ? 0.25 : 0 }}
            >
              <span className="relative z-[1] flex items-center gap-1.5 text-[12px] font-semibold leading-tight">
                <EvI className="h-3.5 w-3.5 flex-none" style={{ color: phase === 'done' ? 'var(--xp-paper-ink-2)' : '#d9430c' }} aria-hidden />
                <span className={phase === 'done' ? 'xp-serif font-normal' : ''}>{hzLabel}</span>
              </span>
              <span className="absolute left-1/2 -bottom-[5px] h-2.5 w-2.5 rotate-45 -translate-x-1/2" style={{ background: 'var(--xp-paper)' }} />
            </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* the mission token */}
        <motion.div
          className="absolute z-[5]"
          style={{ top: TY - TS + 6, marginLeft: -TS / 2 }}
          initial={{ left: `${X(at + 0.05)}%` }}
          animate={{ left: `${X(pos)}%` }}
          transition={phase === 'calm' && !reduce ? { duration: calmFor, ease: 'linear' } : reduce ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 14 }}
        >
          <div className={phase === 'interrupt' ? '' : 'wm-bob'}>
            <Token color={tokenColor} size={TS} />
          </div>
        </motion.div>

        {/* a deferred effect waits further down the rail */}
        <AnimatePresence>
          {deferred && !(plain && compact) && (
            <div
              key={`${ahead.id}-${phase === 'done'}`}
              className="absolute z-[4]"
              style={{ left: `${X(deferred.at_station)}%`, top: TY + (compact ? 26 : 30), transform: deferred.at_station >= n - 1 ? 'translateX(-90%)' : deferred.at_station <= 0 ? 'translateX(-10%)' : 'translateX(-50%)' }}
            >
            <motion.div
              className="flex items-center gap-1.5 rounded-full px-2 py-[3px] xp-mono text-[12px] whitespace-nowrap"
              style={{
                maxWidth: compact ? 150 : 230,
                border: `1px ${phase === 'done' ? 'solid' : 'dashed'} ${TONE_HEX[deferred.tone] ?? '#8fb3ff'}`,
                color: TONE_HEX[deferred.tone] ?? '#8fb3ff',
                background: phase === 'done' ? 'rgba(14,14,13,0.92)' : 'rgba(14,14,13,0.6)',
              }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: phase === 'done' ? 1 : 0.8, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, delay: phase === 'done' && !reduce ? 0.5 : 0 }}
            >
              <Clock className="h-3 w-3 flex-none" aria-hidden />
              <span className="truncate">nanti · {deferred.label}</span>
            </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* vitals and resources */}
      <div className={`relative z-[1] grid gap-x-5 gap-y-3 px-3 sm:px-5 ${compact ? '' : 'pt-1'}`} style={{ paddingBottom: padBottom, gridTemplateColumns: compact ? `repeat(${plain ? Math.min(3, m.vitals.length) : 2}, minmax(0,1fr))` : `repeat(${m.vitals.length}, minmax(0,1fr)) ${m.resources.length ? 'auto' : ''}` }}>
        {m.vitals.map((v) => (
          <Meter
            key={v.id}
            v={v}
            now={valuesNow[v.id]}
            ghost={look && phase === 'interrupt' ? valuesLook?.[v.id] : null}
            final={valuesFinal?.[v.id]}
            done={phase === 'done'}
            bleedTick={pressure.passed.length}
            bleed={phase === 'interrupt' ? pressure.passed.at(-1)?.bleed?.[v.id] : null}
            compact={compact}
          />
        ))}
        {m.resources.length > 0 && (
          <div className={`flex ${compact ? 'col-span-2 flex-row flex-wrap gap-x-5' : 'flex-col pl-5 border-l'} gap-2.5`} style={{ borderColor: 'rgba(237,232,221,0.08)' }}>
            {m.resources.map((r) => (
              <Coins key={r.id} r={r} cost={phase === 'interrupt' ? look?.cost?.[r.id] ?? 0 : 0} spent={phase === 'done' ? chosen?.cost?.[r.id] ?? 0 : null} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
