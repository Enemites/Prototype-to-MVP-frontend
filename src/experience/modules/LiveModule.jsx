// PLATFORM · the seam between the arena and a live interaction module.
//
// The arena hands over a module instance ({module_type, payload}); the
// payload carries the content pack (inline from the world model, or a mock id)
// and an optional declarative `live` map that turns the module's generic
// metrics into the scenario's vitals while it runs:
//   live: { freq: { from: 'service', base: 49.45, scale: 0.6 },
//           cost: { from: 'budget', ref: 1000, scale: -0.003, rel: true, over: 1 } }
// The module never knows which scenario it is in.

import { lazy, Suspense, useCallback, useMemo } from 'react';
import { resolvePack } from '../content';
import { moduleForType } from './registry';

const CACHE = new Map();
const componentOf = (mod) => {
  if (!CACHE.has(mod.id)) CACHE.set(mod.id, lazy(mod.load));
  return CACHE.get(mod.id);
};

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
        // what the passing time itself costs, spread over the module's run
        if (rule.over) out[vital] += rule.over * (m.progress ?? 0);
      }
      onLive(out);
    },
    [onLive, map, prev]
  );
  if (!pack)
    return (
      <div className="h-full grid place-items-center text-[15px]" style={{ color: 'var(--xp-ink-2)' }}>
        Bagian ini tidak bisa dimuat.
      </div>
    );
  const props = { pack, mode: 'arena', onLive: handleLive, onFeed, onExperience, onComplete };
  return (
    <div className="h-full">
      <Suspense fallback={<div className="h-full grid place-items-center text-[15px]">Memuat…</div>}>
        {(() => {
          const mod = moduleForType(type) ?? moduleForType(SPATIAL_TYPES.has(type) ? 'spatial_interaction' : 'tech_pipe_operation');
          const Comp = componentOf(mod);
          return <Comp {...props} />;
        })()}
      </Suspense>
    </div>
  );
}
