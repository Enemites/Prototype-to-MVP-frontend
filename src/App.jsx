import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from '../Layout.jsx';
import Home from './pages/Home.jsx';
import Arena from './pages/Arena.jsx';
import Profile from './pages/Profile.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Calibration from './pages/Calibration.jsx';
import Login from './pages/Login.jsx';
import Lab from './pages/Lab.jsx';
import { VoiceCaption } from './experience/voice/VoiceLayer.jsx';

function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/arena" element={<Arena />} />
      <Route path="/lab" element={<Lab />} />
      <Route path="/profile" element={<Layout currentPageName="Profile"><Profile /></Layout>} />
      <Route path="/leaderboard" element={<Layout currentPageName="Leaderboard"><Leaderboard /></Layout>} />
      <Route path="/login" element={<Login />} />
      <Route path="/calibration" element={<Layout currentPageName="Calibration"><Calibration /></Layout>} />
    </Routes>
    <VoiceCaption />
    </>
  );
}

export default App;
