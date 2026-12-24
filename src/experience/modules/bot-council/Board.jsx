// PLATFORM · Bot Council — portraits and the claim map. All visuals are platform; every word comes
// from the content pack.

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { decisionOf, decisionClaims, synthesisFor } from './model';
import { PERSONA_ICON } from './Chamber';
import { useMouth } from '../../voice/useVoice';
import { whoKey } from '../../voice/cast';
import { Person as Figure } from '../../people/Person';

const sign = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');
const goodOf = (m, v) => (v === 0 ? 0 : Math.sign(v) === m.better ? 1 : -1);

export function Portrait({ a, size = 26, ring }) {
  const I = PERSONA_ICON[a.persona];
  return (
    <span className="bc-portrait" style={{ width: size, height: size, background: a.coat, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} aria-hidden>
      {/* the same person as at the desk: their colours, their face */}
      <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center">
        <Figure who={{ ...a, look: { skin: a.skin, coat: a.coat, hair: a.hair } }} mood={0.15} size={size} round />
      </span>
      {I && size >= 30 && (
        <span className="bc-portrait-badge">
          <I className="h-2.5 w-2.5" />
        </span>
      )}
      <PortraitVoice a={a} />
    </span>
  );
}

/** A soft ring on the portrait while this advisor's voice line plays (only this span re-renders). */
function PortraitVoice({ a }) {
  const m = useMouth(whoKey(a));
  return m >= 0 ? <span className="bc-portrait-voice" data-m={m} /> : null;
}

/* ------------------------------------------------------------------ */
/* Claim map: every advisor's claim on every metric, on one axis each.  */
/* Disagreement becomes visible as distance.                            */
/* ------------------------------------------------------------------ */
export function ClaimBoard({ model, st, ghostId, onHover }) {
  const dClaims = decisionClaims(model, st);
  const ghostA = ghostId && !st.followed.includes(ghostId) ? model.advisors.find((a) => a.id === ghostId) : null;
  const focus = ghostId ?? st.selected;
  const d = decisionOf(st);
  const syn = d === 'synthesize' ? synthesisFor(model, st.followed[0], st.followed[1]) : null;
  if (!model.params.show_claims || !model.metrics.length) return null;
  return (
    <section className="bc-panel" aria-label="Peta klaim para penasihat">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="xp-kicker">Menurut masing-masing</h3>
        <span className="xp-mono text-[12px]" style={{ color: 'var(--xp-ink-4)' }}>
          perkiraan mereka
        </span>
      </div>
      <div className="mt-2 grid gap-1 bc-map">
        {model.metrics.map((m) => (
          <ClaimRow key={m.id} m={m} model={model} st={st} focus={focus} dValue={dClaims?.[m.id]} ghost={ghostA ? { a: ghostA, v: ghostA.claims[m.id] } : null} syn={syn} onHover={onHover} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 xp-mono text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-tok" /> cincin = keyakinan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-dec" /> putusanmu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-ghost" /> jika diikuti
        </span>
      </div>
    </section>
  );
}

function ClaimRow({ m, model, st, focus, dValue, ghost, syn, onHover }) {
  const vals = model.advisors.map((a) => ({ a, v: a.claims[m.id] })).filter((x) => Number.isFinite(x.v));
  const R = Math.max(5, Math.ceil(Math.max(1, ...vals.map((x) => Math.abs(x.v)), ...model.syntheses.map((s) => Math.abs(s.claims[m.id] ?? 0))) / 5) * 5);
  const P = (v) => 7 + (0.5 + v / (2 * R)) * 86;
  // stack near-equal claims so every face stays visible
  const placed = useMemo(() => {
    const sorted = [...vals].sort((p, q) => p.v - q.v);
    const out = [];
    sorted.forEach((x, i) => {
      const prev = out[i - 1];
      const lane = prev && Math.abs(P(x.v) - P(prev.v)) < 6.5 ? (prev.lane === 0 ? -1 : prev.lane === -1 ? 1 : 0) : 0;
      out.push({ ...x, lane });
    });
    return out;
  }, [vals.map((x) => x.v).join(','), R]); // eslint-disable-line react-hooks/exhaustive-deps
  const goodRight = m.better > 0;
  const summary = vals.map((x) => `${x.a.name} ${sign(x.v)}`).join(', ');
  return (
    <div className="bc-row" role="img" aria-label={`${m.label}: ${summary}.${dValue != null ? ` Putusanmu ${sign(dValue)}.` : ''}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-semibold" style={{ color: 'var(--xp-ink)' }}>
          {m.label}
          {m.unit && (
            <span className="xp-mono text-[12px] ml-1" style={{ color: 'var(--xp-ink-4)' }}>
              {m.unit}
            </span>
          )}
        </span>
        <AnimatePresence mode="wait">
          {dValue != null ? (
            <motion.span key={`d${dValue}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="xp-mono text-[12px]" style={{ color: goodOf(m, dValue) > 0 ? 'var(--xp-stable)' : goodOf(m, dValue) < 0 ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
              {syn ? 'gabungan' : 'putusan'} {sign(dValue)}
            </motion.span>
          ) : ghost && Number.isFinite(ghost.v) ? (
            <motion.span key={`g${ghost.a.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="xp-mono text-[12px]" style={{ color: 'var(--xp-info)' }}>
              jika {ghost.a.name}: {sign(ghost.v)}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="bc-axis">
        <span className="bc-axis-good" style={goodRight ? { left: '50%', right: '7%', background: 'linear-gradient(90deg, rgba(98,255,182,0.02), rgba(98,255,182,0.13))' } : { left: '7%', right: '50%', background: 'linear-gradient(270deg, rgba(98,255,182,0.02), rgba(98,255,182,0.13))' }} />
        <span className="bc-axis-line" />
        <span className="bc-axis-zero" />
        <span className="bc-axis-end" style={{ left: 0 }}>
          −{R}
        </span>
        <span className="bc-axis-end" style={{ right: 0 }}>
          +{R}
        </span>
        <span className="bc-axis-better" style={goodRight ? { right: '7%' } : { left: '7%' }}>
          {goodRight ? 'lebih baik →' : '← lebih baik'}
        </span>
        {ghost && Number.isFinite(ghost.v) && dValue !== ghost.v && <span className="bc-mark-ghost" style={{ left: `${P(ghost.v)}%` }} />}
        {dValue != null && <motion.span className="bc-mark-dec" initial={false} animate={{ left: `${P(dValue)}%` }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} />}
        {placed.map(({ a, v, lane }) => {
          const off = st.rejectAll || st.rejected.includes(a.id);
          const fol = st.followed.includes(a.id);
          const dim = (focus && focus !== a.id && !fol) || off;
          const conf = st.conf[a.id] ?? a.confidence;
          return (
            <motion.span
              key={a.id}
              className={`bc-tok ${fol ? 'is-fol' : ''} ${off ? 'is-off' : ''}`}
              style={{ background: a.coat, '--ring': `${1 + conf * 3}px` }}
              initial={false}
              animate={{ left: `${P(v)}%`, y: lane * 11, scale: fol ? 1.18 : focus === a.id ? 1.12 : 1, opacity: dim ? 0.32 : 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              title={`${a.name}: ${sign(v)} (yakin ${Math.round(conf * 100)}%)`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHover?.(a.id)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && onHover?.(null)}
            >
              {a.initial}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}
