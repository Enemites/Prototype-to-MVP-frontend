/**
 * ArenaShell — Host Component
 *
 * The arena host system. Renders:
 * - ControlSlot (overlay, z-index 300) — above everything
 * - ExperienceLayer (overlay, z-index 200) — notifications, no layout space
 * - ArenaScreen (entire screen) — Function Flow modules
 */

import { useArena } from './useArena';
import { ArenaScreen } from './ArenaScreen';
import { ExperienceLayer } from '../overlays/ExperienceLayer';
import { ControlSlot } from '../overlays/ControlSlot';

const ArenaLoader = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-12 w-12">
        <div className="absolute inset-0 rounded-full border-2 border-[var(--wire)] animate-ping" />
        <div className="absolute inset-1 rounded-full border-2 border-t-[var(--acid-lime)] border-r-transparent border-b-transparent border-l-transparent animate-spin" />
      </div>
      <span className="text-sm text-[var(--ink-3)] font-mono">Loading arena...</span>
    </div>
  </div>
);

const ArenaComplete = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="max-w-md rounded-2xl border border-[var(--wire)] bg-[var(--paper-2)] p-8 text-center shadow-[var(--shadow-depth-2)]">
      <h2 className="text-xl font-semibold text-[var(--ink)]">Arena Complete</h2>
    </div>
  </div>
);

const ArenaAbandoned = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="max-w-md rounded-2xl border border-[var(--wire)] bg-[var(--paper-2)] p-8 text-center">
      <h2 className="text-xl font-semibold text-[var(--ink)]">Arena Abandoned</h2>
    </div>
  </div>
);

export const ArenaShell = ({ arena_instance_id }) => {
  const { arenaState, currentScreen, submitScreen } = useArena(arena_instance_id);

  if (!arenaState)                       return <ArenaLoader />;
  if (arenaState.status === 'completed') return <ArenaComplete />;
  if (arenaState.status === 'abandoned') return <ArenaAbandoned />;

  return (
    <div className="arena-shell">

      {/* Overlays — tidak mengambil ruang layout */}
      <ControlSlot
        screenId={currentScreen?.screen_id}
        measurementState={arenaState.measurement_state}
      />
      <ExperienceLayer
        arenaState={arenaState}
        measurementState={arenaState.measurement_state}
      />

      {/* Seluruh layar = Function Flow */}
      <ArenaScreen
        screen={currentScreen}
        onSubmit={submitScreen}
      />

    </div>
  );
};
