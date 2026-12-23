import { Link, NavLink } from 'react-router-dom';
import apiClient from '../api/apiClient';
import { SoundMenu } from './SoundMenu';
import './xp.css';
import './stage/stage.css';
import './site.css';

/** One header for every page outside the table. */
export function SiteHeader({ children }) {
  const authed = apiClient.auth.isAuthenticated();
  return (
    <header className="xs-head">
      <Link to="/" className="xs-brand" aria-label="Enemites, beranda">
        <img src="/favicon.png" alt="" />
        <span>Enemites</span>
      </Link>
      <nav aria-label="Navigasi utama">
        <NavLink to="/realms">Realms</NavLink>
        <NavLink to="/profile">Kemajuan</NavLink>
        {!authed && (
          <NavLink to="/login" className="xs-wide">
            Masuk
          </NavLink>
        )}
        {children}
        <SoundMenu />
      </nav>
    </header>
  );
}

/** Page frame outside the table: header, one column, and a quiet footer. */
export function SitePage({ children, narrow, header }) {
  return (
    <div className="xp-root xs-root">
      <div className="xp-layer xs-frame">
        {header ?? <SiteHeader />}
        <main className={narrow ? 'xs-main xs-narrow' : 'xs-main'}>{children}</main>
        <footer className="xs-foot">
          <Link to="/lab">Lab modul</Link>
          <Link to="/leaderboard">Peringkat</Link>
        </footer>
      </div>
    </div>
  );
}
