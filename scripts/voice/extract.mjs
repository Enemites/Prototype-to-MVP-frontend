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

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const src = join(root, 'src', 'experience');

const { linesOfPack, linesOfScenario, ARENA_VOICE, PLATFORM_LINES, MODULE_VOICE } = await import(pathToFileURL(join(src, 'voice', 'plan.js')).href);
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

// Outcome headline / why and ending title / reason are built inside closures
// (resolve(), ending()). Their string literals are read from the source.
const code = readFileSync(scenFile, 'utf8');

/** The expression after `prop:` at index i, up to the next top-level , or }. */
function exprAt(i) {
  let depth = 0;
  let q = null;
  let j = i;
  for (; j < code.length; j++) {
    const c = code[j];
    if (q) {
      if (c === '\\') j++;
      else if (c === q) q = null;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      if (depth === 0) break;
      depth--;
    } else if (c === ',' && depth === 0) break;
  }
  return code.slice(i, j);
}

/** String literals in an expression (template literals only without ${}). */
function literals(expr) {
  const found = [];
  const re = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
  let mm;
  while ((mm = re.exec(expr))) {
    const s = mm[1] ?? mm[2] ?? mm[3];
    if (mm[3] !== undefined && s.includes('${')) continue;
    found.push(s.replace(/\\(.)/g, '$1'));
  }
  return found;
}

const scenarioOfIndex = (i) => {
  // the scenario whose `const <name> = {` starts before i
  let best = null;
  for (const s of SCENARIOS) {
    const at = code.indexOf(`id: '${s.id}'`);
    if (at >= 0 && at < i && (!best || at > best.at)) best = { at, s };
  }
  return best?.s ?? SCENARIOS[0];
};

for (const [prop, rule] of [
  ['headline', ARENA_VOICE.outcome.headline],
  ['why', ARENA_VOICE.outcome.why],
]) {
  const re = new RegExp(`\\b${prop}\\s*:\\s*`, 'g');
  let mm;
  while ((mm = re.exec(code))) {
    const s = scenarioOfIndex(mm.index);
    for (const text of literals(exprAt(mm.index + mm[0].length))) add({ text, by: rule.by, pri: rule.pri, path: `resolve().${prop}` }, { module: 'arena', pack: s.id });
  }
}
{
  const re = /ending\s*\(v\)\s*\{/g;
  let mm;
  while ((mm = re.exec(code))) {
    const s = scenarioOfIndex(mm.index);
    const body = exprAt(mm.index + mm[0].length);
    for (const [prop, rule] of [
      ['title', ARENA_VOICE.outcome.endingTitle],
      ['reason', ARENA_VOICE.outcome.endingReason],
    ]) {
      const r2 = new RegExp(`\\b${prop}\\s*:\\s*`, 'g');
      let m2;
      while ((m2 = r2.exec(body))) {
        const rest = body.slice(m2.index + m2[0].length);
        const lit = literals(rest.slice(0, rest.search(/,\s*\w+\s*:|\}/) + 1 || undefined))[0];
        if (lit) add({ text: lit, by: rule.by, pri: rule.pri, path: `ending().${prop}` }, { module: 'arena', pack: s.id });
      }
    }
  }
}

// Outcome headlines the platform itself sets (e.g. a timed-out decision).
{
  const sim = readFileSync(join(src, 'sim', 'useSimWorld.js'), 'utf8');
  const re = /\bheadline\s*=\s*'((?:[^'\\]|\\.)*)'/g;
  let mm;
  while ((mm = re.exec(sim))) add({ text: mm[1], by: ARENA_VOICE.outcome.headline.by, pri: ARENA_VOICE.outcome.headline.pri, path: 'useSimWorld.headline' }, { module: 'arena', pack: 'platform' });
}

// ── platform lines ────────────────────────────────────────────────────────
for (const [id, l] of Object.entries(PLATFORM_LINES)) add({ ...l, path: `platform.${id}` }, { module: 'platform', pack: 'platform' });

// ── write ─────────────────────────────────────────────────────────────────
const lines = [...out.values()].sort((a, b) => a.module.localeCompare(b.module) || a.pack.localeCompare(b.pack) || a.pri - b.pri);
writeFileSync(join(here, 'anchors.json'), JSON.stringify(lines, null, 1) + '\n');
console.log(`${lines.length} anchors`);
if (warnings.length) console.log(`\n${warnings.length} warnings:\n  ` + warnings.join('\n  '));
