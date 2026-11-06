import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { payloadOf } from '../model';
import { sfx } from '../sound';

const SHADES = ['#ece6d8', '#bdb6a6', '#8e8878', '#5f5b51', '#45423b', '#d8cfb8'];
const INK_ON = ['#1a1915', '#1a1915', '#0d0d0c', '#ede8dd', '#ede8dd', '#1a1915'];

const fmt = (n) => Number(n).toLocaleString('id-ID');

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
  const [values, setValues] = useState(() => {
    const init = Object.fromEntries(bars.map((b) => [b.id, b.default ?? b.min ?? 0]));
    if (linked) {
      const sum = Object.values(init).reduce((a, b) => a + b, 0);
      if (sum !== p.total && bars.length) init[bars.at(-1).id] += p.total - sum;
    }
    return init;
  });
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

  // Defaults are a valid decision; show their forecast immediately.
  useEffect(() => {
    onChange?.({ values });
    onPreview?.({ values });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="w-full max-w-[760px] mx-auto px-4">
      {p.prompt && <p className="xp-kicker text-center mb-3">{p.prompt}</p>}
      {linked ? <Linked bars={bars} values={values} total={p.total} unit={p.unit} onChange={publish} touched={touched} /> : <Faders bars={bars} values={values} unit={p.unit} onChange={publish} />}
    </div>
  );
}

function Linked({ bars, values, total, unit, onChange, touched }) {
  const track = useRef(null);
  const [drag, setDrag] = useState(null);
  const [hover, setHover] = useState(null);
  const step = bars[0]?.step ?? 1;
  const bounds = [];
  let acc = 0;
  for (const b of bars) {
    acc += values[b.id] ?? 0;
    bounds.push(acc);
  }

  function moveDivider(i, clientX) {
    const r = track.current.getBoundingClientRect();
    const raw = ((clientX - r.left) / r.width) * total;
    const prev = i === 0 ? 0 : bounds[i - 1];
    const next = bounds[i + 1];
    const minA = bars[i].min ?? 0;
    const minB = bars[i + 1].min ?? 0;
    const snapped = Math.round(raw / step) * step;
    const b = Math.max(prev + minA, Math.min(next - minB, snapped));
    const nv = { ...values, [bars[i].id]: b - prev, [bars[i + 1].id]: next - b };
    if (nv[bars[i].id] !== values[bars[i].id]) {
      sfx.tick();
      onChange(nv);
    }
  }

  function nudge(i, dir) {
    const id = bars[i].id;
    const others = bars.filter((b) => b.id !== id);
    if (dir > 0) {
      const donor = [...others].sort((a, b) => values[b.id] - values[a.id])[0];
      if (!donor || values[donor.id] - step < (donor.min ?? 0)) return;
      onChange({ ...values, [id]: values[id] + step, [donor.id]: values[donor.id] - step });
    } else {
      if (values[id] - step < (bars[i].min ?? 0)) return;
      const taker = [...others].sort((a, b) => values[a.id] - values[b.id])[0];
      onChange({ ...values, [id]: values[id] - step, [taker.id]: values[taker.id] + step });
    }
    sfx.tick();
  }

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>
          0
        </span>
        <span className="xp-mono text-[11px]" style={{ color: 'var(--xp-ink-2)' }}>
          total {fmt(total)} {unit} · terbagi habis
        </span>
      </div>
      <div ref={track} className="relative h-[68px] rounded-[12px] flex overflow-visible select-none" style={{ background: 'var(--xp-bg-3)' }}>
        {bars.map((b, i) => {
          const w = ((values[b.id] ?? 0) / total) * 100;
          return (
            <motion.div
              key={b.id}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(null)}
              className="relative h-full overflow-hidden flex flex-col justify-center px-3"
              style={{
                background: SHADES[i % SHADES.length],
                color: INK_ON[i % INK_ON.length],
                borderRadius: i === 0 ? '12px 0 0 12px' : i === bars.length - 1 ? '0 12px 12px 0' : 0,
                boxShadow: i ? 'inset 2px 0 0 var(--xp-bg)' : 'none',
              }}
              animate={{ width: `${w}%` }}
              transition={drag != null ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 30 }}
            >
              {w > 11 && (
                <>
                  <span className="text-[12px] font-semibold truncate" style={{ fontVariationSettings: "'wdth' 85" }}>
                    {b.label}
                  </span>
                  <span className="xp-mono text-[13px] font-medium">{fmt(values[b.id])}</span>
                </>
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
            className="absolute top-[-8px] bottom-[-8px] w-[28px] -ml-[14px] cursor-ew-resize grid place-items-center touch-none z-[2] group"
            style={{ left: `${(bounds[i] / total) * 100}%` }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setDrag(i);
              setHover(i);
            }}
            onPointerMove={(e) => drag === i && moveDivider(i, e.clientX)}
            onPointerUp={() => setDrag(null)}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                e.preventDefault();
                const r = track.current.getBoundingClientRect();
                const pos = ((bounds[i] + (e.key === 'ArrowRight' ? step : -step)) / total) * r.width + r.left;
                moveDivider(i, pos);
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
                className="absolute -bottom-7 xp-mono text-[10px] whitespace-nowrap px-2 py-0.5 rounded"
                style={{ background: 'var(--xp-ink)', color: 'var(--xp-bg)' }}
                animate={{ x: [0, 6, -6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.8 }}
              >
                ⟷ tarik
              </motion.span>
            )}
          </div>
        ))}
      </div>
      <div className="h-6 mt-2 flex items-center justify-center">
        {(drag ?? hover) != null && bars[drag ?? hover] && (
          <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-2)' }}>
            {drag != null ? `${bars[drag].label} ⟷ ${bars[drag + 1]?.label}` : `${bars[hover].label}${bars[hover].hint ? ` · ${bars[hover].hint}` : ''}`}
          </span>
        )}
      </div>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {bars.map((b, i) => (
          <li
            key={b.id}
            className="flex items-center gap-1 rounded-lg px-1 py-1.5 border"
            style={{ borderColor: hover === i ? 'var(--xp-line-3)' : 'var(--xp-line)' }}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            title={b.hint}
          >
            <button type="button" className="h-7 w-7 shrink-0 grid place-items-center rounded hover:bg-white/5" onClick={() => nudge(i, -1)} aria-label={`Kurangi ${b.label}`}>
              <Minus className="h-3 w-3" />
            </button>
            <div className="min-w-0 flex-1 text-center leading-tight">
              <div className="flex items-center justify-center gap-1.5">
                <span className="h-2 w-2 rounded-[2px] shrink-0" style={{ background: SHADES[i % SHADES.length] }} />
                <span className="text-[11.5px] font-semibold truncate">{b.label}</span>
              </div>
              <div className="xp-mono text-[12px] mt-0.5">
                {fmt(values[b.id])}
                <span style={{ color: 'var(--xp-ink-3)' }}> {unit}</span>
              </div>
            </div>
            <button type="button" className="h-7 w-7 shrink-0 grid place-items-center rounded hover:bg-white/5" onClick={() => nudge(i, 1)} aria-label={`Tambah ${b.label}`}>
              <Plus className="h-3 w-3" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Faders({ bars, values, unit, onChange }) {
  return (
    <div className="flex justify-center gap-4 sm:gap-8">
      {bars.map((b) => {
        const v = values[b.id] ?? 0;
        const frac = (v - b.min) / (b.max - b.min || 1);
        return (
          <label key={b.id} className="flex flex-col items-center gap-2 w-[72px]">
            <span className="xp-mono text-[14px]">{fmt(v)}</span>
            <div className="relative h-[120px] w-[38px] rounded-[10px] overflow-hidden" style={{ background: 'var(--xp-bg-3)' }}>
              <motion.div className="absolute bottom-0 left-0 right-0" style={{ background: 'var(--xp-paper)' }} animate={{ height: `${frac * 100}%` }} transition={{ duration: 0.12 }} />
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
            <span className="text-[11.5px] font-semibold text-center leading-tight">{b.label}</span>
            {unit && <span className="xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>{unit}</span>}
          </label>
        );
      })}
    </div>
  );
}
