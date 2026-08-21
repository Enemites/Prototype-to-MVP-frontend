import React from 'react';
import soundEngine from '../../audio/soundEngine';
import { gridPosToRef, manhattanDistance } from '../../types/spatial';
import {
  MapPin,
  Play,
  Trash2,
  X,
  Footprints,
  Zap,
  CheckCircle,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

export default function PlanOverlay({
  isOpen = false,
  planQueue = [],
  playerNode = null,
  ap = 4,
  onExecutePlan,
  onClearPlan,
  onClose
}) {
  if (!isOpen) return null;

  const startPos = playerNode ? playerNode.gridPos : { x: 2, y: 3 };
  const startRef = playerNode ? playerNode.gridRef : gridPosToRef(startPos.x, startPos.y);

  const sequence = [
    { label: `${startRef} (START)`, pos: startPos, dist: 0 },
    ...planQueue.map((wp, idx) => ({
      label: `${gridPosToRef(wp.x, wp.y)} (WP${idx + 1})`,
      pos: wp,
      dist: 0
    }))
  ];

  let totalCost = 0;
  for (let i = 1; i < sequence.length; i++) {
    const screenDist = manhattanDistance(sequence[i - 1].pos, sequence[i].pos);
    sequence[i].dist = screenDist;
    totalCost += screenDist;
  }

  const isCostValid = totalCost > 0 && totalCost <= ap;
  const isPlanEmpty = planQueue.length === 0;

  const handleExecute = () => {
    soundEngine.playSuccessChord();
    if (onExecutePlan) onExecutePlan();
  };

  const handleClear = () => {
    soundEngine.playClick();
    if (onClearPlan) onClearPlan();
  };

  const handleClose = () => {
    soundEngine.playClick();
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[rgba(10,12,16,0.6)] backdrop-blur-sm animate-fade-in font-mono select-none" data-testid="plan-overlay-modal">
      <div className="tactical-panel w-full max-w-lg p-5 flex flex-col space-y-4 border border-[rgba(229,181,57,0.3)] shadow-[0_0_20px_rgba(229,181,57,0.1)]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.1)] pb-3">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-sm bg-[rgba(229,181,57,0.1)] border border-[rgba(229,181,57,0.3)] flex items-center justify-center text-[#e5b539]">
              <MapPin className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#c9d1d9] tracking-widest uppercase">
                ROUTE PLANNER
              </h2>
              <p className="text-[9px] text-[#8b949e] uppercase tracking-widest mt-0.5">
                WAYPOINT SEQUENCING SYSTEM
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            onMouseEnter={() => soundEngine.playHoverTick()}
            className="p-1 rounded-sm text-[#8b949e] hover:text-white hover:bg-[rgba(255,255,255,0.1)] transition-colors"
          >
            <X className="w-4 h-4 text-[#8b949e]" />
          </button>
        </div>

        {/* Guidance */}
        <div className="bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] p-2 rounded-sm text-micro space-y-1">
          <div className="flex items-center space-x-2 text-[#8b949e] font-bold">
            <Footprints className="w-3 h-3 text-[#e5b539]" />
            <span className="uppercase tracking-widest">AWAITING WAYPOINTS</span>
          </div>
          <p className="text-[#8b949e] leading-relaxed">
            Select coordinates on grid to queue sequence. Vectors update dynamically.
          </p>
        </div>

        {/* Sequence List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-micro font-bold text-[#8b949e] uppercase tracking-widest">
            <span>SEQUENCE ({planQueue.length})</span>
            <span className="text-[#e5b539]">COST</span>
          </div>

          <div className="max-h-40 overflow-y-auto space-y-1 bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.05)] rounded-sm p-1.5 scrollbar-thin">
            {sequence.map((item, idx) => (
              <div
                key={`wp-seq-${idx}`}
                className={`flex items-center justify-between p-1.5 rounded-sm border text-micro ${
                  idx === 0
                    ? 'bg-[rgba(74,224,192,0.1)] border-[rgba(74,224,192,0.3)] text-[#4ae0c0]'
                    : 'bg-[rgba(229,181,57,0.1)] border-[rgba(229,181,57,0.3)] text-[#e5b539]'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4 rounded-sm bg-[rgba(0,0,0,0.3)] border border-current font-bold flex items-center justify-center">
                    {idx === 0 ? 'S' : idx}
                  </span>
                  <span className="font-bold tracking-widest">{item.label}</span>
                </div>

                {idx > 0 && (
                  <div className="flex items-center space-x-1 font-mono">
                    <ArrowRight className="w-3 h-3 opacity-60" />
                    <span>+{item.dist} AP ({item.dist} CLS)</span>
                  </div>
                )}
              </div>
            ))}

            {isPlanEmpty && (
              <div className="text-center py-4 text-[#8b949e] text-micro tracking-widest uppercase opacity-70">
                NO ROUTE DEFINED
              </div>
            )}
          </div>
        </div>

        {/* AP Cost & Status */}
        <div className="p-2 bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.05)] rounded-sm flex items-center justify-between">
          <div className="flex items-center space-x-2 text-micro">
            <Zap className="w-3 h-3 text-[#e5b539]" />
            <span className="text-[#8b949e] font-bold tracking-widest">AP COST:</span>
            <span
              className={`font-mono font-bold text-xs ${
                totalCost > ap ? 'text-[#f85149]' : 'text-[#4ae0c0]'
              }`}
            >
              {totalCost} / {ap}
            </span>
          </div>

          <div className="text-micro font-bold tracking-widest">
            {isPlanEmpty ? (
              <span className="text-[#8b949e]">IDLE</span>
            ) : isCostValid ? (
              <span className="text-[#4ae0c0] flex items-center space-x-1">
                <CheckCircle className="w-3 h-3 inline mr-1" />
                VALID
              </span>
            ) : (
              <span className="text-[#f85149] flex items-center space-x-1">
                <AlertTriangle className="w-3 h-3 inline mr-1" />
                INSUFFICIENT AP
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-3 border-t border-[rgba(255,255,255,0.1)]">
          <button
            onClick={handleClear}
            onMouseEnter={() => soundEngine.playHoverTick()}
            disabled={isPlanEmpty}
            className={`px-3 py-1.5 rounded-sm border text-micro font-bold tracking-widest flex items-center space-x-1 transition-all ${
              isPlanEmpty
                ? 'bg-transparent border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
                : 'bg-[rgba(248,81,73,0.1)] border-[rgba(248,81,73,0.3)] text-[#f85149] hover:bg-[rgba(248,81,73,0.2)]'
            }`}
          >
            <Trash2 className="w-3 h-3" />
            <span>CLEAR</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleClose}
              onMouseEnter={() => soundEngine.playHoverTick()}
              className="px-3 py-1.5 rounded-sm border border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.05)] text-[#c9d1d9] hover:bg-[rgba(255,255,255,0.1)] text-micro font-bold tracking-widest transition-all"
            >
              CANCEL
            </button>

            <button
              onClick={handleExecute}
              onMouseEnter={() => soundEngine.playHoverTick()}
              disabled={!isCostValid}
              className={`px-4 py-1.5 rounded-sm border text-micro font-bold tracking-widest flex items-center space-x-2 transition-all ${
                isCostValid
                  ? 'bg-[rgba(229,181,57,0.15)] text-[#e5b539] border-[#e5b539] hover:bg-[rgba(229,181,57,0.25)]'
                  : 'bg-transparent border-[rgba(255,255,255,0.05)] text-[#8b949e] opacity-50 cursor-not-allowed'
              }`}
            >
              <Play className="w-3 h-3 fill-current" />
              <span>EXECUTE</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
