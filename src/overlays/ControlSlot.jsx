/**
 * ControlSlot — Overlay for conditional controls (Countdown, etc.)
 *
 * Highest z-index — runs above everything including ExperienceLayer.
 * z-index: 300, pointer-events: none except when a control is active.
 */

export const ControlSlot = ({ stepId, measurementState }) => {
  // Control horseman (Countdown, etc.) implements overlay here at integration time.
  return (
    <div
      data-slot="control"
      data-step-id={stepId}
      style={{ position: 'fixed', inset: 0, zIndex: 300, pointerEvents: 'none' }}
    />
  );
};
