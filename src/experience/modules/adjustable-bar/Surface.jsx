// PLATFORM · Adjustable Bar — "Meja Pembagian" (adapter).
// The arena already has a tactile split bar (decisions/SplitBar.jsx). This
// surface feeds it the Confluence AI-side schema (variables, unit,
// budget_rule, thresholds) and captures the Confluence output.

import { useMemo, useRef, useState } from 'react';
import { SplitBar } from '../../decisions/SplitBar';
import { ModuleStage, CommitBar } from '../kit/Frame';

const zoneOf = (th, v) => {
  if (!th) return null;
  if (th.critical && (v <= th.critical[0] || v >= th.critical[1])) return 'critical';
  if (th.tense && (v <= th.tense[0] || v >= th.tense[1])) return 'tense';
  return 'safe';
};

/** Confluence pack (or arena payload) → the split bar's payload. */
export function toBars(p) {
  if (p.bars) return p; // legacy arena payload
  const vars = p.variables ?? [];
  const limit = p.budget_rule?.limit;
  return {
    prompt: p.prompt,
    mode: p.budget_rule?.type === 'sum' && limit ? 'linked' : 'free',
    total: limit,
    unit: p.unit,
    bars: vars.map((v) => ({
      id: v.id,
      label: v.label,
      hint: v.hint,
      min: v.min ?? 0,
      max: v.max ?? limit ?? 100,
      step: v.step ?? 1,
      default: v.default ?? v.min ?? 0,
      thresholds: v.thresholds ?? p.thresholds?.[v.id] ?? null,
    })),
  };
}

export function outputOf(p, values) {
  const vars = p.variables ?? (p.bars ?? []).map((b) => ({ id: b.id }));
  const limit = p.budget_rule?.limit ?? p.total;
  const sum = Object.values(values).reduce((a, b) => a + b, 0);
  return {
    module_type: 'adjustable_bar',
    feature_type: 'adjustable_bar',
    action_data: {
      values: vars.map((v) => ({ variable_id: v.id, value: values[v.id] ?? 0, unit: v.unit ?? p.unit })),
      budget_valid: limit ? Math.abs(sum - limit) < 1e-6 : true,
      threshold_warnings: vars
        .map((v) => ({ id: v.id, zone: zoneOf(v.thresholds ?? p.thresholds?.[v.id], values[v.id] ?? 0) }))
        .filter((x) => x.zone && x.zone !== 'safe')
        .map((x) => ({ variable_id: x.id, zone: x.zone })),
      confirmed: true,
    },
    captured_at: new Date().toISOString(),
  };
}

export default function Surface({ pack, mode = 'lab', onComplete, onChange, onPreview }) {
  const payload = useMemo(() => toBars(pack), [pack]);
  const module = useMemo(() => ({ module_type: 'adjustable_bar', payload }), [payload]);
  const [values, setValues] = useState(null);
  const sent = useRef(false);
  const warn = values ? outputOf(pack, values).action_data.threshold_warnings : [];
  const bar = (
    <SplitBar
      module={module}
      onChange={(o) => {
        setValues(o.values);
        onChange?.(o);
      }}
      onPreview={onPreview}
    />
  );
  if (mode === 'dock') return bar;
  return (
    <ModuleStage
      chip="Takaran"
      kicker={pack.kicker}
      title={pack.title}
      prompt={pack.context}
      footer={
        <CommitBar
          ready={!!values}
          hint="Geser pembatas dulu"
          note={warn.length ? `${warn.length} nilai di zona ${warn.some((w) => w.zone === 'critical') ? 'kritis' : 'tegang'}` : null}
          onCommit={() => {
            if (sent.current || !values) return;
            sent.current = true;
            onComplete?.(outputOf(pack, values));
          }}
        />
      }
    >
      <div className="mx-auto max-w-[720px]">{bar}</div>
    </ModuleStage>
  );
}
