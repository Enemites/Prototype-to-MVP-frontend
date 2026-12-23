import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { SitePage } from '../experience/SiteHeader';

const points = (p) => (p.xp_risk_taker || 0) + (p.xp_analyst || 0) + (p.xp_builder || 0) + (p.xp_strategist || 0);

export default function Leaderboard() {
  const [state, setState] = useState('loading');
  const [rows, setRows] = useState([]);
  const [me, setMe] = useState(null);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [all, user] = await Promise.all([
        apiClient.api.profiles.getLeaderboard(),
        apiClient.auth.isAuthenticated() ? apiClient.auth.me().catch(() => null) : null,
      ]);
      // a static host answers unknown paths with a page: that is not a ranking
      if (!Array.isArray(all)) throw new Error('not a list');
      setRows(all.slice().sort((a, b) => points(b) - points(a)));
      setMe(user);
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const mine = (p) => me && (p.user_id === me.id || (p.email && p.email === me.email));
  return (
    <SitePage narrow>
      <h1 className="xs-h1">Peringkat</h1>
      <p className="xs-lead">Diurutkan menurut poin dari realm buatan AI yang diselesaikan dengan akun.</p>
      {state === 'loading' && (
        <p className="xs-empty" role="status">
          Memuat peringkat…
        </p>
      )}
      {state === 'error' && (
        <div className="xs-empty" role="alert">
          Peringkat belum bisa dimuat karena server tidak menjawab.
          <br />
          <button type="button" className="xp-btn" onClick={load}>
            Coba lagi
          </button>
        </div>
      )}
      {state === 'ready' && rows.length === 0 && (
        <div className="xs-empty">
          Belum ada yang masuk peringkat.
          <br />
          <Link className="xp-btn xp-btn-solid" to="/realms">
            Buka realm
          </Link>
        </div>
      )}
      {state === 'ready' && rows.length > 0 && (
        <ol className="xs-rows" style={{ marginTop: 16 }}>
          {rows.slice(0, 100).map((p, i) => (
            <li key={p.id ?? p.user_id ?? i} data-me={mine(p) || undefined}>
              <span className="n">{i + 1}</span>
              <span>
                {p.name || 'Tanpa nama'}
                {mine(p) && ' (kamu)'}
                <small>{p.total_arenas_completed || 0} realm selesai</small>
              </span>
              <span>
                <b>{points(p).toLocaleString('id-ID')}</b> poin
              </span>
            </li>
          ))}
        </ol>
      )}
    </SitePage>
  );
}
