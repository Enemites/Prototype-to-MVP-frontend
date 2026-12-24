import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { SCENARIOS } from './sim/scenarios';
import { clearRun, doneOf, loadRun } from './sim/store';
import { sfx } from './sound';
import { resolveScene } from './people/cast';
import { SceneCard } from './stage/SceneCard';
import { Sheet } from './stage/Overlays';
import { SitePage } from './SiteHeader';

const DOMAINS = [
  ['operations', 'Operasi'],
  ['strategy', 'Strategi'],
  ['startup', 'Startup'],
  ['energy', 'Energi'],
  ['crisis_response', 'Krisis'],
  ['finance', 'Keuangan'],
  ['general', 'Umum'],
];
const LEVELS = ['Pemanasan', 'Ringan', 'Menantang', 'Berat', 'Sangat berat'];

/**
 * The lobby answers one question: what do I want to get better at? Each card
 * leads with the skill, then the situation that trains it. A run you left is
 * the first thing offered; otherwise the next realm is.
 */
export function Lobby({ onPlay, onGenerate, canGenerate, generating, error }) {
  const [custom, setCustom] = useState(false);
  const realms = useMemo(() => SCENARIOS.map((s) => ({ s, run: loadRun(s.id, s.beats), done: doneOf(s.id) })), []);
  const next = realms.find((r) => r.run) ?? realms.find((r) => !r.done) ?? realms.slice().sort((a, b) => a.done.best / a.done.of - b.done.best / b.done.of)[0];
  const play = (id, fresh) => {
    if (fresh) clearRun(id);
    sfx.lift();
    onPlay(id);
  };
  return (
    <SitePage>
      <h1 className="xs-h1">Mau berlatih apa hari ini?</h1>
      <p className="xs-lead">Kamu memegang satu peran. Keputusan awalmu mengubah keputusan berikutnya.</p>
      <div className="xs-realms">
        {realms.map(({ s, run, done }) => (
          <article key={s.id} className="xs-realm" data-realm={s.id} data-next={next.s === s || undefined}>
            <div className="xs-realm-pic">
              <SceneCard scene={resolveScene(s.scene, { role: s.role, advisor: s.advisor, stakeholders: s.stakeholders })} height="100%" className="h-full" label={`${s.role}, ${s.org}`} />
            </div>
            <div className="xs-realm-body">
              <h3>{s.learn}</h3>
              <p className="xs-realm-what">
                <b>{s.title}.</b> {s.tagline}
              </p>
              <p className="xs-realm-meta">
                Peranmu: {s.role} · {s.level}
              </p>
              {done && (
                <p className="xs-realm-done">
                  Terakhir {done.met} dari {done.of} sasaran
                  {done.guessed ? `, tebakan kena ${done.hit} dari ${done.guessed}` : ''}
                </p>
              )}
              <div className="xs-realm-act">
                {run ? (
                  <>
                    <button type="button" className="xp-btn xp-btn-solid" onClick={() => play(s.id)}>
                      Lanjutkan dari {s.beats[run.beatId].clock.replace(/^Pukul/, 'pukul').replace(/, rapat.*| sampai .*/, '')} <ArrowRight className="h-4 w-4" />
                    </button>
                    <button type="button" className="xp-btn xp-btn-ghost" onClick={() => play(s.id, true)}>
                      <RotateCcw className="h-4 w-4" /> Dari awal
                    </button>
                  </>
                ) : (
                  <button type="button" className={`xp-btn ${next.s === s ? 'xp-btn-solid' : ''}`} onClick={() => play(s.id, true)}>
                    {done ? 'Main lagi' : 'Mulai'} <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      <p className="xs-lead" style={{ marginTop: 28 }}>
        Butuh situasi dari bidangmu sendiri?{' '}
        <button type="button" className="xs-link" onClick={() => setCustom(true)}>
          Buat realm dengan AI
        </button>
      </p>
      <Sheet open={custom} onClose={() => setCustom(false)} title="Buat realm dengan AI">
        {canGenerate ? (
          <CustomForm onGenerate={onGenerate} generating={generating} error={error} />
        ) : (
          <div className="xs-empty">
            Realm buatan AI disimpan di akunmu, jadi kamu perlu masuk dulu. Empat realm di halaman ini tidak butuh akun.
            <br />
            <Link className="xp-btn xp-btn-solid" to="/login?redirect=/realms">
              Masuk
            </Link>
          </div>
        )}
      </Sheet>
    </SitePage>
  );
}

function CustomForm({ onGenerate, generating, error }) {
  const [domain, setDomain] = useState('operations');
  const [level, setLevel] = useState(2);
  return (
    <form
      className="xs-form"
      onSubmit={(e) => {
        e.preventDefault();
        onGenerate?.({ domain_tag: domain, complexity_level: level * 2 });
      }}
    >
      <Choice label="Bidang" value={domain} onChange={setDomain} options={DOMAINS} />
      <Choice label="Tingkat kesulitan" value={level} onChange={setLevel} options={LEVELS.map((l, i) => [i + 1, l])} />
      {error && (
        <p role="alert" className="xs-err">
          {error}
        </p>
      )}
      <button className="xp-btn xp-btn-solid" disabled={generating}>
        {generating ? 'Menyusun situasi…' : 'Buat realm'}
      </button>
    </form>
  );
}

function Choice({ label, value, onChange, options }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-2 text-[15px] font-semibold">{label}</p>
      <div className="xs-seg">
        {options.map(([id, text]) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} data-on={value === id || undefined} onClick={() => (sfx.tick(), onChange(id))}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
