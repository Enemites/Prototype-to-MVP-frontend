// Lists every anchor the platform can fire, so the voice track can be checked
// against the content (an edited text silences its line until the track
// follows).
//
//   node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs
//
// Reads every module manifest (and its content packs) plus the arena
// scenarios, applies the platform trigger map (src/experience/voice/plan.js)
// and writes scripts/voice/anchors.json:
//   [{ key, text, by, pri, module, pack, path, who? }]
// The track (track.json) decides which anchors speak; build.mjs warns about
// a track line whose anchor is not in this list.

import { readdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const src = join(root, 'src', 'experience');

const { linesOfPack, linesOfScenario, PLATFORM_LINES, MODULE_VOICE } = await import(pathToFileURL(join(src, 'voice', 'plan.js')).href);
const { roleOf } = await import(pathToFileURL(join(src, 'voice', 'cast.js')).href);
const { voiceKey, canon } = await import(pathToFileURL(join(src, 'voice', 'key.js')).href);

const out = new Map();
const warnings = [];

function add(line, meta) {
  const text = canon(line.text);
  if (!text) return;
  if (/\{[a-z]+\}|\$\{/.test(text)) return; // a runtime template: a track line matches it with a pattern
  const key = voiceKey(text);
  const prev = out.get(key);
  if (prev) {
    prev.pri = Math.min(prev.pri, line.pri ?? 2);
    return;
  }
  out.set(key, { key, text, by: line.by, pri: line.pri ?? roleOf(line.by).pri, module: meta.module, pack: meta.pack, path: line.path, who: line.who?.name ?? undefined });
}

// ── modules ────────────────────────────────────────────────────────────────
const modDir = join(src, 'modules');
for (const dir of readdirSync(modDir).sort()) {
  const mf = join(modDir, dir, 'manifest.js');
  if (!existsSync(mf)) continue;
  const m = (await import(pathToFileURL(mf).href)).default;
  if (!m) continue;
  if (!MODULE_VOICE[m.id]) warnings.push(`module ${m.id} has no trigger map entry (title only)`);
  for (const pack of m.packs ?? []) for (const line of linesOfPack(m.id, pack)) add(line, { module: m.id, pack: pack.id });
}

// ── arena scenarios ───────────────────────────────────────────────────────
const scenFile = join(src, 'sim', 'scenarios.js');
const { SCENARIOS } = await import(pathToFileURL(scenFile).href);
for (const s of SCENARIOS) {
  for (const line of linesOfScenario(s)) add(line, { module: 'arena', pack: s.id });
}

// ── platform lines ────────────────────────────────────────────────────────
for (const [id, l] of Object.entries(PLATFORM_LINES)) add({ ...l, path: `platform.${id}` }, { module: 'platform', pack: 'platform' });

// ── write ─────────────────────────────────────────────────────────────────
const lines = [...out.values()].sort((a, b) => a.module.localeCompare(b.module) || a.pack.localeCompare(b.pack) || a.pri - b.pri);
writeFileSync(join(here, 'anchors.json'), JSON.stringify(lines, null, 1) + '\n');
console.log(`${lines.length} anchors`);
if (warnings.length) console.log(`\n${warnings.length} warnings:\n  ` + warnings.join('\n  '));
