import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Circle,
  Diamond,
  FloppyDisk,
  Link,
  Plus,
  Rectangle,
  Selection,
  Trash,
  X,
} from '@phosphor-icons/react';

const defaultCanvas = {
  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
  mode: 'edit',
  locked: false,
};

function createNode(shape = 'rect', position = { x: 180, y: 160 }) {
  const id = `node-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  return {
    id,
    label: shape === 'diamond' ? 'Decision' : 'Node',
    shape,
    position,
    metadata: {},
    state: 'normal',
  };
}

function getNodeCenter(node) {
  return {
    x: Number(node.position?.x || 0) + 70,
    y: Number(node.position?.y || 0) + 32,
  };
}

function normalizeCanvas(payload) {
  const canvas = payload?.canvas_state || payload || {};
  return {
    ...defaultCanvas,
    ...canvas,
    nodes: Array.isArray(canvas.nodes) ? canvas.nodes : [],
    edges: Array.isArray(canvas.edges) ? canvas.edges : [],
    viewport: { ...defaultCanvas.viewport, ...(canvas.viewport || {}) },
  };
}

export function FlowEditor({ module, payload, onCancel, onSave }) {
  const initialCanvas = useMemo(() => normalizeCanvas(payload), [payload]);
  const [nodes, setNodes] = useState(initialCanvas.nodes);
  const [edges, setEdges] = useState(initialCanvas.edges);
  const [viewport, setViewport] = useState(initialCanvas.viewport);
  const [selected, setSelected] = useState(null);
  const [connectFrom, setConnectFrom] = useState(null);
  const [mode, setMode] = useState('select');
  const [drag, setDrag] = useState(null);
  const canvasRef = useRef(null);
  const readOnly = Boolean(payload?.locked || module.type === 'flow_output');

  const selectedNode = selected?.type === 'node' ? nodes.find((node) => node.id === selected.id) : null;

  useEffect(() => {
    function handlePointerMove(event) {
      if (!drag || readOnly) return;
      const dx = (event.clientX - drag.startX) / viewport.zoom;
      const dy = (event.clientY - drag.startY) / viewport.zoom;
      setNodes((current) =>
        current.map((node) =>
          node.id === drag.nodeId
            ? {
                ...node,
                position: {
                  x: drag.origin.x + dx,
                  y: drag.origin.y + dy,
                },
              }
            : node
        )
      );
    }

    function handlePointerUp() {
      setDrag(null);
    }

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [drag, readOnly, viewport.zoom]);

  function addNode(shape) {
    if (readOnly) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    const position = rect
      ? {
          x: (rect.width / 2 - 70 - viewport.x) / viewport.zoom,
          y: (rect.height / 2 - 32 - viewport.y) / viewport.zoom,
        }
      : undefined;
    const node = createNode(shape, position);
    setNodes((current) => [...current, node]);
    setSelected({ type: 'node', id: node.id });
  }

  function handleNodePress(event, node) {
    event.stopPropagation();
    setSelected({ type: 'node', id: node.id });

    if (mode === 'connect') {
      if (!connectFrom) {
        setConnectFrom(node.id);
        return;
      }

      if (connectFrom !== node.id) {
        const edge = {
          id: `edge-${Date.now()}`,
          from: { nodeId: connectFrom, port: 'R' },
          to: { nodeId: node.id, port: 'L' },
          label: '',
          state: 'normal',
        };
        setEdges((current) => [...current, edge]);
      }

      setConnectFrom(null);
      setMode('select');
      return;
    }

    if (!readOnly) {
      setDrag({
        nodeId: node.id,
        startX: event.clientX,
        startY: event.clientY,
        origin: {
          x: Number(node.position?.x || 0),
          y: Number(node.position?.y || 0),
        },
      });
    }
  }

  function updateSelectedNode(patch) {
    if (!selectedNode || readOnly) return;
    setNodes((current) =>
      current.map((node) => (node.id === selectedNode.id ? { ...node, ...patch } : node))
    );
  }

  function deleteSelected() {
    if (!selected || readOnly) return;

    if (selected.type === 'node') {
      setNodes((current) => current.filter((node) => node.id !== selected.id));
      setEdges((current) =>
        current.filter((edge) => edge.from.nodeId !== selected.id && edge.to.nodeId !== selected.id)
      );
    }

    if (selected.type === 'edge') {
      setEdges((current) => current.filter((edge) => edge.id !== selected.id));
    }

    setSelected(null);
  }

  function saveCanvas() {
    onSave({
      feature_type: 'flow_input',
      action_data: {
        canvas_state: {
          nodes,
          edges,
          viewport,
          mode: 'edit',
          locked: false,
        },
        action_type: 'submit',
      },
      captured_at: Date.now(),
    });
  }

  return (
    <section className="flow-editor-screen" aria-label="Flow editor">
      <header className="flow-toolbar">
        <div>
          <p className="eyebrow">{readOnly ? 'Flow output' : 'Flow input'}</p>
          <h1>{payload?.prompt || 'Diagram editor'}</h1>
        </div>
        <div className="toolbar-actions">
          <button
            className={`icon-button ${mode === 'select' ? 'active' : ''}`}
            type="button"
            onClick={() => {
              setMode('select');
              setConnectFrom(null);
            }}
            aria-label="Select mode"
          >
            <Selection size={18} />
          </button>
          <button className="icon-button" type="button" onClick={() => addNode('rect')} disabled={readOnly} aria-label="Add rectangle">
            <Rectangle size={18} />
          </button>
          <button className="icon-button" type="button" onClick={() => addNode('diamond')} disabled={readOnly} aria-label="Add decision">
            <Diamond size={18} />
          </button>
          <button className="icon-button" type="button" onClick={() => addNode('circle')} disabled={readOnly} aria-label="Add circle">
            <Circle size={18} />
          </button>
          <button
            className={`icon-button ${mode === 'connect' ? 'active' : ''}`}
            type="button"
            onClick={() => setMode('connect')}
            disabled={readOnly}
            aria-label="Connect nodes"
          >
            <Link size={18} />
          </button>
          <button className="icon-button danger" type="button" onClick={deleteSelected} disabled={readOnly || !selected} aria-label="Delete selected">
            <Trash size={18} />
          </button>
        </div>
        <div className="toolbar-actions">
          <label className="zoom-control">
            <span>Zoom</span>
            <input
              type="range"
              min="0.6"
              max="1.4"
              step="0.05"
              value={viewport.zoom}
              onChange={(event) => setViewport((current) => ({ ...current, zoom: Number(event.target.value) }))}
            />
          </label>
          <button className="button button-void compact" type="button" onClick={onCancel}>
            <X size={18} />
            <span>Close</span>
          </button>
          {!readOnly ? (
            <button className="button button-brand" type="button" onClick={saveCanvas}>
              <FloppyDisk size={18} weight="bold" />
              <span>Save flow</span>
            </button>
          ) : null}
        </div>
      </header>

      <div className="flow-workbench">
        <div className="flow-canvas" ref={canvasRef} onPointerDown={() => setSelected(null)}>
          <div
            className="flow-canvas-inner"
            style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})` }}
          >
            <svg className="flow-edges">
              {edges.map((edge) => {
                const fromNode = nodes.find((node) => node.id === edge.from.nodeId);
                const toNode = nodes.find((node) => node.id === edge.to.nodeId);
                if (!fromNode || !toNode) return null;
                const from = getNodeCenter(fromNode);
                const to = getNodeCenter(toNode);
                return (
                  <g key={edge.id} onPointerDown={(event) => {
                    event.stopPropagation();
                    setSelected({ type: 'edge', id: edge.id });
                  }}>
                    <line
                      className={selected?.id === edge.id ? 'selected' : ''}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                    />
                    {edge.label ? (
                      <text x={(from.x + to.x) / 2} y={(from.y + to.y) / 2 - 8}>
                        {edge.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>

            {nodes.map((node) => (
              <button
                key={node.id}
                className={`flow-node shape-${node.shape || 'rect'} ${selected?.id === node.id ? 'selected' : ''} ${connectFrom === node.id ? 'connecting' : ''}`}
                type="button"
                style={{
                  left: Number(node.position?.x || 0),
                  top: Number(node.position?.y || 0),
                }}
                onPointerDown={(event) => handleNodePress(event, node)}
              >
                <span>{node.label}</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="flow-inspector">
          <h2>Inspector</h2>
          {selectedNode ? (
            <>
              <label>
                <span>Label</span>
                <input
                  value={selectedNode.label}
                  onChange={(event) => updateSelectedNode({ label: event.target.value })}
                  disabled={readOnly}
                />
              </label>
              <div className="shape-control" aria-label="Shape">
                {['rect', 'rounded', 'diamond', 'circle'].map((shape) => (
                  <button
                    key={shape}
                    className={`button button-void compact ${selectedNode.shape === shape ? 'active' : ''}`}
                    type="button"
                    disabled={readOnly}
                    onClick={() => updateSelectedNode({ shape })}
                  >
                    {shape}
                  </button>
                ))}
              </div>
              <dl className="state-list">
                <div>
                  <dt>X</dt>
                  <dd>{Math.round(selectedNode.position?.x || 0)}</dd>
                </div>
                <div>
                  <dt>Y</dt>
                  <dd>{Math.round(selectedNode.position?.y || 0)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="muted">
              Select a node to rename it, change shape, drag position, or connect it to another node.
            </p>
          )}
          <div className="inspector-summary">
            <div>
              <span>Nodes</span>
              <strong>{nodes.length}</strong>
            </div>
            <div>
              <span>Edges</span>
              <strong>{edges.length}</strong>
            </div>
          </div>
          {connectFrom ? <p className="connect-hint">Select another node to finish the edge.</p> : null}
        </aside>
      </div>
    </section>
  );
}
