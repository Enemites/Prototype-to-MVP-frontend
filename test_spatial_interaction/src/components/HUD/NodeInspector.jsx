import React from 'react';
import soundEngine from '../../audio/soundEngine';
import { Crosshair, X, Info, Navigation, Zap, MapPin, PlusCircle } from 'lucide-react';

export default function NodeInspector({
  selectedNode,
  ap = 4,
  activeActionMode = null,
  onSetActionMode,
  onClose
}) {
  if (!selectedNode) {
    return (
      <div className="tactical-panel w-full h-full p-4 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-10 h-10 rounded-sm border border-[rgba(255,255,255,0.15)] flex items-center justify-center bg-[rgba(255,255,255,0.05)] opacity-50">
          <Crosshair className="w-5 h-5 text-[#8b949e]" />
        </div>
        <div>
          <h3 className="text-micro font-bold text-[#8b949e] uppercase tracking-widest">
            AWAITING TARGET SELECTION
          </h3>
          <p className="text-[10px] text-[rgba(255,255,255,0.4)] mt-2 max-w-xs leading-relaxed font-mono">
            Select a grid coordinate or entity to view telemetry.
          </p>
        </div>
      </div>
    );
  }

  const {
    id,
    name,
    type,
    subType,
    gridRef,
    threatRadius,
    stats = {},
    status = 'idle',
    color,
    payload,
    description
  } = selectedNode;

  const hp = stats.hp !== undefined ? stats.hp : 100;
  const maxHp = stats.maxHp || 100;
  const hpPercent = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));

  const primaryColor = color || (type === 'player' ? '#4ae0c0' : type === 'enemy' ? '#f85149' : '#e5b539');

  const handleActionClick = (mode) => {
    soundEngine.playClick();
    if (onSetActionMode) {
      const nextMode = activeActionMode === mode ? null : mode;
      onSetActionMode(nextMode);
    }
  };

  const handleCloseClick = () => {
    soundEngine.playClick();
    if (onClose) onClose();
  };

  const isNavDisabled = ap < 1;
  const isExecDisabled = ap < 2;
  const isPlanDisabled = ap < 1;
  const isDeployDisabled = ap < 2;

  const getBtnClass = (mode, disabled, colorClass, bgClass, borderClass) => {
    if (activeActionMode === mode) {
      return `border-[${colorClass}] bg-[${bgClass}] text-[${colorClass}]`;
    }
    if (disabled) {
      return `border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed`;
    }
    return `border-[rgba(255,255,255,0.1)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.3)]`;
  };

  return (
    <div
      className="tactical-panel w-full h-full p-4 flex flex-col justify-between overflow-y-auto"
      data-testid="node-inspector-drawer"
    >
      {/* Header */}
      <div className="space-y-3 border-b border-[rgba(255,255,255,0.1)] pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span
              className="w-1.5 h-1.5 rounded-sm inline-block animate-pulse"
              style={{ backgroundColor: primaryColor }}
            />
            <span
              className="text-micro font-bold uppercase tracking-widest"
              style={{ color: primaryColor }}
            >
              INSPECTOR // {gridRef}
            </span>
          </div>

          {onClose && (
            <button
              onClick={handleCloseClick}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className="text-[#8b949e] hover:text-white p-1 rounded-sm hover:bg-[rgba(255,255,255,0.1)] transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Entity Title & Banner */}
        <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.1)] p-2 rounded-sm flex items-center justify-between">
          <div>
            <h2 className="text-[11px] font-bold text-[#c9d1d9] tracking-wide uppercase">{name}</h2>
            <div className="text-[9px] text-[#8b949e] uppercase tracking-widest mt-0.5">{subType || type}</div>
          </div>
          <div className="text-right">
            <span
              className="text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase border"
              style={{
                borderColor: `${primaryColor}40`,
                backgroundColor: `${primaryColor}15`,
                color: primaryColor
              }}
            >
              {status}
            </span>
            <div className="text-[8px] text-[#8b949e] mt-1 font-mono uppercase">ID: {id}</div>
          </div>
        </div>
      </div>

      {/* Gauges & Telemetry */}
      <div className="my-3 space-y-3">
        {/* HP Bar Gauge */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-micro">
            <span className="text-[#8b949e] font-bold">STRUCTURAL INTEGRITY</span>
            <span className="font-bold" style={{ color: primaryColor }}>
              {hp} / {maxHp} ({hpPercent}%)
            </span>
          </div>
          <div className="w-full h-1.5 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] rounded-sm overflow-hidden p-px">
            <div
              className="h-full rounded-sm transition-all duration-500"
              style={{
                width: `${hpPercent}%`,
                backgroundColor: primaryColor,
              }}
            />
          </div>
        </div>

        {/* Attribute Matrix Grid */}
        <div className="grid grid-cols-2 gap-1.5 pt-2">
          <div className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm flex flex-col justify-between">
            <span className="text-micro text-[#8b949e]">OFFENSE</span>
            <span className="text-xs font-mono font-bold text-[#c9d1d9]">{stats.attack || 0}</span>
          </div>
          <div className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm flex flex-col justify-between">
            <span className="text-micro text-[#8b949e]">DEFENSE</span>
            <span className="text-xs font-mono font-bold text-[#c9d1d9]">{stats.defense || 0}</span>
          </div>
          <div className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm flex flex-col justify-between">
            <span className="text-micro text-[#8b949e]">OP RANGE</span>
            <span className="text-xs font-mono font-bold text-[#c9d1d9]">{stats.range || 0} CLS</span>
          </div>
          <div className="bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm flex flex-col justify-between">
            <span className="text-micro text-[#8b949e]">
              {type === 'enemy' ? 'THREAT RAD' : type === 'npc' ? 'PAYLOAD' : 'CLASS'}
            </span>
            <span className="text-xs font-mono font-bold text-[#c9d1d9] truncate">
              {type === 'enemy' ? `${threatRadius || 3} CLS` : payload || subType || 'CORE'}
            </span>
          </div>
        </div>
      </div>

      {/* Description / Lore */}
      <div className="relative bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.1)] p-2 rounded-sm text-[9px] space-y-1 mb-3">
        <div className="flex items-center space-x-1 text-[#8b949e] font-bold">
          <Info className="w-2.5 h-2.5" />
          <span className="uppercase tracking-widest text-micro">SIGINT DATA</span>
        </div>
        <p className="text-[10px] text-[#c9d1d9] leading-relaxed font-mono">
          {description || 'Standard tactical entity registered in sector mesh grid.'}
        </p>
      </div>

      {/* Quick Action Triggers */}
      <div className="pt-2 border-t border-[rgba(255,255,255,0.1)] space-y-2">
        <div className="text-micro font-bold text-[#8b949e] tracking-widest mb-1">
          COMMAND ALIASES
        </div>
        
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => handleActionClick('nav_node')}
            disabled={isNavDisabled}
            className={`p-1.5 rounded-sm border transition-all text-left flex items-center justify-between font-bold text-micro ${getBtnClass('nav_node', isNavDisabled, '#4ae0c0', 'rgba(74,224,192,0.15)')}`}
          >
            <div className="flex items-center space-x-1.5">
              <Navigation className="w-3 h-3" />
              <span>NAV</span>
            </div>
          </button>

          <button
            onClick={() => handleActionClick('execute_operation')}
            disabled={isExecDisabled}
            className={`p-1.5 rounded-sm border transition-all text-left flex items-center justify-between font-bold text-micro ${getBtnClass('execute_operation', isExecDisabled, '#f85149', 'rgba(248,81,73,0.15)')}`}
          >
            <div className="flex items-center space-x-1.5">
              <Zap className="w-3 h-3" />
              <span>EXEC</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
