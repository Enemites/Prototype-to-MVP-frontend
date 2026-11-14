// Lists every line the app will speak, so the bake script can render it.
//
//   node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs
//
// Reads every module manifest (and its content packs) plus the arena
// scenarios, applies the platform voice plan (src/experience/voice/plan.js)
// and casting (cast.js), and writes scripts/voice/lines.json:
//   [{ key, text, voice, by, pri, module, pack, path }]
// sorted so the most important lines (crisis, responses) are baked first.

import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const src = join(root, 'src', 'experience');

const { linesOfPack, linesOfScenario, ARENA_VOICE, PLATFORM_LINES, MODULE_VOICE, MAX_CHARS } = await import(pathToFileURL(join(src, 'voice', 'plan.js')).href);
const { roleOf, castScene, whoKey } = await import(pathToFileURL(join(src, 'voice', 'cast.js')).href);
const { voiceKey, canon } = await import(pathToFileURL(join(src, 'voice', 'key.js')).href);

const out = new Map();
const warnings = [];

function add(line, meta, cast) {
  const text = canon(line.text);
  if (!text) return;
  if (text.length > MAX_CHARS) {
    warnings.push(`too long (${text.length}) ${meta.module}/${meta.pack} ${line.path}: ${text.slice(0, 60)}…`);
    return;
  }
  if (/\{[a-z]+\}|\$\{/.test(text)) return; // a runtime template, not a line
  const key = voiceKey(text);
  let voice = roleOf(line.by).voice;
  if ((line.by === 'character' || line.by === 'mentor') && line.who) voice = cast.get(whoKey(line.who)) ?? voice;
  const prev = out.get(key);
  if (prev) {
    if (prev.voice !== voice && !String(line.path).startsWith('resolve()')) warnings.push(`same text, two voices (${prev.voice} kept, ${voice} dropped): ${text.slice(0, 60)}`);
    prev.pri = Math.min(prev.pri, line.pri ?? 2);
    return;
  }
  out.set(key, { key, text, voice, by: line.by, pri: line.pri ?? roleOf(line.by).pri, module: meta.module, pack: meta.pack, path: line.path, who: line.who?.name ?? undefined });
}

// ── modules ────────────────────────────────────────────────────────────────
const modDir = join(src, 'modules');
for (const dir of readdirSync(modDir).sort()) {
  const mf = join(modDir, dir, 'manifest.js');
  if (!existsSync(mf)) continue;
  const m = (await import(pathToFileURL(mf).href)).default;
  if (!m) continue;
  if (!MODULE_VOICE[m.id]) warnings.push(`module ${m.id} has no voice plan entry (title only)`);
  for (const pack of m.packs ?? []) {
    if (/-platform$/.test(pack.id ?? '')) continue; // the empty platform demo packs
    const plan = MODULE_VOICE[m.id] ?? {};
    const cast = castScene(plan.cast ? plan.cast(pack) : []);
    for (const line of linesOfPack(m.id, pack)) add(line, { module: m.id, pack: pack.id }, cast);
  }
}

// ── arena scenarios ───────────────────────────────────────────────────────
const scenFile = join(src, 'sim', 'scenarios.js');
const { SCENARIOS } = await import(pathToFileURL(scenFile).href);
for (const s of SCENARIOS) {
  const cast = castScene([s.advisor].filter(Boolean));
  for (const line of linesOfScenario(s)) add(line, { module: 'arena', pack: s.id }, cast);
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
    for (const text of literals(exprAt(mm.index + mm[0].length))) add({ text, by: rule.by, pri: rule.pri, path: `resolve().${prop}` }, { module: 'arena', pack: s.id }, new Map());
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
        if (lit) add({ text: lit, by: rule.by, pri: rule.pri, path: `ending().${prop}` }, { module: 'arena', pack: s.id }, new Map());
      }
    }
  }
}

// Outcome headlines the platform itself sets (e.g. a timed-out decision).
{
  const sim = readFileSync(join(src, 'sim', 'useSimWorld.js'), 'utf8');
  const re = /\bheadline\s*=\s*'((?:[^'\\]|\\.)*)'/g;
  let mm;
  while ((mm = re.exec(sim))) add({ text: mm[1], by: ARENA_VOICE.outcome.headline.by, pri: ARENA_VOICE.outcome.headline.pri, path: 'useSimWorld.headline' }, { module: 'arena', pack: 'platform' }, new Map());
}

// ── platform lines ────────────────────────────────────────────────────────
for (const [id, l] of Object.entries(PLATFORM_LINES)) add({ ...l, path: `platform.${id}` }, { module: 'platform', pack: 'platform' }, new Map());

// ── write ─────────────────────────────────────────────────────────────────
const lines = [...out.values()].sort((a, b) => a.pri - b.pri || a.module.localeCompare(b.module) || a.pack.localeCompare(b.pack));
writeFileSync(join(here, 'lines.json'), JSON.stringify(lines, null, 1) + '\n');

const chars = lines.reduce((n, l) => n + l.text.length, 0);
const byVoice = {};
for (const l of lines) byVoice[l.voice] = (byVoice[l.voice] ?? 0) + 1;
console.log(`${lines.length} lines · ${chars} chars · ≈ ${Math.round(chars / 14 / 60)} min of speech`);
console.log('by voice:', byVoice);
if (warnings.length) console.log(`\n${warnings.length} warnings:\n  ` + warnings.join('\n  '));
