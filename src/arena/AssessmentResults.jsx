import { useEffect, useState } from 'react';
import { modularArena, arenaError } from '../api/modularArena';
export const AssessmentResults = ({ arenaId }) => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    modularArena
      .results(arenaId)
      .then((r) => {
        if (!cancelled) setResult(r);
      })
      .catch((e) => {
        if (!cancelled) setError(arenaError(e));
      });
    return () => {
      cancelled = true;
    };
  }, [arenaId]);
  if (error) return <p role="alert">{error}</p>;
  if (!result) return <p>Memuat penilaian…</p>;
  return (
    <section className="space-y-3">
      <h2>Penilaian</h2>
      {result.assessments.length ? (
        result.assessments.map((a) => (
          <article key={a.input_id}>
            <p>{a.results?.reason ?? 'Evidence sedang diproses.'}</p>
            <dl>
              <dt>Kompetensi</dt>
              <dd>{a.results?.competency ?? 'Belum dapat dinilai'}</dd>
              <dt>Exp</dt>
              <dd>{a.results?.exp ?? 'Belum tersedia'}</dd>
              <dt>Debt</dt>
              <dd>{a.results?.debt ?? 'Belum tersedia'}</dd>
              <dt>Credential</dt>
              <dd>
                {a.results?.credential_status === 'not_issued'
                  ? 'Belum diterbitkan'
                  : 'Belum diverifikasi'}
              </dd>
            </dl>
          </article>
        ))
      ) : (
        <p>Evidence belum dinilai. Nilai kompetensi dan Exp belum tersedia.</p>
      )}
    </section>
  );
};
