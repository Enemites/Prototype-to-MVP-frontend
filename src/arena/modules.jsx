import { useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const field = 'rounded-lg border border-[var(--wire)] bg-[var(--paper-2)] p-3';
const button =
  'rounded-lg border border-[var(--wire)] px-4 py-2 disabled:opacity-50';
export const payloadData = (payload) => payload?.data ?? payload ?? {};

export function Selection({ payload, onOutput, initialOutput }) {
  const p = payloadData(payload);
  const [ids, setIds] = useState(initialOutput?.selected_option_ids ?? []);
  const [changes, setChanges] = useState(0);
  const mode = p.selection_mode ?? p.variant ?? 'single';
  function choose(id) {
    const next =
      mode === 'single'
        ? [id]
        : ids.includes(id)
          ? ids.filter((x) => x !== id)
          : [...ids, id];
    setIds(next);
    setChanges(changes + 1);
    onOutput({
      selected_option_ids: next,
      selection_mode: mode,
      changed_before_confirm: changes > 0,
      confirmed: true,
    });
  }
  return (
    <fieldset className="space-y-3">
      <legend className="mb-4 text-lg">{p.prompt}</legend>
      {(p.options ?? []).map((o) => (
        <label
          key={o.action_id ?? o.id}
          className={`${field} flex gap-3 items-center cursor-pointer`}
        >
          <input
            type={mode === 'single' ? 'radio' : 'checkbox'}
            name="selection"
            checked={ids.includes(o.action_id ?? o.id)}
            disabled={!!o.disabled_state || o.disabled}
            onChange={() => choose(o.action_id ?? o.id)}
          />
          <span>
            {mode === 'ranked' && ids.includes(o.id)
              ? `${ids.indexOf(o.id) + 1}. `
              : ''}
            {o.label}
          </span>
          {o.disabled_state && (
            <span className="text-sm">
              {String(o.disabled_state.reason ?? o.disabled_state)}
            </span>
          )}
        </label>
      ))}
    </fieldset>
  );
}

export function TextInput({ payload, onOutput, initialOutput }) {
  const p = payloadData(payload);
  const [value, setValue] = useState('');
  const [edits, setEdits] = useState(0);
  return (
    <label className="grid gap-3">
      {p.prompt}
      <textarea
        className={field}
        value={value}
        placeholder={p.placeholder ?? ''}
        minLength={p.min_length ?? 0}
        maxLength={p.max_length ?? 500}
        rows={5}
        onChange={(e) => {
          setValue(e.target.value);
          setEdits(edits + 1);
          onOutput({
            response: e.target.value,
            word_count: e.target.value.trim().split(/\s+/).filter(Boolean)
              .length,
            edit_count: edits + 1,
          });
        }}
      />
    </label>
  );
}

export function AdjustableBar({ payload, onOutput }) {
  const p = payloadData(payload);
  const [values, setValues] = useState(
    Object.fromEntries(
      (p.bars ?? []).map((b) => [b.id, b.default ?? b.min ?? 0])
    )
  );
  return (
    <fieldset className="space-y-5">
      <legend>{p.prompt}</legend>
      {(p.bars ?? []).map((b) => (
        <label key={b.id} className="grid gap-2">
          {b.label}: {values[b.id]} {p.unit}
          <input
            type="range"
            min={b.min}
            max={b.max}
            step={b.step ?? 'any'}
            value={values[b.id]}
            onChange={(e) => {
              const next = { ...values, [b.id]: Number(e.target.value) };
              setValues(next);
              onOutput({ values: next });
            }}
          />
        </label>
      ))}
      {p.mode === 'linked' && (
        <p>
          Total: {Object.values(values).reduce((a, b) => a + b, 0)} / {p.total}
        </p>
      )}
    </fieldset>
  );
}

export function Swipe({ payload, onOutput }) {
  const p = payloadData(payload);
  const items = p.items ?? p.cards ?? [];
  const [processed, setProcessed] = useState([]);
  const [undo, setUndo] = useState(0);
  const item = items[processed.length];
  const publish = (next) =>
    onOutput({ processed_items: next, undo_count: undo, confirmed: true });
  const actions = p.actions ?? [
    ...new Set(Object.values(p.direction_map ?? {})),
  ];
  return (
    <section className="space-y-4">
      <h3>{p.prompt}</h3>
      {item ? (
        <article className={field}>
          <h4>{item.label}</h4>
          <p>{item.description}</p>
          <div className="mt-4 flex gap-3">
            {actions.map((a) => (
              <button
                className={button}
                key={typeof a === 'string' ? a : a.id}
                onClick={() => {
                  const next = [
                    ...processed,
                    {
                      item_id: item.id,
                      action: typeof a === 'string' ? a : a.id,
                    },
                  ];
                  setProcessed(next);
                  publish(next);
                }}
              >
                {typeof a === 'string' ? a : a.label}
              </button>
            ))}
          </div>
        </article>
      ) : (
        <p>Semua item telah ditinjau.</p>
      )}
      <button
        className={button}
        disabled={!processed.length || p.reversibility === false}
        onClick={() => {
          const next = processed.slice(0, -1);
          setProcessed(next);
          setUndo(undo + 1);
          onOutput({
            processed_items: next,
            undo_count: undo + 1,
            confirmed: true,
          });
        }}
      >
        Urungkan
      </button>
    </section>
  );
}

export function DragAndDrop({ payload, onOutput }) {
  const p = payloadData(payload);
  const [assignments, setAssignments] = useState(p.default_assignments ?? []);
  return (
    <fieldset className="space-y-3">
      <legend>{p.prompt}</legend>
      {(p.items ?? []).map((item) => (
        <label key={item.id} className="flex gap-4 items-center">
          {item.label}
          <select
            className={field}
            value={
              assignments.find((a) => a.item_id === item.id)?.zone_id ?? ''
            }
            onChange={(e) => {
              const next = [
                ...assignments.filter((a) => a.item_id !== item.id),
                ...(e.target.value
                  ? [
                      {
                        item_id: item.id,
                        zone_id: e.target.value,
                        quantity: item.quantity ?? 1,
                      },
                    ]
                  : []),
              ];
              setAssignments(next);
              onOutput({ assignments: next });
            }}
          >
            <option value="">Belum ditempatkan</option>
            {(p.zones ?? []).map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
        </label>
      ))}
    </fieldset>
  );
}

export function Flow({ payload, onOpenEditor }) {
  const p = payloadData(payload);
  const canvas = p.canvas ?? p;
  const editable = canvas.mode === 'edit' || canvas.locked === false;
  return (
    <section className="space-y-3">
      <h3>{p.prompt ?? p.title}</h3>
      <ul>
        {(canvas.nodes ?? []).map((n) => (
          <li key={n.id}>{n.label}</li>
        ))}
      </ul>
      {(canvas.edges ?? []).map((e) => (
        <p key={e.id}>
          {e.from?.nodeId} → {e.to?.nodeId}
        </p>
      ))}
      {editable && (
        <button className={button} onClick={() => onOpenEditor(canvas)}>
          Buka diagram
        </button>
      )}
    </section>
  );
}

export function TextOutput({ payload }) {
  const p = payloadData(payload);
  return <p className="whitespace-pre-wrap leading-relaxed">{p.content}</p>;
}
export function Implication({ payload }) {
  const p = payloadData(payload);
  return (
    <article className="space-y-3">
      <h3 className="text-xl font-semibold">{p.title}</h3>
      <p>{p.explanation}</p>
      {Object.entries(p.impact_summary ?? {}).map(([key, value]) => (
        <p key={key}>
          {key}:{' '}
          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
        </p>
      ))}
    </article>
  );
}
export function FastImplication({ payload }) {
  const p = payloadData(payload);
  return (
    <aside className={field} role="note">
      {p.hint}
    </aside>
  );
}
export function Data({ payload }) {
  const p = payloadData(payload);
  const chart = p.chart ?? p;
  const rows = chart.data ?? p.rows ?? [];
  const kind = p.visualization_type ?? p.type;
  if (kind === 'bar_chart' || kind === 'line_chart') {
    const Chart = kind === 'bar_chart' ? BarChart : LineChart;
    return (
      <section aria-label={p.title ?? 'Data realm'}>
        <h3>{p.title}</h3>
        <div style={{ width: '100%', height: 240 }}>
          <ResponsiveContainer>
            <Chart data={rows}>
              <XAxis dataKey={chart.x_key ?? 'label'} />
              <YAxis />
              <Tooltip />
              {kind === 'bar_chart' ? (
                <Bar dataKey={chart.y_key ?? 'value'} fill="currentColor" />
              ) : (
                <Line dataKey={chart.y_key ?? 'value'} stroke="currentColor" />
              )}
            </Chart>
          </ResponsiveContainer>
        </div>
      </section>
    );
  }
  if (kind === 'table')
    return (
      <table className="w-full">
        <caption>{p.title}</caption>
        <thead>
          <tr>
            {(p.columns ?? []).map((c) => (
              <th key={c.key ?? c.id}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>
              {(p.columns ?? []).map((c) => (
                <td key={c.key ?? c.id}>{String(r[c.key ?? c.id] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  return (
    <article>
      <h3>{p.title ?? p.label}</h3>
      <p className="text-3xl">
        {p.value ?? p.current_value ?? '—'} {p.unit}
      </p>
      {p.delta != null && <p>Perubahan: {p.delta}</p>}
    </article>
  );
}

export const moduleRegistry = {
  selection: Selection,
  swipe: Swipe,
  text_input: TextInput,
  text_output: TextOutput,
  text: TextOutput,
  adjustable_bar: AdjustableBar,
  drag_and_drop: DragAndDrop,
  flow_input: Flow,
  flow_output: Flow,
  flow: Flow,
  data: Data,
  implication: Implication,
  fast_implication: FastImplication,
};
