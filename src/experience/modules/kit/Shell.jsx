// PLATFORM · the live shell shared by every live module.
//
// Around the field, the same instruments in the same places, whatever the
// content:
//   top    — LIVE + mission, the sun clock, one hero gauge, the missions list
//   field  — the module's world (map, plant…), with the crisis dock on top
//   bottom — tools you bring into the world (cream cards) + the horizon
// Big tactile cards, one needle instead of a wall of numbers, and a forecast
// you can read at a glance. Content only fills in words and numbers.

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, Sun, Moon, ArrowRight } from 'lucide-react';
import { HoldToCommit } from '../../decisions/HoldToCommit';
import { clockLabel } from './Hud';
import { useFitZoom, fitStyle } from './fit';
import { sfx, haptic } from '../../sound';
import { prefs } from '../../sim/store';
import { voice } from '../../voice/engine';
import { useSayOnShow, useReadAloud } from '../../voice/useVoice';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ */
/* LIVE header: the mission in one line                                */
/* ------------------------------------------------------------------ */
export function LiveTitle({ title, kicker }) {
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="xp-chip h-[22px] flex-none" style={{ color: 'var(--xp-signal)', borderColor: 'rgba(255,91,31,0.5)' }}>
        <span className="h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: 'var(--xp-signal)' }} /> Live
      </span>
      <span className="xp-serif text-[16px] sm:text-[17px] leading-tight truncate" style={{ fontWeight: 500 }} title={kicker}>
        {title}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sun clock: the day really moves                                     */
/* ------------------------------------------------------------------ */
export function SunClock({ cfg, t, duration, night = 0, paused, started, speed, onToggle, onSpeed }) {
  const frac = clamp(t / (duration || 1));
  const a = Math.PI * (1 - frac);
  const x = 50 + 40 * Math.cos(a);
  const y = 46 - 34 * Math.sin(a);
  const day = night < 0.5;
  const body = day ? '#ffb15e' : '#dfe6ff';
  return (
    <div className="flex items-center gap-3">
      <svg width="92" height="50" viewBox="0 0 100 52" aria-hidden className="flex-none">
        <path d="M10,46 A40,34 0 0 1 90,46" fill="none" stroke="rgba(237,232,221,0.32)" strokeDasharray="2 4" />
        <path d={`M10,46 A40,34 0 0 1 ${x.toFixed(1)},${y.toFixed(1)}`} fill="none" stroke={body} strokeOpacity="0.55" strokeWidth="1.5" />
        <line x1="4" y1="46" x2="96" y2="46" stroke="rgba(237,232,221,0.2)" />
        {day && <circle cx={x} cy={y} r="12" fill={body} opacity={0.2} />}
        <circle cx={x} cy={y} r="7" fill={body} style={{ transition: 'cx 0.6s linear, cy 0.6s linear, fill 2s' }} />
      </svg>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          {day ? <Sun className="h-3.5 w-3.5" style={{ color: body }} /> : <Moon className="h-3.5 w-3.5" style={{ color: body }} />}
          <span className="xp-mono text-[21px] font-medium tabular-nums whitespace-nowrap">{clockLabel(cfg, t)}</span>
        </div>
        <div className="mt-1 flex items-center gap-1">
          <button
            className="xp-btn h-7 w-7 p-0 grid place-items-center"
            onClick={onToggle}
            aria-label={paused ? 'Jalankan waktu (spasi)' : 'Jeda (spasi)'}
            title="Spasi"
            style={paused && started ? { borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' } : undefined}
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          </button>
          <div className="flex rounded-full border overflow-hidden" style={{ borderColor: 'var(--xp-line-2)' }} role="radiogroup" aria-label="Kecepatan waktu">
            {[1, 2, 4].map((v, i) => (
              <button
                key={v}
                role="radio"
                aria-checked={speed === v}
                onClick={() => onSpeed(v)}
                className="xp-mono text-[12px] h-6 w-7"
                style={{ background: speed === v ? 'var(--xp-ink)' : 'transparent', color: speed === v ? 'var(--xp-bg)' : 'var(--xp-ink-2)' }}
                title={`Tombol ${i + 1}`}
              >
                {v}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gauge: one needle that says "are we winning?"                       */
/* pos 0..1 across the arc; bands [[from, to, color]] in the same 0..1  */
/* ------------------------------------------------------------------ */
export function Gauge({ pos, value, unit, left, right, bands = [], color = '#62ffb6', sub, label }) {
  const ang = clamp(pos) * 180 - 90;
  const arc = (a0, a1, r) => {
    const p = (a) => [120 + r * Math.cos(((a - 180) * Math.PI) / 180), 108 + r * Math.sin(((a - 180) * Math.PI) / 180)];
    const [x0, y0] = p(a0 * 180);
    const [x1, y1] = p(a1 * 180);
    return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
  };
  return (
    <div className="flex flex-col items-center select-none" role="img" aria-label={`${label ?? ''} ${value} ${unit ?? ''}`}>
      <svg width="200" height="98" viewBox="0 0 240 118">
        <path d={arc(0, 1, 92)} stroke="rgba(237,232,221,0.08)" strokeWidth="12" fill="none" />
        {bands.map(([a, b, c, o], i) => (
          <path key={i} d={arc(a, b, 92)} stroke={c} strokeOpacity={o ?? 0.5} strokeWidth="12" fill="none" />
        ))}
        {Array.from({ length: 13 }, (_, i) => {
          const a = ((i * 15 - 180) * Math.PI) / 180;
          return <line key={i} x1={120 + 78 * Math.cos(a)} y1={108 + 78 * Math.sin(a)} x2={120 + (i % 2 ? 72 : 68) * Math.cos(a)} y2={108 + (i % 2 ? 72 : 68) * Math.sin(a)} stroke="rgba(237,232,221,0.3)" />;
        })}
        <motion.g style={{ originX: '120px', originY: '108px' }} animate={{ rotate: ang }} transition={{ type: 'spring', stiffness: 90, damping: 7, mass: 0.9 }}>
          <path d="M118,108 L120,26 L122,108 Z" fill={color} />
        </motion.g>
        <circle cx="120" cy="108" r="7" fill="#0d0d0c" stroke={color} strokeWidth="2" />
        {left && (
          <text x="4" y="116" fontSize="14" fill="rgba(237,232,221,0.7)">
            {left}
          </text>
        )}
        {right && (
          <text x="236" y="116" fontSize="14" textAnchor="end" fill="rgba(237,232,221,0.7)">
            {right}
          </text>
        )}
      </svg>
      <div className="mt-1.5 text-center leading-none">
        <span className="xp-mono text-[22px] font-medium" style={{ color }}>
          {value}
        </span>
        {unit && (
          <span className="xp-mono text-[12px] ml-1" style={{ color: 'var(--xp-ink-3)' }}>
            {unit}
          </span>
        )}
      </div>
      {sub && <div className="mt-1.5 flex items-center gap-2 xp-mono text-[12px] whitespace-nowrap" style={{ color: 'var(--xp-ink-3)' }}>{sub}</div>}
    </div>
  );
}

/** A small two-sided bar for gauge footers: a | b with a midline. */
export function SplitBar({ a, b, ca = 'var(--xp-stable)', cb = 'var(--xp-signal)', w = 64 }) {
  const tot = Math.max(0.0001, a + b);
  return (
    <span className="relative h-1.5 rounded-full overflow-hidden inline-block" style={{ width: w, background: 'rgba(237,232,221,0.1)' }}>
      <span className="absolute inset-y-0 left-0" style={{ width: `${(a / Math.max(1, tot)) * 100}%`, background: ca, transition: 'width 0.5s' }} />
      <span className="absolute inset-y-0 right-0" style={{ width: `${(b / Math.max(1, tot)) * 100}%`, background: cb, transition: 'width 0.5s' }} />
      <span className="absolute inset-y-0 left-1/2 w-px" style={{ background: 'rgba(237,232,221,0.5)' }} />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Missions: three lines, a dot each                                    */
/* ------------------------------------------------------------------ */
export function Missions({ items, side }) {
  return (
    <ul className={`flex flex-col gap-1 ${side ? 'gap-1.5' : 'items-end'}`}>
      {items.map((o) => {
        const tone = o.failed ? 'var(--xp-signal)' : o.ok ? 'var(--xp-stable)' : 'var(--xp-caution)';
        return (
          <li key={o.id ?? o.label} className={`flex items-center gap-2 ${side ? 'text-[13px] leading-snug' : 'text-[12px] whitespace-nowrap'}`}>
            <span className={side ? 'flex-1' : ''} style={{ color: o.ok ? 'var(--xp-ink-3)' : 'var(--xp-ink)', textDecoration: o.failed ? 'line-through' : 'none' }}>{o.label}</span>
            {o.value != null && (
              <span className="xp-mono text-[12px] min-w-[52px] text-right whitespace-nowrap" style={{ color: o.ok ? 'var(--xp-ink-2)' : tone }}>
                {o.value}
              </span>
            )}
            <span className="h-2 w-2 rounded-full flex-none" style={{ background: tone, boxShadow: o.ok ? 'none' : `0 0 0 3px ${o.failed ? 'rgba(255,91,31,0.2)' : 'rgba(255,194,75,0.16)'}` }} />
          </li>
        );
      })}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Horizon: the time ahead, and the gap you must close                  */
/* series points {t, a, b}: a = what is needed, b = what you have.      */
/* The hatched area is where b falls short of a.                        */
/* ------------------------------------------------------------------ */
export function Horizon({ t, duration, past = [], future = [], ghost, ticks = [], marks = [], legend = { a: 'butuh', b: 'punya' }, status, statusTone, ghostStatus, fmtY }) {
  const W = 1000;
  const H = 74;
  const all = [...past, ...future, ...(ghost ?? [])].flatMap((p) => [p.a, p.b]).filter((v) => Number.isFinite(v));
  const max = Math.max(...all, 0.0001) * 1.08;
  const min = Math.min(...all, max * 0.6) * 0.92;
  const X = (x) => (x / (duration || 1)) * W;
  const Y = (v) => H - ((v - min) / (max - min || 1)) * H;
  const line = (pts, key) => pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p[key]).toFixed(1)}`).join(' ');
  const gap = (pts) => {
    const segs = [];
    let cur = null;
    for (const p of pts) {
      if (p.b < p.a - 1e-9) (cur ??= []).push(p);
      else if (cur) {
        segs.push(cur);
        cur = null;
      }
    }
    if (cur) segs.push(cur);
    return segs
      .filter((seg) => seg.length > 1)
      .map((seg) => `M${X(seg[0].t)},${Y(seg[0].b)} ${seg.map((p) => `L${X(p.t)},${Y(p.a)}`).join(' ')} ${[...seg].reverse().map((p) => `L${X(p.t)},${Y(p.b)}`).join(' ')} Z`)
      .join(' ');
  };
  const short = past.filter((p) => p.b < p.a * 0.985);
  const toneC = statusTone === 'bad' ? 'var(--xp-signal)' : statusTone === 'good' ? 'var(--xp-stable)' : 'var(--xp-ink-2)';
  return (
    <div className="relative h-full min-w-0">
      <div className="absolute inset-x-0 top-0 h-3">
        {ticks.map((k) => (
          <span key={k.t} className={`absolute xp-mono text-[12px] whitespace-nowrap ${k.t <= 0 ? '' : k.t >= duration ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: `${(k.t / duration) * 100}%`, color: 'var(--xp-ink-4)' }}>
            {k.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute left-0 right-0 bottom-0 w-full" style={{ height: 'calc(100% - 16px)' }} aria-label="Cakrawala: ramalan sampai akhir operasi">
        <defs>
          <pattern id="hz-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#ff5b1f" strokeWidth="3" strokeOpacity="0.55" />
          </pattern>
        </defs>
        {ticks.slice(1, -1).map((k) => (
          <line key={k.t} x1={X(k.t)} x2={X(k.t)} y1="0" y2={H} stroke="rgba(237,232,221,0.07)" vectorEffect="non-scaling-stroke" />
        ))}
        {marks.filter((m) => m.span).map((m) => (
          <rect key={`sp${m.t}`} x={X(m.t)} width={Math.max(2, X(m.t + m.span) - X(m.t))} y="0" height={H} fill={m.tone === 'bad' ? 'rgba(255,91,31,0.07)' : 'rgba(143,179,255,0.08)'} />
        ))}
        <rect x="0" y="0" width={X(t)} height={H} fill="rgba(237,232,221,0.03)" />
        {past.length > 1 && <path d={`${line(past, 'a')} L${X(past.at(-1).t)},${H} L${X(past[0].t)},${H} Z`} fill="rgba(237,232,221,0.07)" />}
        {short.map((p) => (
          <rect key={p.t} x={X(p.t) - 1} width="2.5" y={Y(p.a)} height={Math.max(1, Y(p.b) - Y(p.a))} fill="#ff5b1f" opacity="0.8" />
        ))}
        {past.length > 1 && <path d={line(past, 'b')} fill="none" stroke="#62ffb6" strokeOpacity="0.75" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        {future.length > 1 && (
          <>
            <path d={gap(future)} fill="url(#hz-hatch)" />
            <path d={line(future, 'a')} fill="none" stroke="#ede8dd" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            <path d={line(future, 'b')} fill="none" stroke="#62ffb6" strokeWidth="2" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" />
          </>
        )}
        {ghost?.length > 1 && (
          <>
            <path d={line(ghost, 'b')} fill="none" stroke="#8fb3ff" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <path d={line(ghost, 'a')} fill="none" stroke="#8fb3ff" strokeOpacity="0.6" strokeWidth="1.5" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          </>
        )}
        <line x1={X(t)} x2={X(t)} y1="0" y2={H} stroke="#ede8dd" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {marks.map((m, i) => {
        const I = m.icon;
        // marks closer than ~14% of the axis keep their icon (with tooltip) and drop text to prevent tick collisions
        const crowded = marks.some((o, j) => j !== i && Math.abs(o.t - m.t) < duration * 0.14 && (j < i || !o.text));
        return (
          <div
            key={`m${m.t}${m.text}`}
            className="absolute top-3.5 -translate-x-1/2 flex items-center gap-1 xp-mono text-[12px] pointer-events-none whitespace-nowrap"
            style={{ left: `${clamp(m.t / duration) * 100}%`, color: m.tone === 'bad' ? 'var(--xp-signal)' : m.tone === 'info' ? 'var(--xp-info)' : m.tone === 'good' ? 'var(--xp-stable)' : 'var(--xp-ink-3)' }}
            title={m.text}
          >
            {I && <I className="h-3 w-3" />}
            {!crowded && <span className="hidden 2xl:inline">{m.text}</span>}
          </div>
        );
      })}
      <div className="absolute inset-x-0 -bottom-5 flex items-center justify-between gap-2 xp-mono text-[12px] min-w-0">
        <div className={`items-center gap-2.5 shrink-0 ${ghost ? 'hidden sm:flex' : 'flex'}`} style={{ color: 'var(--xp-ink-3)' }}>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-3 border-t border-dashed" style={{ borderColor: '#ede8dd' }} /> {legend.a}
          </span>
          <span className="flex items-center gap-1 whitespace-nowrap">
            <span className="w-3 border-t-2 border-dashed" style={{ borderColor: '#62ffb6' }} /> {legend.b}
          </span>
          {fmtY && <span className="hidden sm:inline whitespace-nowrap">{fmtY}</span>}
        </div>
        <div className="ml-auto text-right truncate min-w-0" style={{ color: ghost ? '#8fb3ff' : toneC }}>
          {ghost ? ghostStatus : status}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toolbox: things you bring into the world (cream cards)               */
/* item {id, icon, title, sub, kind:'drag'|'tap'|'hint', disabled, hot}  */
/* ------------------------------------------------------------------ */
export function Toolbox({ items, onDragStart, onTap, onHover }) {
  return (
    // every card stays on screen: when the row is full the cards wrap to a second row (phones: two per row)
    <div className="flex flex-wrap items-stretch gap-2 pb-1 -mb-1">
      {items.map((item) => {
        const I = item.icon;
        if (item.kind === 'hint')
          return (
            <div key={item.id} className="hidden 2xl:flex items-center gap-2 pl-2.5 pr-3 rounded-[12px] border shrink-0" style={{ borderColor: 'var(--xp-line-2)' }}>
              {I && <I className="h-4 w-4" style={{ color: 'var(--xp-ink-2)' }} />}
              <span className="text-[12px] leading-tight" style={{ color: 'var(--xp-ink-2)' }}>
                {item.title}
                {item.sub && (
                  <>
                    <br />
                    {item.sub}
                  </>
                )}
              </span>
            </div>
          );
        return (
          <motion.button
            key={item.id}
            type="button"
            disabled={!!item.disabled}
            onPointerDown={(e) => item.kind === 'drag' && !item.disabled && onDragStart?.(e, item)}
            onClick={() => item.kind === 'tap' && !item.disabled && onTap?.(item)}
            onPointerEnter={() => !item.disabled && onHover?.(item)}
            onPointerLeave={() => onHover?.(null)}
            whileHover={item.disabled ? undefined : { y: -3 }}
            whileTap={item.disabled ? undefined : { scale: 0.97 }}
            className="xp-paper relative text-left pl-2 pr-3 py-1.5 flex items-center gap-2 touch-none disabled:opacity-60 min-w-0 grow basis-[calc(50%-4px)] sm:grow-0 sm:basis-auto sm:shrink-0"
            style={{ cursor: item.disabled ? 'default' : item.kind === 'drag' ? 'grab' : 'pointer', outline: item.hot ? '2px solid var(--xp-caution)' : 'none', outlineOffset: 2 }}
            aria-label={`${item.title}. ${item.sub ?? ''}`}
          >
            <span className="relative z-[1] grid place-items-center h-8 w-8 rounded-md shrink-0" style={{ background: item.accent ?? 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
              {I && <I className="h-4 w-4" />}
            </span>
            <span className="relative z-[1] leading-tight min-w-0">
              <span className="block text-[12px] font-bold sm:whitespace-nowrap">{item.title}</span>
              {item.sub && (
                <span className="block xp-mono text-[12px] sm:whitespace-nowrap" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {item.sub}
                </span>
              )}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Crisis: the world stops, three big cards, a hold to commit           */
/* it {key, kicker, title, body, seconds, options:[{id,kicker,label,     */
/*     description, hint}]}                                              */
/* ------------------------------------------------------------------ */
export function Crisis({ it, onChoose, onHover, selfLabel = 'Atur sendiri di peta' }) {
  const [pick, setPick] = useState(null);
  const total = it.seconds ?? 25;
  const [left, setLeft] = useState(total);
  const chose = useRef(false);
  const titleId = useRef(null);
  const choose = (id) => {
    if (chose.current) return;
    chose.current = true;
    onChoose(id);
    // answered: the rest of the call gives way to the world's answer, which onChoose just queued behind it
    voice.cancel(titleId.current);
  };
  useEffect(() => {
    sfx.alarm?.();
    haptic?.([20, 40, 20]);
    // the interrupt is an anchor right after the alarm (critical, P0): the
    // track's person calls it in (??=: StrictMode's second run would get null,
    // said < 20 s ago; keep the first id). The read-aloud reads the body.
    titleId.current ??= voice.say(it.title, { by: 'announcer', pri: 0, delay: 300 });
    if (prefs.noTimer) return undefined;
    const iv = setInterval(() => setLeft((l) => Math.max(0, l - 0.1)), 100);
    return () => clearInterval(iv);
    // one dock per crisis (keyed by the host): read once at mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useReadAloud([it.title, it.body]);
  useEffect(() => {
    if (left <= 0) choose(pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left <= 0]);
  useEffect(() => {
    onHover?.(pick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);
  return (
    <motion.div
      className="absolute left-2 right-2 bottom-2 z-30 flex flex-col max-h-[calc(100%-16px)]"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 30, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 24 }}
      role="alertdialog"
      aria-label={it.title}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="rounded-[16px] border flex flex-col max-h-full min-h-0 overflow-hidden" style={{ background: 'rgba(14,14,13,0.97)', borderColor: 'rgba(255,91,31,0.55)', boxShadow: '0 -20px 60px rgba(0,0,0,0.55)' }}>
        <div className="flex-none flex items-center gap-3 px-3 pt-3 pb-1.5 sm:px-4 sm:pt-4 sm:pb-2">
          <span className="xp-chip flex-none" style={{ color: 'var(--xp-signal)', borderColor: 'var(--xp-signal)' }}>
            {it.kicker}
          </span>
          <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: 'var(--xp-line-2)' }}>
            <div className="h-full" style={{ width: `${(left / total) * 100}%`, background: left < 8 ? 'var(--xp-signal)' : 'var(--xp-ink-2)', transition: 'width 0.1s linear' }} />
          </div>
          <span className="xp-mono text-[13px] tabular-nums flex-none" data-testid="crisis-timer" style={{ color: left < 8 ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
            {prefs.noTimer ? 'dijeda' : `${Math.ceil(left)} dtk`}
          </span>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto xp-noscroll px-3 pb-3 pt-1 sm:px-4 sm:pb-4">
          <div className="grid gap-2.5 sm:gap-3 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] items-start">
            <div>
              <h3 className="xp-serif text-[18px] sm:text-[22px] leading-tight">{it.title}</h3>
              <p className="text-[14px] mt-1 leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                {it.body}
              </p>
              {it.unhandled?.text && (
                <p className="text-[13px] mt-1 leading-snug" style={{ color: 'var(--xp-caution)' }}>
                  Kalau dibiarkan: {it.unhandled.text.replace(/^./, (c) => c.toLowerCase())}.
                </p>
              )}
            </div>
            <div className={`grid gap-1.5 sm:gap-2 ${it.options.length >= 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
              {it.options.map((o) => (
                <motion.button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    sfx.lift();
                    setPick(pick === o.id ? null : o.id);
                  }}
                  aria-pressed={pick === o.id}
                  className="xp-paper relative text-left px-3 py-2.5"
                  animate={{ y: pick === o.id ? -5 : 0, opacity: pick && pick !== o.id ? 0.6 : 1 }}
                  whileHover={{ y: pick === o.id ? -5 : -2 }}
                  style={{ outline: pick === o.id ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3 }}
                >
                  <span className="relative z-[1] block text-[15px] font-bold leading-tight" style={{ fontVariationSettings: "'wdth' 86" }}>
                    {o.label}
                  </span>
                  <span className="relative z-[1] block text-[13px] leading-snug mt-1" style={{ color: 'var(--xp-paper-ink-2)' }}>
                    {o.description}
                  </span>
                  {pick === o.id && o.hint && (
                    <span className="relative z-[1] block text-[13px] font-semibold leading-snug mt-1.5" style={{ color: 'var(--xp-paper-ink)' }}>
                      {o.hint}
                    </span>
                  )}
                </motion.button>
              ))}
            </div>
          </div>
          <div className="mt-2.5 flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
            <div className="flex-1 w-full">
              <HoldToCommit ready={!!pick} label={`Perintahkan: ${it.options.find((o) => o.id === pick)?.label ?? ''}`} hint="Pilih satu perintah" onCommit={() => choose(pick)} global={false} />
            </div>
            <button className="xp-btn xp-btn-ghost h-11 text-[14px]" onClick={() => choose(null)}>
              {selfLabel}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Coach: the world waits until you are ready                           */
/* ------------------------------------------------------------------ */
export function Coach({ kicker = 'Sebelum mulai', dispatch, tips = [], note, line, onStart, startLabel = 'Jalankan waktu' }) {
  // the card fits the field it sits on (zoomed down when the field is short), never cut
  const box = useRef(null);
  const card = useRef(null);
  const zoom = useFitZoom(box, card, { floor: 0.55, desktopOnly: false, pad: 24 });
  // `line` (the pack's mission) is an anchor as the card settles (narrator P2,
  // silent unless the track speaks there); the read-aloud reads the card
  useSayOnShow(line, { by: 'narrator', pri: 2, delay: 400 });
  const str = (x) => (typeof x === 'string' ? x : '');
  useReadAloud([str(dispatch), ...tips.map((t) => (str(t.k) && str(t.v) ? `${t.k}. ${t.v}` : str(t.v))), str(note)]);
  return (
    <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'rgba(8,8,7,0.55)' }} />
      <div ref={box} className="absolute inset-0 flex justify-center p-3 overflow-y-auto xp-noscroll">
        <motion.div
          ref={card}
          className="w-[min(460px,100%)] rounded-[16px] border p-5 my-auto"
          style={{ background: 'rgba(14,14,13,0.98)', borderColor: 'var(--xp-line-2)', ...fitStyle(zoom) }}
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.15 }}
        >
          <div className="xp-kicker">{kicker}</div>
          <p className="xp-serif text-[17px] leading-snug mt-2">{dispatch}</p>
          <ul className="mt-3 space-y-2 text-left text-[14px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
            {tips.map((t) => (
              <li key={t.k}>
                <span className="font-semibold" style={{ color: 'var(--xp-ink)' }}>
                  {t.k}.
                </span>{' '}
                {t.v}
              </li>
            ))}
          </ul>
          {note && (
            <p className="text-[13px] mt-3" style={{ color: 'var(--xp-ink-2)' }}>
              {note}
            </p>
          )}
          <button className="xp-btn xp-btn-solid w-full h-12 mt-4 text-[14px]" onClick={onStart} autoFocus>
            <Play className="h-4 w-4" /> {startLabel}
          </button>
          <div className="hidden lg:block text-[13px] mt-2" style={{ color: 'var(--xp-ink-3)' }}>
            Spasi untuk jeda, 1 sampai 3 untuk kecepatan
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* End card in the shell's voice                                        */
/* ------------------------------------------------------------------ */
export function Verdict({ kicker, title, tone, line, rows = [], objectives = [], onCommit, commitLabel = 'Lihat akibatnya', onReplay }) {
  // the card fits the field (zoomed down when the field is short), never cut at the top
  const box = useRef(null);
  const card = useRef(null);
  const zoom = useFitZoom(box, card, { floor: 0.55, desktopOnly: false, pad: 32 });
  // focus without scrolling: the card is still being fitted when it lands
  const go = useRef(null);
  useEffect(() => go.current?.focus({ preventScroll: true }), []);
  // `line` (a pack verdict, verbatim; omitted = silent) is heard as the card lands
  useSayOnShow(line, { by: 'narrator', pri: 1, delay: 450 });
  return (
    <motion.div ref={box} className="absolute inset-0 z-40 grid place-items-center p-4 overflow-y-auto xp-noscroll" style={{ background: 'radial-gradient(60% 60% at 50% 50%, rgba(8,8,7,0.55), rgba(8,8,7,0.85))' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div ref={card} className="w-full max-w-[480px] rounded-[18px] border p-4 sm:p-6 text-center" style={{ background: 'rgba(14,14,13,0.97)', borderColor: tone === 'bad' ? 'var(--xp-signal)' : 'var(--xp-line-2)', ...fitStyle(zoom) }} initial={{ scale: 0.94, y: 10 }} animate={{ scale: 1, y: 0 }}>
        <div className="xp-kicker">{kicker}</div>
        <h3 className="xp-serif text-[24px] sm:text-[32px] leading-tight mt-1.5">{title}</h3>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-left">
          {rows.map((r) => (
            <div key={r.label}>
              <dt className="xp-kicker">{r.label}</dt>
              <dd className="xp-mono text-[16px] mt-0.5" style={{ color: r.tone === 'bad' ? 'var(--xp-signal)' : r.tone === 'good' ? 'var(--xp-stable)' : 'var(--xp-ink)' }}>
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
        {objectives.length > 0 && (
          <ul className="mt-4 grid gap-1 text-left">
            {objectives.map((o) => (
              <li key={o.id} className="flex items-center gap-2 text-[13px]">
                <span className="xp-mono text-[12px]" style={{ color: o.done ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
                  {o.done ? '✓' : '✕'}
                </span>
                {o.label}
              </li>
            ))}
          </ul>
        )}
        {onCommit && (
          <button ref={go} className="xp-btn xp-btn-solid w-full h-12 mt-5 text-[15px]" onClick={onCommit}>
            {commitLabel} <ArrowRight className="h-4 w-4" />
          </button>
        )}
        {onReplay && (
          <button className="xp-btn xp-btn-ghost w-full h-10 mt-2 text-[12.5px]" onClick={onReplay}>
            Ulangi
          </button>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Paused badge: the world is waiting for you. */
export function PausedBadge({ text = 'Jeda · beri perintah, lalu lanjutkan', inline }) {
  return (
    <div className={`${inline ? '' : 'absolute left-1/2 -translate-x-1/2 top-3 z-10 '}text-[12px] rounded-full px-3 py-1.5 border pointer-events-none whitespace-nowrap`} style={{ background: 'rgba(14,14,13,0.9)', borderColor: 'var(--xp-caution)', color: 'var(--xp-caution)' }}>
      {text}
    </div>
  );
}
