import { useMemo, useState } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { formatDelta, formatValue, deltaTone, toneColor } from '../model';
import { useReadAloud } from '../voice/useVoice';
import { Person as Figure } from '../people/Person';
import { reactionScene } from '../people/cast';
import { sfx } from '../sound';
import { Hits } from './Hits';
import { SceneCard } from './SceneCard';
import { costText } from './Situation';

const WORD = { good: 'membaik', bad: 'memburuk', neutral: 'tetap' };
/** labels and roles only: sentences may open with a name */
const low = (s) => (/^.[A-Z]/.test(s) ? s : s.replace(/^./, (c) => c.toLowerCase()));

/** One changed vital: how much, which way, and the strongest reason. The rest is behind the vital itself. */
export function Change({ v, delta, rows = [], big, children }) {
  const tone = deltaTone(v, delta);
  const main = rows[0];
  return (
    <div className={`xp-change${big ? ' xp-change-big' : ''}`} data-tone={tone}>
      <p className="xp-change-top">
        <b>{v.label}</b>
        <span className="xp-change-n" style={{ color: toneColor[tone] }}>
          <span aria-hidden>{delta > 0 ? '▲' : '▼'}</span> {formatDelta(v, delta)}
          {v.unit === '%' ? '' : ` ${v.unit}`} {(big || v.invert) && <em>{WORD[tone]}</em>}
        </span>
        {big && (
          <span className="xp-change-to">
            {formatValue(v, v.value - delta)} → {formatValue(v)}
          </span>
        )}
      </p>
      {children}
      {main && <p className="xp-change-why">{main.why}.</p>}
    </div>
  );
}

/** How many guesses in a row were right, this one included. */
const streakOf = (log = []) => {
  let n = 0;
  for (const e of log.filter((x) => x.outcome?.guess).reverse()) {
    if (!e.outcome.guess.hit) break;
    n++;
  }
  return n;
};

/**
 * The answer to a decision, felt before it is read: the news in one line, the
 * meters taking their hits one by one, one reason, and the faces of the
 * people it touched. Everything else is one tap away, on the thing itself.
 * A live server sends less (headline, why, deltas): the same page shows that.
 */
export function Outcome({ outcome: o, world, onContinue, busy }) {
  const { vitals, stakeholders: people, scenario } = world;
  const present = useIsPresent();
  const vital = (id) => vitals.find((v) => v.id === id);
  const reckon = o.items?.[0]?.truth != null;
  const price = reckon ? null : (o.price ?? null);
  const items = vitals.map((v) => {
    const c = o.changes?.find((x) => x.id === v.id);
    return { v, delta: v.delta || (o.price === v.id ? c?.own : 0) || 0, why: c?.rows[0]?.why };
  });
  const feel = o.feel ?? Object.entries(o.moodDeltas ?? {}).map(([id, delta]) => ({ id, delta }));
  const faces = feel.map((f) => ({ ...f, who: people.find((p) => p.id === f.id) })).filter((f) => f.who).slice(0, 4);
  const [speaker, setSpeaker] = useState(faces[0]?.id ?? null);
  const top = faces.find((f) => f.id === speaker);
  const scene = useMemo(
    () => (top ? reactionScene({ setting: world.beat?.scene?.setting ?? scenario?.scene?.setting, people, deltas: { [top.id]: top.delta }, role: scenario?.role }) : null),
    // the reaction is built once per face: people as they were when it landed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o, speaker]
  );
  useReadAloud([o.headline, o.guess ? guessLine(o.guess, vital) : null, o.priceText, o.why, o.note], present);
  const opened = (o.opened ?? []).map((id) => world.threads.find((t) => t.id === id)).filter(Boolean);
  const closed = (o.closed ?? []).map((id) => world.threads.find((t) => t.id === id)).filter(Boolean);
  const crewItems = !reckon && o.items?.some((i) => i.line) ? o.items : null;
  return (
    <motion.section className="xp-decide" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
      <div className="xp-decide-scroll xp-scroll">
        <div className="xp-page xp-out">
          <div className="xp-out-main">
            <p className="xp-clock xp-out-choice">{o.timedOut ? `Waktu habis. Yang berjalan: ${o.choice}` : o.choice}</p>
            <motion.h1 className="xp-serif xp-headline xp-headline-s" initial={{ opacity: 0, y: 10, scale: 1.03 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.24, ease: 'easeOut' }}>
              {o.headline ?? 'Keputusanmu dijalankan.'}
            </motion.h1>
            {reckon && (
              <ul className="xp-checks">
                {o.items.map((i) => (
                  <li key={i.id} data-ok={i.ok || undefined}>
                    <span aria-hidden>{i.ok ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}</span>
                    <p>
                      {i.ok ? 'Memang itu yang paling mahal:' : `Kamu menjawab “${i.said}”. Yang paling mahal ternyata:`} <b>{i.truth}</b>.<small>{i.evidence}</small>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {crewItems && (
              <ul className="xp-posts">
                {crewItems.map((i, k) => (
                  <motion.li key={i.id} data-ok={i.ok || undefined} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.12 + k * 0.09 }}>
                    <b>{i.line}</b>
                    <small>{i.action}</small>
                  </motion.li>
                ))}
              </ul>
            )}
            {items.length > 0 && <Hits items={items} price={price} guess={o.guess ?? null} streak={streakOf(world.log)} />}
            {o.why && <p className="xp-story mt-4">{o.why}</p>}
          </div>
          <aside className="xp-out-side">
            {scene && (
              <figure className="xp-react">
                <motion.div key={speaker} className="h-full" initial={{ opacity: 0.2 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
                  <SceneCard scene={scene} height="100%" className="h-full" label={`${top.who.name} bereaksi`} />
                </motion.div>
                {top.why && (
                  <figcaption>
                    “{top.why}.” <span>{top.who.name}</span>
                  </figcaption>
                )}
              </figure>
            )}
            {!reckon && faces.length > 1 && (
              <ul className="xp-feel">
                {faces.map((f) => (
                  <li key={f.id}>
                    <button type="button" data-tone={f.delta > 0 ? 'good' : 'bad'} aria-pressed={speaker === f.id} aria-label={`${f.who.name}, ${f.delta > 0 ? 'lebih percaya padamu' : 'kecewa'}`} onClick={() => (sfx.tick(), setSpeaker(f.id))}>
                      <Figure who={f.who} mood={f.who.mood} react={f.delta > 0 ? 'nod' : 'shake'} size={40} round />
                      <span>{f.who.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {(opened.length > 0 || closed.length > 0) && (
              <ul className="xp-threads-new">
                {opened.map((t) => (
                  <li key={t.id} data-open>
                    <span className="sr-only">Masalah baru: </span>
                    <b>{t.title}</b>
                    {t.drain && <small>{costText(t, vitals)}</small>}
                  </li>
                ))}
                {closed.map((t) => (
                  <li key={t.id}>
                    <b>{t.title}</b>
                    <small>beres</small>
                  </li>
                ))}
              </ul>
            )}
            {/* a live server may send a mentor's line; the demo lets the consequence speak */}
            {o.note && world.mode !== 'sim' && (
              <div className="xp-mentor">
                {scenario?.advisor && <Figure who={{ ...scenario.advisor, id: 'mentor' }} mood={0.15} size={44} round />}
                <p>
                  {o.note}
                  {scenario?.advisor && (
                    <small>
                      {scenario.advisor.name}, {low(scenario.advisor.role)}
                    </small>
                  )}
                </p>
              </div>
            )}
          </aside>
        </div>
      </div>
      <div className="xp-bar" data-ready>
        <button type="button" className="xp-btn xp-btn-solid xp-cta" onClick={onContinue} disabled={busy} autoFocus>
          {world.nextClock ? `Lanjut ke ${world.nextClock.replace(/^Pukul/, 'pukul').replace(/, rapat.*| sampai .*/, '')}` : world.mode !== 'sim' ? 'Lanjut' : 'Lihat hasil akhirnya'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.section>
  );
}

function guessLine(g, vital) {
  return g.hit ? 'Tebakanmu kena.' : `Kamu menebak ${low(vital(g.said)?.label ?? '')}. Ternyata ${low(vital(g.actual)?.label ?? 'ini')}.`;
}
