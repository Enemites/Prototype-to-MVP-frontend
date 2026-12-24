import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, AlertTriangle } from 'lucide-react';
import { formatValue, formatDelta, deltaTone, toneColor, inDanger, clamp } from '../model';
import { goalText, goalShort } from './Situation';
import { Sheet } from './Overlays';

/** Smoothly counts a number toward its target (instrument needle feel). */
export function useCountUp(target, ms = 700) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === target) return undefined;
    let raf;
    const step = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setShown(a + (target - a) * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
      setShown(target);
    };
  }, [target, ms]);
  return shown;
}

const pct = (v, x) => clamp((x - v.min) / (v.max - v.min || 1)) * 100;
const unitOf = (v) => (v.unit === 'idx' ? '' : v.unit ?? '');
export const metGoal = (v, x = v.value) => (v.goal ? (v.goal.atLeast != null ? x >= v.goal.atLeast - 1e-9 : x <= v.goal.atMost + 1e-9) : null);

/** The scale of one vital: where it is, where it must get, where it breaks. */
export function Gauge({ v, value = v.value, ghost, moved }) {
  const danger = inDanger({ ...v, value });
  const zone = v.danger?.below != null ? { left: '0%', width: `${pct(v, v.danger.below)}%` } : v.danger?.above != null ? { left: `${pct(v, v.danger.above)}%`, right: '0%' } : null;
  const goal = v.goal?.atLeast ?? v.goal?.atMost;
  return (
    <span className="xp-scale" aria-hidden>
      {zone && <i className="xp-scale-zone" style={zone} />}
      <i className="xp-scale-fill" style={{ width: `${pct(v, value)}%`, background: danger ? 'var(--xp-signal)' : 'var(--xp-ink)' }} />
      {/* the stretch this decision added or took away */}
      {moved && <i className="xp-scale-moved" style={{ left: `${Math.min(pct(v, moved[0]), pct(v, moved[1]))}%`, width: `${Math.abs(pct(v, moved[1]) - pct(v, moved[0]))}%`, background: toneColor[moved[2]] }} />}
      {ghost && <i className="xp-scale-ghost" style={{ left: `${Math.min(pct(v, v.value + ghost[0]), pct(v, v.value + ghost[1]))}%`, width: `${Math.abs(pct(v, v.value + ghost[1]) - pct(v, v.value + ghost[0]))}%` }} />}
      {goal != null && <i className="xp-scale-goal" style={{ left: `${pct(v, goal)}%` }} />}
    </span>
  );
}

/** Goal met or in danger. On a phone it sits beside the number, so the name keeps its width. */
function Mark({ danger, met, className }) {
  if (danger) return <AlertTriangle className={`h-3.5 w-3.5 shrink-0 ${className}`} style={{ color: 'var(--xp-signal)' }} aria-hidden />;
  return met ? <Check className={`h-3.5 w-3.5 shrink-0 ${className}`} strokeWidth={3} style={{ color: 'var(--xp-stable)' }} aria-hidden /> : null;
}

/**
 * One vital: name, value, scale with its goal. `promise` marks what the card
 * in hand buys; `drain` is what an unsolved problem takes from it every time.
 * Tapping it answers "kenapa segini?".
 */
export function Vital({ v, ghost, promise, drain, onOpen }) {
  const shown = useCountUp(v.value);
  const danger = inDanger(v);
  const met = metGoal(v);
  const Tag = onOpen ? 'button' : 'div';
  const leak = drain ? formatDelta({ decimals: Number.isInteger(drain) ? 0 : 1 }, drain) : null;
  const say = `${v.label} ${formatValue(v)} ${unitOf(v) ?? ''}${v.goal ? `, sasaran ${goalText(v)}${met ? ', tercapai' : ''}` : ''}${danger ? ', bahaya' : ''}${leak ? `, ${leak} tiap keputusan` : ''}`;
  return (
    <Tag className="xp-vital" data-vital={v.id} data-danger={danger || undefined} data-promise={promise || undefined} {...(onOpen ? { type: 'button', onClick: () => onOpen(v.id), 'aria-label': `${say}. Lihat penyebabnya.` } : { 'aria-label': say })}>
      <span className="xp-vital-name">
        <span className="xp-vital-long">{v.label}</span>
        <span className="xp-vital-short">{v.short ?? v.label}</span>
        <Mark danger={danger} met={met} className="xp-vital-mark-name" />
      </span>
      <span className="xp-vital-line">
        <b>{formatValue(v, shown)}</b>
        <small className={promise ? 'xp-vital-unit-off' : unitOf(v).length > 3 ? 'xp-vital-unit-long' : ''}>{unitOf(v)}</small>
        {promise ? <em style={{ color: 'var(--xp-stable)' }}>{(v.invert ? '▼' : '▲').repeat(promise)}</em> : <Mark danger={danger} met={met} className="xp-vital-mark-line" />}
      </span>
      <Gauge v={v} value={shown} ghost={ghost} />
      <span className="xp-vital-foot">
        {v.goal && <span className="xp-vital-goal">{goalText(v)}</span>}
        {v.goal && <span className="xp-vital-sub">{goalShort(v)}</span>}
        {leak && <span className="xp-vital-leak">↻{leak}</span>}
      </span>
    </Tag>
  );
}

/** What the unsolved problems take from each vital, every decision. */
export const drainsOf = (threads = []) => {
  const by = {};
  for (const t of threads) if (t.status !== 'resolved') for (const [id, [d]] of Object.entries(t.drain ?? {})) (by[id] ??= []).push({ title: t.title, d });
  return by;
};

export function VitalsStrip({ vitals, forecast, promise, threads, explain }) {
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);
  const v = vitals.find((x) => x.id === open);
  const leaks = drainsOf(threads);
  if (!vitals.length) return null;
  return (
    <div className="xp-vitals-wrap">
      <div className="xp-vitals" style={{ '--vn': vitals.length }} data-many={vitals.length > 4 || undefined}>
        {vitals.map((x) => (
          <Vital key={x.id} v={x} ghost={forecast?.vitals?.[x.id]} promise={promise?.[x.id]} drain={leaks[x.id]?.reduce((n, l) => n + l.d, 0)} onOpen={explain ? setOpen : undefined} />
        ))}
      </div>
      <Sheet open={!!v} onClose={close} title={v?.label ?? ''}>
        {v && <Why v={v} leaks={leaks[v.id]} />}
      </Sheet>
    </div>
  );
}

/** "Kenapa segini?": what it means, where it must be, every change with its reason. */
function Why({ v, leaks = [] }) {
  const causes = v.causes ?? [];
  const steps = [];
  for (const c of causes) {
    if (steps.at(-1)?.step !== c.step) steps.push({ step: c.step, clock: c.clock, rows: [] });
    steps.at(-1).rows.push(c);
  }
  return (
    <div className="xp-why">
      {v.what && <p className="xp-why-what">{v.what}</p>}
      <p className="xp-why-now">
        <b>
          {formatValue(v)} {unitOf(v)}
        </b>
        {v.goal && <span>{metGoal(v) ? `Sasaran tercapai (${goalText(v)})` : `Sasaran ${goalText(v)}`}</span>}
      </p>
      <Gauge v={v} />
      {leaks.map((l) => (
        <p key={l.title} className="xp-why-leak">
          <b>↻ {formatDelta({ decimals: Number.isInteger(l.d) ? 0 : 1 }, l.d)}</b> tiap keputusan, selama belum beres: {l.title.replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase())}.
        </p>
      ))}
      <h3>Kenapa segini</h3>
      <ol>
        <li>
          <span>Awal</span>
          <p>Mulai dari {formatValue(v, v.start ?? v.history?.[0] ?? v.value)}.</p>
        </li>
        {steps.map((s) => (
          <li key={s.step}>
            <span>{s.clock}</span>
            {s.rows.map((r, i) => (
              <p key={i}>
                <b style={{ color: toneColor[deltaTone(v, r.delta)] }}>{formatDelta({ decimals: Number.isInteger(r.delta) ? 0 : (v.decimals || 1) }, r.delta)}</b> {r.why}.
              </p>
            ))}
          </li>
        ))}
      </ol>
      {!steps.length && <p className="xp-why-none">Belum ada keputusan yang mengubahnya.</p>}
    </div>
  );
}
