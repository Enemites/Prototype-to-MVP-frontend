// PLATFORM · crises: the world model stops the clock and asks one question.
//
// A crisis is a script entry like any other:
//   { t, kind: 'crisis', kicker, title, body, seconds,
//     unhandled: { text, effects, after }   what happens when nobody answers
//     options: [{ id, kicker, label, description, hint,
//                 actions: [module actions…], effects: [script entries…], after }] }
// When it fires the engine parks it on state.crisis; the runtime pauses; the
// shell shows the dock. The answer arrives as apply({type:'crisis', option}).
// Options are made of the module's own verbs (actions) and of the same
// script vocabulary the world model already uses (effects) — so a crisis
// never needs new code, only new content.

/** Park a crisis on the state (called by an engine's script runner). */
export function openCrisis(s, e) {
  s.crisis = {
    key: e.key ?? `c${s.t}`,
    t: s.t,
    kicker: e.kicker ?? 'Darurat',
    title: e.title,
    body: e.body,
    seconds: e.seconds ?? 25,
    focus: e.focus ?? null,
    unhandled: e.unhandled ?? null,
    options: (e.options ?? []).map((o) => ({ ...o })),
  };
}

/** Public view of a crisis option (what the dock shows). */
export const optionView = ({ actions, effects, ...o }) => o;

/**
 * Resolve the open crisis on a (cloned) state. `applyAction(s, a)` runs one
 * module action; `runEffect(s, e)` runs one script entry. Returns the state.
 */
export function resolveCrisis(s, optionId, applyAction, runEffect, say) {
  const c = s.crisis;
  if (!c) return s;
  s.crisis = null;
  const opt = c.options.find((o) => o.id === optionId);
  (s.log ??= []).push({ kind: 'crisis', t: s.t, crisis: c.key, option: optionId ?? null });
  let out = s;
  if (!opt) {
    // not answering is an answer: what the crisis does when nobody acts
    for (const e of c.unhandled?.effects ?? []) out = runEffect(out, e) ?? out;
    say?.(out, c.unhandled?.after ?? 'Tidak ada perintah khusus. Kamu yang mengaturnya dari sini.', c.unhandled ? 'bad' : 'info');
    return out;
  }
  for (const e of opt.effects ?? []) out = runEffect(out, e) ?? out;
  for (const a of opt.actions ?? []) {
    try {
      out = applyAction(out, a) ?? out;
    } catch {
      /* an order that is no longer valid is skipped */
    }
  }
  // the pack's own line: heard on the radio as the order lands (useRuntime)
  if (opt.after) say?.(out, opt.after, opt.tone ?? 'info', { voice: 'answer' });
  return out;
}
