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
            <p>{a.results?.reason ?? 'Buktinya sedang diperiksa.'}</p>
            <dl>
              <dt>Kompetensi</dt>
              <dd>{a.results?.competency ?? 'Belum dapat dinilai'}</dd>
              <dt>Pengalaman</dt>
              <dd>{a.results?.exp ?? 'Belum tersedia'}</dd>
              <dt>Utang belajar</dt>
              <dd>{a.results?.debt ?? 'Belum tersedia'}</dd>
              <dt>Sertifikat</dt>
              <dd>
                {a.results?.credential_status === 'not_issued'
                  ? 'Belum diterbitkan'
                  : 'Belum diverifikasi'}
              </dd>
            </dl>
          </article>
        ))
      ) : (
        <p>Jawabanmu belum dinilai. Nilainya muncul di sini setelah selesai diperiksa.</p>
      )}
    </section>
  );
};
