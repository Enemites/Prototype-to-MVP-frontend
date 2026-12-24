import { useState } from 'react';

/** One series, its finding as the title, first and last value labelled. */
export function MiniChart({ chart }) {
  const { title, type, data = [], unit } = chart;
  const vals = data.map((d) => d.value);
  const [hover, setHover] = useState(null);
  const fmt = (n) => Number(n).toLocaleString('id-ID');
  if (!data.length) return null;
  const say = `${title}. ${data.map((d) => `${d.label}: ${fmt(d.value)} ${unit}`).join(', ')}`;
  if (type === 'bar') {
    const max = Math.max(...vals) || 1;
    return (
      <figure className="xp-chart" aria-label={say}>
        <figcaption>{title}</figcaption>
        <ul className="xp-chart-bars">
          {data.map((d) => (
            <li key={d.label}>
              <span>{d.label}</span>
              <i style={{ '--w': `${(d.value / max) * 100}%` }} data-top={d.value === max || undefined} />
              <b>
                {fmt(d.value)}
                {unit === '%' ? '%' : ''}
              </b>
            </li>
          ))}
        </ul>
        {unit !== '%' && <p className="xp-chart-unit">{unit}</p>}
      </figure>
    );
  }
  const W = 320;
  const H = 74;
  const lo = Math.min(...vals);
  const span = Math.max(...vals) - lo || 1;
  const x = (i) => 6 + (i / Math.max(1, vals.length - 1)) * (W - 12);
  const y = (v) => 18 + (1 - (v - lo) / span) * (H - 26);
  const last = vals.length - 1;
  const at = hover ?? last;
  return (
    <figure className="xp-chart" aria-label={say}>
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full h-auto"
        role="img"
        aria-hidden
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / r.width) * last))));
        }}
      >
        <line x1="6" x2={W - 6} y1={H - 4} y2={H - 4} stroke="var(--xp-line-2)" />
        <path d={vals.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--xp-ink-2)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(at)} cy={y(vals[at])} r="4" fill="var(--xp-ink)" />
        <text x={Math.min(W - 6, Math.max(6, x(at)))} y={Math.max(11, y(vals[at]) - 8)} fontSize="12" fontWeight="600" fill="var(--xp-ink)" textAnchor={at > last / 2 ? 'end' : 'start'}>
          {fmt(vals[at])} {unit}
        </text>
      </svg>
      <p className="xp-chart-x">
        <span>{data[0].label}</span>
        <span>{hover != null && hover !== last && hover !== 0 ? data[hover].label : ''}</span>
        <span>{data[last].label}</span>
      </p>
    </figure>
  );
}
