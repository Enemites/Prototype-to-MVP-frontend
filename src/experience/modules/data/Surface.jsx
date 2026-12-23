// PLATFORM · Data (adapter over stage/Readout).
// Numbers followed by one question they can answer. Looking at a chart leaves
// little behind; saying what it means, and being told where to look if wrong,
// does. `pack.question = { ask, options: [{ id, label }], answer, look, why }`.

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { sfx } from '../../sound';
import { Readout } from '../../stage/Readout';
import { ModuleStage } from '../kit/Frame';

const STATE = {
  stable: ['stabil', 'var(--xp-stable)'],
  warning: ['waspada', 'var(--xp-caution)'],
  critical: ['kritis', 'var(--xp-signal)'],
  unknown: ['belum pasti', 'var(--xp-ink-3)'],
  predicted: ['ramalan', 'var(--xp-info)'],
};
const SOURCE = { arena: 'keadaan realm', ai: 'inferensi AI', simulation: 'simulasi', history: 'riwayat' };

/** Confluence data point → the Readout payload. */
const toReadout = (d) => ({
  title: d.title ?? d.label,
  visualization_type: d.display_mode === 'meter' ? 'metric' : d.display_mode,
  unit: d.unit,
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
  const answer = (id) => {
    setSaid(id);
    setOpen(q.look ?? null);
    (id === q.answer ? sfx.good : sfx.tick)?.();
  };
  const touched = useRef(false);
  const sent = useRef(false);
  const done = () => {
    if (sent.current) return;
    sent.current = true;
    onComplete?.({
      module_type: 'data',
      feature_type: 'data',
      action_data: { displayed_data_ids: points.map((d) => d.id), display_mode: pack.display_mode ?? (points.length > 1 ? 'custom' : points[0]?.display_mode ?? 'metric'), user_interacted: touched.current || said != null, ...(q && { answer: { option_id: said, correct: said === q.answer } }) },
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
            type="button"
            className="text-left min-w-0"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.12 }}
            onClick={() => {
              touched.current = true;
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
                  Dari {SOURCE[d.source] ?? d.source ?? 'sumber lain'}, {d.freshness ?? 'baru saja'}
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
        <div className="flex justify-center">
          <button className={`xp-btn ${q && said == null ? 'xp-btn-ghost' : 'xp-btn-solid'} min-h-[50px] px-6 text-[15px]`} onClick={done}>
            {q && said == null ? 'Lewati pertanyaan' : 'Lanjut'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      }
    >
      {grid}
      {q && (
        <section className="mt-6" aria-live="polite">
          <h2 className="text-[17px] font-bold">{q.ask}</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {q.options.map((o) => {
              const right = said != null && o.id === q.answer;
              return (
                <button
                  key={o.id}
                  type="button"
                  disabled={said != null}
                  onClick={() => answer(o.id)}
                  className="min-h-[52px] rounded-[12px] border px-4 py-2 text-left text-[15px] font-semibold flex items-center gap-2"
                  style={{ borderColor: right ? 'var(--xp-stable)' : 'var(--xp-line-3)', opacity: said != null && !right && said !== o.id ? 0.55 : 1 }}
                >
                  <span className="flex-1">{o.label}</span>
                  {right && <Check className="h-4 w-4 flex-none" style={{ color: 'var(--xp-stable)' }} aria-label="Benar" />}
                  {said === o.id && !right && <span className="text-[13px] font-normal" style={{ color: 'var(--xp-ink-2)' }}>jawabanmu</span>}
                </button>
              );
            })}
          </div>
          {said != null && (
            <p className="mt-3 max-w-[640px] text-[15px] leading-[1.5]">
              <b>{said === q.answer ? 'Betul. ' : 'Belum tepat. '}</b>
              {q.why}
            </p>
          )}
        </section>
      )}
    </ModuleStage>
  );
}
