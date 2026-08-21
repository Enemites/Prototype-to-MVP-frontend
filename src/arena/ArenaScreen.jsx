/**
 * ArenaScreen — The entire screen belongs to Function Flow
 *
 * Renders modules dynamically from moduleRegistry.
 * Unregistered modules render as placeholder divs (no error).
 * Function Flow registers its components here at integration time.
 */

import { useRef } from 'react';

// Module registry — Function Flow registers components here at integration time.
// Example (filled at integration):
//   'selection':      SelectionModule,
//   'text':           TextModule,
//   'flow':           FlowEntryModule,   // entry point only, not the editor
//   'adjustable_bar': AdjustableBarModule,
const moduleRegistry = {};

export const ArenaScreen = ({ screen, onSubmit }) => {
  const outputsRef = useRef({});

  const handleModuleOutput = (module_id, value) => {
    outputsRef.current[module_id] = { module_id, value, captured_at: Date.now() };
  };

  const handleSubmit = () => {
    onSubmit(Object.values(outputsRef.current));
  };

  if (!screen) return null;

  return (
    <div className="arena-screen">
      {screen.modules.map((module) => {
        const Component = moduleRegistry[module.type];

        // Not yet registered = placeholder, no error
        if (!Component) {
          return (
            <div
              key={module.module_id}
              data-module-type={module.type}
              data-module-id={module.module_id}
            />
          );
        }

        return (
          <Component
            key={module.module_id}
            moduleId={module.module_id}
            payload={module.payload}
            onOutput={(value) => handleModuleOutput(module.module_id, value)}
            onSubmit={handleSubmit}
          />
        );
      })}
    </div>
  );
};
