import React from 'react';
import soundEngine from '../../audio/soundEngine';
import {
  Shield,
  Zap,
  Eye,
  Database,
  Cpu,
  Radio,
  Activity,
  Terminal,
  AlertTriangle,
  Server,
  Crosshair,
  Lock,
  CheckCircle2
} from 'lucide-react';

const ICON_MAP = {
  Shield, Zap, Eye, Database, Cpu, Radio,
  Activity, Terminal, AlertTriangle, Server,
  Crosshair, Lock
};

export default function NodeEntity({ node, isSelected, onSelect, onHover }) {
  if (!node) return null;

  const {
    id, name, type, gridPos, gridRef,
    threatRadius = 3, stats = {}, status = 'idle',
    icon = 'Shield'
  } = node;

  const hp = stats.hp !== undefined ? stats.hp : 100;
  const maxHp = stats.maxHp || 100;
  const hpPercent = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));

  const IconComponent = ICON_MAP[icon] || (type === 'player' ? Shield : type === 'enemy' ? Zap : Database);

  const primaryColor = type === 'player' ? '#4ae0c0' : type === 'enemy' ? '#f85149' : '#4287f5';

  const handleClick = (e) => {
    e.stopPropagation();
    soundEngine.playClick();
    if (onSelect) onSelect(id);
  };

  const handleMouseEnter = () => {
    soundEngine.playHoverTick();
    if (onHover) onHover(id);
  };

  return (
    <div
      className={`absolute transition-all duration-300 pointer-events-auto cursor-crosshair ${
        isSelected ? 'z-30' : 'z-20 hover:scale-105'
      }`}
      style={{
        left: `${gridPos.x * 10}%`,
        top: `${gridPos.y * 10}%`,
        width: '10%',
        height: '10%'
      }}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      data-testid={`node-entity-${id}`}
    >
      {/* Enemy Threat Radius Overlay */}
      {type === 'enemy' && status !== 'compromised' && (
        <div
          className="absolute rounded-full pointer-events-none border border-dashed border-[rgba(248,81,73,0.3)] bg-[rgba(248,81,73,0.02)]"
          style={{
            width: `${threatRadius * 2 * 100}%`,
            height: `${threatRadius * 2 * 100}%`,
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div className="absolute top-1/2 right-0 translate-x-full -translate-y-1/2 text-[7px] font-mono text-[#f85149] bg-[rgba(10,12,16,0.8)] px-1 border border-[rgba(248,81,73,0.2)] rounded-sm tracking-widest whitespace-nowrap">
            RAD:{threatRadius}
          </div>
        </div>
      )}

      {/* Node Container */}
      <div className="relative w-full h-full flex flex-col items-center justify-center group">
        
        {/* Selection Reticle */}
        {isSelected && (
          <>
            <div className="absolute -top-1 -left-1 w-2 h-2 border-t border-l" style={{ borderColor: primaryColor }} />
            <div className="absolute -top-1 -right-1 w-2 h-2 border-t border-r" style={{ borderColor: primaryColor }} />
            <div className="absolute -bottom-1 -left-1 w-2 h-2 border-b border-l" style={{ borderColor: primaryColor }} />
            <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b border-r" style={{ borderColor: primaryColor }} />
          </>
        )}

        {/* Central Icon */}
        <div 
          className="w-5 h-5 flex items-center justify-center bg-[rgba(10,12,16,0.8)] border rounded-sm transition-colors"
          style={{ 
            borderColor: isSelected ? primaryColor : 'rgba(255,255,255,0.15)',
            color: primaryColor,
            opacity: status === 'compromised' ? 0.3 : 1
          }}
        >
          <IconComponent className="w-3 h-3" />
        </div>

        {/* Floating Telemetry Box (Visible on hover or selected) */}
        <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-1 flex flex-col items-center transition-opacity duration-150 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} pointer-events-none`}>
          <div className="bg-[rgba(10,12,16,0.95)] border border-[rgba(255,255,255,0.1)] px-1 py-0.5 rounded-sm flex flex-col items-center min-w-[36px]">
            <span className="text-[7px] font-mono font-bold tracking-widest" style={{ color: primaryColor }}>
              {gridRef}
            </span>
            <div className="w-full h-0.5 bg-[rgba(255,255,255,0.1)] mt-0.5 rounded-sm overflow-hidden">
              <div className="h-full" style={{ width: `${hpPercent}%`, backgroundColor: primaryColor }} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
