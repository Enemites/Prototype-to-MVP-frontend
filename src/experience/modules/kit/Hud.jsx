// PLATFORM · shared instruments for every live module: clock, notices,
// briefing, the end card. Content only fills in words.

import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play, X, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { HoldToCommit } from '../../decisions/HoldToCommit';
import { sfx } from '../../sound';

export function clockLabel(cfg = {}, t = 0) {
  if (cfg.format === 'day') return `${cfg.label ?? 'Hari'} ${Math.min(cfg.max ?? Infinity, Math.floor(t * (cfg.per ?? 1) + 1e-6) + 1)}`;
  if (cfg.format === 'time') {
    const m = Math.round((cfg.start ?? 0) + t * (cfg.per ?? 1));
    return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
  }
  return `${cfg.label ?? 'Langkah'} ${t}`;
}

export function Clock({ cfg, t, duration, paused, started, speed, onToggle, onSpeed, compact }) {
  const frac = Math.min(1, t / (duration || 1));
  return (
    <div className="flex items-center gap-2.5">
      <button className="mod-icon" onClick={onToggle} aria-label={paused ? 'Jalankan waktu (spasi)' : 'Jeda (spasi)'} title="Spasi" style={paused && started ? { color: 'var(--warn)', borderColor: 'var(--warn)' } : undefined}>
        {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
      </button>
      <div className="leading-none">
        <div className="mod-mono text-[17px] font-medium" aria-live="off">
          {clockLabel(cfg, t)}
        </div>
        <div className="mt-1.5 h-[3px] w-[96px] rounded-full overflow-hidden" style={{ background: 'var(--th-edge)' }}>
          <div className="h-full" style={{ width: `${frac * 100}%`, background: 'var(--th-text-2)', transition: 'width 0.6s linear' }} />
        </div>
      </div>
      {!compact && (
        <div className="flex rounded-md border overflow-hidden" style={{ borderColor: 'var(--th-edge-2)' }} role="radiogroup" aria-label="Kecepatan waktu">
          {[1, 2, 4].map((v, i) => (
            <button key={v} role="radio" aria-checked={speed === v} onClick={() => onSpeed(v)} className="mod-mono text-[12px] h-7 w-8" style={{ background: speed === v ? 'var(--th-text)' : 'transparent', color: speed === v ? 'var(--th-bg)' : 'var(--th-text-2)' }} title={`Tombol ${i + 1}`}>
              {v}×
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SoundToggle() {
  const [on, setOn] = useState(sfx.enabled);
  return (
    <button
      className="mod-icon"
      onClick={() => {
        sfx.setEnabled(!on);
        setOn(!on);
      }}
      aria-label={on ? 'Matikan suara' : 'Nyalakan suara'}
    >
      {on ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
    </button>
  );
}

/** Assist notice: the world paused or slowed itself because something happened. */
export function Notice({ notice, paused, onResume, onClose }) {
  return (
    <AnimatePresence>
      {notice && (
        <motion.div key={notice.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute left-0 right-0 top-3 z-30 flex justify-center px-3 pointer-events-none">
          <div role="status" className="pointer-events-auto flex items-center gap-3 rounded-lg px-3 py-2 max-w-[560px] shadow-2xl" style={{ background: 'var(--th-panel)', border: `1px solid ${notice.kind === 'pause' ? 'var(--bad)' : 'var(--warn)'}` }}>
            <span className="h-2 w-2 rounded-full flex-none th-pulse" style={{ background: notice.kind === 'pause' ? 'var(--bad)' : 'var(--warn)' }} />
            <span className="text-[13px] leading-snug">{notice.text}</span>
            <span className="mod-cap flex-none">{notice.kind === 'pause' ? 'dijeda' : 'diperlambat'}</span>
            {paused ? (
              <button className="mod-btn mod-btn-primary h-7 flex-none" onClick={onResume}>
                <Play className="h-3 w-3" /> Lanjut
              </button>
            ) : (
              <button className="mod-icon flex-none h-6 w-6" onClick={onClose} aria-label="Tutup">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Experience moments (stamps) the system earned — shown in-module in the Lab. */
export function StampToast({ stamp }) {
  return (
    <AnimatePresence>
      {stamp && (
        <motion.div key={stamp.id} initial={{ opacity: 0, scale: 1.3, rotate: -6 }} animate={{ opacity: 1, scale: 1, rotate: -3 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className="absolute right-4 bottom-24 z-30 pointer-events-none">
          <div className="px-3 py-1.5 border-2 rounded" style={{ borderColor: stamp.tone === 'good' ? 'var(--good)' : 'var(--bad)', color: stamp.tone === 'good' ? 'var(--good)' : 'var(--bad)', background: 'rgba(11,14,18,0.85)' }}>
            <div className="mod-mono text-[15px] font-semibold tracking-[0.2em]">{stamp.tier}</div>
            <div className="text-[12px]" style={{ color: 'var(--th-text-2)' }}>
              {stamp.message}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Pre-start card: the situation in two sentences + the three gestures. */
export function Briefing({ kicker, title, brief, gestures, onStart, startLabel = 'Mulai operasi' }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center p-4" style={{ background: 'rgba(5,7,10,0.55)', backdropFilter: 'blur(2px)' }}>
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-[560px] rounded-xl p-5 sm:p-6 mod-panel shadow-2xl">
        <div className="mod-cap">{kicker}</div>
        <h2 className="mt-1.5 text-[22px] sm:text-[26px] font-semibold leading-tight" style={{ fontVariationSettings: "'wdth' 88" }}>
          {title}
        </h2>
        <p className="mt-2.5 text-[14px] leading-relaxed" style={{ color: 'var(--th-text-2)', fontFamily: 'var(--xp-serif)' }}>
          {brief}
        </p>
        <ol className="mt-4 grid gap-2">
          {gestures.map((g, i) => (
            <li key={i} className="flex gap-3 items-start rounded-lg px-3 py-2" style={{ background: 'var(--th-panel-2)' }}>
              <span className="mod-mono text-[12px] mt-0.5 h-5 w-5 grid place-items-center rounded-full flex-none" style={{ border: '1px solid var(--th-edge-2)', color: 'var(--th-text-2)' }}>
                {i + 1}
              </span>
              <span className="text-[13px] leading-snug">
                <b className="font-semibold">{g.verb}</b> <span style={{ color: 'var(--th-text-2)' }}>{g.how}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
          <span className="mod-cap">Spasi = jeda · 1/2/3 = kecepatan</span>
          <button className="mod-btn mod-btn-primary h-9 px-4" onClick={onStart} autoFocus>
            <Play className="h-3.5 w-3.5" /> {startLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/** End of the live phase: what happened, then a hold to hand it back to the arena. */
export function EndCard({ title, verdict, tone, rows, objectives, onCommit, commitLabel = 'Tahan untuk mengirim hasil', onReplay }) {
  return (
    <div className="absolute inset-0 z-40 grid place-items-center p-4" style={{ background: 'rgba(5,7,10,0.6)', backdropFilter: 'blur(2px)' }}>
      <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-[520px] rounded-xl p-5 sm:p-6 mod-panel shadow-2xl">
        <div className="mod-cap">{title}</div>
        <div className="mt-1.5 text-[24px] font-semibold leading-tight" style={{ color: tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : 'var(--th-text)', fontVariationSettings: "'wdth' 88" }}>
          {verdict}
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          {rows.map((r) => (
            <div key={r.label} className="rounded-lg px-3 py-2" style={{ background: 'var(--th-panel-2)' }}>
              <dt className="mod-cap">{r.label}</dt>
              <dd className="mod-mono text-[18px] mt-0.5" style={{ color: r.tone === 'good' ? 'var(--good)' : r.tone === 'bad' ? 'var(--bad)' : 'var(--th-text)' }}>
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
        {objectives?.length > 0 && (
          <ul className="mt-3 grid gap-1">
            {objectives.map((o) => (
              <li key={o.id} className="flex items-center gap-2 text-[13px]">
                <span className="mod-mono text-[12px]" style={{ color: o.done ? 'var(--good)' : 'var(--bad)' }}>
                  {o.done ? '✓' : '✕'}
                </span>
                {o.label}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex items-center gap-3 flex-wrap">
          {onCommit && (
            <div className="flex-1 min-w-[220px]">
              <HoldToCommit ready label={commitLabel} onCommit={onCommit} />
            </div>
          )}
          {onReplay && (
            <button className="mod-btn" onClick={onReplay}>
              Ulangi
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
