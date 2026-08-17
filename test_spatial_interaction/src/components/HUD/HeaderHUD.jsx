import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, Tv, Activity, Clock, Zap } from 'lucide-react';
import soundEngine from '../../audio/soundEngine';

export default function HeaderHUD({
  scenarioTitle = "OP-CENTER: PERIMETER BREACH - SECTOR 7",
  ap = 4,
  maxAp = 4,
  crtEnabled = true,
  onToggleCrt,
  onToggleAudio
}) {
  const [currentTime, setCurrentTime] = useState('');
  const [isMuted, setIsMuted] = useState(soundEngine.isMuted());

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const utcStr = now.toISOString().substring(11, 19) + ' UTC';
      setCurrentTime(utcStr);
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleAudioToggle = () => {
    const nextMuted = soundEngine.toggleMute();
    setIsMuted(nextMuted);
    if (!nextMuted) soundEngine.playClick();
    if (onToggleAudio) onToggleAudio(nextMuted);
  };

  const handleCrtToggle = () => {
    soundEngine.playClick();
    if (onToggleCrt) onToggleCrt(!crtEnabled);
  };

  return (
    <header className="w-full bg-[rgba(13,17,23,0.85)] border-b border-[rgba(255,255,255,0.1)] px-4 py-2 flex items-center justify-between backdrop-blur-md z-20">
      
      {/* Left: Tactical Logo & Title */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2 border border-[rgba(255,255,255,0.15)] bg-[rgba(255,255,255,0.05)] px-2 py-1 rounded-sm text-micro text-[#4ae0c0]">
          <Activity className="w-3 h-3 animate-pulse" />
          <span>SPATIAL//OS</span>
        </div>
        <div className="flex flex-col justify-center">
          <h1 className="text-xs font-semibold text-[#c9d1d9] tracking-widest uppercase">
            {scenarioTitle}
          </h1>
          <div className="flex items-center space-x-2 mt-0.5">
            <div className="w-1.5 h-1.5 bg-[#4ae0c0] rounded-full"></div>
            <span className="text-[9px] text-[#8b949e] font-mono uppercase tracking-widest">
              SYSTEM ONLINE | TACTICAL GRID SECURE
            </span>
          </div>
        </div>
      </div>

      {/* Center: Live UTC Clock & AP Gauges */}
      <div className="hidden lg:flex items-center space-x-6">
        {/* Clock */}
        <div className="flex items-center space-x-2 text-micro text-[#8b949e] border border-[rgba(255,255,255,0.1)] px-2 py-1 bg-[rgba(0,0,0,0.2)] rounded-sm">
          <Clock className="w-3 h-3 text-[#4287f5]" />
          <span className="font-mono text-[#c9d1d9]">{currentTime || '00:00:00 UTC'}</span>
        </div>

        {/* AP Block Gauge */}
        <div className="flex items-center space-x-2 border border-[rgba(255,255,255,0.1)] px-2 py-1 bg-[rgba(0,0,0,0.2)] rounded-sm">
          <Zap className="w-3 h-3 text-[#e5b539]" />
          <span className="text-micro text-[#8b949e] mr-1">AP:</span>
          <div className="flex items-center space-x-1">
            {Array.from({ length: maxAp }).map((_, idx) => {
              const active = idx < ap;
              return (
                <div
                  key={idx}
                  className={`w-4 h-2 border ${
                    active
                      ? 'bg-[#4ae0c0] border-[#4ae0c0]'
                      : 'bg-transparent border-[rgba(255,255,255,0.15)] opacity-50'
                  } transition-colors duration-200`}
                />
              );
            })}
          </div>
          <span className="text-micro text-[#c9d1d9] font-mono ml-2">{ap}/{maxAp}</span>
        </div>
      </div>

      {/* Right: Controls & Toggles */}
      <div className="flex items-center space-x-2">
        <button
          onClick={handleCrtToggle}
          onMouseEnter={() => soundEngine.playHoverTick()}
          className={`flex items-center space-x-1.5 px-2 py-1 text-micro font-mono border rounded-sm transition-all duration-150 ${
            crtEnabled
              ? 'bg-[rgba(74,224,192,0.1)] border-[#4ae0c0] text-[#4ae0c0]'
              : 'bg-transparent border-[rgba(255,255,255,0.1)] text-[#8b949e] hover:border-[rgba(255,255,255,0.3)]'
          }`}
          title="Toggle CRT Mode"
        >
          <Tv className="w-3 h-3" />
          <span className="hidden sm:inline">{crtEnabled ? 'CRT: ON' : 'CRT: OFF'}</span>
        </button>

        <button
          onClick={handleAudioToggle}
          onMouseEnter={() => soundEngine.playHoverTick()}
          className={`flex items-center space-x-1.5 px-2 py-1 text-micro font-mono border rounded-sm transition-all duration-150 ${
            !isMuted
              ? 'bg-[rgba(74,224,192,0.1)] border-[#4ae0c0] text-[#4ae0c0]'
              : 'bg-[rgba(248,81,73,0.1)] border-[#f85149] text-[#f85149]'
          }`}
          title="Toggle System Audio"
        >
          {!isMuted ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
          <span className="hidden sm:inline">{!isMuted ? 'AUDIO: ON' : 'MUTED'}</span>
        </button>
      </div>
    </header>
  );
}
