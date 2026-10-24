import { useState } from 'react';
export const FlowEditor = ({ moduleId, payload, onSave, onCancel }) => {
  const p = payload.canvas ?? payload.data ?? payload;
  const [nodes, setNodes] = useState(p.nodes ?? []);
  const [edges, setEdges] = useState(p.edges ?? []);
  const [error, setError] = useState('');
  function save() {
    const ids = new Set(nodes.map((n) => n.id));
    if (
      nodes.some((n) => !n.label.trim()) ||
      edges.some((e) => !ids.has(e.from.nodeId) || !ids.has(e.to.nodeId))
    ) {
      setError('Lengkapi label dan hubungan diagram.');
      return;
    }
    onSave({ nodes, edges, viewport: p.viewport ?? { x: 0, y: 0, zoom: 1 } });
  }
  return (
    <main
      data-editor="flow"
      data-module-id={moduleId}
      className="mx-auto max-w-4xl space-y-5 p-6"
    >
      <h1 className="text-2xl">Editor diagram</h1>
      {nodes.map((n) => (
        <div className="flex gap-3" key={n.id}>
          <input
            aria-label="Label node"
            className="rounded border p-2 bg-[var(--paper-2)]"
            value={n.label}
            disabled={n.state === 'locked'}
            onChange={(e) =>
              setNodes(
                nodes.map((x) =>
                  x.id === n.id ? { ...x, label: e.target.value } : x
                )
              )
            }
          />
          <button
            disabled={n.state === 'locked'}
            onClick={() => {
              setNodes(nodes.filter((x) => x.id !== n.id));
              setEdges(
                edges.filter(
                  (e) => e.from.nodeId !== n.id && e.to.nodeId !== n.id
                )
              );
            }}
          >
            Hapus
          </button>
        </div>
      ))}
      <button
        onClick={() =>
          setNodes([
            ...nodes,
            {
              id: crypto.randomUUID(),
              label: 'Node baru',
              shape: 'rect',
              state: 'normal',
              x: 0,
              y: 0,
            },
          ])
        }
      >
        Tambah node
      </button>
      {edges.map((e) => (
        <div className="flex gap-3" key={e.id}>
          {['from', 'to'].map((end) => (
            <select
              className="rounded border p-2 bg-[var(--paper-2)]"
              aria-label={end === 'from' ? 'Dari node' : 'Ke node'}
              key={end}
              value={e[end].nodeId}
              onChange={(event) =>
                setEdges(
                  edges.map((x) =>
                    x.id === e.id
                      ? {
                          ...x,
                          [end]: { ...x[end], nodeId: event.target.value },
                        }
                      : x
                  )
                )
              }
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </select>
          ))}
          <button onClick={() => setEdges(edges.filter((x) => x.id !== e.id))}>
            Hapus hubungan
          </button>
        </div>
      ))}
      <button
        disabled={!nodes.length}
        onClick={() =>
          setEdges([
            ...edges,
            {
              id: crypto.randomUUID(),
              from: { nodeId: nodes[0].id, port: 'R' },
              to: { nodeId: nodes.at(-1).id, port: 'L' },
              state: 'normal',
            },
          ])
        }
      >
        Tambah hubungan
      </button>
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-5">
        <button onClick={onCancel}>Batal</button>
        <button onClick={save}>Simpan dan kembali</button>
      </div>
    </main>
  );
};
