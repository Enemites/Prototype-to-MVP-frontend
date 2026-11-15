import React, { Suspense, lazy, useLayoutEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from '../Layout.jsx';
import Home from './pages/Home.jsx';
import Arena from './pages/Arena.jsx';
import Profile from './pages/Profile.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Calibration from './pages/Calibration.jsx';
import Login from './pages/Login.jsx';
import Lab from './pages/Lab.jsx';
// experiments load on their own, so they never weigh on the app
const Feature1 = lazy(() => import('./pages/experiments/Feature1.jsx'));
import { VoiceCaption } from './experience/voice/VoiceLayer.jsx';
import { voice } from './experience/voice/engine';
import { reader } from './experience/voice/reader';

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

// old /arena links (shared, bookmarked) land on /realms with their query
function RealmsRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/realms${search}`} replace />;
}

function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/realms" element={<Arena />} />
      <Route path="/arena" element={<RealmsRedirect />} />
      <Route path="/lab" element={<Lab />} />
      <Route path="/profile" element={<Layout currentPageName="Profile"><Profile /></Layout>} />
      <Route path="/leaderboard" element={<Layout currentPageName="Leaderboard"><Leaderboard /></Layout>} />
      <Route path="/login" element={<Login />} />
      <Route path="/calibration" element={<Layout currentPageName="Calibration"><Calibration /></Layout>} />
      <Route path="/experiments/feature1" element={<Suspense fallback={null}><Feature1 /></Suspense>} />
    </Routes>
    <HushOnNavigate />
    <VoiceCaption />
    </>
  );
}

export default App;
