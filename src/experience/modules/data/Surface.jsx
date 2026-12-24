// PLATFORM · Data (adapter over stage/Readout).
// Numbers followed by one question they can answer. Looking at a chart leaves
// little behind; saying what it means, and being told where to look if wrong,
// does. `pack.question = { ask, options: [{ id, label }], answer, look, why }`.

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { sfx, haptic } from '../../sound';
import { Readout } from '../../stage/Readout';
import { ModuleStage } from '../kit/Frame';
import './data.css';

const STATE = {
  stable: ['stabil', 'var(--xp-stable)'],
  warning: ['waspada', 'var(--xp-caution)'],
  critical: ['kritis', 'var(--xp-signal)'],
  unknown: ['belum pasti', 'var(--xp-ink-3)'],
  predicted: ['ramalan', 'var(--xp-info)'],
};

/** Confluence data point → the Readout payload. */
const toReadout = (d) => ({
  title: d.series && d.unit && d.unit !== '%' ? `${d.title ?? d.label} (${d.unit})` : d.title ?? d.label,
  visualization_type: d.display_mode === 'meter' ? 'metric' : d.display_mode,
  unit: d.series && d.unit !== '%' ? undefined : d.unit,
  unit_in_rows: true,
  value: d.value,
  delta: d.delta,
  tone: d.state_label === 'critical' ? 'bad' : d.state_label === 'stable' ? 'good' : d.tone,
  chart: d.series ? { x_key: 'label', y_key: 'value', data: d.series } : undefined,
  rows: d.rows,
  columns: d.columns,
});

export default function Surface({ pack, mode = 'lab', onComplete }) {
  const points = (pack.data_points ?? []).filter((d) => !d.hidden || pack.visibility_rule !== 'partial');
  const q = pack.question;
  const [said, setSaid] = useState(null);
  const [open, setOpen] = useState(null);
  const touched = useRef(false);
  const sent = useRef(false);
  // answering is finishing: the chart that holds the answer lights up, and the
  // explanation follows without another button
  const answer = (id) => {
    if (said != null) return;
    setSaid(id);
    setOpen(q.look ?? null);
    document.getElementById(`data-${q.look}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    id === q.answer ? sfx.take(3) : sfx.loss();
    haptic(id === q.answer ? [10, 24, 14] : 12);
    setTimeout(() => done(id), 420);
  };
  const done = (id = said) => {
    if (sent.current) return;
    sent.current = true;
    onComplete?.({
      module_type: 'data',
      feature_type: 'data',
      action_data: { displayed_data_ids: points.map((d) => d.id), display_mode: pack.display_mode ?? (points.length > 1 ? 'custom' : points[0]?.display_mode ?? 'metric'), user_interacted: touched.current || id != null, ...(q && { answer: { option_id: id, correct: id === q.answer } }) },
      captured_at: new Date().toISOString(),
    });
  };
  const grid = (
    <div className="grid gap-3 sm:grid-cols-2">
      {points.map((d, i) => {
        const [label, color] = STATE[d.state_label] ?? STATE.unknown;
        return (
          <motion.button
            key={d.id}
            id={`data-${d.id}`}
            type="button"
            className="text-left min-w-0"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.12 }}
            onClick={() => {
              touched.current = true;
              sfx.lift();
              setOpen(open === d.id ? null : d.id);
            }}
            aria-expanded={open === d.id}
          >
            <div className="relative" style={{ outline: said != null && q?.look === d.id ? '2px solid var(--xp-stable)' : open === d.id ? '1px solid var(--xp-line-3)' : 'none', borderRadius: 14 }}>
              <span className="absolute right-3 top-2.5 z-[1] text-[12px] flex items-center gap-1.5" style={{ color }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} /> {label}
              </span>
              <Readout module={{ payload: toReadout(d) }} />
            </div>
            {open === d.id && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="px-1 pt-2 text-[14px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                {d.note && <p>{d.note}</p>}
                <p className="text-[13px] mt-1" style={{ color: 'var(--xp-ink-2)' }}>
                  Data {d.freshness ?? 'baru saja'}
                </p>
              </motion.div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
  if (mode === 'dock' || mode === 'arena') return grid;
  return (
    <ModuleStage
      title={pack.title}
      prompt={pack.context}
      footer={
        q ? (
          <div className="dt-ask">
            <h2>{q.ask}</h2>
            <div>
              {q.options.map((o) => (
                <button key={o.id} type="button" disabled={said != null} onClick={() => answer(o.id)} data-right={(said != null && o.id === q.answer) || undefined} data-off={(said != null && o.id !== q.answer && o.id !== said) || undefined}>
                  {o.label}
                  {said != null && o.id === q.answer && <Check className="h-5 w-5 flex-none" aria-label="Benar" />}
                  {said === o.id && o.id !== q.answer && <small>jawabanmu</small>}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <button type="button" className="xp-btn xp-btn-solid min-h-[50px] px-6 text-[15px]" onClick={() => done()}>
              Lanjut <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )
      }
    >
      {grid}
    </ModuleStage>
  );
}
