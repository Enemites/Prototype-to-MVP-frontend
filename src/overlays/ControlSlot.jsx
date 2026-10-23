import { useEffect, useState } from 'react';
export const ControlSlot = ({ screenId, measurementState }) => {
  const countdown = measurementState?.countdown;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!countdown?.expires_at) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [countdown?.expires_at]);
  const valid =
    countdown?.screen_id === screenId &&
    countdown?.resolved_status === 'PENDING' &&
    Number.isFinite(Date.parse(countdown.expires_at));
  return (
    <div
      data-slot="control"
      data-screen-id={screenId}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 300,
        pointerEvents: 'none',
      }}
    >
      {valid && (
        <aside
          className="absolute top-4 left-1/2 -translate-x-1/2 rounded-xl bg-[var(--paper-2)] p-4 border"
          role="timer"
          aria-label="Sisa waktu keputusan"
        >
          {Math.max(
            0,
            Math.ceil((Date.parse(countdown.expires_at) - now) / 1000)
          )}{' '}
          detik
        </aside>
      )}
    </div>
  );
};
