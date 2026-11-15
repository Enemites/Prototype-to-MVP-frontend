// Voice track → public/voice: one small MP3 per track line + manifest.json.
//
//   node scripts/voice/build.mjs --raw <dir>      (dir holds <line id>.wav or .mp3 as generated)
//   node scripts/voice/build.mjs --raw <dir> --only runway-b1,grid-e1
//   node scripts/voice/build.mjs --check          (track vs anchors, no audio)
//
// For every line of track.json with a raw take in <dir> (or, without one, the
// clip already in public/voice): trims the silence at both ends, levels it to
// -16 LUFS, writes mono 44.1 kHz 64 kb/s, and measures its length and a 15 fps
// loudness envelope (lip-flap), plus where its sentences end (`b`: the engine
// ends a line early only there, never mid-sentence). The manifest maps each anchor's key to the
// clip; `match` lines become patterns. Lines without audio are left out (silent).
// Needs ffmpeg + ffprobe on PATH.

import { readFileSync, writeFileSync, existsSync, readdirSync, unlinkSync, copyFileSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const pub = join(root, 'public', 'voice');
const { voiceKey, canon } = await import(pathToFileURL(join(root, 'src', 'experience', 'voice', 'key.js')).href);

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : null;
};
const rawDir = arg('--raw');
const only = arg('--only')?.split(',') ?? null;
const checkOnly = process.argv.includes('--check');

const track = JSON.parse(readFileSync(join(here, 'track.json'), 'utf8'));
const anchorsFile = join(here, 'anchors.json');
const anchors = existsSync(anchorsFile) ? new Set(JSON.parse(readFileSync(anchorsFile, 'utf8')).map((a) => a.key)) : null;

/** The words a line is heard as: audio tags out, spaces tidied. */
const spoken = (say) => canon(say.replace(/\[[^\]]*\]\s*/g, ''));

// ── check ─────────────────────────────────────────────────────────────────
const problems = [];
const ids = new Set();
for (const l of track.lines) {
  if (ids.has(l.id)) problems.push(`duplicate id ${l.id}`);
  ids.add(l.id);
  if (!track.voices[l.voice]) problems.push(`${l.id}: unknown voice ${l.voice}`);
  if (!l.on?.length && !l.match) problems.push(`${l.id}: no anchor (on / match)`);
  for (const a of l.on ?? []) if (anchors && !anchors.has(voiceKey(a))) problems.push(`${l.id}: anchor not fired by the platform (edited content?): ${a}`);
  if (l.match)
    try {
      new RegExp(l.match);
    } catch {
      problems.push(`${l.id}: bad pattern ${l.match}`);
    }
}
const chars = track.lines.reduce((n, l) => n + l.say.length, 0);
console.log(`${track.lines.length} lines · ${chars} characters to generate`);
if (problems.length) console.log(`${problems.length} problems:\n  ${problems.join('\n  ')}`);
if (checkOnly) process.exit(problems.length ? 1 : 0);

// ── audio ─────────────────────────────────────────────────────────────────
const tmp = mkdtempSync(join(tmpdir(), 'voice-'));
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });

function process1(src, out) {
  // trim leading / trailing silence, level, encode. The edges are found first
  // (silencedetect) and cut with atrim: silenceremove followed by loudnorm can
  // stall ffmpeg 6.1 mid-file. Keep 0.05 s of air before the voice, 0.12 s after.
  const err = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', src, '-af', 'silencedetect=n=-50dB:d=0.05', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' }).stderr;
  const total = Number(/Duration: (\d+):(\d+):([\d.]+)/.exec(err)?.slice(1).reduce((t, x, i) => t + Number(x) * [3600, 60, 1][i], 0)) || 0;
  const starts = [...err.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...err.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  let from = 0;
  let to = total;
  if (starts.length && starts[0] <= 0.01 && ends.length) from = Math.max(0, ends[0] - 0.05);
  const lastStart = starts[starts.length - 1];
  if (lastStart != null && starts.length > ends.length) to = Math.min(total, lastStart + 0.12); // silence runs to the end
  const trim = to > from ? `atrim=start=${from.toFixed(3)}:end=${to.toFixed(3)},asetpts=PTS-STARTPTS,` : '';
  ff(['-i', src, '-af', `${trim}loudnorm=I=-16:TP=-1.5:LRA=11,aresample=44100`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', out]);
}

/** Sentence ends inside a line's words (not the last): a [.!?…] followed by a capital. */
const sentenceEnds = (words) => (words.match(/[.!?…]["”]?(?=\s+["“]?[A-ZÀ-Ý])/g) ?? []).length;

/**
 * Where the sentences of a clip end, in seconds: the `k` longest pauses inside
 * it (a sentence's pause is longer than a comma's or a breath), each marked a
 * little after the voice has died away, so a fade there falls in silence.
 */
function sentenceMarks(pcm, n, k) {
  if (!k) return [];
  const hop = 160; // 10 ms
  const db = [];
  for (let i = 0; i + hop <= n; i += hop) {
    let a = 0;
    for (let j = i; j < i + hop; j++) {
      const v = pcm.readInt16LE(j * 2) / 32768;
      a += v * v;
    }
    db.push(10 * Math.log10(a / hop + 1e-12));
  }
  const loud = [...db].sort((a, b) => a - b)[Math.floor(db.length * 0.9)];
  const quiet = db.map((x) => x < loud - 30);
  const runs = [];
  let s0 = -1;
  for (let i = 0; i <= quiet.length; i++) {
    if (i < quiet.length && quiet[i]) {
      if (s0 < 0) s0 = i;
    } else if (s0 >= 0) {
      const prev = runs.at(-1);
      if (prev && s0 - prev[1] <= 4) prev[1] = i; // a 40 ms blip does not split a pause
      else runs.push([s0, i]);
      s0 = -1;
    }
  }
  const inner = runs.filter(([a, b]) => a > 15 && b < quiet.length - 15 && b - a >= 20); // ≥ 0.2 s, not the edges
  return inner
    .sort((x, y) => y[1] - y[0] - (x[1] - x[0]))
    .slice(0, k)
    .map(([a, b]) => Math.min(a + 6, b - 8) / 100)
    .sort((x, y) => x - y)
    .map((t) => Math.round(t * 100) / 100);
}

function measure(file, words) {
  const pcm = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], { maxBuffer: 1 << 28 });
  const n = pcm.length >> 1;
  const d = Math.round((n / 16000) * 100) / 100;
  const b = sentenceMarks(pcm, n, sentenceEnds(words));
  const hop = Math.round(16000 / 15);
  const rms = [];
  for (let i = 0; i < n; i += hop) {
    let acc = 0;
    const end = Math.min(n, i + hop);
    for (let j = i; j < end; j++) {
      const v = pcm.readInt16LE(j * 2) / 32768;
      acc += v * v;
    }
    rms.push(Math.sqrt(acc / Math.max(1, end - i)));
  }
  const sorted = [...rms].sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.95)] || 1e-6;
  const e = rms.map((r) => Math.max(0, Math.min(9, Math.round((9 * r) / ref)))).join('');
  return { d, e, b };
}

const clips = {};
const patterns = [];
let made = 0;
for (const l of track.lines) {
  const out = join(pub, `${l.id}.mp3`);
  // a raw take may be an MP3 (a hosted TTS) or a WAV (a local model such as Kokoro)
  const raw = rawDir ? ['wav', 'mp3'].map((x) => join(rawDir, `${l.id}.${x}`)).find((f) => existsSync(f)) ?? null : null;
  const want = !only || only.includes(l.id);
  if (want && raw && existsSync(raw)) {
    const staged = join(tmp, `${l.id}.mp3`);
    process1(raw, staged);
    copyFileSync(staged, out);
    made++;
  }
  if (!existsSync(out)) continue; // not generated yet: the moment stays silent
  const words = spoken(l.say);
  const { d, e, b } = measure(out, words);
  // g: the line's group (its realm, or "platform"), so the player fetches only the realm it is in
  const entry = { f: l.id, g: l.id.split('-')[0], d, e, by: l.by, v: l.voice };
  if (b.length) entry.b = b;
  if (l.who) entry.who = l.who;
  for (const a of l.on ?? []) {
    const k = voiceKey(a);
    clips[k] = canon(a) === words ? entry : { ...entry, t: words };
  }
  if (l.match) patterns.push({ re: l.match, ...entry, t: words });
}

// clips no line points at any more (and the old per-key clips) go
const keep = new Set(track.lines.map((l) => `${l.id}.mp3`));
let pruned = 0;
for (const f of readdirSync(pub)) {
  if (f.endsWith('.mp3') && !keep.has(f)) {
    unlinkSync(join(pub, f));
    pruned++;
  }
}

const voices = Object.fromEntries(Object.entries(track.voices).map(([k, v]) => [k, { name: v.name, use: v.use }]));
const manifest = { v: 2, model: track.model, voices, clips, patterns };
writeFileSync(join(pub, 'manifest.json'), JSON.stringify(manifest) + '\n');
const have = new Set(Object.values(clips).map((c) => c.f).concat(patterns.map((p) => p.f)));
console.log(`processed ${made} · ${have.size}/${track.lines.length} lines have audio · ${Object.keys(clips).length} anchors + ${patterns.length} patterns · pruned ${pruned} old clips`);
