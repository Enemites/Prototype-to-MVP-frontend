import React from 'react';
import soundEngine from '../../audio/soundEngine';
import { Navigation, Zap, MapPin, PlusCircle, RotateCcw, Layers } from 'lucide-react';
import { ACTION_MODES } from '../../types/spatial';

export default function ActionPanel({
  activeActionMode = null,
  ap = 4,
  maxAp = 4,
  planQueue = [],
  selectedNode = null,
  onSetActionMode,
  onEndTurn,
  onOpenPlanModal,
  onOpenDeployModal
}) {

  const handleModeClick = (mode) => {
    soundEngine.playClick();
    if (onSetActionMode) {
      const nextMode = activeActionMode === mode ? null : mode;
      onSetActionMode(nextMode);
    }
  };

  const handleEndTurnClick = () => {
    soundEngine.playSuccessChord();
    if (onEndTurn) {
      onEndTurn();
    }
  };

  const isNavDisabled = ap < 1;
  const isExecDisabled = ap < 2;
  const isDeployDisabled = ap < 2;
  const isPlanDisabled = ap < 1;

  const btnBaseClass = "w-full px-2 py-1.5 flex items-center justify-between border transition-all duration-150 text-micro text-left rounded-sm";

  return (
    <div className="tactical-panel p-2 flex flex-col gap-2 w-full max-w-[220px]" data-testid="action-panel">
      {/* Header */}
      <div className="flex items-center space-x-2 border-b border-[rgba(255,255,255,0.1)] pb-2 mb-1">
        <div className="w-5 h-5 flex items-center justify-center text-[#4ae0c0] bg-[rgba(74,224,192,0.1)] border border-[#4ae0c0] rounded-sm">
          <Layers className="w-3 h-3" />
        </div>
        <div className="flex flex-col">
          <span className="text-micro text-[#8b949e]">TACTICAL DECK</span>
          <span className="text-micro font-bold text-[#c9d1d9] truncate max-w-[150px]">
            MODE: {activeActionMode ? activeActionMode.replace('_', ' ') : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col gap-1.5">
        
        {/* NAV */}
        <button
          onClick={() => handleModeClick(ACTION_MODES.NAV_NODE)}
          onMouseEnter={() => soundEngine.playHoverTick()}
          disabled={isNavDisabled}
          className={`${btnBaseClass} ${
            activeActionMode === ACTION_MODES.NAV_NODE
              ? 'border-[#4ae0c0] bg-[rgba(74,224,192,0.15)] text-[#4ae0c0]'
              : isNavDisabled
              ? 'border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
              : 'border-[rgba(255,255,255,0.1)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.3)]'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Navigation className="w-3 h-3" />
            <span>NAVIGATE</span>
          </div>
          <span className="text-[9px] bg-[rgba(255,255,255,0.1)] px-1 rounded-sm">1 AP</span>
        </button>

        {/* EXEC */}
        <button
          onClick={() => handleModeClick(ACTION_MODES.EXECUTE_OPERATION)}
          onMouseEnter={() => soundEngine.playHoverTick()}
          disabled={isExecDisabled}
          className={`${btnBaseClass} ${
            activeActionMode === ACTION_MODES.EXECUTE_OPERATION
              ? 'border-[#f85149] bg-[rgba(248,81,73,0.15)] text-[#f85149]'
              : isExecDisabled
              ? 'border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
              : 'border-[rgba(255,255,255,0.1)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.3)]'
          }`}
        >
          <div className="flex items-center space-x-2">
            <Zap className="w-3 h-3" />
            <span>EXEC OPER</span>
          </div>
          <span className="text-[9px] bg-[rgba(255,255,255,0.1)] px-1 rounded-sm">2 AP</span>
        </button>

        {/* PLAN */}
        <button
          onClick={() => {
            handleModeClick(ACTION_MODES.BUILD_PLAN);
            if (onOpenPlanModal) onOpenPlanModal();
          }}
          onMouseEnter={() => soundEngine.playHoverTick()}
          disabled={isPlanDisabled}
          className={`${btnBaseClass} ${
            activeActionMode === ACTION_MODES.BUILD_PLAN
              ? 'border-[#e5b539] bg-[rgba(229,181,57,0.15)] text-[#e5b539]'
              : isPlanDisabled
              ? 'border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
              : 'border-[rgba(255,255,255,0.1)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.3)]'
          }`}
        >
          <div className="flex items-center space-x-2">
            <MapPin className="w-3 h-3" />
            <span>ROUTE PLAN</span>
          </div>
          <div className="flex items-center space-x-1">
            {planQueue.length > 0 && <span className="text-[9px] font-bold text-[#e5b539]">{planQueue.length}</span>}
            <span className="text-[9px] bg-[rgba(255,255,255,0.1)] px-1 rounded-sm">VAR</span>
          </div>
        </button>

        {/* DEPLOY */}
        <button
          onClick={() => {
            handleModeClick(ACTION_MODES.DEPLOY_NODE);
            if (onOpenDeployModal) onOpenDeployModal();
          }}
          onMouseEnter={() => soundEngine.playHoverTick()}
          disabled={isDeployDisabled}
          className={`${btnBaseClass} ${
            activeActionMode === ACTION_MODES.DEPLOY_NODE
              ? 'border-[#4287f5] bg-[rgba(66,135,245,0.15)] text-[#4287f5]'
              : isDeployDisabled
              ? 'border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
              : 'border-[rgba(255,255,255,0.1)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.05)] hover:border-[rgba(255,255,255,0.3)]'
          }`}
        >
          <div className="flex items-center space-x-2">
            <PlusCircle className="w-3 h-3" />
            <span>DEPLOY</span>
          </div>
          <span className="text-[9px] bg-[rgba(255,255,255,0.1)] px-1 rounded-sm">2 AP</span>
        </button>

      </div>

      <div className="mt-1 pt-2 border-t border-[rgba(255,255,255,0.1)]">
        <button
          onClick={handleEndTurnClick}
          onMouseEnter={() => soundEngine.playHoverTick()}
          className="w-full px-2 py-1.5 flex items-center justify-center space-x-2 bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.15)] text-micro text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.1)] transition-colors rounded-sm"
        >
          <RotateCcw className="w-3 h-3" />
          <span>END TURN</span>
        </button>
      </div>
    </div>
  );
}
