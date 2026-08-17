import React from 'react';

export default function PathOverlay({ nodes = [], paths = [], planQueue = [], selectedNodeId, laserBeam = null }) {
  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const getCenterCoord = (pos) => {
    if (!pos) return { x: 5, y: 5 };
    return {
      x: pos.x * 10 + 5,
      y: pos.y * 10 + 5
    };
  };

  const planPoints = [];
  if (planQueue && planQueue.length > 0) {
    if (selectedNode && selectedNode.gridPos) planPoints.push(getCenterCoord(selectedNode.gridPos));
    planQueue.forEach(wp => planPoints.push(getCenterCoord(wp)));
  }

  let planPathD = '';
  if (planPoints.length > 1) {
    planPathD = `M ${planPoints[0].x} ${planPoints[0].y} ` +
      planPoints.slice(1).map(pt => `L ${pt.x} ${pt.y}`).join(' ');
  }

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-10 w-full h-full overflow-visible"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      <defs>
        <marker id="arrow-cyan" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="#4ae0c0" />
        </marker>
        <marker id="arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M 0 1 L 8 5 L 0 9 z" fill="#f85149" />
        </marker>

        <style>
          {`
            @keyframes svgDashPulse {
              from { stroke-dashoffset: 20; }
              to { stroke-dashoffset: 0; }
            }
            .svg-pulse-line { animation: svgDashPulse 2s linear infinite; }
            .svg-pulse-fast { animation: svgDashPulse 0.5s linear infinite; }
          `}
        </style>
      </defs>

      {/* Active Tactical Vector Paths */}
      {paths.map(path => {
        const fromNode = nodes.find(n => n.id === path.fromNodeId);
        const toNode = nodes.find(n => n.id === path.toNodeId);

        if (!fromNode || !toNode) return null;

        const p1 = getCenterCoord(fromNode.gridPos);
        const p2 = getCenterCoord(toNode.gridPos);

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const cx = (p1.x + p2.x) / 2 - dy * 0.12;
        const cy = (p1.y + p2.y) / 2 + dx * 0.12;
        const curveD = `M ${p1.x} ${p1.y} Q ${cx} ${cy} ${p2.x} ${p2.y}`;

        const isAttack = path.type === 'attack_vector';
        const color = path.color || (isAttack ? '#f85149' : '#4ae0c0');
        const markerId = isAttack ? 'url(#arrow-red)' : 'url(#arrow-cyan)';

        return (
          <g key={path.id || `path-${path.fromNodeId}-${path.toNodeId}`}>
            <path
              d={curveD}
              fill="none"
              stroke={color}
              strokeWidth="0.8"
              strokeDasharray="2 1"
              className={isAttack ? 'svg-pulse-fast' : 'svg-pulse-line'}
              markerEnd={markerId}
              opacity="0.8"
            />
          </g>
        );
      })}

      {/* Plan Queue Route Line */}
      {planPathD && (
        <g>
          <path
            d={planPathD}
            fill="none"
            stroke="#e5b539"
            strokeWidth="0.5"
            strokeDasharray="1 1"
            className="svg-pulse-line"
          />

          {planQueue.map((wp, idx) => {
            const coord = getCenterCoord(wp);
            return (
              <g key={`wp-${idx}-${wp.x}-${wp.y}`}>
                <rect
                  x={coord.x - 1.5}
                  y={coord.y - 1.5}
                  width="3"
                  height="3"
                  fill="rgba(10,12,16,0.8)"
                  stroke="#e5b539"
                  strokeWidth="0.3"
                />
                <text
                  x={coord.x}
                  y={coord.y + 0.6}
                  fill="#e5b539"
                  fontSize="1.8"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Action / Laser Vector */}
      {laserBeam && laserBeam.fromPos && laserBeam.toPos && (
        <g>
          <line
            x1={getCenterCoord(laserBeam.fromPos).x}
            y1={getCenterCoord(laserBeam.fromPos).y}
            x2={getCenterCoord(laserBeam.toPos).x}
            y2={getCenterCoord(laserBeam.toPos).y}
            stroke={laserBeam.color || '#f85149'}
            strokeWidth="0.8"
            className="animate-pulse"
          />
          <circle 
            cx={getCenterCoord(laserBeam.toPos).x} 
            cy={getCenterCoord(laserBeam.toPos).y} 
            r="1.5" 
            fill="none" 
            stroke={laserBeam.color || '#f85149'} 
            strokeWidth="0.5" 
            className="animate-ping"
          />
        </g>
      )}
    </svg>
  );
}
