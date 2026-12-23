import { useEffect } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, Check, Minus, RotateCcw, X } from 'lucide-react';
import { formatValue, ENDING } from './model';
import { useVoiceChain } from './stage/Narrative';
import { goalText, costText } from './stage/Situation';
import { useReadAloud } from './voice/useVoice';
import { sfx } from './sound';
import { Person as Figure } from './people/Person';

const low = (s) => (/^.[A-Z]/.test(s) ? s : s.replace(/^./, (c) => c.toLowerCase()));
const num = (g, x) => Number(x).toLocaleString('id-ID', { minimumFractionDigits: g.decimals ?? 0, maximumFractionDigits: g.decimals ?? 0 });

/**
 * The end, in the order it teaches: did it work, which decision carried it
 * (measured by replaying the run, not by opinion), how well you saw the price
 * coming, one principle with your own evidence, and who is left with it.
 */
export function Debrief({ world, onReplay, onReplayFrom, onNext, nextTitle, onExit, resultsSlot }) {
  const e = world.ending ?? {};
  const present = useIsPresent();
  useEffect(() => {
    sfx.stamp();
  }, []);
  useReadAloud([e.title, e.reason, e.lesson?.text, e.lesson?.use], present);
  useVoiceChain(
    [
      { text: e.title, by: 'narrator', pri: 2, delay: 450 },
      { text: e.reason, by: 'narrator', pri: 2, delay: 300 },
    ],
    present
  );
  const goals = e.goals ?? [];
  const log = world.log ?? [];
  const t = e.turning;
  const g = e.guesses;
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
          <p className="xp-clock">
            {world.scenario?.title}
            {!goals.length && e.type ? `. ${ENDING[e.type]?.label ?? 'Selesai'}` : '. Hasil akhir'}
          </p>
          <h1 className="xp-serif xp-headline">{e.title ?? 'Realm selesai.'}</h1>
          {e.reason && <p className="xp-story">{e.reason}</p>}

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
              <h2>{t.kind === 'better' ? 'Keputusan yang paling menentukan' : 'Keputusan yang menyelamatkanmu'}</h2>
              <div className="xp-turn">
                <p className="xp-turn-what">
                  {t.clock}. Keputusanmu: <b>{t.chose}</b>. {t.kind === 'better' ? 'Kalau' : 'Seandainya'} kamu <b>{t.instead}</b> dan sisanya sama, hasilnya begini.
                </p>
                <table className="xp-turn-table">
                  <thead>
                    <tr>
                      <th scope="col">Sasaran</th>
                      <th scope="col">Kamu</th>
                      <th scope="col">Kalau diganti</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goals.map((x, i) => {
                      const alt = t.goals[i];
                      const moved = Math.abs(alt.value - x.value) > 0.004 * x.span;
                      return (
                        <tr key={x.vital} style={{ color: moved ? undefined : 'var(--xp-ink-2)' }}>
                          <td>{x.label}</td>
                          <td>
                            {num(x, x.value)} {x.met ? '✓' : ''}
                          </td>
                          <td style={{ fontWeight: moved ? 700 : 400, color: !moved ? undefined : alt.met && !x.met ? 'var(--xp-stable)' : !alt.met && x.met ? 'var(--xp-signal)' : undefined }}>
                            {moved ? num(x, alt.value) : 'sama'} {moved && alt.met ? '✓' : ''}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {t.failed && <p className="xp-lesson-e">Dengan pilihan itu, permainanmu berhenti lebih awal.</p>}
                {onReplayFrom && t.kind === 'better' && (
                  <button type="button" className="xp-btn xp-btn-solid" onClick={() => onReplayFrom(t.index)}>
                    <RotateCcw className="h-4 w-4" /> Coba lagi dari titik ini
                  </button>
                )}
              </div>
            </section>
          )}

          {e.lesson && (
            <section>
              <h2>Yang bisa kamu bawa keluar</h2>
              <p className="xp-lesson">{e.lesson.text}</p>
              <p className="xp-lesson-e">Buktinya di permainanmu. {e.lesson.evidence}</p>
              <p className="xp-lesson-u">
                <small>Pakai di luar sini</small>
                {e.lesson.use}
              </p>
            </section>
          )}

          {g?.total > 0 && (
            <section>
              <h2>
                Tebakanmu soal harga: {g.hit} dari {g.total} kena
              </h2>
              <div className="xp-pips" aria-hidden>
                {guessed.map((x) => (
                  <i key={x.step} data-hit={x.outcome.guess.hit || undefined}>
                    {x.outcome.guess.hit ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}
                  </i>
                ))}
              </div>
              <p className="xp-lesson-e">
                {g.blind ? `Yang paling sering luput: ${low(label(g.blind.vital))}${g.blind.times > 1 ? `, ${g.blind.times} kali` : ''}. Di permainan berikutnya, tanyakan angka itu lebih dulu.` : 'Kamu melihat semua harganya sebelum terjadi.'}
                {before?.guessed ? ` Sebelumnya ${before.hit} dari ${before.guessed}.` : ''}
              </p>
            </section>
          )}

          {resultsSlot && (
            <section>
              <h2>Penilaian</h2>
              {resultsSlot}
            </section>
          )}

          {people.length > 0 && (
            <section>
              <h2>Siapa yang menanggung keputusanmu</h2>
              <ul className="xp-carry">
                {people.map((p) => (
                  <li key={p.id}>
                    <Figure who={p} mood={p.mood ?? 0} react={p.d > 0.05 ? 'nod' : p.d < -0.05 ? 'shake' : null} size={56} round />
                    <p>
                      <b>{p.name}</b>, {low(p.role)}: {p.d > 0.05 ? 'lebih percaya padamu' : p.d < -0.05 ? 'kepercayaannya turun' : 'tidak berubah'}.
                      {why[p.id] && (
                        <small>
                          “{why[p.id].why}.” {why[p.id].clock}
                        </small>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
              {e.unresolved?.length > 0 && (
                <>
                  <p className="mt-4 text-[15px] font-semibold">Yang belum selesai</p>
                  <ul className="xp-left">
                    {e.unresolved.map((x) => (
                      <li key={x.id}>
                        {x.title}
                        {x.drain && <small>{costText(x, world.vitals)}</small>}
                      </li>
                    ))}
                  </ul>
                </>
              )}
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
              </details>
            </section>
          )}
        </div>
      </div>
      <div className="xp-bar xp-debrief-bar" data-ready>
        {onReplay && (
          <button type="button" className={`xp-btn ${onNext ? '' : 'xp-btn-solid'}`} onClick={onReplay}>
            Main dari awal
          </button>
        )}
        {onNext && (
          <button type="button" className="xp-btn xp-btn-solid" onClick={onNext}>
            {nextTitle ? `Lanjut: ${nextTitle}` : 'Realm berikutnya'} <ArrowRight className="h-4 w-4 shrink-0" />
          </button>
        )}
        {onExit && (
          <button type="button" className="xp-btn xp-btn-ghost" onClick={onExit}>
            Lobi
          </button>
        )}
      </div>
    </motion.div>
  );
}
