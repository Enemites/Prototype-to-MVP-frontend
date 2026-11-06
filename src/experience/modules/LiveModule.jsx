// PLATFORM · the seam between the arena and a live interaction module.
//
// The arena hands over a module instance ({module_type, payload}); the
// payload carries the content pack (inline from the world model, or a mock id)
// and an optional declarative `live` map that turns the module's generic
// metrics into the scenario's vitals while it runs:
//   live: { freq: { from: 'service', base: 49.45, scale: 0.6 },
//           cost: { from: 'budget', ref: 1000, scale: -0.003, rel: true } }
// The module never knows which scenario it is in.

import { lazy, Suspense, useCallback, useMemo } from 'react';
import { resolvePack } from '../content';

const Theatre = lazy(() => import('./spatial/Theatre').then((m) => ({ default: m.Theatre })));
const Plant = lazy(() => import('./pipe/Plant').then((m) => ({ default: m.Plant })));

export const SPATIAL_TYPES = new Set(['spatial_interaction', 'spatial_route_command']);
export const PIPE_TYPES = new Set(['tech_pipe_operation', 'system_circuit_console']);

export function LiveModule({ module, prev, onLive, onFeed, onExperience, onComplete }) {
  const type = module?.module_type;
  const pack = useMemo(() => resolvePack(module?.payload, prev), [module, prev]);
  const map = module?.payload?.live;
  const handleLive = useCallback(
    (m) => {
      if (!onLive) return;
      const out = {};
      if (m.clock) out.clock = m.clock;
      for (const [vital, rule] of Object.entries(map ?? {})) {
        const x = m[rule.from];
        if (x == null) continue;
        out[vital] = rule.rel ? (prev?.[vital] ?? 0) + (x - (rule.ref ?? 0)) * (rule.scale ?? 1) : (rule.base ?? 0) + x * (rule.scale ?? 1);
      }
      onLive(out);
    },
    [onLive, map, prev]
  );
  if (!pack)
    return (
      <div className="h-full grid place-items-center text-[13px]" style={{ color: 'var(--xp-ink-3)' }}>
        Paket konten modul ini tidak ditemukan.
      </div>
    );
  const props = { pack, mode: 'arena', onLive: handleLive, onFeed, onExperience, onComplete };
  return (
    <div className="h-full rounded-[14px] overflow-hidden border" style={{ borderColor: 'var(--xp-line-2)' }}>
      <Suspense fallback={<div className="h-full grid place-items-center xp-mono text-[11px] uppercase tracking-[0.14em]">Menyiapkan modul…</div>}>
        {SPATIAL_TYPES.has(type) ? <Theatre {...props} /> : <Plant {...props} />}
      </Suspense>
    </div>
  );
}
