// PLATFORM · one figure, as large as the room allows.
//
// A line is a hillside: solid where it is known, an empty dotted stretch where
// it is not. Yours is the blue line, the truth fills in black. A comparison is
// columns side by side; a single number is simply printed large.

const num = (x) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: 1 });

const cap = (t, n) => { const x = String(t ?? ''); return x.length > n ? `${x.slice(0, n - 1).trimEnd()}…` : x; };

export function frame({ w, h }, d, line) {
  const wide = w > 700;
  const W = Math.min(w, 1180), x0 = (w - W) / 2;
  const head = (wide ? 84 : 74) + (!wide && (d.title ?? '').length > w / 14 ? 26 : 0);
  const box = { x0: x0 + (wide ? 60 : 0), x1: x0 + W - (wide ? 60 : 0), y0: head + 30, y1: h - 34 };
  if (!line) return { w, h, box, wide, x0, X: () => 0, Y: () => 0, read: () => null };
  const s = d.series, v = s.map((p) => p.value), lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo || 1) * 0.42;
  const a = lo - pad, b = hi + pad, in0 = box.x0 + 22, in1 = box.x1 - 26;
  const X = (i) => in0 + (i / (s.length - 1)) * (in1 - in0), Y = (x) => box.y1 - ((x - a) / (b - a)) * (box.y1 - box.y0);
  return {
    w, h, box, wide, x0, X, Y,
    read: (px, py) => (py < 0 || py > h ? null : { i: Math.round(((px - in0) / (in1 - in0)) * (s.length - 1)), v: Math.max(a, Math.min(b, a + ((box.y1 - py) / (box.y1 - box.y0)) * (b - a))) }),
  };
}

export default function Figure({ g, d, line, open, from, run, mine, gap, drawing, fresh, base }) {
  const { w, h, box, X, Y, wide, x0 } = g;
  const s = d.series;
  const left = x0 + (wide ? 60 : 16);
  const path = (list) => list.map(([i, v], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' ');
  const until = line ? s.slice(0, run + 1).map((p, i) => [i, p.value]) : [];
  const edge = line ? X(open ? run : from) : 0;
  const thick = wide ? 5.5 : 4.5;
  return (
    <>
      <div className="dd-head" style={{ left, right: 16 }}>
        <b className="wd-name">{d.title}</b>
        {s && d.unit && <span>{d.unit}</span>}
      </div>
      <svg className="dd-fig" width={w} height={h} aria-hidden>
        {line && (
          <>
            <pattern id="dd-dots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1.3" fill="#a59f86" /></pattern>
            {!open && <path d={`M${X(from)} ${box.y0 - 22} H${w} V${h} H${X(from)} Z`} fill="#e6e4db" />}
            {!open && <path d={`M${X(from)} ${box.y0 - 22} H${w} V${h} H${X(from)} Z`} fill="url(#dd-dots)" />}
            <path d={`${path(until)} L${edge} ${h} L${X(0)} ${h} Z`} fill="#c2bda8" />
            <path d={`M0 ${Y(s[0].value)} L${X(0) + 1} ${Y(s[0].value)} V${h} H0 Z`} fill="#c2bda8" />
            {open && run === s.length - 1 && <path d={`M${edge - 1} ${Y(s.at(-1).value)} H${w} V${h} H${edge - 1} Z`} fill="#c2bda8" />}
            {gap && <path d={`${path(mine)} ${s.slice(from).map((p, k) => [from + k, p.value]).reverse().map(([i, v]) => `L${X(i)} ${Y(v)}`).join(' ')} Z`} fill="#dba497" />}
            <path d={path(until)} fill="none" stroke="#15171a" strokeWidth={thick} strokeLinejoin="round" strokeLinecap="round" />
            {mine.length > 1 && <path d={path(mine)} fill="none" stroke="#3a5fd9" strokeWidth={thick} strokeLinejoin="round" strokeLinecap="round" />}
            {until.map(([i, v]) => <circle key={i} className={i > from ? 'dd-pin' : undefined} cx={X(i)} cy={Y(v)} r={i === run ? thick * 1.5 : thick * 0.95} fill="#15171a" />)}
            {!open && (() => {
              const [i, v] = mine.at(-1);
              return (
                <g transform={`translate(${X(i)} ${Y(v)})`}>
                  <g className={fresh && !drawing ? 'dd-pen' : undefined}><circle r="15" fill="#3a5fd9" /><circle r="5" fill="#fff" /></g>
                </g>
              );
            })()}
            {[0, open ? s.length - 1 : from, s.length - 1].filter((i, k, l) => l.indexOf(i) === k).map((i) => <text key={i} x={i ? Math.min(X(i), w - 16) : X(0) - 8} y={h - 13} textAnchor={i === 0 ? 'start' : i === s.length - 1 ? 'end' : 'middle'} className="dd-tick">{cap(s[i].label, wide ? 24 : 11)}</text>)}
          </>
        )}
        {!line && s && (() => {
          const hi = Math.max(...s.map((p) => p.value), 1), n = s.length, gapX = wide ? 28 : 12;
          const a = left, W = Math.min(box.x1 - (wide ? 0 : 16), a + n * 190) - a, bw = (W - gapX * (n - 1)) / n;
          return s.map((p, i) => {
            const bh = Math.max(14, ((box.y1 - box.y0 - 20) * p.value) / hi), x = a + i * (bw + gapX), y = h - 44 - bh;
            return (
              <g key={i} className="dd-bar">
                <path d={`M${x} ${h - 44} V${y + 14} Q${x} ${y} ${x + 14} ${y} H${x + bw - 14} Q${x + bw} ${y} ${x + bw} ${y + 14} V${h - 44} Z`} fill="#5a512f" />
                <text x={x + bw / 2} y={y - 10} textAnchor="middle" className="dd-num">{num(p.value)}</text>
                <text x={x + bw / 2} y={h - 16} textAnchor="middle" className="dd-tick">{cap(p.label, Math.max(4, Math.floor(bw / 8)))}</text>
              </g>
            );
          });
        })()}
      </svg>
      {!s && (
        <div className="dd-big" style={{ left, right: 16, bottom: base + 24 }}>
          <b className="wd-name" style={{ fontSize: Math.min(wide ? 190 : 124, ((Math.min(w, 1100) - 32) / Math.max(3, String(d.value).length)) * 1.5) }}>{d.value}</b>
          {d.delta && <span data-tone={d.state_label}>{d.delta}</span>}
        </div>
      )}
    </>
  );
}
