import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Minus, Plus } from 'lucide-react';
import { payloadOf } from '../model';
import { sfx } from '../sound';

// Original calm monochrome stone/cream palette so only delta/direction indicators (and critical markers) stand out.
const PALETTE = ['#ece6d8', '#bdb6a6', '#8e8878', '#5f5b51', '#45423b', '#d8cfb8'];
const INK_ON = ['#1a1915', '#1a1915', '#0d0d0c', '#ede8dd', '#ede8dd', '#1a1915'];
const HATCH_CRIT = 'repeating-linear-gradient(-45deg, rgba(255,91,31,0.42) 0 5px, transparent 5px 10px)';

const fmt = (n) => Number(n).toLocaleString('id-ID');

/** What this amount buys right now: `levels: [[from, text], …]`, lowest first. */
const levelOf = (b, v) => b.levels?.reduce((t, [from, text]) => (v >= from ? text : t), b.levels[0][1]) ?? b.hint;

/** Where the level `v` stands on begins, and where the next one begins (null at the top). */
const floorOf = (b, v) => b.levels.reduce((f, [from]) => (v >= from ? from : f), b.min ?? 0);
const nextOf = (b, v) => b.levels.find(([from]) => from > v)?.[0] ?? null;

/**
 * Content that says what each amount buys moves from one consequence to the
 * next: a tap that changes nothing but a number is a wasted tap. The money
 * comes first from whoever holds more than their own level needs.
 */
function jump(bars, values, id, dir) {
  const me = bars.find((b) => b.id === id);
  const others = bars.filter((b) => b.id !== id);
  const lo = (b) => b.min ?? 0;
  const v = { ...values };
  if (dir > 0) {
    let need = (nextOf(me, v[id]) ?? v[id] + (me.step ?? 1)) - v[id];
    const take = (b, max) => {
      const n = Math.max(0, Math.min(need, max));
      v[b.id] -= n;
      v[id] += n;
      need -= n;
    };
    for (const b of others) take(b, v[b.id] - Math.max(lo(b), floorOf(b, v[b.id])));
    for (const b of [...others].sort((x, y) => v[y.id] - v[x.id])) take(b, v[b.id] - lo(b));
    return v;
  }
  const f = floorOf(me, v[id]);
  const to = Math.max(lo(me), v[id] > f ? f : floorOf(me, f - 1));
  const free = v[id] - to;
  if (free <= 0) return v;
  // it goes where it buys something, else to whoever has least
  const gap = (b) => (nextOf(b, v[b.id]) ?? Infinity) - v[b.id];
  const best = [...others].filter((b) => gap(b) <= free).sort((x, y) => gap(y) - gap(x))[0] ?? [...others].sort((x, y) => v[x.id] - v[y.id])[0];
  v[id] = to;
  v[best.id] += free;
  return v;
}

function zoneOf(th, v) {
  if (!th) return null;
  if (th.critical && (v <= th.critical[0] || v >= th.critical[1])) return 'critical';
  if (th.tense && (v <= th.tense[0] || v >= th.tense[1])) return 'tense';
  return 'safe';
}

/**
 * Adjustable bar.
 *  linked mode → ONE bar split by draggable dividers. The total can never be
 *                wrong, so the player only thinks about proportion.
 *  free mode   → mixer faders, one per channel.
 */
export function SplitBar({ module, onChange, onPreview }) {
  const p = payloadOf(module);
  const bars = p.bars ?? [];
  const linked = p.mode === 'linked' && p.total;
  const [initialValues] = useState(() => {
    const init = Object.fromEntries(bars.map((b) => [b.id, b.default ?? b.min ?? 0]));
    if (linked) {
      const sum = Object.values(init).reduce((a, b) => a + b, 0);
      if (sum !== p.total && bars.length) init[bars.at(-1).id] += p.total - sum;
    }
    return init;
  });
  const [values, setValues] = useState(initialValues);
  const [touched, setTouched] = useState(false);
  const raf = useRef(0);

  const publish = (next, mark = true) => {
    setValues(next);
    if (mark) setTouched(true);
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      onChange?.({ values: next });
      onPreview?.({ values: next });
    });
  };

  // Defaults are a valid decision, unless the content says they are somebody's
  // proposal: then the player has to move it or take it knowingly.
  useEffect(() => {
    if (p.require_touch) return;
    onChange?.({ values });
    onPreview?.({ values });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`w-full mx-auto px-0.5 ${p.quiet ? '' : 'max-w-[760px] sm:px-4'}`}>
      {p.prompt && <p className="xp-kicker text-center mb-3">{p.prompt}</p>}
      {p.require_touch && !touched && (
        <p className="mb-2 flex flex-wrap items-center gap-x-3 text-[14px]" style={{ color: 'var(--xp-ink-2)' }}>
          Ini {p.proposal}.
          <button type="button" className="underline underline-offset-4 min-h-[32px]" style={{ color: 'var(--xp-ink)' }} onClick={() => publish(values)}>
            Pakai apa adanya
          </button>
        </p>
      )}
      {linked ? <Linked quiet={p.quiet} bars={bars} values={values} initial={initialValues} total={p.total} unit={p.unit} onChange={publish} touched={touched} /> : <Faders bars={bars} values={values} initial={initialValues} unit={p.unit} onChange={publish} />}
    </div>
  );
}

function Linked({ quiet, bars, values, initial, total, unit, onChange, touched }) {
  const track = useRef(null);
  const [drag, setDrag] = useState(null);
  const [hover, setHover] = useState(null);
  const [activeIds, setActiveIds] = useState([]);
  const [liveDir, setLiveDir] = useState({});
  const [critFlash, setCritFlash] = useState({});
  const prevZonesRef = useRef({});
  const dragTrackRef = useRef({ lastX: 0, dir: 0 });
  const clearTimerRef = useRef(0);
  const flashTimersRef = useRef({});
  const step = bars[0]?.step ?? 1;

  const zones = {};
  for (const b of bars) zones[b.id] = zoneOf(b.thresholds, values[b.id] ?? 0);

  useEffect(() => {
    const prev = prevZonesRef.current;
    const nextFlash = {};
    for (const b of bars) {
      const z = zoneOf(b.thresholds, values[b.id] ?? 0);
      if (z === 'critical' && prev[b.id] !== 'critical') {
        nextFlash[b.id] = Date.now();
        clearTimeout(flashTimersRef.current[b.id]);
        flashTimersRef.current[b.id] = setTimeout(() => {
          setCritFlash((cur) => {
            if (!cur[b.id]) return cur;
            const copy = { ...cur };
            delete copy[b.id];
            return copy;
          });
        }, 700);
      }
      prev[b.id] = z;
    }
    if (Object.keys(nextFlash).length) setCritFlash((cur) => ({ ...cur, ...nextFlash }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bars.map((b) => `${b.id}:${values[b.id] ?? 0}`).join('|')]);

  useEffect(() => {
    const timers = flashTimersRef.current;
    return () => {
      clearTimeout(clearTimerRef.current);
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  const pulsePair = (idA, dirA, idB, ms = 650) => {
    clearTimeout(clearTimerRef.current);
    setActiveIds([idA, idB]);
    setLiveDir({ [idA]: dirA, [idB]: -dirA });
    clearTimerRef.current = setTimeout(() => {
      setActiveIds([]);
      setLiveDir({});
    }, ms);
  };

  const bounds = [];
  let acc = 0;
  for (const b of bars) {
    acc += values[b.id] ?? 0;
    bounds.push(acc);
  }

  function moveDivider(i, clientX, viaKey = false) {
    const r = track.current.getBoundingClientRect();
    const raw = ((clientX - r.left) / r.width) * total;
    const prev = i === 0 ? 0 : bounds[i - 1];
    const next = bounds[i + 1];
    const minA = bars[i].min ?? 0;
    const minB = bars[i + 1].min ?? 0;
    const snapped = Math.round(raw / step) * step;
    const b = Math.max(prev + minA, Math.min(next - minB, snapped));
    const leftId = bars[i].id;
    const rightId = bars[i + 1].id;
    const nv = { ...values, [leftId]: b - prev, [rightId]: next - b };
    if (nv[leftId] !== values[leftId]) {
      sfx.tick();
      if (viaKey) pulsePair(leftId, nv[leftId] > values[leftId] ? 1 : -1, rightId, 650);
      onChange(nv);
    }
  }

  function nudge(i, dir) {
    const id = bars[i].id;
    if (bars.every((b) => b.levels)) {
      const next = jump(bars, values, id, dir);
      if (next[id] === values[id]) return;
      const other = bars.filter((b) => b.id !== id).sort((x, y) => Math.abs(next[y.id] - values[y.id]) - Math.abs(next[x.id] - values[x.id]))[0];
      pulsePair(id, dir, other.id, 650);
      onChange(next);
      sfx.tick();
      return;
    }
    const others = bars.filter((b) => b.id !== id);
    if (dir > 0) {
      const donor = [...others].sort((a, b) => values[b.id] - values[a.id])[0];
      if (!donor || values[donor.id] - step < (donor.min ?? 0)) return;
      pulsePair(id, 1, donor.id, 650);
      onChange({ ...values, [id]: values[id] + step, [donor.id]: values[donor.id] - step });
    } else {
      if (values[id] - step < (bars[i].min ?? 0)) return;
      const taker = [...others].sort((a, b) => values[a.id] - values[b.id])[0];
      if (!taker) return;
      pulsePair(id, -1, taker.id, 650);
      onChange({ ...values, [id]: values[id] - step, [taker.id]: values[taker.id] + step });
    }
    sfx.tick();
  }

  const endDrag = () => {
    setDrag(null);
    setActiveIds([]);
    setLiveDir({});
    dragTrackRef.current = { lastX: 0, dir: 0 };
  };

  return (
    <div>
      {!quiet && <div className="flex items-baseline justify-between mb-5">
        <span className="xp-mono text-[12px] ml-auto" style={{ color: 'var(--xp-ink-2)' }}>
          total {fmt(total)} {unit}
        </span>
      </div>}
      <div ref={track} className={`relative h-[66px] sm:h-[70px] rounded-[12px] flex overflow-visible select-none ${quiet ? 'mt-7' : ''}`} style={{ background: 'var(--xp-bg-3)' }}>
        {bars.map((b, i) => {
          const w = ((values[b.id] ?? 0) / total) * 100;
          const color = PALETTE[i % PALETTE.length];
          const ink = INK_ON[i % INK_ON.length];
          const z = zones[b.id];
          const isCrit = z === 'critical';
          const isTense = z === 'tense';
          const dir = liveDir[b.id] ?? 0;
          const isActive = activeIds.includes(b.id);
          const flashing = !!critFlash[b.id];
          const radius = i === 0 ? '12px 0 0 12px' : i === bars.length - 1 ? '0 12px 12px 0' : 0;
          return (
            <motion.div
              key={b.id}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              data-seg={b.id}
              data-zone={z ?? 'none'}
              data-moving={dir > 0 ? 'up' : dir < 0 ? 'down' : undefined}
              className="relative h-full flex flex-col justify-center overflow-visible"
              style={{
                background: color,
                color: ink,
                borderRadius: radius,
                zIndex: isActive ? 3 : isCrit ? 2 : 1,
                filter: isActive ? 'brightness(1.08)' : undefined,
                boxShadow: flashing
                  ? 'inset 0 0 0 2.5px #ff5b1f, 0 0 0 3px rgba(255,91,31,0.45)'
                  : isCrit
                  ? 'inset 0 0 0 2px #ff5b1f'
                  : isActive
                  ? 'inset 0 0 0 2px rgba(255,255,255,0.65), 0 0 14px rgba(255,255,255,0.16)'
                  : isTense
                  ? 'inset 0 0 0 1.5px rgba(255,194,75,0.9)'
                  : i
                  ? 'inset 2px 0 0 rgba(13,13,12,0.55)'
                  : 'none',
              }}
              animate={{ width: `${w}%` }}
              transition={drag != null ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 32 }}
            >
              {/* Clipped inner surface: diagonal hatch for critical + legible label/value */}
              <div className="relative w-full h-full overflow-hidden flex flex-col justify-center px-2 sm:px-3" style={{ borderRadius: radius }}>
                {isCrit && <span aria-hidden className="absolute inset-0 pointer-events-none" style={{ backgroundImage: HATCH_CRIT }} />}
                {isCrit && (
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-1.5 h-4 w-4 rounded-[4px] grid place-items-center"
                    style={{ background: '#170d0a', color: '#ff6a3d', border: '1px solid #ff5b1f' }}
                  >
                    <AlertTriangle className="h-2.5 w-2.5" strokeWidth={2.6} />
                  </span>
                )}
                {isTense && !isCrit && (
                  <span aria-hidden className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full" style={{ background: '#ffc24b', boxShadow: '0 0 0 1.5px rgba(13,13,12,0.7)' }} />
                )}
                {w >= 26 && (
                  <span className="relative z-[1] text-[12px] font-bold truncate sm:hidden" style={{ fontVariationSettings: "'wdth' 85" }}>
                    {b.label}
                  </span>
                )}
                {w >= 14 && (
                  <span className="relative z-[1] hidden sm:block text-[12px] font-bold truncate" style={{ fontVariationSettings: "'wdth' 85" }}>
                    {b.label}
                  </span>
                )}
                {w >= 9 && (
                  <span className="relative z-[1] xp-mono text-[12.5px] sm:text-[13px] font-bold tabular-nums leading-tight">
                    {fmt(values[b.id])}
                  </span>
                )}
              </div>

              {/* Floating pure-symbol ↑ / ↓ indicator above the segment while moving */}
              {dir !== 0 && (
                <motion.span
                  key={`${b.id}-${dir}`}
                  aria-hidden
                  initial={{ opacity: 0, y: dir > 0 ? 4 : -4, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 h-5 min-w-[22px] px-1 rounded-full grid place-items-center xp-mono text-[13px] font-black leading-none shadow-lg"
                  style={{
                    background: '#111110',
                    color: dir > 0 ? '#62ffb6' : '#ff8a5c',
                    border: `1.5px solid ${dir > 0 ? '#62ffb6' : '#ff8a5c'}`,
                  }}
                >
                  {dir > 0 ? '↑' : '↓'}
                </motion.span>
              )}
            </motion.div>
          );
        })}
        {bars.slice(0, -1).map((b, i) => (
          <div
            key={b.id}
            role="slider"
            tabIndex={0}
            aria-label={`Pembatas ${b.label} dan ${bars[i + 1].label}`}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={bounds[i]}
            data-testid={`divider-${i}`}
            className="absolute top-[-8px] bottom-[-8px] w-[30px] -ml-[15px] cursor-ew-resize grid place-items-center touch-none z-[4] group"
            style={{ left: `${(bounds[i] / total) * 100}%` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              clearTimeout(clearTimerRef.current);
              setDrag(i);
              setHover(i);
              setActiveIds([bars[i].id, bars[i + 1].id]);
              setLiveDir({});
              dragTrackRef.current = { lastX: e.clientX, dir: 0 };
            }}
            onPointerMove={(e) => {
              if (drag !== i) return;
              const dt = dragTrackRef.current;
              const dx = e.clientX - dt.lastX;
              if (Math.abs(dx) >= (dt.dir === 0 ? 2 : 3)) {
                const nextDir = dx > 0 ? 1 : -1;
                if (nextDir !== dt.dir) {
                  dt.dir = nextDir;
                  setLiveDir({ [bars[i].id]: nextDir, [bars[i + 1].id]: -nextDir });
                }
                dt.lastX = e.clientX;
              } else if ((dx > 0 && dt.dir === 1) || (dx < 0 && dt.dir === -1)) {
                dt.lastX = e.clientX;
              }
              moveDivider(i, e.clientX);
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                const r = track.current.getBoundingClientRect();
                const pos = ((bounds[i] + (e.key === 'ArrowRight' ? step : -step)) / total) * r.width + r.left;
                moveDivider(i, pos, true);
              }
            }}
          >
            <span
              className="block h-full w-[6px] rounded-full transition-transform"
              style={{
                background: 'var(--xp-ink)',
                boxShadow: '0 0 0 3px var(--xp-bg), 0 4px 12px rgba(0,0,0,0.6)',
                transform: drag === i ? 'scaleX(1.5)' : undefined,
              }}
            />
            {!touched && i === 0 && (
              <motion.span
                className="absolute -bottom-7 text-[12px] font-semibold whitespace-nowrap px-2 py-0.5 rounded"
                style={{ background: 'var(--xp-ink)', color: 'var(--xp-bg)' }}
                animate={{ x: [0, 6, -6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.8 }}
              >
                ⟷ geser
              </motion.span>
            )}
          </div>
        ))}
      </div>
      <div className="h-6 mt-2 flex items-center justify-center">
        {!quiet && (drag ?? hover) != null && bars[drag ?? hover] && (
          <span className="text-[12px]" style={{ color: 'var(--xp-ink-2)' }}>
            {drag != null ? `${bars[drag].label} ⟷ ${bars[drag + 1]?.label}` : bars[hover].label}
          </span>
        )}
      </div>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2" data-testid="splitbar-rows">
        {bars.map((b, i) => {
          const color = PALETTE[i % PALETTE.length];
          const z = zones[b.id];
          const isCrit = z === 'critical';
          const isTense = z === 'tense';
          const dir = liveDir[b.id] ?? 0;
          const isActive = activeIds.includes(b.id);
          const flashing = !!critFlash[b.id];
          const curVal = values[b.id] ?? 0;
          const baseVal = initial?.[b.id] ?? curVal;
          const delta = curVal - baseVal;
          const indTone = dir !== 0 ? (dir > 0 ? 1 : -1) : delta > 0 ? 1 : delta < 0 ? -1 : 0;
          return (
            <li
              key={b.id}
              data-row={b.id}
              data-zone={z ?? 'none'}
              data-delta={delta !== 0 ? delta : undefined}
              data-moving={dir > 0 ? 'up' : dir < 0 ? 'down' : undefined}
              className="relative flex items-center gap-2 rounded-[10px] pl-3 pr-1.5 py-2 border overflow-hidden transition-colors"
              style={{
                borderColor: flashing
                  ? '#ff5b1f'
                  : isCrit
                  ? 'rgba(255,91,31,0.68)'
                  : isActive || hover === i
                  ? 'var(--xp-line-3)'
                  : isTense
                  ? 'rgba(255,194,75,0.4)'
                  : 'var(--xp-line)',
                background: flashing
                  ? 'rgba(255,91,31,0.16)'
                  : isActive
                  ? 'rgba(237,232,221,0.06)'
                  : isCrit
                  ? 'rgba(255,91,31,0.06)'
                  : 'rgba(237,232,221,0.02)',
                boxShadow: flashing ? '0 0 0 2px rgba(255,91,31,0.35)' : undefined,
              }}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              title={b.hint}
            >
              {/* Shared diagonal danger hatch edge for critical rows */}
              {isCrit && (
                <span
                  aria-hidden
                  className="absolute left-0 top-0 bottom-0 w-1.5 pointer-events-none"
                  style={{ backgroundImage: HATCH_CRIT, backgroundColor: 'rgba(255,91,31,0.28)' }}
                />
              )}
              <span className="h-3 w-3 rounded-full shrink-0" style={{ background: color, boxShadow: '0 0 0 1px rgba(0,0,0,0.4)' }} aria-hidden />
              <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-1.5 text-left">
                <span className="text-[14px] font-semibold leading-snug break-words">{b.label}</span>
                {isCrit && <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: '#ff6a3d' }} aria-label="Zona kritis" />}
                {isTense && !isCrit && <span className="h-2 w-2 rounded-full shrink-0" style={{ background: '#ffc24b' }} aria-label="Zona tegang" />}
                {(levelOf(b, curVal) || b.keep != null) && (
                  <span className="basis-full text-[13.5px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                    <motion.span key={levelOf(b, curVal)} initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }} className="inline-block">
                      {levelOf(b, curVal)}
                    </motion.span>
                    {b.keep != null && (curVal > b.keep ? ' naik' : curVal < b.keep ? ' turun' : ' tetap')}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  className="h-10 w-10 shrink-0 grid place-items-center rounded-md hover:bg-white/10 active:scale-95"
                  onClick={() => nudge(i, -1)}
                  aria-label={`Kurangi ${b.label}`}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="xp-mono text-[13px] font-semibold tabular-nums min-w-[34px] text-center" style={{ color: 'var(--xp-ink)' }}>
                  {fmt(curVal)}
                  {quiet && unit && <small className="block text-[12px] font-normal" style={{ color: 'var(--xp-ink-3)' }}>{unit}</small>}
                </span>
                <button
                  type="button"
                  className="h-10 w-10 shrink-0 grid place-items-center rounded-md hover:bg-white/10 active:scale-95"
                  onClick={() => nudge(i, 1)}
                  aria-label={`Tambah ${b.label}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              {/* Dedicated reserved space beside each row's buttons — only this indicator carries up/down color */}
              <span
                className="w-[50px] shrink-0 flex items-center justify-end"
                data-testid={`splitbar-indicator-${b.id}`}
              >
                {(delta !== 0 || dir !== 0) && (
                  <span
                    data-testid={delta !== 0 ? `splitbar-delta-${b.id}` : undefined}
                    className="inline-flex items-center gap-0.5 xp-mono text-[12px] font-bold tabular-nums leading-none px-1.5 py-1 rounded-md border"
                    style={{
                      color: indTone > 0 ? '#62ffb6' : '#ff8a5c',
                      background: indTone > 0 ? 'rgba(98,255,182,0.14)' : 'rgba(255,138,92,0.14)',
                      borderColor: indTone > 0 ? 'rgba(98,255,182,0.45)' : 'rgba(255,138,92,0.45)',
                    }}
                    title={`Perubahan dari nilai awal (${fmt(baseVal)})`}
                  >
                    {dir !== 0 && <span aria-hidden>{dir > 0 ? '↑' : '↓'}</span>}
                    {delta !== 0 && (delta > 0 ? `+${fmt(delta)}` : `−${fmt(Math.abs(delta))}`)}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Faders({ bars, values, initial, unit, onChange }) {
  return (
    <div className="flex justify-center gap-4 sm:gap-8">
      {bars.map((b, i) => {
        const v = values[b.id] ?? 0;
        const baseVal = initial?.[b.id] ?? v;
        const delta = v - baseVal;
        const frac = (v - b.min) / (b.max - b.min || 1);
        const color = PALETTE[i % PALETTE.length];
        const z = zoneOf(b.thresholds, v);
        const isCrit = z === 'critical';
        return (
          <label key={b.id} className="flex flex-col items-center gap-2 w-[72px]">
            <span className="xp-mono text-[14px] flex items-center gap-1" style={{ color: 'var(--xp-ink)' }}>
              {fmt(v)}
              {isCrit && <AlertTriangle className="h-3 w-3" style={{ color: '#ff6a3d' }} aria-label="Zona kritis" />}
            </span>
            <span className="min-h-[20px] flex items-center justify-center -mt-1">
              {delta !== 0 && (
                <span
                  data-testid={`splitbar-delta-${b.id}`}
                  className="xp-mono text-[12px] font-bold tabular-nums leading-none px-1.5 py-0.5 rounded border"
                  style={{
                    color: delta > 0 ? '#62ffb6' : '#ff8a5c',
                    background: delta > 0 ? 'rgba(98,255,182,0.14)' : 'rgba(255,138,92,0.14)',
                    borderColor: delta > 0 ? 'rgba(98,255,182,0.45)' : 'rgba(255,138,92,0.45)',
                  }}
                >
                  {delta > 0 ? `+${fmt(delta)}` : `−${fmt(Math.abs(delta))}`}
                </span>
              )}
            </span>
            <div className="relative h-[120px] w-[38px] rounded-[10px] overflow-hidden" style={{ background: 'var(--xp-bg-3)', boxShadow: isCrit ? 'inset 0 0 0 2px #ff5b1f' : undefined }}>
              <motion.div className="absolute bottom-0 left-0 right-0" style={{ background: color, backgroundImage: isCrit ? HATCH_CRIT : undefined }} animate={{ height: `${frac * 100}%` }} transition={{ duration: 0.12 }} />
              <input
                type="range"
                min={b.min}
                max={b.max}
                step={b.step ?? 1}
                value={v}
                onChange={(e) => onChange({ ...values, [b.id]: Number(e.target.value) })}
                className="absolute inset-0 opacity-0 cursor-ns-resize"
                style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                aria-label={b.label}
              />
            </div>
            <span className="text-[12px] font-semibold text-center leading-tight">{b.label}</span>
            {unit && <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>{unit}</span>}
          </label>
        );
      })}
    </div>
  );
}
