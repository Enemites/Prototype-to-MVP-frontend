// PLATFORM · module registry.
//
// Every interaction module lives in its own folder under modules/ and
// describes itself in a manifest.js:
//   { id, order, kind: 'live' | 'input' | 'output' | 'overlay',
//     status: 'defined' | 'experimental', types: [Confluence module_type…],
//     label (Confluence name), name (design name), summary,
//     confluence: { title, url }, doc, platform: [..], content: [..],
//     packs: [content packs — pure data], load: () => import(component),
//     dock?: true  // the component can also sit in the arena's decision dock }
// The registry finds manifests by itself, so adding a module never touches
// a shared file. The Lab, the content resolver and the arena read from here.

const found = import.meta.glob('./*/manifest.js', { eager: true });

export const MODULES = Object.values(found)
  .map((m) => m.default)
  .filter(Boolean)
  .map((m) => ({ ...m, packs: (m.packs ?? []).map((p) => ({ ...p, module: p.module ?? m.id })) }))
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.label.localeCompare(b.label));

export const moduleById = (id) => MODULES.find((m) => m.id === id) ?? null;
export const moduleForType = (type) => MODULES.find((m) => m.types?.includes(type)) ?? null;
export const ALL_PACKS = MODULES.flatMap((m) => m.packs);

export const KIND_LABEL = {
  live: 'Live (dunia berjalan)',
  input: 'Input',
  output: 'Output',
  overlay: 'Overlay & peristiwa',
};
