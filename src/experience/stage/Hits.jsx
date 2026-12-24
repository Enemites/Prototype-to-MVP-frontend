import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { deltaTone, formatDelta, formatValue } from '../model';
import { haptic, sfx } from '../sound';
import { Gauge, metGoal, useCountUp } from './Instruments';
import { goalShort } from './Situation';

const FIRST = 260;
const GAP = 210;

/** a change too small for the number on screen to move is not news */
export const shows = (v, d = v.delta) => Math.abs(d ?? 0) >= 0.5 / 10 ** (v.decimals ?? 0);
const unitOf = (v) => (v.unit === 'idx' ? '' : v.unit ?? '');

/**
 * What the decision did, on the meters themselves. Each one is hit in turn:
 * what you gained first, what it cost you last. The bet you made is answered
 * on the meter you bet on. One reason stands below; tapping a meter asks for
 * that meter's reason instead.
 *   items: [{ v, delta, why }]  (v.value is the value after)
 */
export function Hits({ items, price = null, guess = null, streak = 0, after = FIRST }) {
  const reduce = useReducedMotion();
  const order = useMemo(() => {
    const rank = (x) => (x.v.id === price ? 2 : deltaTone(x.v, x.delta) === 'good' ? 0 : 1);
    return items.filter((x) => shows(x.v, x.delta)).sort((a, b) => rank(a) - rank(b)).map((x) => x.v.id);
    // the order of the blows is set when they start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [n, setN] = useState(reduce ? order.length : 0);
  const [open, setOpen] = useState(price ?? order.at(-1) ?? null);
  useEffect(() => {
    if (n >= order.length) return undefined;
    const t = setTimeout(
      () => {
        const it = items.find((x) => x.v.id === order[n]);
        const good = deltaTone(it.v, it.delta) === 'good';
        const last = it.v.id === price;
        if (last && guess?.hit) sfx.take(streak);
        else if (good) sfx.gain(n);
        else sfx.loss(last);
        haptic(last ? [18, 30, 18] : 10);
        setN(n + 1);
      },
      n ? GAP : after
    );
    return () => clearTimeout(t);
  }, [n, order, items, price, guess, streak, after]);
  const landed = (id) => !order.includes(id) || order.indexOf(id) < n;
  const all = n >= order.length;
  const said = items.find((x) => x.v.id === open);
  return (
    <div className="xp-hits" data-n={items.length}>
      <div className="xp-hits-grid">
        {items.map(({ v, delta }) => (
          <Hit
            key={v.id}
            v={v}
            delta={shows(v, delta) ? delta : 0}
            landed={landed(v.id)}
            reduce={reduce}
            open={all && open === v.id}
            onOpen={() => (sfx.tick(), setOpen(v.id))}
            tag={
              v.id === price
                ? guess?.hit
                  ? { tone: 'good', text: streak > 1 ? `Tebakanmu kena, ${streak} kali beruntun` : 'Tebakanmu kena' }
                  : { tone: 'bad', text: 'Paling memburuk' }
                : guess && !guess.hit && guess.said === v.id
                  ? { tone: 'said', text: 'Tebakanmu' }
                  : null
            }
          />
        ))}
      </div>
      <p className="xp-hits-why" data-on={all || undefined} aria-live="polite">
        {said && (
          <>
            <b>{said.v.label}.</b> {said.why ? `${said.why.replace(/\.$/, '')}.` : 'Tidak berubah.'}
          </>
        )}
      </p>
    </div>
  );
}

function Hit({ v, delta, landed, reduce, open, onOpen, tag }) {
  const before = v.value - delta;
  const shown = useCountUp(landed ? v.value : before, 520);
  const tone = delta ? deltaTone(v, delta) : 'still';
  const met = landed ? metGoal(v) : metGoal(v, before);
  const move = !landed || reduce || !delta ? { scale: 1, x: 0 } : tone === 'good' ? { scale: [1, 1.07, 1], x: 0 } : { scale: [1, 0.95, 1], x: [0, -6, 5, -3, 0] };
  return (
    <motion.button
      type="button"
      className="xp-hit"
      data-tone={tone}
      data-landed={(landed && delta !== 0) || undefined}
      data-open={open || undefined}
      aria-pressed={open}
      aria-label={`${v.label} ${delta ? `${formatDelta(v, delta)} ${unitOf(v)}, sekarang` : 'tetap'} ${formatValue(v)}. ${tag?.text ?? ''}`}
      animate={move}
      transition={{ duration: 0.34, ease: 'easeOut' }}
      onClick={onOpen}
    >
      <span className="xp-hit-name">{v.label}</span>
      <span className="xp-hit-d">
        {delta ? (
          <>
            {formatDelta(v, delta)}
            <small>{unitOf(v)}</small>
          </>
        ) : (
          <em>tetap</em>
        )}
      </span>
      <Gauge v={v} value={shown} moved={landed && delta ? [before, v.value, tone] : null} />
      <span className="xp-hit-now">
        <b>{formatValue(v, shown)}</b>
        {v.goal && (
          <i data-met={met || undefined} data-turned={(landed && metGoal(v) !== metGoal(v, before)) || undefined}>
            {met ? <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden /> : <X className="h-3 w-3" strokeWidth={3.5} aria-hidden />}
            {goalShort(v)}
          </i>
        )}
      </span>
      {tag && landed && (
        <motion.span className="xp-hit-tag" data-tone={tag.tone} initial={reduce ? false : { scale: 0.4, opacity: 0, rotate: -5 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 520, damping: 17, delay: 0.12 }}>
          {tag.text}
        </motion.span>
      )}
    </motion.button>
  );
}
