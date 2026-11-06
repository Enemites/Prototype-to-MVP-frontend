import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Lock } from 'lucide-react';
import { payloadOf } from '../model';
import { sfx } from '../sound';

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `n_${Math.random().toString(36).slice(2)}`);

/**
 * Flow as a process strip: nodes left→right, connections drawn for you.
 * Edit in place: tap a label to rename, + to insert a step, × to remove.
 * Output: { canvas_state: {nodes, edges, viewport}, action_type: 'submit' }.
 */
export function FlowSketch({ module, onChange, onPreview, readOnly = false }) {
  const p = payloadOf(module);
  const canvas = p.canvas ?? p;
  const editable = !readOnly && (canvas.mode === 'edit' || canvas.locked === false || (module.module_type ?? module.type) === 'flow_input');
  const [nodes, setNodes] = useState(canvas.nodes ?? []);
  const [edges, setEdges] = useState(canvas.edges ?? []);

  const publish = (ns, es) => {
    setNodes(ns);
    setEdges(es);
    const valid = ns.length > 0 && ns.every((n) => String(n.label ?? '').trim());
    const out = { canvas_state: { nodes: ns, edges: es, viewport: canvas.viewport ?? { x: 0, y: 0, zoom: 1 } }, action_type: 'submit' };
    onChange?.(valid ? out : null);
    onPreview?.(valid ? out : null);
  };

  const chain = (ns) =>
    ns.slice(1).map((n, i) => {
      const existing = edges.find((e) => e.from?.nodeId === ns[i].id && e.to?.nodeId === n.id);
      return existing ?? { id: newId(), from: { nodeId: ns[i].id, port: 'R' }, to: { nodeId: n.id, port: 'L' }, state: 'normal' };
    });

  function insertAfter(i) {
    const ns = [...nodes];
    ns.splice(i + 1, 0, { id: newId(), label: 'Langkah baru', shape: 'rect', state: 'normal', x: 0, y: 0 });
    sfx.lift();
    publish(ns, chain(ns));
  }

  function remove(id) {
    const ns = nodes.filter((n) => n.id !== id);
    sfx.drop();
    publish(ns, chain(ns));
  }

  return (
    <div className="w-full max-w-[920px] mx-auto px-4">
      {(p.prompt ?? p.title) && <p className="xp-kicker text-center mb-3">{p.prompt ?? p.title}</p>}
      <div className="overflow-x-auto xp-scroll pb-2">
        <ol className="flex items-center gap-0 min-w-max mx-auto w-max py-2">
          <AnimatePresence initial={false}>
            {nodes.map((n, i) => {
              const locked = n.state === 'locked';
              return (
                <motion.li key={n.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex items-center">
                  {i > 0 && (
                    <span className="flex items-center" aria-hidden>
                      <span className="block h-px w-6" style={{ background: 'var(--xp-line-3)' }} />
                      {editable ? (
                        <button type="button" onClick={() => insertAfter(i - 1)} className="grid place-items-center h-5 w-5 rounded-full border mx-0.5 hover:bg-white/5" style={{ borderColor: 'var(--xp-line-2)' }} aria-label="Sisipkan langkah">
                          <Plus className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="block h-1.5 w-1.5 rotate-45 border-t border-r -ml-1" style={{ borderColor: 'var(--xp-ink-3)' }} />
                      )}
                      <span className="block h-px w-6" style={{ background: 'var(--xp-line-3)' }} />
                    </span>
                  )}
                  <div
                    className={`relative rounded-[10px] px-3 py-2.5 min-w-[120px] max-w-[180px] ${n.shape === 'diamond' ? 'border-dashed' : ''}`}
                    style={{
                      background: n.state === 'highlight' ? 'var(--xp-paper)' : 'var(--xp-bg-3)',
                      color: n.state === 'highlight' ? 'var(--xp-paper-ink)' : 'var(--xp-ink)',
                      border: `1px solid ${n.state === 'error' ? 'var(--xp-signal)' : 'var(--xp-line-2)'}`,
                    }}
                  >
                    <div className="xp-mono text-[9px] tracking-[0.12em] uppercase mb-1 flex items-center gap-1" style={{ opacity: 0.55 }}>
                      {locked && <Lock className="h-2.5 w-2.5" />}
                      Langkah {i + 1}
                    </div>
                    {editable && !locked ? (
                      <input
                        value={n.label}
                        onChange={(e) => publish(nodes.map((x) => (x.id === n.id ? { ...x, label: e.target.value } : x)), edges)}
                        className="w-full bg-transparent outline-none text-[13px] font-semibold"
                        aria-label={`Label langkah ${i + 1}`}
                      />
                    ) : (
                      <div className="text-[13px] font-semibold">{n.label}</div>
                    )}
                    {editable && !locked && nodes.length > 1 && (
                      <button type="button" onClick={() => remove(n.id)} className="absolute -top-2 -right-2 h-5 w-5 grid place-items-center rounded-full border" style={{ background: 'var(--xp-bg)', borderColor: 'var(--xp-line-2)' }} aria-label={`Hapus ${n.label}`}>
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {editable && (
            <li className="flex items-center ml-3">
              <button type="button" className="xp-btn h-9 px-3 text-[12px]" onClick={() => insertAfter(nodes.length - 1)}>
                <Plus className="h-3.5 w-3.5" /> Langkah
              </button>
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}
