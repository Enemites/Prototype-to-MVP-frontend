/**
 * FlowEditor — Separate screen for diagram editing
 *
 * Called by the flow module's entry point (FlowEntryModule) when user clicks in.
 * This is NOT part of ArenaScreen — it's a separate navigation.
 *
 * Flow: ArenaScreen → user clicks "enter diagram" → navigate to FlowEditor
 *       → user edits → save → back to arena → AI determines next screen
 */

export const FlowEditor = ({ moduleId, payload, onSave }) => {
  // Function Flow implements the full diagram editor here at integration time.
  // onSave(result) → return to arena, output is saved, next screen determined by AI.
  return <div data-editor="flow" data-module-id={moduleId} />;
};
