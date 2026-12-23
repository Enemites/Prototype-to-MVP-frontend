import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import apiClient from '../api/apiClient';
import { SitePage } from '../experience/SiteHeader';
import { SCENARIOS } from '../experience/sim/scenarios';
import { doneOf, loadRun } from '../experience/sim/store';

/**
 * Progress is measured by two things a player can improve: goals met at the
 * end, and how often the guess about the cost was right. Both live on this
 * device, so the page works without an account.
 */
export default function Profile() {
  const rows = useMemo(() => SCENARIOS.map((s) => ({ s, done: doneOf(s.id), run: loadRun(s.id, s.beats) })), []);
  const played = rows.filter((r) => r.done);
  const hit = played.reduce((a, r) => a + (r.done.hit ?? 0), 0);
  const guessed = played.reduce((a, r) => a + (r.done.guessed ?? 0), 0);
  const next = rows.find((r) => r.run) ?? rows.find((r) => !r.done) ?? rows.slice().sort((a, b) => a.done.best / a.done.of - b.done.best / b.done.of)[0];
  return (
    <SitePage narrow>
      <h1 className="xs-h1">Kemajuanmu</h1>
      {played.length === 0 ? (
        <div className="xs-empty">
          Belum ada realm yang kamu selesaikan. Setelah satu selesai, halaman ini menunjukkan sasaran yang tercapai dan seberapa sering tebakanmu kena.
          <br />
          <Link className="xp-btn xp-btn-solid" to={`/realms?play=${next.s.id}`}>
            {next.run ? 'Lanjutkan' : 'Mulai'} {next.s.title} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {guessed > 0 && (
            <section className="xs-big">
              <b>
                {hit} dari {guessed}
              </b>
              <p>
                tebakanmu tentang harga sebuah keputusan kena.{' '}
                {hit / guessed >= 0.6 ? 'Kamu sering melihat harganya sebelum terjadi.' : 'Sebelum memutuskan, tanya: angka mana yang tidak disebut di kartunya?'}
              </p>
            </section>
          )}
          <section className="xs-sec">
            <h2 className="xs-h2">Yang kamu latih</h2>
            <div style={{ marginTop: 10 }}>
              {rows.map(({ s, done, run }) => (
                <Skill key={s.id} s={s} done={done} run={run} />
              ))}
            </div>
          </section>
          <Link className="xp-btn xp-btn-solid xs-next" to={`/realms?play=${next.s.id}`}>
            {next.run ? 'Lanjutkan' : next.done ? 'Main lagi' : 'Mulai'} {next.s.title} <ArrowRight className="h-4 w-4" />
          </Link>
        </>
      )}
      <Account />
      <p className="xs-note">Kemajuan realm disimpan di perangkat ini dan tidak dikirim ke mana pun.</p>
    </SitePage>
  );
}

function Skill({ s, done, run }) {
  const change = done?.before ? done.met - done.before.met : 0;
  return (
    <div className="xs-skill">
      <b>{s.learn}</b>
      <span>{done ? `${done.best} dari ${done.of} sasaran` : run ? `Di keputusan ke-${run.step}` : 'Belum dicoba'}</span>
      <i style={{ '--w': `${done ? (done.best / done.of) * 100 : 0}%` }} aria-hidden />
      <small>
        {s.title}
        {done?.guessed ? `, tebakan terakhir kena ${done.hit} dari ${done.guessed}` : ''}
        {change > 0 ? `, naik ${change} sasaran dari percobaan sebelumnya` : ''}
      </small>
    </div>
  );
}

/** What the server keeps, only for people who signed in. */
function Account() {
  const authed = apiClient.auth.isAuthenticated();
  const [data, setData] = useState(null);
  const [state, setState] = useState(authed ? 'loading' : 'guest');
  const [note, setNote] = useState('');
  const file = useRef(null);
  useEffect(() => {
    if (!authed) return undefined;
    let on = true;
    (async () => {
      try {
        const user = await apiClient.auth.me();
        const [profile] = (await apiClient.entities.UserProfile.filter({ created_by: user.email })) ?? [];
        const [badges, artifacts] = await Promise.all([apiClient.api.user.getAchievements(user.email).catch(() => []), apiClient.api.user.getArtifacts(user.email).catch(() => [])]);
        if (on) {
          setData({ user, profile, kept: [...(badges ?? []), ...(artifacts ?? [])] });
          setState('ready');
        }
      } catch {
        if (on) setState('error');
      }
    })();
    return () => {
      on = false;
    };
  }, [authed]);

  if (state === 'guest')
    return (
      <section className="xs-sec">
        <h2 className="xs-h2">Akun</h2>
        <p className="xs-lead">
          Kamu bermain tanpa akun. <Link className="xs-link" to="/login?redirect=/profile">Masuk</Link> kalau ingin membuat realm sendiri dengan AI.
        </p>
      </section>
    );

  const upload = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      setNote('Fotonya lebih dari 5 MB. Pilih yang lebih kecil.');
      return;
    }
    setNote('Mengunggah foto…');
    const r = new FileReader();
    r.onloadend = async () => {
      try {
        const p = await apiClient.entities.UserProfile.uploadAvatar(String(r.result).split(',')[1] ?? '');
        setData((d) => ({ ...d, profile: { ...d.profile, avatar_url: p.avatar_url || d.profile?.avatar_url } }));
        setNote('Foto diganti.');
      } catch {
        setNote('Foto gagal diunggah. Coba lagi.');
      }
    };
    r.readAsDataURL(f);
  };
  const p = data?.profile;
  return (
    <section className="xs-sec">
      <h2 className="xs-h2">Akun</h2>
      {state === 'loading' && <p className="xs-lead">Memuat akunmu…</p>}
      {state === 'error' && <p className="xs-lead">Akunmu belum bisa dimuat. Kemajuan di atas tetap aman di perangkat ini.</p>}
      {state === 'ready' && (
        <>
          <div className="xs-me">
            {p?.avatar_url ? <img src={avatarSrc(p.avatar_url)} alt="" /> : <span aria-hidden>{(data.user.name || data.user.full_name || data.user.email || '?')[0].toUpperCase()}</span>}
            <div>
              <b>{data.user.name || data.user.full_name || data.user.email}</b>
              <small>{p?.total_arenas_completed ? `${p.total_arenas_completed} realm AI selesai` : 'Belum ada realm AI yang selesai'}</small>
            </div>
            {p && (
              <button type="button" className="xp-btn" onClick={() => file.current?.click()}>
                Ganti foto
              </button>
            )}
            <input ref={file} type="file" accept="image/*" hidden onChange={upload} />
          </div>
          {note && (
            <p className="xs-note" role="status">
              {note}
            </p>
          )}
          {data.kept.length > 0 && (
            <ul className="xs-rows" style={{ marginTop: 12 }}>
              {data.kept.slice(0, 8).map((b) => (
                <li key={b.id ?? b.title ?? b.name}>
                  <span>
                    {b.title ?? b.name}
                    {b.description && <small>{b.description}</small>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <button
        type="button"
        className="xp-btn"
        style={{ marginTop: 16 }}
        onClick={() => {
          apiClient.auth.clearAllData();
          window.location.href = '/realms';
        }}
      >
        Keluar dari akun
      </button>
    </section>
  );
}

const avatarSrc = (u) => (/^(https?:|data:)/.test(u) ? u : `${import.meta.env.VITE_API_BASE_URL || ''}${u}`);
