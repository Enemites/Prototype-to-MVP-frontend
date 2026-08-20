import { Timer } from '@phosphor-icons/react';

function readCountdownMs(measurementState) {
  const direct = measurementState?.countdown_ms ?? measurementState?.countdownMs;
  const nested = measurementState?.control?.countdown_ms ?? measurementState?.countdown?.remaining_ms;
  const value = Number(direct ?? nested ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function ControlSlot({ stepId, measurementState }) {
  const countdownMs = readCountdownMs(measurementState);
  if (!countdownMs) return <div data-slot="control" data-step-id={stepId} />;

  const initialMs =
    Number(measurementState?.countdown_total_ms ?? measurementState?.countdown?.total_ms ?? countdownMs) ||
    countdownMs;
  const ratio = countdownMs / initialMs;
  const statusClass = ratio <= 0.2 ? 'critical' : ratio <= 0.5 ? 'warning' : 'normal';

  return (
    <div className="control-slot" data-slot="control" data-step-id={stepId}>
      <div className={`countdown-chip ${statusClass}`}>
        <Timer size={18} weight="regular" />
        <span>{formatCountdown(countdownMs)}</span>
      </div>
    </div>
  );
}
