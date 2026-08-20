import { Brain, CheckCircle, TrendUp } from '@phosphor-icons/react';

function getNotifications(measurementState) {
  const value = measurementState?.notifications;
  return Array.isArray(value) ? value.slice(0, 2) : [];
}

export function ExperienceLayer({ measurementState }) {
  const notifications = getNotifications(measurementState);
  const expDelta = Number(measurementState?.exp_delta || measurementState?.expDelta || 0);

  if (!notifications.length && !expDelta) {
    return <div data-slot="experience-layer" />;
  }

  return (
    <div className="experience-layer" data-slot="experience-layer">
      {expDelta ? (
        <div className="experience-toast positive">
          <TrendUp size={18} weight="regular" />
          <div>
            <strong>EXP +{expDelta}</strong>
            <span>Measurement state updated</span>
          </div>
        </div>
      ) : null}
      {notifications.map((item) => (
        <div className={`experience-toast ${item.tone || 'technical'}`} key={item.id || item.title}>
          {item.tone === 'process' ? <CheckCircle size={18} /> : <Brain size={18} />}
          <div>
            <strong>{item.title || 'Arena event'}</strong>
            <span>{item.body || item.message || 'Notification payload received'}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
