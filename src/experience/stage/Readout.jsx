import { useState } from 'react';
import { motion } from 'framer-motion';
import { payloadOf, toneColor } from '../model';

/* Data module rendered as an instrument pinned on the table.
   One series per readout, thin marks, hover for exact values. */
export function Readout({ module }) {
  const p = payloadOf(module);
  const kind = p.visualization_type ?? p.type;
  const chart = p.chart ?? p;
  const rows = chart.data ?? p.rows ?? [];
  const x = chart.x_key ?? 'label';
  const y = chart.y_key ?? 'value';

  return (
    <motion.figure
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="xp-panel px-4 pt-3 pb-3.5 min-w-0"
    >
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="xp-kicker truncate">{p.title ?? p.label ?? 'Data'}</span>
        {p.unit && !p.unit_in_rows && kind !== 'metric' && (
          <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-4)' }}>
            {p.unit}
          </span>
        )}
      </figcaption>
      {kind === 'line_chart' && <LineReadout rows={rows} x={x} y={y} unit={p.unit} />}
      {kind === 'bar_chart' && <BarReadout rows={rows} x={x} y={y} unit={p.unit} />}
      {kind === 'table' && <TableReadout p={p} rows={rows} />}
      {(kind === 'metric' || !['line_chart', 'bar_chart', 'table'].includes(kind)) && <MetricReadout p={p} />}
    </motion.figure>
  );
}

function MetricReadout({ p }) {
  return (
    <div className="mt-2">
      <div className="xp-mono text-[30px] font-medium leading-none tracking-tight">
        {p.value ?? p.current_value ?? '—'}
        {p.unit && <span className="text-[13px] ml-1.5" style={{ color: 'var(--xp-ink-3)' }}>{p.unit}</span>}
      </div>
      {p.delta != null && (
        <div className="xp-mono text-[12px] mt-2" style={{ color: toneColor[p.tone] ?? 'var(--xp-ink-2)' }}>
          {String(p.delta).startsWith('-') || String(p.delta).startsWith('−') ? '▼' : '▲'} {p.delta}
        </div>
      )}
    </div>
  );
}

function LineReadout({ rows, x, y, unit }) {
  const [hover, setHover] = useState(null);
  if (!rows.length) return <Empty />;
  const W = 320;
  const H = 78;
  const pad = { l: 4, r: 4, t: 10, b: 16 };
  const vals = rows.map((r) => Number(r[y]) || 0);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const px = (i) => pad.l + (i / Math.max(1, rows.length - 1)) * (W - pad.l - pad.r);
  const py = (v) => pad.t + (1 - (v - min) / span) * (H - pad.t - pad.b);
  const d = vals.map((v, i) => `${i ? 'L' : 'M'}${px(i)},${py(v)}`).join(' ');
  const area = `${d} L${px(vals.length - 1)},${H - pad.b} L${px(0)},${H - pad.b} Z`;
  const last = vals.length - 1;
  const h = hover ?? last;
  return (
    <div className="relative mt-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full h-auto overflow-visible"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const rel = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((rel - pad.l) / (W - pad.l - pad.r)) * (rows.length - 1));
          setHover(Math.max(0, Math.min(rows.length - 1, i)));
        }}
        role="img"
        aria-label={`Grafik garis, ${rows.length} titik. Terakhir ${vals[last]} ${unit ?? ''}`}
      >
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="var(--xp-line)" />
        <path d={area} fill="rgba(237,232,221,0.05)" />
        <motion.path
          d={d}
          fill="none"
          stroke="var(--xp-ink-2)"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        />
        <line x1={px(h)} x2={px(h)} y1={pad.t - 4} y2={H - pad.b} stroke="var(--xp-line-2)" strokeDasharray="2 3" />
        <circle cx={px(h)} cy={py(vals[h])} r="4" fill="var(--xp-bg)" stroke="var(--xp-ink)" strokeWidth="2" />
        <text x={pad.l} y={H - 3} fontSize="9" fill="var(--xp-ink-4)" fontFamily="var(--xp-mono)">
          {rows[0][x]}
        </text>
        <text x={W - pad.r} y={H - 3} fontSize="9" fill="var(--xp-ink-4)" fontFamily="var(--xp-mono)" textAnchor="end">
          {rows[last][x]}
        </text>
      </svg>
      <div className="absolute top-0 right-0 xp-mono text-[12px] text-right pointer-events-none" style={{ color: 'var(--xp-ink)' }}>
        {vals[h].toLocaleString('id-ID')} <span style={{ color: 'var(--xp-ink-3)' }}>· {rows[h][x]}</span>
      </div>
    </div>
  );
}

function BarReadout({ rows, x, y, unit }) {
  const [hover, setHover] = useState(null);
  if (!rows.length) return <Empty />;
  const max = Math.max(...rows.map((r) => Number(r[y]) || 0)) || 1;
  return (
    <ul className="mt-3 space-y-2" role="list">
      {rows.map((r, i) => {
        const v = Number(r[y]) || 0;
        return (
          <li
            key={r.id ?? i}
            className="grid items-center gap-3"
            style={{ gridTemplateColumns: 'minmax(80px, 34%) 1fr auto' }}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
          >
            <span className="text-[12px] truncate" style={{ color: hover === i ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }}>
              {r[x]}
            </span>
            <span className="relative h-[8px]">
              <motion.span
                className="absolute left-0 top-0 bottom-0 rounded-r-[4px]"
                style={{ background: hover === i ? 'var(--xp-ink)' : 'var(--xp-ink-2)' }}
                initial={{ width: 0 }}
                animate={{ width: `${(v / max) * 100}%` }}
                transition={{ duration: 0.7, delay: i * 0.06, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </span>
            <span className="xp-mono text-[12px] w-12 text-right" style={{ color: 'var(--xp-ink)' }}>
              {v.toLocaleString('id-ID')}
              {unit === '%' ? '%' : ''}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function TableReadout({ p, rows }) {
  const cols = p.columns ?? Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k }));
  return (
    <div className="mt-2 overflow-x-auto xp-scroll">
      <table className="w-full text-[12px]">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c.key ?? c.id} className="text-left xp-kicker py-1.5 pr-3 font-normal border-b" style={{ borderColor: 'var(--xp-line)' }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? i}>
              {cols.map((c) => (
                <td key={c.key ?? c.id} className="py-1.5 pr-3 xp-mono border-b" style={{ borderColor: 'var(--xp-line)', color: 'var(--xp-ink-2)' }}>
                  {String(r[c.key ?? c.id] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const Empty = () => (
  <p className="mt-2 text-[12px] xp-serif italic" style={{ color: 'var(--xp-ink-3)' }}>
    Belum ada data untuk instrumen ini.
  </p>
);
