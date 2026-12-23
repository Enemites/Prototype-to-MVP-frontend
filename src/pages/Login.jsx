import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { SitePage } from '../experience/SiteHeader';

// only paths inside this app: a crafted link must not send people elsewhere after they sign in
const safePath = (p) => (p && /^\/(?![/\\])/.test(p) ? p : '/realms');

const MESSAGES = [
  [/already registered|email already/i, 'Email ini sudah punya akun. Pilih Masuk di atas.'],
  [/invalid email or password|invalid credentials/i, 'Email atau kata sandinya tidak cocok.'],
  [/network error|timeout|failed to fetch/i, 'Server tidak bisa dihubungi. Periksa koneksimu lalu coba lagi.'],
];

export default function Login() {
  const [params] = useSearchParams();
  const [creating, setCreating] = useState(params.get('baru') === '1');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [wrong, setWrong] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);
  const navigate = useNavigate();
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setWrong((w) => ({ ...w, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const w = {};
    if (creating && !form.name.trim()) w.name = 'Isi namamu.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) w.email = 'Tulis alamat email lengkap, misalnya nama@contoh.com.';
    if (!form.password) w.password = 'Isi kata sandimu.';
    setWrong(w);
    const first = ['name', 'email', 'password'].find((k) => w[k]);
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (creating) await apiClient.auth.register(form.email.trim(), form.password, form.name.trim());
      else await apiClient.auth.login(form.email.trim(), form.password);
      navigate(safePath(params.get('redirect')), { replace: true });
    } catch (err) {
      const text = String(err.response?.data?.error || err.message || '');
      setError(MESSAGES.find(([re]) => re.test(text))?.[1] ?? (err.response ? 'Server menolak permintaan ini. Coba lagi sebentar lagi.' : MESSAGES[2][1]));
      setBusy(false);
    }
  };

  const mode = (on) => () => {
    setCreating(on);
    setError('');
    setWrong({});
  };

  return (
    <SitePage narrow>
      <div className="xs-account">
        <h1 className="xs-h1">{creating ? 'Buat akun' : 'Masuk'}</h1>
        <p className="xs-lead">
          Akun dipakai untuk membuat realm sendiri dengan AI. <Link className="xs-link" to="/realms">Empat realm yang ada</Link> bisa dimainkan tanpa akun.
        </p>
        <div className="xs-seg" style={{ marginTop: 20 }} role="radiogroup" aria-label="Masuk atau buat akun">
          {[
            [false, 'Masuk'],
            [true, 'Buat akun'],
          ].map(([v, l]) => (
            <button key={l} type="button" role="radio" aria-checked={creating === v} data-on={creating === v || undefined} onClick={mode(v)}>
              {l}
            </button>
          ))}
        </div>
        <form className="xs-form" onSubmit={submit} noValidate>
          {creating && <Field id="name" label="Nama" autoComplete="name" value={form.name} onChange={set('name')} wrong={wrong.name} />}
          <Field id="email" label="Email" type="email" autoComplete="email" inputMode="email" value={form.email} onChange={set('email')} wrong={wrong.email} />
          <Field id="password" label="Kata sandi" type={shown ? 'text' : 'password'} autoComplete={creating ? 'new-password' : 'current-password'} value={form.password} onChange={set('password')} wrong={wrong.password}>
            <button type="button" onClick={() => setShown((v) => !v)} aria-pressed={shown}>
              {shown ? 'Sembunyikan' : 'Lihat'}
            </button>
          </Field>
          {error && (
            <p role="alert" className="xs-err" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <button className="xp-btn xp-btn-solid" disabled={busy}>
            {busy ? 'Sebentar…' : creating ? 'Buat akun' : 'Masuk'}
          </button>
        </form>
      </div>
    </SitePage>
  );
}

function Field({ id, label, wrong, children, ...input }) {
  return (
    <div className="xs-field">
      <label htmlFor={`f-${id}`}>{label}</label>
      <div className="xs-pw" data-plain={!children || undefined}>
        <input id={`f-${id}`} name={id} aria-invalid={!!wrong} aria-describedby={wrong ? `e-${id}` : undefined} {...input} />
        {children}
      </div>
      {wrong && (
        <span id={`e-${id}`} className="xs-err">
          {wrong}
        </span>
      )}
    </div>
  );
}
