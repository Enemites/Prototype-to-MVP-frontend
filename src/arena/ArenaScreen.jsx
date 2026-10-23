import { useRef, useState, useEffect } from 'react';
import { moduleRegistry } from './modules';

export const ArenaScreen = ({
  screen,
  onSubmit,
  busy,
  onOpenEditor,
  onPresented,
  onComplete,
}) => {
  const outputs = useRef({});
  const presentedAt = useRef(Date.now());
  const [changed, setChanged] = useState(0);
  useEffect(() => {
    if (screen && !screen.completed_at) onPresented(screen);
  }, [screen?.screen_id, onPresented]);
  if (!screen) return <p>Layar arena belum tersedia.</p>;
  const modules = screen.modules ?? [];
  const required = modules.filter(
    (m) =>
      !m.skipped &&
      !m.locked &&
      m.required !== false &&
      [
        'selection',
        'swipe',
        'text_input',
        'adjustable_bar',
        'drag_and_drop',
        'flow_input',
      ].includes(m.module_type ?? m.type)
  );
  const resolved = required.every((m) => m.user_output != null);
  const unsupported = modules.some(
    (m) => !moduleRegistry[m.module_type ?? m.type]
  );
  function output(id, value) {
    outputs.current[id] = {
      request_id: crypto.randomUUID(),
      module_instance_id: id,
      module_id: id,
      value,
      content_presented_at: new Date(presentedAt.current).toISOString(),
      decision_latency: (Date.now() - presentedAt.current) / 1000,
    };
    setChanged(changed + 1);
  }
  return (
    <main className="arena-screen mx-auto max-w-5xl space-y-8 p-6">
      {screen.screen_context?.title && (
        <h1 className="text-2xl">{screen.screen_context.title}</h1>
      )}
      {screen.screen_context?.description && (
        <p>{screen.screen_context.description}</p>
      )}
      {modules.map((module) => {
        const id = module.module_instance_id ?? module.module_id;
        const type = module.module_type ?? module.type;
        const Component = moduleRegistry[type];
        return (
          <section
            key={id}
            data-module-type={type}
            data-module-id={id}
            className="rounded-xl border border-[var(--wire)] bg-[var(--paper-2)] p-6"
          >
            {Component ? (
              <fieldset disabled={module.user_output != null || module.locked}>
                <Component
                  initialOutput={module.user_output}
                  moduleId={id}
                  payload={module.payload}
                  onOutput={(value) => output(id, value)}
                  onOpenEditor={(payload) =>
                    onOpenEditor({
                      id,
                      payload,
                      onSave: (value) =>
                        output(id, {
                          canvas_state: value,
                          action_type: 'submit',
                        }),
                    })
                  }
                />
              </fieldset>
            ) : (
              <p role="status">Modul ini belum tersedia.</p>
            )}
          </section>
        );
      })}
      <button
        className="rounded-lg bg-[var(--acid-lime)] text-black px-5 py-3 disabled:opacity-50"
        disabled={busy || unsupported || !modules.length}
        onClick={() =>
          resolved ? onComplete() : onSubmit(Object.values(outputs.current))
        }
      >
        {busy ? 'Menyimpan…' : resolved ? 'Lanjut' : 'Konfirmasi'}
      </button>
    </main>
  );
};
