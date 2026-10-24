import { useEffect, useState } from 'react';
export const ExperienceLayer = ({
  events = [],
  arenaState,
  currentScreen,
  onRendered,
}) => {
  const [dismissed, setDismissed] = useState(new Set());
  const [active, setActive] = useState(null);
  const relevant = (e) =>
    e &&
    e.arena_instance_id === arenaState.arena_instance_id &&
    (!e.screen_id || e.screen_id === currentScreen?.screen_id) &&
    (!e.context_version ||
      String(e.context_version) === String(arenaState.runtime_version)) &&
    (!e.relevance?.expires_at ||
      Date.parse(e.relevance.expires_at) > Date.now()) &&
    !dismissed.has(e.event_id);
  useEffect(() => {
    if (relevant(active)) return;
    setActive(
      events.find(
        (e) =>
          relevant(e) &&
          !sessionStorage.getItem(`experience-rendered:${e.event_id}`)
      ) ?? null
    );
  }, [
    events,
    arenaState.runtime_version,
    arenaState.arena_instance_id,
    currentScreen?.screen_id,
    dismissed,
    active,
  ]);
  useEffect(() => {
    if (
      !active ||
      sessionStorage.getItem(`experience-rendered:${active.event_id}`)
    )
      return;
    const frame = requestAnimationFrame(() => {
      sessionStorage.setItem(`experience-rendered:${active.event_id}`, 'true');
      onRendered?.(active);
    });
    return () => cancelAnimationFrame(frame);
  }, [active?.event_id, onRendered]);
  const event = relevant(active) ? active : null;
  return (
    <div
      data-slot="experience-layer"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        pointerEvents: 'none',
      }}
    >
      {event && (
        <aside
          className="absolute right-4 top-24 max-w-sm rounded-xl border bg-[var(--paper-2)] p-5"
          role="status"
          style={{ pointerEvents: 'auto' }}
        >
          <strong>{event.type ?? event.service}</strong>
          <p>{event.message}</p>
          <button
            onClick={() =>
              setDismissed((previous) => new Set([...previous, event.event_id]))
            }
          >
            Tutup
          </button>
        </aside>
      )}
    </div>
  );
};
