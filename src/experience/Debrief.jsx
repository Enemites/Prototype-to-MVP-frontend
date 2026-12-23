import { useEffect } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, Check, Minus, RotateCcw, X } from 'lucide-react';
import { formatValue, ENDING } from './model';
import { useVoiceChain } from './stage/Narrative';
import { goalText } from './stage/Situation';
import { useReadAloud } from './voice/useVoice';
import { sfx } from './sound';
import { Person as Figure } from './people/Person';

const low = (s) => (/^.[A-Z]/.test(s) ? s : s.replace(/^./, (c) => c.toLowerCase()));
const num = (g, x) => Number(x).toLocaleString('id-ID', { minimumFractionDigits: g.decimals ?? 0, maximumFractionDigits: g.decimals ?? 0 });

/**
 * The end: did it work, the one decision that would have changed it (measured
 * by replaying the run, not by opinion), who feels what now, and how well you
 * saw the price coming. The rest is one tap away.
 */
export function Debrief({ world, onReplay, onReplayFrom, onNext, nextTitle, onExit, resultsSlot }) {
  const e = world.ending ?? {};
  const present = useIsPresent();
  useEffect(() => {
    sfx.stamp();
  }, []);
  useReadAloud([e.title, !e.goals?.length && e.reason], present);
  useVoiceChain([{ text: e.title, by: 'narrator', pri: 2, delay: 450, caption: false }], present);
  const goals = e.goals ?? [];
  // how far a value still is from its goal
  const miss = (x, value) => {
    const { atLeast, atMost } = world.vitals.find((v) => v.id === x.vital).goal;
    return Math.max(atLeast != null ? atLeast - value : 0, atMost != null ? value - atMost : 0);
  };
  const log = world.log ?? [];
  const t = e.turning;
  const g = e.guesses;
  // the strongest reason to stay: one decision away from a different ending
  const again = !!onReplayFrom && t?.kind === 'better';
  const guessed = log.filter((x) => x.outcome?.guess);
  const label = (id) => world.vitals.find((v) => v.id === id)?.label ?? id;
  const before = e.record?.before;
  const starts = Object.fromEntries((world.scenario?.stakeholders ?? []).map((p) => [p.id, p.mood ?? 0]));
  const people = world.stakeholders.map((p) => ({ ...p, d: (p.mood ?? 0) - (starts[p.id] ?? 0) })).sort((a, b) => a.d - b.d);
  // the moment that explains where each of them ended up: the strongest one in that direction
  const why = {};
  for (const x of log)
    for (const f of x.outcome?.feel ?? []) {
      const d = people.find((p) => p.id === f.id)?.d ?? 0;
      if (f.delta * d > 0 && (!why[f.id] || Math.abs(f.delta) > Math.abs(why[f.id].delta))) why[f.id] = { ...f, clock: x.clock };
    }
  return (
    <motion.div className="xp-debrief" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="xp-debrief-scroll xp-scroll">
        <div className="xp-page">
          {onExit && (
            <button type="button" className="xp-debrief-out" onClick={onExit}>
              Lobi
            </button>
          )}
          <p className="xp-clock">
            {world.scenario?.title}
            {!goals.length && e.type ? `. ${ENDING[e.type]?.label ?? 'Selesai'}` : '. Hasil akhir'}
          </p>
          <h1 className="xp-serif xp-headline">{e.title ?? 'Realm selesai.'}</h1>
          {/* the list below already says which goals are safe */}
          {e.reason && !goals.length && <p className="xp-story">{e.reason}</p>}

          {goals.length > 0 && (
            <ul className="xp-result" aria-label="Sasaran">
              {goals.map((x) => {
                const v = world.vitals.find((y) => y.id === x.vital);
                return (
                  <li key={x.vital} data-met={x.met || undefined}>
                    <span aria-hidden>{x.met ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Minus className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                    <b>
                      {x.label}
                      <small>
                        sasaran {goalText(v)}
                      </small>
                    </b>
                    <span className="xp-result-v">
                      {formatValue(v, x.value)}
                      <small>{x.met ? 'tercapai' : `${x.least ? 'kurang' : 'lebih'} ${num(x, Math.abs(x.gap))}`}</small>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {before && (
            <p className="xp-story">
              Permainanmu sebelumnya: {before.met} dari {goals.length} sasaran.
            </p>
          )}

          {t && (
            <section>
              <h2>{t.kind === 'better' ? 'Kalau satu hal diganti' : 'Keputusan yang menyelamatkanmu'}</h2>
              <div className="xp-turn">
                <p className="xp-turn-what">
                  {t.clock}. Kalau {t.kind === 'better' ? '' : 'saja '}kamu <b>{t.instead}</b>:
                </p>
                {t.failed ? (
                  <p className="xp-lesson-e">Permainanmu berhenti lebih awal.</p>
                ) : (
                  <ul className="xp-alt">
                    {goals.map((x, i) => {
                      const alt = t.goals[i];
                      if (Math.abs(alt.value - x.value) <= 0.004 * x.span) return null;
                      return (
                        <li key={x.vital} data-tone={alt.met && !x.met ? 'good' : !alt.met && x.met ? 'bad' : undefined}>
                          <span>{x.label}</span>
                          <b>
                            {num(x, x.value)} → {num(x, alt.value)}
                          </b>
                          <small>{alt.met !== x.met ? (alt.met ? 'tercapai' : 'lepas') : alt.met ? '' : miss(x, alt.value) < miss(x, x.value) ? 'mendekat' : 'menjauh'}</small>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          )}

          {people.length > 0 && (
            <section>
              <h2>Mereka sekarang</h2>
              <ul className="xp-carry" style={{ '--n': people.length }}>
                {people.map((p) => (
                  <li key={p.id} title={why[p.id] ? `“${why[p.id].why}.”` : undefined}>
                    <Figure who={p} mood={p.mood ?? 0} react={p.d > 0.05 ? 'nod' : p.d < -0.05 ? 'shake' : null} size={56} round />
                    <b>{p.name}</b>
                    <small data-tone={p.d > 0.05 ? 'good' : p.d < -0.05 ? 'bad' : undefined}>{p.d > 0.05 ? 'lebih percaya' : p.d < -0.05 ? 'kecewa' : 'tetap'}</small>
                  </li>
                ))}
              </ul>
              {why[people[0].id] && people[0].d < -0.05 && (
                <p className="xp-lesson-e">
                  “{why[people[0].id].why}.” {people[0].name}
                </p>
              )}
            </section>
          )}

          {g?.total > 0 && (
            <section className="xp-guessed">
              <h2>
                Tebakanmu kena {g.hit} dari {g.total}
              </h2>
              <div className="xp-pips" aria-hidden>
                {guessed.map((x) => (
                  <i key={x.step} data-hit={x.outcome.guess.hit || undefined}>
                    {x.outcome.guess.hit ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}
                  </i>
                ))}
              </div>
              {(g.blind?.times > 1 || before?.guessed > 0) && (
                <p className="xp-lesson-e">
                  {g.blind?.times > 1 ? `Yang paling sering luput: ${low(label(g.blind.vital))}, ${g.blind.times} kali. ` : ''}
                  {before?.guessed ? `Sebelumnya ${before.hit} dari ${before.guessed}.` : ''}
                </p>
              )}
            </section>
          )}

          {resultsSlot && (
            <section>
              <h2>Penilaian</h2>
              {resultsSlot}
            </section>
          )}

          {log.length > 0 && (
            <section>
              <details>
                <summary>Lihat semua keputusanmu</summary>
                <ol>
                  {log.map((x) => (
                    <li key={x.step}>
                      <b>{x.choice}</b>
                      <small>
                        {x.clock}. {x.outcome?.headline}
                      </small>
                    </li>
                  ))}
                </ol>
                {again && onReplay && (
                  <button type="button" className="xp-btn mt-3" onClick={onReplay}>
                    Main dari awal
                  </button>
                )}
              </details>
            </section>
          )}
        </div>
      </div>
      <div className="xp-bar xp-debrief-bar" data-ready>
        {again ? (
          <button type="button" className="xp-btn xp-btn-solid" onClick={() => onReplayFrom(t.index)}>
            <RotateCcw className="h-4 w-4 shrink-0" /> Ulangi {t.clock.split(',')[0].replace(/^Pukul/, 'pukul')}
          </button>
        ) : (
          onReplay && (
            <button type="button" className={`xp-btn ${onNext ? '' : 'xp-btn-solid'}`} onClick={onReplay}>
              Main dari awal
            </button>
          )
        )}
        {onNext && (
          <button type="button" className={`xp-btn ${again ? '' : 'xp-btn-solid'}`} onClick={onNext}>
            {nextTitle ?? 'Realm berikutnya'} <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        )}
      </div>
    </motion.div>
  );
}
