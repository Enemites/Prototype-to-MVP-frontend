// PLATFORM · module registry.
//
// Every interaction module lives in its own folder under modules/ and
// describes itself in a manifest.js:
//   { id, order, kind: 'live' | 'input' | 'output' | 'overlay',
//     status: 'defined' | 'experimental', types: [Confluence module_type…],
//     label (Confluence name, the only name shown on screen), name (design name, for docs), summary,
//     confluence: { title, url }, doc, platform: [..], content: [..],
//     packs: [content packs — pure data], load: () => import(component),
//     loadNext?: () => import(component) // a new version tried out in the Lab only; the arena keeps `load`
//     packsNext?: [content packs]        // when the new version reads another shape
//     dock?: true  // the component can also sit in the arena's decision dock }
// The registry finds manifests by itself, so adding a module never touches
// a shared file. The Lab, the content resolver and the arena read from here.

const found = import.meta.glob('./*/manifest.js', { eager: true });

export const MODULES = Object.values(found)
  .map((m) => m.default)
  .filter(Boolean)
  .map((m) => ({ ...m, packs: (m.packs ?? []).map((p) => ({ ...p, module: p.module ?? m.id })), ...(m.packsNext && { packsNext: m.packsNext.map((p) => ({ ...p, module: p.module ?? m.id })) }) }))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.label.localeCompare(b.label));

export const moduleById = (id) => MODULES.find((m) => m.id === id) ?? null;
export const moduleForType = (type) => MODULES.find((m) => m.types?.includes(type)) ?? null;
export const ALL_PACKS = MODULES.flatMap((m) => m.packs);

export const KIND_LABEL = {
  live: 'Dunia yang berjalan',
  input: 'Memutuskan',
  output: 'Membaca akibat',
  overlay: 'Kejadian di tengah jalan',
};

/**
 * The order the Lab offers modules in: ten-second ones first, and never two
 * heavy ones in a row. A module that is not listed comes last.
 */
const PATH = ['swipe', 'consequence-domino', 'selection', 'crisis-interrupt', 'pipe', 'data', 'prompt-suggestion', 'adjustable-bar', 'voting', 'drag-drop', 'pulse-lock', 'auto-assignment', 'spatial', 'fast-implication', 'stake-wager', 'flow', 'bot-council', 'text-input', 'implication', 'constraint-switchboard', 'manual-assignment', 'alternate-timeline', 'mission-board'];
const step = (m) => (PATH.indexOf(m.id) + 1 || 99);
export const LAB_PATH = [...MODULES].sort((a, b) => step(a) - step(b));
