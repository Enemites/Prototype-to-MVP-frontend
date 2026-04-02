/**
 * ExperienceLayer — Overlay for notifications and mental services
 *
 * Does NOT take layout space — runs as a fixed overlay above Function Flow.
 * z-index: 200, pointer-events: none except when a notification is active.
 */

export const ExperienceLayer = ({ arenaState, measurementState }) => {
  // Experience Layer horseman implements overlay notifications here at integration time.
  return (
    <div
      data-slot="experience-layer"
      style={{ position: 'fixed', inset: 0, zIndex: 200, pointerEvents: 'none' }}
    />
  );
};
