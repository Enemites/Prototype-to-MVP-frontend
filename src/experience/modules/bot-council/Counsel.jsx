// PLATFORM · Bot Council — the advice itself. Tapping an advisor follows them;
// what they would change, how sure they are and how often they were right sits
// on the same card, so the choice never needs a second screen.

import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, Link2, HelpCircle } from 'lucide-react';
import { synthesisFor } from './model';
import { Portrait } from './Board';

const goodOf = (m, v) => (v === 0 ? 0 : Math.sign(v) === m.better ? 1 : -1);

/** Which way each claim pushes, strongest first. */
export function Pushes({ model, claims }) {
  const items = model.metrics.map((m) => ({ m, v: claims?.[m.id] })).filter((x) => Number.isFinite(x.v) && x.v !== 0);
  if (!items.length || !model.params.show_claims) return null;
  return (
    <span className="bc-push">
      {items
        .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
        .map(({ m, v }) => (
          <i key={m.id} data-good={goodOf(m, v) > 0 || undefined}>
            {m.label} {v > 0 ? '▲' : '▼'}
          </i>
        ))}
    </span>
  );
}

/** How often this one was right before: seen, not read. */
function Track({ model, a }) {
  const t = a.track;
  if (!model.params.show_track_record || !t?.total) return null;
  const n = Math.min(10, t.total);
  const right = Math.round((t.right / t.total) * n);
  return (
    <span className="bc-track" role="img" aria-label={`${t.right} dari ${t.total} sarannya tepat`} data-tone={right / n >= 0.7 ? 'good' : right / n < 0.5 ? 'bad' : undefined}>
      {Array.from({ length: n }, (_, i) => (
        <i key={i} data-right={i < right || undefined} />
      ))}
      tepat
    </span>
  );
}

/** Everything behind one piece of advice: why, on what evidence, one question back, one way to combine. */
export function Behind({ model, st, a, done, onChallenge, onCombine }) {
  const challenged = st.challenged.includes(a.id);
  const pairs = model.syntheses.filter((s) => s.pair.includes(a.id));
  return (
    <div className="bc-behind">
      {a.argument && <p>{a.argument}</p>}
      {model.params.show_confidence && <small>{Math.round((st.conf[a.id] ?? a.confidence) * 100)}% yakin</small>}
      <ul>
        {a.evidence.map((e) => (
          <li key={e.id} data-kind={e.kind}>
            {e.kind === 'weakness' ? <AlertTriangle className="h-4 w-4" aria-label="Kelemahan" /> : <Check className="h-4 w-4" aria-label="Pendukung" />}
            {e.text}
          </li>
        ))}
      </ul>
      {a.challenge &&
        (challenged ? (
          <motion.p className="bc-answer" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <b>{a.name}:</b> {a.challenge.response}
          </motion.p>
        ) : (
          !done && (
            <button type="button" className="bc-more" onClick={() => onChallenge(a.id)}>
              <HelpCircle className="h-[18px] w-[18px]" /> {a.challenge.question}
            </button>
          )
        ))}
      {!done &&
        pairs.map((s) => {
          const other = model.advisors.find((x) => x.id === s.pair.find((id) => id !== a.id));
          const on = st.followed.length === 2 && synthesisFor(model, ...st.followed)?.id === s.id;
          return (
            <button key={s.id} type="button" className="bc-more" data-on={on || undefined} aria-pressed={on} onClick={() => onCombine(a.id, other.id)}>
              <Link2 className="h-[18px] w-[18px]" />
              <span>
                <b>Gabung dengan {other?.name}</b>
                {s.stance}
                <Pushes model={model} claims={s.claims} />
              </span>
            </button>
          );
        })}
    </div>
  );
}

/** Phones: every advisor's advice as one list; the chosen one opens in place. */
export function Counsel({ model, st, done, onSelect, onChallenge, onCombine, children }) {
  return (
    <ul className="bc-list">
      {model.advisors.map((a) => {
        const on = st.followed.includes(a.id);
        const open = st.selected === a.id;
        return (
          <li key={a.id} data-on={on || undefined}>
            <button type="button" className="bc-say" aria-pressed={on} disabled={done} data-testid={`advisor-${a.id}`} onClick={() => onSelect(a.id)}>
              <Portrait a={a} size={42} />
              <span className="min-w-0 flex-1">
                <small>
                  {a.name}, {a.role}
                </small>
                <b>{a.stance}</b>
                <Pushes model={model} claims={a.claims} />
                <Track model={model} a={a} />
              </span>
              <span className="bc-tick" aria-hidden>
                {on && '✓'}
              </span>
            </button>
            <AnimatePresence initial={false}>
              {open && !done && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} style={{ overflow: 'hidden' }}>
                  <Behind model={model} st={st} a={a} done={done} onChallenge={onChallenge} onCombine={onCombine} />
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
      {children}
    </ul>
  );
}

/** Desktop: the one you follow, in full, under the desks. */
export function Followed({ model, st, a, done, onChallenge, onCombine }) {
  return (
    <motion.article key={a.id} className="bc-list bc-one" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <div data-on>
        <div className="bc-say">
          <Portrait a={a} size={42} />
          <span className="min-w-0 flex-1">
            <small>
              {a.name}, {a.role}
            </small>
            <b>{a.action || a.stance}</b>
            <Track model={model} a={a} />
          </span>
        </div>
        <Behind model={model} st={st} a={a} done={done} onChallenge={onChallenge} onCombine={onCombine} />
      </div>
    </motion.article>
  );
}

/** The two answers that follow nobody. */
export function Neither({ model, st, onRejectAll, onDefer }) {
  const allow = model.rules.allowed;
  return (
    <div className="bc-neither">
      {allow.has('defer') && (
        <button type="button" aria-pressed={st.deferred} onClick={onDefer}>
          Tunda dulu
        </button>
      )}
      {allow.has('reject_all') && (
        <button type="button" aria-pressed={st.rejectAll} onClick={onRejectAll}>
          Tolak semua saran
        </button>
      )}
    </div>
  );
}
