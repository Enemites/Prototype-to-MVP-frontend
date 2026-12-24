import React, { Suspense, lazy, useEffect, useLayoutEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import { VoiceCaption } from './experience/voice/VoiceLayer.jsx';
import { voice } from './experience/voice/engine';
import { reader } from './experience/voice/reader';
import { scenarioById } from './experience/sim/scenarios';

// Home carries its own first decision; everything else arrives when it is opened
// (the realms chunk is fetched quietly once Home has settled).
const arena = () => import('./pages/Arena.jsx');
const Arena = lazy(arena);
const Lab = lazy(() => import('./pages/Lab.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Feature1 = lazy(() => import('./pages/experiments/Feature1.jsx'));

const TITLES = {
  '/': 'Enemites · latihan mengambil keputusan',
  '/realms': 'Realms · Enemites',
  '/lab': 'Lab modul · Enemites',
  '/profile': 'Kemajuan · Enemites',
  '/leaderboard': 'Peringkat · Enemites',
  '/login': 'Masuk · Enemites',
  '/experiments/feature1': 'Eksperimen · Enemites',
};

// A new URL is a new scene (Lab back arrow, browser back, lobby <-> table):
// the old page's lines and its read-aloud stop. A layout effect, so it runs
// before the new page's effects speak; the ref skips the first run and
// StrictMode's re-run.
function HushOnNavigate() {
  const { pathname, search } = useLocation();
  const at = pathname + search;
  const last = useRef(at);
  useLayoutEffect(() => {
    if (last.current === at) return;
    last.current = at;
    voice.stop(); // what waits goes; a sentence being said finishes
    reader.release();
  }, [at]);
  return null;
}

function PageTitle() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    const playing = pathname === '/realms' && scenarioById(new URLSearchParams(search).get('play'));
    document.title = playing ? `${playing.title} · Enemites` : TITLES[pathname] ?? 'Halaman tidak ditemukan · Enemites';
  }, [pathname, search]);
  return null;
}

// old /arena links (shared, bookmarked) land on /realms with their query
function RealmsRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/realms${search}`} replace />;
}

const Blank = () => <div style={{ minHeight: '100dvh', background: '#0d0d0c' }} aria-busy="true" />;

function App() {
  useEffect(() => {
    const t = setTimeout(arena, 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <Suspense fallback={<Blank />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/realms" element={<Arena />} />
          <Route path="/arena" element={<RealmsRedirect />} />
          <Route path="/lab" element={<Lab />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/login" element={<Login />} />
          {/* old calibration quiz: its job is done inside the table now */}
          <Route path="/calibration" element={<Navigate to="/realms" replace />} />
          <Route path="/experiments/feature1" element={<Feature1 />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <HushOnNavigate />
      <PageTitle />
      <VoiceCaption />
    </>
  );
}

export default App;
