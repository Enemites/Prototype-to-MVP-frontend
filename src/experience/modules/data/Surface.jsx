// PLATFORM · Data — "Instrumen Meja" (adapter).
// Data points are instruments pinned on the table (decisions → stage/Readout).
// The Confluence schema adds state labels, source and freshness; tapping an
// instrument opens it, and "Lanjut" acknowledges what was shown.

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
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
  const [open, setOpen] = useState(null);
  const touched = useRef(false);
  const sent = useRef(false);
  const done = () => {
    if (sent.current) return;
    sent.current = true;
    onComplete?.({
      module_type: 'data',
      feature_type: 'data',
      action_data: { displayed_data_ids: points.map((d) => d.id), display_mode: pack.display_mode ?? (points.length > 1 ? 'custom' : points[0]?.display_mode ?? 'metric'), user_interacted: touched.current },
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
            <div className="relative" style={{ outline: open === d.id ? '1px solid var(--xp-line-3)' : 'none', borderRadius: 14 }}>
              <span className="absolute right-3 top-2.5 z-[1] xp-mono text-[9.5px] uppercase tracking-[0.12em] flex items-center gap-1.5" style={{ color }}>
                <span className="h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: color }} /> {label}
              </span>
              <Readout module={{ payload: toReadout(d) }} />
            </div>
            {open === d.id && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="px-1 pt-2 text-[12px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                {d.note && <p className="xp-serif italic text-[13.5px]">{d.note}</p>}
                <p className="xp-mono text-[10px] mt-1" style={{ color: 'var(--xp-ink-3)' }}>
                  sumber: {SOURCE[d.source] ?? d.source ?? '—'} · {d.freshness ?? 'baru saja'}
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
      chip="Data"
      chipTone="info"
      kicker={pack.kicker}
      title={pack.title}
      prompt={pack.context}
      footer={
        <div className="flex justify-center">
          <button className="xp-btn xp-btn-solid h-12 px-6 text-[14px]" onClick={done}>
            Lanjut <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      }
    >
      {grid}
      <p className="mt-3 xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>
        Ketuk instrumen untuk melihat sumber dan kesegarannya.
      </p>
    </ModuleStage>
  );
}
