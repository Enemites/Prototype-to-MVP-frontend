import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Blocks,
  Crosshair,
  Play,
  RadioTower,
  RotateCcw,
  Route,
  Shield,
  Zap,
} from 'lucide-react';
import './spatialExploration.css';

const concepts = [
  {
    id: 'aegis',
    name: 'Aegis Grid',
    tag: 'Tactical Containment',
    summary: 'Firewall placement and node isolation on an abstract grid.',
  },
  {
    id: 'slipstream',
    name: 'Slipstream Nexus',
    tag: 'Route Shaping',
    summary: 'Bend a route through risk zones and compare fuel, time, and risk.',
  },
  {
    id: 'dominance',
    name: 'Dominance Topography',
    tag: 'Territory Pressure',
    summary: 'Place emitters to push back competitor territory and capture hubs.',
  },
  {
    id: 'landauer',
    name: 'Landauer Pathway',
    tag: 'Energy vs Latency',
    summary: 'Optimize a processing path through friction and latency fields.',
  },
  {
    id: 'quarantine',
    name: 'Logic Quarantine',
    tag: 'Spread Control',
    summary: 'Stop a cascading error without starving the core system.',
  },
  {
    id: 'voronoi',
    name: 'Attention Voronoi',
    tag: 'Influence Field',
    summary: 'Shift control boundaries by placing and upgrading influence nodes.',
  },
];

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toPercent = (point) => ({ left: `${point.x}%`, top: `${point.y}%` });
const routeLength = (points) =>
  points.slice(1).reduce((sum, point, index) => sum + distance(points[index], point), 0);
const pointString = (points) => points.map((point) => `${point.x},${point.y}`).join(' ');

function getBoardPoint(event, ref) {
  const rect = ref.current?.getBoundingClientRect();
  if (!rect) return { x: 50, y: 50 };
  return {
    x: clamp(((event.clientX - rect.left) / rect.width) * 100, 3, 97),
    y: clamp(((event.clientY - rect.top) / rect.height) * 100, 3, 97),
  };
}

function zonePressure(point, zones) {
  return zones.reduce((sum, zone) => {
    const radius = zone.r || 14;
    const inside = distance(point, zone) < radius;
    return inside ? sum + Number(zone.pressure || 0) : sum;
  }, 0);
}

function Metric({ label, value, tone = 'neutral' }) {
  return (
    <div className={`spatial-metric ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function BoardFrame({ children, title, subtitle, footer }) {
  return (
    <section className="spatial-board-frame">
      <header className="spatial-board-header">
        <div>
          <p>{subtitle}</p>
          <h2>{title}</h2>
        </div>
        <div className="spatial-live-chip">
          <span />
          Live mock
        </div>
      </header>
      {children}
      {footer ? <footer className="spatial-board-footer">{footer}</footer> : null}
    </section>
  );
}

function AegisGridPrototype() {
  const nodes = useMemo(
    () => [
      { id: 'breach', label: 'Breach', x: 82, y: 77, tone: 'threat' },
      { id: 'endpoint', label: 'Endpoint', x: 65, y: 66, tone: 'warning' },
      { id: 'core', label: 'Core', x: 50, y: 46, tone: 'core' },
      { id: 'database', label: 'Database', x: 30, y: 28, tone: 'safe' },
      { id: 'uplink', label: 'Uplink', x: 72, y: 25, tone: 'safe' },
      { id: 'relay', label: 'Relay', x: 25, y: 68, tone: 'safe' },
    ],
    []
  );
  const edges = useMemo(
    () => [
      { id: 'breach-endpoint', from: 'breach', to: 'endpoint', label: 'threat edge' },
      { id: 'endpoint-core', from: 'endpoint', to: 'core', label: 'inner route' },
      { id: 'core-database', from: 'core', to: 'database', label: 'data sync' },
      { id: 'core-uplink', from: 'core', to: 'uplink', label: 'uplink' },
      { id: 'core-relay', from: 'core', to: 'relay', label: 'relay' },
      { id: 'relay-database', from: 'relay', to: 'database', label: 'backup' },
    ],
    []
  );
  const [blockedEdges, setBlockedEdges] = useState(['relay-database']);
  const [airgappedNodes, setAirgappedNodes] = useState([]);
  const firewallLimit = 4;
  const lookup = useMemo(() => Object.fromEntries(nodes.map((node) => [node.id, node])), [nodes]);
  const threatStopped = blockedEdges.includes('breach-endpoint') || airgappedNodes.includes('endpoint');
  const coreExposed =
    !threatStopped && !blockedEdges.includes('endpoint-core') && !airgappedNodes.includes('core');
  const uptime = clamp(99 - blockedEdges.length * 5 - airgappedNodes.length * 13 - (coreExposed ? 18 : 0), 10, 99);

  function blockEdge(edgeId) {
    setBlockedEdges((current) => {
      if (current.includes(edgeId) || current.length >= firewallLimit) return current;
      return [...current, edgeId];
    });
  }

  function toggleAirgap(nodeId) {
    if (nodeId === 'breach') return;
    setAirgappedNodes((current) =>
      current.includes(nodeId) ? current.filter((id) => id !== nodeId) : [...current, nodeId]
    );
  }

  return (
    <BoardFrame
      title="Aegis Grid"
      subtitle="Spatial containment board"
      footer="Drag firewall tokens onto an edge, or click an edge directly. Click a node to airgap it."
    >
      <div className="spatial-prototype-grid">
        <div className="spatial-map-board hex-map">
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {edges.map((edge) => {
              const from = lookup[edge.from];
              const to = lookup[edge.to];
              const blocked = blockedEdges.includes(edge.id);
              const threat = ['breach-endpoint', 'endpoint-core'].includes(edge.id) && !threatStopped;
              return (
                <line
                  key={edge.id}
                  className={`spatial-edge ${blocked ? 'blocked' : ''} ${threat ? 'threat' : ''}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              );
            })}
          </svg>
          {edges.map((edge) => {
            const from = lookup[edge.from];
            const to = lookup[edge.to];
            const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
            const blocked = blockedEdges.includes(edge.id);
            return (
              <button
                key={edge.id}
                className={`edge-hotspot ${blocked ? 'blocked' : ''}`}
                style={toPercent(mid)}
                type="button"
                onClick={() => blockEdge(edge.id)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  blockEdge(edge.id);
                }}
              >
                {blocked ? 'Blocked' : 'Drop firewall'}
              </button>
            );
          })}
          {nodes.map((node) => {
            const airgapped = airgappedNodes.includes(node.id);
            const infected =
              node.id === 'breach' || (!threatStopped && ['endpoint', 'core'].includes(node.id));
            return (
              <button
                key={node.id}
                className={`spatial-node ${node.tone} ${airgapped ? 'airgapped' : ''} ${infected ? 'infected' : ''}`}
                style={toPercent(node)}
                type="button"
                onClick={() => toggleAirgap(node.id)}
              >
                <strong>{node.label}</strong>
                <span>{airgapped ? 'airgap' : infected ? 'threat' : 'online'}</span>
              </button>
            );
          })}
        </div>
        <aside className="spatial-control-panel">
          <Metric label="System uptime" value={`${uptime}%`} tone={uptime > 70 ? 'good' : 'bad'} />
          <Metric label="Firewall tokens" value={`${firewallLimit - blockedEdges.length}/${firewallLimit}`} />
          <Metric label="Threat state" value={threatStopped ? 'Contained' : coreExposed ? 'Core exposed' : 'Spreading'} tone={threatStopped ? 'good' : 'bad'} />
          <div className="spatial-token-bank">
            {Array.from({ length: firewallLimit - blockedEdges.length }).map((_, index) => (
              <button
                key={`fw-${index}`}
                className="spatial-token"
                draggable
                type="button"
                onDragStart={(event) => event.dataTransfer.setData('text/plain', 'firewall')}
              >
                <Shield size={16} />
                Firewall {index + 1}
              </button>
            ))}
          </div>
          <button className="spatial-action" type="button" onClick={() => {
            setBlockedEdges([]);
            setAirgappedNodes([]);
          }}>
            <RotateCcw size={16} />
            Reset containment
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

function SlipstreamNexusPrototype() {
  const boardRef = useRef(null);
  const origin = { x: 12, y: 68 };
  const destination = { x: 88, y: 34 };
  const zones = [
    { id: 'storm', label: 'Storm field', x: 50, y: 49, r: 18, tone: 'danger', pressure: 42 },
    { id: 'latency', label: 'Slow belt', x: 66, y: 68, r: 15, tone: 'warning', pressure: 24 },
    { id: 'relay', label: 'Safe relay', x: 34, y: 36, r: 14, tone: 'safe', pressure: -12 },
  ];
  const [waypoints, setWaypoints] = useState([
    { x: 33, y: 57 },
    { x: 62, y: 41 },
  ]);
  const [dragging, setDragging] = useState(null);
  const [ghost, setGhost] = useState(true);
  const [executed, setExecuted] = useState(false);
  const points = [origin, ...waypoints, destination];
  const length = routeLength(points);
  const pressure = points.reduce((sum, point) => sum + zonePressure(point, zones), 0);
  const risk = clamp(Math.round(pressure + length * 0.18), 4, 96);
  const fuel = clamp(Math.round(116 - length * 0.68 - pressure * 0.35), 9, 99);
  const eta = Math.round(length * 1.7 + risk * 0.26);

  function updateDrag(event) {
    if (dragging === null) return;
    const point = getBoardPoint(event, boardRef);
    setExecuted(false);
    setWaypoints((current) => current.map((item, index) => (index === dragging ? point : item)));
  }

  return (
    <BoardFrame title="Slipstream Nexus" subtitle="Route shaping board" footer="Drag the blue waypoint handles. Toggle ghost route, then execute the route.">
      <div className="spatial-prototype-grid">
        <div
          className="spatial-map-board nav-map"
          ref={boardRef}
          onPointerMove={updateDrag}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
        >
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {zones.map((zone) => (
              <circle key={zone.id} className={`spatial-zone ${zone.tone}`} cx={zone.x} cy={zone.y} r={zone.r} />
            ))}
            {ghost ? <polyline className="ghost-route" points={pointString([origin, { x: 45, y: 22 }, destination])} /> : null}
            <polyline className={`spatial-route ${risk > 60 ? 'risky' : 'clean'} ${executed ? 'executed' : ''}`} points={pointString(points)} />
          </svg>
          {zones.map((zone) => (
            <div key={zone.id} className={`zone-label ${zone.tone}`} style={toPercent(zone)}>
              {zone.label}
            </div>
          ))}
          <div className="terminal-point origin" style={toPercent(origin)}>Origin</div>
          <div className="terminal-point destination" style={toPercent(destination)}>Destination</div>
          {waypoints.map((point, index) => (
            <button
              key={`wp-${index}`}
              className="waypoint-handle"
              style={toPercent(point)}
              type="button"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                setDragging(index);
              }}
            >
              W{index + 1}
            </button>
          ))}
          {executed ? <span className="payload-runner" /> : null}
        </div>
        <aside className="spatial-control-panel">
          <Metric label="ETA" value={`${eta}m`} tone={eta < 130 ? 'good' : 'warn'} />
          <Metric label="Fuel" value={`${fuel}%`} tone={fuel > 40 ? 'good' : 'bad'} />
          <Metric label="Risk" value={`${risk}%`} tone={risk < 45 ? 'good' : risk < 70 ? 'warn' : 'bad'} />
          <button className={`spatial-action ${ghost ? 'active' : ''}`} type="button" onClick={() => setGhost((value) => !value)}>
            <Route size={16} />
            Ghost route
          </button>
          <button className="spatial-action primary" type="button" onClick={() => setExecuted(true)}>
            <Play size={16} />
            Execute route
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

function DominanceTopographyPrototype() {
  const boardRef = useRef(null);
  const emitterTypes = [
    { id: 'campaign', label: 'Campaign', radius: 18, cost: 22, power: 30 },
    { id: 'price', label: 'Price Drop', radius: 24, cost: 34, power: 42 },
    { id: 'partner', label: 'Partner Hub', radius: 14, cost: 16, power: 24 },
  ];
  const opponent = [
    { id: 'opp-a', x: 64, y: 30, radius: 25, power: 42 },
    { id: 'opp-b', x: 78, y: 68, radius: 22, power: 34 },
  ];
  const hubs = [
    { id: 'students', label: 'Students', x: 35, y: 32 },
    { id: 'ops', label: 'Ops Teams', x: 48, y: 62 },
    { id: 'enterprise', label: 'Enterprise', x: 70, y: 48 },
  ];
  const [budget, setBudget] = useState(100);
  const [selectedType, setSelectedType] = useState(emitterTypes[0].id);
  const [emitters, setEmitters] = useState([{ id: 'base', x: 23, y: 54, radius: 18, power: 30, label: 'Base Emitter' }]);
  const [preview, setPreview] = useState({ x: 38, y: 43 });
  const selected = emitterTypes.find((type) => type.id === selectedType) || emitterTypes[0];

  function influenceAt(point, sources) {
    return sources.reduce((sum, source) => sum + source.power / Math.max(distance(point, source), 8), 0);
  }

  const captured = hubs.filter((hub) => influenceAt(hub, emitters) >= influenceAt(hub, opponent));
  const control = clamp(Math.round(30 + emitters.length * 9 + captured.length * 12 - opponent.length * 4), 0, 100);

  function placeEmitter(event) {
    if (event.target.closest('[data-board-control]')) return;
    if (budget < selected.cost) return;
    const point = getBoardPoint(event, boardRef);
    setEmitters((current) => [
      ...current,
      { id: `${selected.id}-${Date.now()}`, x: point.x, y: point.y, radius: selected.radius, power: selected.power, label: selected.label },
    ]);
    setBudget((value) => value - selected.cost);
  }

  return (
    <BoardFrame title="Dominance Topography" subtitle="Territory pressure board" footer="Select an emitter type, move over the field, then click the board to place it.">
      <div className="spatial-prototype-grid">
        <div
          className="spatial-map-board territory-map"
          ref={boardRef}
          onMouseMove={(event) => setPreview(getBoardPoint(event, boardRef))}
          onClick={placeEmitter}
        >
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {opponent.map((source) => <circle key={source.id} className="influence-field enemy" cx={source.x} cy={source.y} r={source.radius} />)}
            {emitters.map((source) => <circle key={source.id} className="influence-field friendly" cx={source.x} cy={source.y} r={source.radius} />)}
            <circle className="influence-field preview" cx={preview.x} cy={preview.y} r={selected.radius} />
            <path className="frontier-line" d="M 49 10 C 58 27, 47 40, 55 54 S 48 78, 62 91" />
          </svg>
          {hubs.map((hub) => {
            const isCaptured = captured.some((item) => item.id === hub.id);
            return (
              <div key={hub.id} className={`target-hub ${isCaptured ? 'captured' : ''}`} style={toPercent(hub)}>
                <strong>{hub.label}</strong>
                <span>{isCaptured ? 'captured' : 'neutral'}</span>
              </div>
            );
          })}
          {emitters.map((source) => (
            <div key={source.id} className="field-emitter friendly" style={toPercent(source)}>{source.label}</div>
          ))}
          {opponent.map((source) => (
            <div key={source.id} className="field-emitter enemy" style={toPercent(source)}>Competitor</div>
          ))}
        </div>
        <aside className="spatial-control-panel" data-board-control>
          <Metric label="Board control" value={`${control}%`} tone={control >= 50 ? 'good' : 'warn'} />
          <Metric label="Budget" value={budget} tone={budget > 25 ? 'good' : 'bad'} />
          <Metric label="Captured hubs" value={`${captured.length}/${hubs.length}`} />
          <div className="spatial-token-bank">
            {emitterTypes.map((type) => (
              <button
                key={type.id}
                className={`spatial-token ${selectedType === type.id ? 'selected' : ''}`}
                type="button"
                onClick={() => setSelectedType(type.id)}
              >
                <RadioTower size={16} />
                {type.label} / {type.cost}
              </button>
            ))}
          </div>
          <button className="spatial-action" type="button" onClick={() => {
            setBudget(100);
            setEmitters([{ id: 'base', x: 23, y: 54, radius: 18, power: 30, label: 'Base Emitter' }]);
          }}>
            <RotateCcw size={16} />
            Reset field
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

function LandauerPathwayPrototype() {
  const boardRef = useRef(null);
  const origin = { x: 15, y: 54 };
  const destination = { x: 86, y: 46 };
  const zones = [
    { id: 'friction', label: 'High friction', x: 44, y: 43, r: 17, tone: 'danger', pressure: 38 },
    { id: 'latency', label: 'Latency basin', x: 60, y: 68, r: 16, tone: 'warning', pressure: 24 },
    { id: 'channel', label: 'Clean channel', x: 38, y: 73, r: 13, tone: 'safe', pressure: -16 },
  ];
  const [waypoints, setWaypoints] = useState([{ x: 36, y: 64 }, { x: 64, y: 35 }]);
  const [dragging, setDragging] = useState(null);
  const [locked, setLocked] = useState(false);
  const points = [origin, ...waypoints, destination];
  const length = routeLength(points);
  const pressure = points.reduce((sum, point) => sum + zonePressure(point, zones), 0);
  const energy = clamp(Math.round(length * 0.78 + pressure * 0.62), 18, 100);
  const latency = clamp(Math.round(120 - length * 0.32 + Math.max(0, pressure) * 0.3), 20, 180);
  const stability = clamp(Math.round(105 - energy * 0.34 - latency * 0.12), 5, 99);

  function updateDrag(event) {
    if (dragging === null) return;
    setLocked(false);
    const point = getBoardPoint(event, boardRef);
    setWaypoints((current) => current.map((item, index) => (index === dragging ? point : item)));
  }

  return (
    <BoardFrame title="Landauer Pathway" subtitle="Optimization board" footer="Drag waypoints to trade energy cost against latency. Lock the current pathway when it feels acceptable.">
      <div className="spatial-prototype-grid">
        <div
          className="spatial-map-board processing-map"
          ref={boardRef}
          onPointerMove={updateDrag}
          onPointerUp={() => setDragging(null)}
          onPointerLeave={() => setDragging(null)}
        >
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {zones.map((zone) => <circle key={zone.id} className={`spatial-zone ${zone.tone}`} cx={zone.x} cy={zone.y} r={zone.r} />)}
            <polyline className={`spatial-route landauer ${energy > 62 ? 'risky' : 'clean'} ${locked ? 'executed' : ''}`} points={pointString(points)} />
          </svg>
          {zones.map((zone) => <div key={zone.id} className={`zone-label ${zone.tone}`} style={toPercent(zone)}>{zone.label}</div>)}
          <div className="terminal-point origin" style={toPercent(origin)}>Input</div>
          <div className="terminal-point destination" style={toPercent(destination)}>Output</div>
          {waypoints.map((point, index) => (
            <button
              key={`lp-${index}`}
              className="waypoint-handle"
              style={toPercent(point)}
              type="button"
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                setDragging(index);
              }}
            >
              P{index + 1}
            </button>
          ))}
        </div>
        <aside className="spatial-control-panel">
          <Metric label="Energy cost" value={`${energy}%`} tone={energy < 58 ? 'good' : energy < 75 ? 'warn' : 'bad'} />
          <Metric label="Latency" value={`${latency}ms`} tone={latency < 95 ? 'good' : 'warn'} />
          <Metric label="Stability" value={`${stability}%`} tone={stability > 55 ? 'good' : 'bad'} />
          <button className={`spatial-action primary ${locked ? 'active' : ''}`} type="button" onClick={() => setLocked(true)}>
            <Zap size={16} />
            {locked ? 'Pathway locked' : 'Lock pathway'}
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

function LogicQuarantinePrototype() {
  const nodes = useMemo(
    () => [
      { id: 'ingress', label: 'Ingress', x: 17, y: 49 },
      { id: 'validator', label: 'Validator', x: 34, y: 28 },
      { id: 'queue', label: 'Queue', x: 46, y: 58 },
      { id: 'worker', label: 'Worker', x: 62, y: 34 },
      { id: 'store', label: 'Store', x: 80, y: 54 },
      { id: 'core', label: 'Core', x: 55, y: 78 },
    ],
    []
  );
  const edges = useMemo(
    () => [
      { id: 'ingress-validator', from: 'ingress', to: 'validator' },
      { id: 'ingress-queue', from: 'ingress', to: 'queue' },
      { id: 'validator-worker', from: 'validator', to: 'worker' },
      { id: 'queue-worker', from: 'queue', to: 'worker' },
      { id: 'queue-core', from: 'queue', to: 'core' },
      { id: 'worker-store', from: 'worker', to: 'store' },
      { id: 'core-store', from: 'core', to: 'store' },
    ],
    []
  );
  const [barriers, setBarriers] = useState(['validator-worker']);
  const [airgapped, setAirgapped] = useState([]);
  const [threatNodes, setThreatNodes] = useState(['ingress']);
  const [autoTick, setAutoTick] = useState(false);
  const lookup = useMemo(() => Object.fromEntries(nodes.map((node) => [node.id, node])), [nodes]);
  const output = clamp(100 - barriers.length * 5 - airgapped.length * 14 - threatNodes.length * 7, 0, 100);
  const coreThreatened = threatNodes.includes('core') || threatNodes.includes('store');

  const advanceThreat = useCallback(() => {
    setThreatNodes((current) => {
      const next = new Set(current);
      current.forEach((nodeId) => {
        edges.forEach((edge) => {
          if (barriers.includes(edge.id)) return;
          const pair = [edge.from, edge.to];
          if (!pair.includes(nodeId)) return;
          const target = edge.from === nodeId ? edge.to : edge.from;
          if (!airgapped.includes(target)) next.add(target);
        });
      });
      return Array.from(next);
    });
  }, [airgapped, barriers, edges]);

  useEffect(() => {
    if (!autoTick) return undefined;
    const timer = window.setInterval(advanceThreat, 1400);
    return () => window.clearInterval(timer);
  }, [advanceThreat, autoTick]);

  function toggleBarrier(edgeId) {
    setBarriers((current) => current.includes(edgeId) ? current.filter((id) => id !== edgeId) : [...current, edgeId]);
  }

  function toggleAirgap(nodeId) {
    setAirgapped((current) => current.includes(nodeId) ? current.filter((id) => id !== nodeId) : [...current, nodeId]);
  }

  return (
    <BoardFrame title="Logic Quarantine" subtitle="Containment topology" footer="Click edges to place/remove Null Barriers. Click nodes to airgap. Advance the visible threat tick.">
      <div className="spatial-prototype-grid">
        <div className="spatial-map-board topology-map">
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {edges.map((edge) => {
              const from = lookup[edge.from];
              const to = lookup[edge.to];
              const blocked = barriers.includes(edge.id);
              const infected = threatNodes.includes(edge.from) || threatNodes.includes(edge.to);
              return (
                <line
                  key={edge.id}
                  className={`spatial-edge ${blocked ? 'blocked' : ''} ${infected && !blocked ? 'threat' : ''}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              );
            })}
          </svg>
          {edges.map((edge) => {
            const from = lookup[edge.from];
            const to = lookup[edge.to];
            const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
            return (
              <button key={edge.id} className={`edge-hotspot ${barriers.includes(edge.id) ? 'blocked' : ''}`} style={toPercent(mid)} type="button" onClick={() => toggleBarrier(edge.id)}>
                {barriers.includes(edge.id) ? 'Barrier' : 'Open'}
              </button>
            );
          })}
          {nodes.map((node) => {
            const infected = threatNodes.includes(node.id);
            const isolated = airgapped.includes(node.id);
            return (
              <button key={node.id} className={`spatial-node logic ${node.id === 'core' ? 'core' : ''} ${infected ? 'infected' : ''} ${isolated ? 'airgapped' : ''}`} style={toPercent(node)} type="button" onClick={() => toggleAirgap(node.id)}>
                <strong>{node.label}</strong>
                <span>{isolated ? 'offline' : infected ? 'error' : 'online'}</span>
              </button>
            );
          })}
        </div>
        <aside className="spatial-control-panel">
          <Metric label="System output" value={`${output}%`} tone={output > 55 ? 'good' : 'bad'} />
          <Metric label="Threat nodes" value={threatNodes.length} tone={coreThreatened ? 'bad' : 'warn'} />
          <Metric label="Null barriers" value={barriers.length} />
          <button className="spatial-action primary" type="button" onClick={advanceThreat}>
            <Activity size={16} />
            Advance tick
          </button>
          <button className={`spatial-action ${autoTick ? 'active' : ''}`} type="button" onClick={() => setAutoTick((value) => !value)}>
            <Play size={16} />
            {autoTick ? 'Auto tick on' : 'Auto tick off'}
          </button>
          <button className="spatial-action" type="button" onClick={() => {
            setThreatNodes(['ingress']);
            setBarriers([]);
            setAirgapped([]);
            setAutoTick(false);
          }}>
            <RotateCcw size={16} />
            Reset topology
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

function AttentionVoronoiPrototype() {
  const boardRef = useRef(null);
  const [preview, setPreview] = useState({ x: 38, y: 48 });
  const [selectedType, setSelectedType] = useState('focus');
  const [selectedEmitterId, setSelectedEmitterId] = useState('');
  const types = [
    { id: 'focus', label: 'Focus Node', radius: 16, power: 28, cost: 18 },
    { id: 'broadcast', label: 'Broadcast Node', radius: 24, power: 36, cost: 32 },
    { id: 'wedge', label: 'Wedge Node', radius: 13, power: 26, cost: 14 },
  ];
  const targets = [
    { id: 'hub-a', label: 'Trust Hub', x: 31, y: 29 },
    { id: 'hub-b', label: 'Attention Hub', x: 52, y: 57 },
    { id: 'hub-c', label: 'Decision Hub', x: 74, y: 38 },
    { id: 'hub-d', label: 'Retention Hub', x: 69, y: 73 },
  ];
  const opponent = [
    { id: 'red-a', x: 65, y: 22, radius: 20, power: 38 },
    { id: 'red-b', x: 81, y: 64, radius: 22, power: 36 },
  ];
  const [budget, setBudget] = useState(90);
  const [emitters, setEmitters] = useState([{ id: 'blue-base', label: 'Base Node', x: 22, y: 62, radius: 18, power: 30 }]);
  const selected = types.find((type) => type.id === selectedType) || types[0];

  function score(point, sources) {
    return sources.reduce((sum, source) => sum + source.power / Math.max(distance(point, source), 7), 0);
  }

  const captured = targets.filter((target) => score(target, emitters) > score(target, opponent));
  const control = clamp(Math.round(24 + captured.length * 14 + emitters.length * 7), 0, 100);

  function placeNode(event) {
    if (event.target.closest('[data-board-control]')) return;
    if (budget < selected.cost) return;
    const point = getBoardPoint(event, boardRef);
    const id = `${selected.id}-${Date.now()}`;
    setEmitters((current) => [...current, { ...point, id, label: selected.label, radius: selected.radius, power: selected.power }]);
    setBudget((value) => value - selected.cost);
    setSelectedEmitterId(id);
  }

  function upgradeSelected() {
    const target = emitters.find((emitter) => emitter.id === selectedEmitterId);
    if (!target || budget < 12) return;
    setEmitters((current) => current.map((emitter) => emitter.id === selectedEmitterId ? { ...emitter, radius: emitter.radius + 5, power: emitter.power + 8 } : emitter));
    setBudget((value) => value - 12);
  }

  return (
    <BoardFrame title="Attention Voronoi" subtitle="Influence control field" footer="Move over the board to preview coverage. Click to place a node, then select and upgrade placed nodes.">
      <div className="spatial-prototype-grid">
        <div
          className="spatial-map-board voronoi-map"
          ref={boardRef}
          onMouseMove={(event) => setPreview(getBoardPoint(event, boardRef))}
          onClick={placeNode}
        >
          <svg className="spatial-svg-layer" viewBox="0 0 100 100" aria-hidden="true">
            {opponent.map((node) => <circle key={node.id} className="influence-field enemy voronoi" cx={node.x} cy={node.y} r={node.radius} />)}
            {emitters.map((node) => <circle key={node.id} className="influence-field friendly voronoi" cx={node.x} cy={node.y} r={node.radius} />)}
            <circle className="influence-field preview" cx={preview.x} cy={preview.y} r={selected.radius} />
            <path className="frontier-line ripple" d="M 44 9 C 39 24, 49 35, 44 51 S 51 76, 39 93" />
            <path className="frontier-line alt" d="M 63 7 C 54 27, 66 46, 58 61 S 68 82, 61 96" />
          </svg>
          {targets.map((target) => {
            const isCaptured = captured.some((item) => item.id === target.id);
            return (
              <div key={target.id} className={`target-hub ${isCaptured ? 'captured' : ''}`} style={toPercent(target)}>
                <strong>{target.label}</strong>
                <span>{isCaptured ? 'blue' : 'contested'}</span>
              </div>
            );
          })}
          {emitters.map((emitter) => (
            <button
              key={emitter.id}
              data-board-control
              className={`field-emitter friendly ${selectedEmitterId === emitter.id ? 'selected' : ''}`}
              style={toPercent(emitter)}
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setSelectedEmitterId(emitter.id);
              }}
            >
              {emitter.label}
            </button>
          ))}
          {opponent.map((node) => <div key={node.id} className="field-emitter enemy" style={toPercent(node)}>Red Node</div>)}
        </div>
        <aside className="spatial-control-panel" data-board-control>
          <Metric label="Attention control" value={`${control}%`} tone={control > 48 ? 'good' : 'warn'} />
          <Metric label="Budget" value={budget} tone={budget > 24 ? 'good' : 'bad'} />
          <Metric label="Captured hubs" value={`${captured.length}/${targets.length}`} />
          <div className="spatial-token-bank">
            {types.map((type) => (
              <button key={type.id} className={`spatial-token ${selectedType === type.id ? 'selected' : ''}`} type="button" onClick={() => setSelectedType(type.id)}>
                <Crosshair size={16} />
                {type.label} / {type.cost}
              </button>
            ))}
          </div>
          <button className="spatial-action primary" type="button" onClick={upgradeSelected} disabled={!selectedEmitterId || budget < 12}>
            <Zap size={16} />
            Upgrade selected / 12
          </button>
        </aside>
      </div>
    </BoardFrame>
  );
}

const prototypeMap = {
  aegis: AegisGridPrototype,
  slipstream: SlipstreamNexusPrototype,
  dominance: DominanceTopographyPrototype,
  landauer: LandauerPathwayPrototype,
  quarantine: LogicQuarantinePrototype,
  voronoi: AttentionVoronoiPrototype,
};

export function SpatialExplorationLab() {
  const [activeId, setActiveId] = useState('aegis');
  const activeConcept = concepts.find((concept) => concept.id === activeId) || concepts[0];
  const ActivePrototype = prototypeMap[activeConcept.id] || AegisGridPrototype;

  return (
    <main className="spatial-lab">
      <header className="spatial-lab-header">
        <div>
          <p>NovaX Arena Exploration</p>
          <h1>Spatial Interaction Lab</h1>
          <span>Six isolated frontend mocks adapted from the Stitch spatial concepts.</span>
        </div>
        <div className="spatial-lab-callout">
          <Blocks size={18} />
          <span>Mock only. No backend contract.</span>
        </div>
      </header>

      <div className="spatial-lab-layout">
        <nav className="spatial-concept-rail" aria-label="Spatial concept prototypes">
          {concepts.map((concept, index) => (
            <button
              key={concept.id}
              className={activeId === concept.id ? 'active' : ''}
              type="button"
              onClick={() => setActiveId(concept.id)}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{concept.name}</strong>
              <em>{concept.tag}</em>
            </button>
          ))}
        </nav>

        <section className="spatial-lab-stage">
          <div className="spatial-stage-intro">
            <p>{activeConcept.tag}</p>
            <h2>{activeConcept.name}</h2>
            <span>{activeConcept.summary}</span>
          </div>
          <ActivePrototype />
        </section>
      </div>
    </main>
  );
}
