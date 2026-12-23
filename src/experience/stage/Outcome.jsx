import { useMemo } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import { ArrowRight, Check, X } from 'lucide-react';
import { formatDelta, formatValue, deltaTone, toneColor } from '../model';
import { useReadAloud } from '../voice/useVoice';
import { Person as Figure } from '../people/Person';
import { reactionScene } from '../people/cast';
import { SceneCard } from './SceneCard';
import { useVoiceChain } from './Narrative';
import { costText } from './Situation';

const WORD = { good: 'membaik', bad: 'memburuk', neutral: 'tetap' };
/** a change too small for the number on screen to move is not news */
const shows = (v) => v && Math.abs(v.delta ?? 0) >= 0.5 / 10 ** (v.decimals ?? 0);
/** labels and roles only: sentences may open with a name */
const low = (s) => (/^.[A-Z]/.test(s) ? s : s.replace(/^./, (c) => c.toLowerCase()));

/** One changed vital: how much, which way in words, and why. */
export function Change({ v, delta, rows = [], big, children }) {
  const tone = deltaTone(v, delta);
  const main = rows[0];
  return (
    <div className={`xp-change${big ? ' xp-change-big' : ''}`} data-tone={tone}>
      <p className="xp-change-top">
        <b>{v.label}</b>
        <span className="xp-change-n" style={{ color: toneColor[tone] }}>
          <span aria-hidden>{delta > 0 ? '▲' : '▼'}</span> {formatDelta(v, delta)}
          {v.unit === '%' ? '' : ` ${v.unit}`} <em>{WORD[tone]}</em>
        </span>
        {big && (
          <span className="xp-change-to">
            {formatValue(v, v.value - delta)} → {formatValue(v)}
          </span>
        )}
      </p>
      {children}
      {main && <p className="xp-change-why">{main.why}.</p>}
      {rows.length > 1 && (
        <ul className="xp-change-more">
          {rows.slice(1, big ? 3 : 2).map((r, i) => (
            <li key={i}>
              {formatDelta({ decimals: Number.isInteger(r.delta) ? 0 : 1 }, r.delta)}: {r.why}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The answer to a decision, in the order the player is asking: was I right,
 * what got worse and why, what else moved, who carries it, what stays open.
 * A live server sends less (headline, why, deltas): the same page shows that.
 */
export function Outcome({ outcome: o, world, onContinue, busy }) {
  const { vitals, stakeholders: people, scenario } = world;
  const present = useIsPresent();
  const vital = (id) => vitals.find((v) => v.id === id);
  const old = !o.changes;
  useVoiceChain(
    [
      { text: o.headline, by: 'narrator', pri: 1, delay: 260 },
      { text: old ? o.why : null, by: 'narrator', pri: 2, delay: 300 },
    ],
    present
  );
  const changes = old
    ? vitals.filter((v) => o.deltas?.[v.id] != null).map((v) => ({ id: v.id, rows: [] }))
    : o.changes.map((c) => ({ ...c, rows: c.rows })).sort((a, b) => Math.abs(b.w) - Math.abs(a.w));
  const price = changes.find((c) => c.id === o.price) ?? null;
  const others = changes.filter((c) => c !== price && shows(vital(c.id)));
  const feel = o.feel ?? Object.entries(o.moodDeltas ?? {}).map(([id, delta]) => ({ id, delta }));
  const top = feel[0];
  const topWho = people.find((p) => p.id === top?.id);
  const scene = useMemo(
    () => (topWho ? reactionScene({ setting: world.beat?.scene?.setting ?? scenario?.scene?.setting, people, deltas: { [top.id]: top.delta }, role: scenario?.role }) : null),
    // the reaction is built once: people as they were when it landed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [o]
  );
  useReadAloud([o.headline, o.guess ? guessLine(o.guess, vital) : null, o.priceText, o.why, o.note], present);
  const opened = (o.opened ?? []).map((id) => world.threads.find((t) => t.id === id)).filter(Boolean);
  const closed = (o.closed ?? []).map((id) => world.threads.find((t) => t.id === id)).filter(Boolean);
  const reckon = o.items?.[0]?.truth != null;
  const crewItems = !reckon && o.items?.some((i) => i.line) ? o.items : null;
  return (
    <motion.section className="xp-decide" aria-live="polite" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="xp-decide-scroll xp-scroll">
        <div className="xp-page xp-out">
          <div className="xp-out-main">
            <p className="xp-clock">{o.timedOut ? `Waktu habis. Yang berjalan: ${o.choice}` : o.choice}</p>
            <h1 className="xp-serif xp-headline xp-headline-s">{o.headline ?? 'Keputusanmu dijalankan.'}</h1>
            {reckon && (
              <ul className="xp-checks">
                {o.items.map((i) => (
                  <li key={i.id} data-ok={i.ok || undefined}>
                    <span aria-hidden>{i.ok ? <Check className="h-4 w-4" strokeWidth={3} /> : <X className="h-4 w-4" strokeWidth={3} />}</span>
                    <p>
                      <b>{i.label.replace(/^./, (c) => c.toUpperCase())}:</b> {i.ok ? `${i.said}. Cocok.` : `kamu menjawab “${i.said}”. Catatannya: “${i.truth}”.`}
                      {!i.ok && <small>{i.evidence}</small>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {crewItems && (
              <ul className="xp-posts">
                {crewItems.map((i) => (
                  <li key={i.id} data-ok={i.ok || undefined}>
                    <b>{i.line}</b>
                    <small>
                      {i.who} · {i.action}
                    </small>
                  </li>
                ))}
              </ul>
            )}
            {price && !reckon && vital(price.id) && (
              <Change big v={vital(price.id)} delta={vital(price.id).delta || price.own} rows={price.rows}>
                <p className="xp-verdict" data-hit={o.guess ? String(o.guess.hit) : undefined}>
                  {o.guess ? guessLine(o.guess, vital) : 'Ini yang paling memburuk.'}
                </p>
              </Change>
            )}
            {!old && !price && !reckon && <p className="xp-verdict">Tidak ada yang memburuk karena keputusan ini.</p>}
            {others.length > 0 && (
              <div className="xp-others">
                {others.map((c) => (
                  <Change key={c.id} v={vital(c.id)} delta={vital(c.id).delta} rows={c.rows} />
                ))}
              </div>
            )}
            {o.why && <p className="xp-story mt-4">{o.why}</p>}
          </div>
          <aside className="xp-out-side">
            {scene && (
              <figure className="xp-react">
                <SceneCard scene={scene} height="100%" className="h-full" label={`${topWho.name} bereaksi`} />
                {top.why && (
                  <figcaption>
                    “{top.why}.” <span>{topWho.name}</span>
                  </figcaption>
                )}
              </figure>
            )}
            {feel.length > 1 && (
              <ul className="xp-feel">
                {feel.slice(1, 3).map((f) => {
                  const p = people.find((x) => x.id === f.id);
                  return (
                    p && (
                      <li key={f.id}>
                        <Figure who={p} mood={p.mood} react={f.delta > 0 ? 'nod' : 'shake'} size={36} round />
                        <span>
                          <b>{p.name}</b> {f.why ?? (f.delta > 0 ? 'lebih percaya padamu' : 'kecewa')}
                        </span>
                      </li>
                    )
                  );
                })}
              </ul>
            )}
            {(opened.length > 0 || closed.length > 0) && (
              <ul className="xp-threads-new">
                {opened.map((t) => (
                  <li key={t.id} data-open>
                    <b>Masalah baru:</b> {t.title}.{t.drain ? ` ${costText(t, vitals)}.` : ''}
                  </li>
                ))}
                {closed.map((t) => (
                  <li key={t.id}>
                    <b>Selesai:</b> {t.title}.
                  </li>
                ))}
              </ul>
            )}
            {o.note && (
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
          {o.next || world.mode !== 'sim' ? 'Lanjut' : 'Lihat hasil akhirnya'} <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.section>
  );
}

function guessLine(g, vital) {
  return g.hit ? 'Tebakanmu kena.' : `Kamu menebak ${low(vital(g.said)?.label ?? '')}. Ternyata ${low(vital(g.actual)?.label ?? 'ini')}.`;
}
