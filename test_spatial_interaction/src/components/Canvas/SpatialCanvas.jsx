import React, { useState } from 'react';
import NodeEntity from './NodeEntity';
import PathOverlay from './PathOverlay';
import { gridPosToRef } from '../../types/spatial';
import soundEngine from '../../audio/soundEngine';
import { Crosshair } from 'lucide-react';

export default function SpatialCanvas({
  nodes = [],
  paths = [],
  planQueue = [],
  selectedNodeId,
  activeActionMode = null,
  laserBeam = null,
  onSelectNode,
  onCellClick,
  onSelectEmpty
}) {
  const [hoveredCell, setHoveredCell] = useState(null);

  const handleCellMouseEnter = (x, y) => {
    if (!hoveredCell || hoveredCell.x !== x || hoveredCell.y !== y) {
      setHoveredCell({ x, y });
      soundEngine.playHoverTick();
    }
  };

  const handleCellClick = (x, y) => {
    const occupant = nodes.find(n => n.gridPos && n.gridPos.x === x && n.gridPos.y === y);
    if (occupant) {
      if (onSelectNode) onSelectNode(occupant.id);
    } else {
      if (onCellClick) onCellClick({ x, y });
      else if (onSelectEmpty) onSelectEmpty();
    }
  };

  const isWaypointCell = (x, y) => planQueue.some(wp => wp.x === x && wp.y === y);
  const getWaypointIndex = (x, y) => planQueue.findIndex(wp => wp.x === x && wp.y === y);

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-transparent pointer-events-none select-none">
      
      {/* 10x10 Logical Grid Container (Responsive Aspect Square) */}
      <div className="relative w-[95vh] h-[95vh] max-w-[95vw] pointer-events-auto">
        
        {/* Outer frame brackets (Thin structural styling) */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t border-l border-[rgba(255,255,255,0.4)] pointer-events-none" />
        <div className="absolute top-0 right-0 w-8 h-8 border-t border-r border-[rgba(255,255,255,0.4)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b border-l border-[rgba(255,255,255,0.4)] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b border-r border-[rgba(255,255,255,0.4)] pointer-events-none" />

        {/* The core interactive grid */}
        <div className="absolute inset-0 border border-[rgba(255,255,255,0.05)]">
          
          <PathOverlay
            nodes={nodes}
            paths={paths}
            planQueue={planQueue}
            selectedNodeId={selectedNodeId}
            laserBeam={laserBeam}
          />

          <div className="absolute inset-0 grid grid-cols-10 grid-rows-10 z-0">
            {Array.from({ length: 100 }).map((_, idx) => {
              const x = idx % 10;
              const y = Math.floor(idx / 10);
              const isHovered = hoveredCell && hoveredCell.x === x && hoveredCell.y === y;
              const isWp = isWaypointCell(x, y);
              const wpIdx = getWaypointIndex(x, y);
              const gridRefStr = gridPosToRef(x, y);

              let highlightClass = "hover:bg-[rgba(255,255,255,0.02)]";
              if (isHovered) {
                if (activeActionMode === 'build_plan') highlightClass = "bg-[rgba(229,181,57,0.1)] border-[rgba(229,181,57,0.3)]";
                else if (activeActionMode === 'deploy_node') highlightClass = "bg-[rgba(66,135,245,0.1)] border-[rgba(66,135,245,0.3)]";
                else highlightClass = "bg-[rgba(74,224,192,0.1)] border-[rgba(74,224,192,0.3)]";
              } else if (isWp) {
                highlightClass = "bg-[rgba(229,181,57,0.05)] border-[rgba(229,181,57,0.2)]";
              }

              return (
                <div
                  key={`cell-${x}-${y}`}
                  className={`relative border border-[rgba(255,255,255,0.03)] transition-colors duration-100 cursor-crosshair ${highlightClass}`}
                  onMouseEnter={() => handleCellMouseEnter(x, y)}
                  onMouseLeave={() => setHoveredCell(null)}
                  onClick={() => handleCellClick(x, y)}
                  data-testid={`grid-cell-${gridRefStr}`}
                >
                  {/* Subtle coordinate text */}
                  <span className="absolute top-1 left-1 text-[8px] font-mono text-[rgba(255,255,255,0.1)] select-none pointer-events-none">
                    {gridRefStr}
                  </span>

                  {/* Intersect Crosshairs */}
                  <div className="absolute -bottom-1 -right-1 w-2 h-2 border-t border-l border-[rgba(255,255,255,0.05)] pointer-events-none z-0" />

                  {isWp && (
                    <div className="absolute bottom-1 right-1 bg-[#e5b539] text-[#0a0c10] font-mono font-bold text-[8px] px-1 rounded-sm">
                      WP{wpIdx + 1}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Node Entities Layer (z-20) */}
          <div className="absolute inset-0 pointer-events-none z-20">
            {nodes.map(node => (
              <NodeEntity
                key={node.id}
                node={node}
                isSelected={node.id === selectedNodeId}
                onSelect={onSelectNode}
              />
            ))}
          </div>

          {/* Dynamic Telemetry Tooltip */}
          {hoveredCell && (
            <div
              className="absolute pointer-events-none z-40 bg-[rgba(13,17,23,0.9)] border border-[rgba(74,224,192,0.5)] text-[#4ae0c0] px-2 py-1 rounded-sm text-micro font-mono whitespace-nowrap transform -translate-x-1/2 -translate-y-[120%]"
              style={{
                left: `${(hoveredCell.x + 0.5) * 10}%`,
                top: `${hoveredCell.y * 10}%`
              }}
            >
              <div className="flex items-center space-x-1">
                <Crosshair className="w-3 h-3" />
                <span className="font-bold text-[#c9d1d9]">{gridPosToRef(hoveredCell.x, hoveredCell.y)}</span>
                <span className="text-[#8b949e]">[{hoveredCell.x},{hoveredCell.y}]</span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
