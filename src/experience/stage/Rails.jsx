import { Person as Figure } from '../people/Person';
import { costText } from './Situation';

const moodWord = (m) => (m > 0.45 ? 'mendukungmu' : m > 0.15 ? 'cukup percaya' : m > -0.15 ? 'menunggu' : m > -0.45 ? 'ragu' : 'marah');
const moodColor = (m) => (m > 0.15 ? 'var(--xp-stable)' : m < -0.45 ? 'var(--xp-signal)' : m < -0.15 ? 'var(--xp-caution)' : 'var(--xp-ink-2)');

/** The faces in one line, for screens without the notes open. */
export function PeopleStrip({ people = [], forecast }) {
  if (!people.length) return null;
  return (
    <ul className="flex gap-3 overflow-x-auto xp-noscroll py-1" aria-label="Orang-orang">
      {people.map((p) => {
        const ghost = forecast?.moods?.[p.id];
        const m = ghost != null ? Math.max(-1, Math.min(1, (p.mood ?? 0) + ghost)) : (p.mood ?? 0);
        return (
          <li key={p.id} className="flex flex-col items-center shrink-0 w-[72px] text-center">
            <Figure who={p} mood={p.mood ?? 0} ghost={ghost != null ? m : null} size={44} round />
            <span className="mt-1 text-[12px] font-semibold leading-tight">{p.name}</span>
            <span className="text-[12px]" style={{ color: moodColor(m) }}>
              {moodWord(m)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Catatan: everything that is true but not needed for this decision. What is
 * still open and what it costs, who thinks what and why, what you decided.
 */
export function Notes({ world }) {
  const open = world.threads.filter((t) => t.status !== 'resolved');
  const closed = world.threads.filter((t) => t.status === 'resolved');
  const why = {};
  for (const e of world.log ?? []) for (const f of e.outcome?.feel ?? []) why[f.id] = f.why;
  return (
    <div className="xp-notes">
      <section>
        <h3>Masalah yang belum selesai</h3>
        {open.length ? (
          <ul>
            {open.map((t) => (
              <li key={t.id}>
                <b>{t.title}</b>
                {t.drain && <small>{costText(t, world.vitals)}</small>}
              </li>
            ))}
          </ul>
        ) : (
          <p>Tidak ada.</p>
        )}
        {closed.length > 0 && <p>Sudah selesai: {closed.map((t) => t.title.toLowerCase()).join(', ')}.</p>}
      </section>
      {world.stakeholders.length > 0 && (
        <section>
          <h3>Orang-orang</h3>
          <ul className="xp-notes-people">
            {world.stakeholders.map((p) => (
              <li key={p.id}>
                <Figure who={p} mood={p.mood ?? 0} size={44} round />
                <p>
                  <b>{p.name}</b>
                  <small>
                    {p.role} · <span style={{ color: moodColor(p.mood ?? 0) }}>{moodWord(p.mood ?? 0)}</span>
                  </small>
                  {(why[p.id] ?? p.wants) && <small>{why[p.id] ? `“${why[p.id]}”` : p.wants}</small>}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {world.log?.length > 0 && (
        <section>
          <h3>Keputusanmu</h3>
          <ol>
            {world.log.map((e) => (
              <li key={e.step ?? e.cycle}>
                <b>{e.choice}</b>
                <small>
                  {e.clock}. {e.outcome?.headline}
                </small>
              </li>
            ))}
          </ol>
        </section>
      )}
      {world.feed?.length > 0 && (
        <section>
          <h3>Kabar</h3>
          <ul>
            {world.feed.slice(0, 8).map((f) => (
              <li key={f.id}>
                {f.text}
                {f.t && <small>{f.t}</small>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
