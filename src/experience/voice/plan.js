// PLATFORM · what gets a voice, who says it, and when.
//
// One table for every module, read by two sides:
//   · scripts/voice/extract.mjs walks every content pack with it and lists the
//     lines to bake (text + voice), so clips exist before anyone plays;
//   · the module code calls voice.say(text, { by, who, pri }) at the trigger
//     written here (`when`).
// Content stays pure text: no audio, no voice ids, no timing in packs.
//
// The rules follow the voice UX research (docs/product/VOICE.md): voice only
// short, actionable lines in the pauses the game makes; long prose, option
// cards, numbers and ambient chatter stay text.

/** Lines longer than this are never voiced (≈ 12 s): long prose stays text. */
export const MAX_CHARS = 170;

const N = 'narrator';
const A = 'announcer';
const R = 'radio';
const S = 'system';
const W = 'whisper';
const C = 'coach';
const CH = 'character';

// who-resolvers: the character speaking a line, from the pack itself.
const theItem = (ctx) => ctx.item; // the array element the line sits in (an advisor…)
const votingActor = (ctx) => (ctx.pack.actors ?? []).find((a) => a.id === ctx.item?.actor_id) ?? null;
const recipient = (ctx) => ctx.pack.recipient ?? ctx.pack.host?.recipient ?? null;

/**
 * Per module: { path, by, pri?, who?, when }.
 * `path`: dot path; `[]` = every array element, `*` = every object value.
 * Every module also voices its `title` when it opens (narrator, P2), unless
 * `title: false`; live modules voice `mission` instead.
 */
export const MODULE_VOICE = {
  'adjustable-bar': {},
  'alternate-timeline': {
    lines: [
      { path: 'committed_choice.segments[].text', by: N, pri: 2, when: 'the playhead reaches the segment (replay)' },
      { path: 'alternate_choices[].segments[].text', by: N, pri: 2, when: 'the playhead reaches the segment (replay)' },
      { path: 'alternate_choices[].segments[].divergence', by: N, pri: 2, when: 'the replay stops where the worlds split' },
      { path: 'alternate_choices[].lesson_markers[].text', by: C, pri: 2, when: 'a lesson marker unlocks' },
    ],
  },
  'auto-assignment': {},
  'bot-council': {
    lines: [
      { path: 'content.advisors[].stance', by: CH, who: theItem, pri: 3, when: 'the player taps an advisor to listen' },
      { path: 'content.advisors[].challenge.response', by: CH, who: theItem, pri: 1, when: 'the player challenges the advisor' },
      { path: 'content.advisors[].reaction.followed', by: CH, who: theItem, pri: 1, when: 'after the decision, if followed (one advisor at a time)' },
      { path: 'content.advisors[].reaction.rejected', by: CH, who: theItem, pri: 1, when: 'after the decision, if not followed (at most two)' },
    ],
    cast: (pack) => pack.content?.advisors ?? [],
  },
  'consequence-domino': {
    lines: [
      { path: 'hidden_rule.why.*', by: N, pri: 2, when: 'a domino falls and its reason is told' },
      { path: 'impact_summary.title', by: N, pri: 1, when: 'the chain has finished' },
    ],
  },
  'constraint-switchboard': {
    lines: [
      { path: 'constraints[].on_text', by: S, pri: 1, when: 'a breaker is switched on' },
      { path: 'constraints[].off_text', by: S, pri: 1, when: 'a breaker is switched off' },
      { path: 'conflicts[].reason', by: A, pri: 1, when: 'a conflict trips the panel' },
      { path: 'empty_space_reason', by: A, pri: 1, when: 'no feasible option is left' },
    ],
  },
  'crisis-interrupt': {
    lines: [
      { path: 'interrupt_event.title', by: A, pri: 0, when: 'the interrupt lands (before the clock runs)' },
      { path: 'urgency.escalations[].cue', by: A, pri: 0, when: 'an escalation fires (not in the last 3 s)' },
      { path: 'outcome.*.text', by: R, pri: 1, when: 'right after the response is committed' },
      { path: 'deferred_effect.*.text', by: R, pri: 2, when: 'the deferred effect lands' },
    ],
  },
  data: {},
  'drag-drop': {
    lines: [
      { path: 'placement_effects[].note', by: N, pri: 1, when: 'a token lands where it has an effect' },
      { path: 'conflicts[].note', by: S, pri: 1, when: 'a clash appears' },
    ],
  },
  'fast-implication': {
    lines: [{ path: 'pending_actions[].predicted_effect', by: W, pri: 2, when: 'an option is lifted, before confirming' }],
  },
  flow: {
    lines: [
      { path: 'content.messages.pass', by: N, pri: 1, when: 'the test run passes' },
      { path: 'content.messages.fail', by: N, pri: 1, when: 'the test run fails' },
    ],
  },
  implication: {
    lines: [
      { path: 'headline', by: N, pri: 1, when: 'the implication opens' },
      { path: 'why', by: N, pri: 2, when: 'after the headline' },
    ],
  },
  'manual-assignment': {},
  'mission-board': {
    lines: [
      { path: 'content.ask.title', by: A, pri: 2, when: 'the board opens (the order pinned to the table)' },
      { path: 'content.actions[].text', by: R, pri: 1, when: 'an action card is played' },
      { path: 'content.signals[].on_land.text', by: R, pri: 1, when: 'a pending signal lands' },
    ],
  },
  pipe: {
    title: false,
    lines: [
      { path: 'mission', by: N, pri: 2, when: 'the module opens' },
      { path: 'script[].title', by: A, pri: 0, when: "a kind:'crisis' entry fires (world pauses)" },
      { path: 'script[].text', by: R, pri: 2, when: 'a script entry is announced ahead' },
      { path: 'script[].warnText', by: R, pri: 2, when: 'a script entry is announced ahead' },
      { path: 'script[].after', by: R, pri: 2, when: 'a script entry happens' },
      { path: 'script[].options[].after', by: R, pri: 1, when: 'a crisis option is chosen' },
      { path: 'verdicts.*', by: N, pri: 1, when: 'the run ends (verdict)' },
    ],
  },
  'prompt-suggestion': {
    lines: [
      { path: 'host.prompt', by: CH, who: recipient, pri: 2, when: 'the host slip opens' },
      { path: 'suggestions[].suggestion', by: W, pri: 2, when: 'a suggestion note is pinned' },
    ],
    cast: (pack) => [recipient({ pack })].filter(Boolean),
  },
  'pulse-lock': {
    lines: [{ path: 'outcomes.*.text', by: N, pri: 1, when: 'the locks are judged' }],
  },
  selection: {},
  spatial: {
    title: false,
    lines: [
      { path: 'mission', by: N, pri: 2, when: 'the module opens' },
      { path: 'script[].title', by: A, pri: 0, when: "a kind:'crisis' entry fires (world pauses)" },
      { path: 'script[].text', by: R, pri: 2, when: 'a script entry is announced ahead' },
      { path: 'script[].warnText', by: R, pri: 2, when: 'a script entry is announced ahead' },
      { path: 'script[].after', by: R, pri: 2, when: 'a script entry happens' },
      { path: 'script[].options[].after', by: R, pri: 1, when: 'a crisis option is chosen' },
    ],
  },
  'stake-wager': {},
  swipe: {
    lines: [{ path: 'consequence_map.*.*.note', by: N, pri: 1, when: 'a card is thrown into a bin' }],
  },
  'text-input': {
    lines: [
      { path: 'reception.strong', by: N, pri: 1, when: 'after send' },
      { path: 'reception.partial', by: N, pri: 1, when: 'after send' },
      { path: 'reception.thin', by: N, pri: 1, when: 'after send' },
    ],
  },
  voting: {
    lines: [{ path: 'discussion_state.arguments[].text', by: CH, who: votingActor, pri: 3, when: 'the player taps a seat to listen' }],
    cast: (pack) => pack.actors ?? [],
  },
};

/** The arena (scenario) side: briefing, beats, mentor, debrief. */
export const ARENA_VOICE = {
  lines: [
    { path: 'brief[]', by: N, pri: 2, when: 'briefing (one after another)' },
    { path: 'beats.*.headline', by: A, pri: 2, when: 'beat transition card' },
    { path: 'beats.*.title', by: N, pri: 2, when: 'the beat screen opens' },
    { path: 'advisor.good[]', by: 'mentor', pri: 1, when: 'after a good decision (sometimes)' },
    { path: 'advisor.bad[]', by: 'mentor', pri: 1, when: 'after a bad decision (sometimes)' },
    { path: 'advisor.idle[]', by: 'mentor', pri: 4, when: 'the player has been idle a while' },
  ],
  // outcome headline / why and ending title / reason live in closures; the
  // extractor reads their string literals from sim/scenarios.js.
  outcome: { headline: { by: N, pri: 1 }, why: { by: N, pri: 2 }, endingTitle: { by: N, pri: 2 }, endingReason: { by: N, pri: 2 } },
};

/** Platform lines (content-agnostic). */
export const PLATFORM_LINES = {
  tenSeconds: { text: 'Sepuluh detik.', by: A, pri: 0 },
};

// ── path walking ───────────────────────────────────────────────────────────

/** Every string at `path` in `obj`, with the array element it sits in. */
export function* walk(obj, path, ctx = {}) {
  const parts = path.split('.');
  function* go(node, i, item) {
    if (node == null) return;
    if (i === parts.length) {
      if (typeof node === 'string') yield { text: node, item };
      return;
    }
    let p = parts[i];
    const each = p.endsWith('[]');
    if (each) p = p.slice(0, -2);
    if (p === '*') {
      if (typeof node !== 'object') return;
      for (const v of Object.values(node)) yield* go(v, i + 1, item);
      return;
    }
    const next = p === '' ? node : node[p];
    if (each) {
      if (!Array.isArray(next)) return;
      for (const el of next) yield* go(el, i + 1, item ?? el);
    } else {
      yield* go(next, i + 1, item);
    }
  }
  yield* go(obj, 0, ctx.item);
}

/** The voiced lines of one module pack: [{ text, by, pri, who, when, path }]. */
export function linesOfPack(moduleId, pack) {
  const plan = MODULE_VOICE[moduleId] ?? {};
  const out = [];
  if (plan.title !== false && typeof pack.title === 'string') out.push({ text: pack.title, by: N, pri: 2, when: 'module opens', path: 'title' });
  for (const r of plan.lines ?? []) {
    for (const hit of walk(pack, r.path)) {
      const who = r.who ? r.who({ pack, item: hit.item }) : null;
      out.push({ text: hit.text, by: r.by, pri: r.pri, who, when: r.when, path: r.path });
    }
  }
  return out;
}

/** The voiced static lines of one arena scenario (not the closures). */
export function linesOfScenario(scenario) {
  const out = [];
  for (const r of ARENA_VOICE.lines) {
    for (const hit of walk(scenario, r.path)) {
      const who = r.by === 'mentor' ? scenario.advisor ?? null : null;
      out.push({ text: hit.text, by: r.by, pri: r.pri, who, when: r.when, path: r.path });
    }
  }
  return out;
}
