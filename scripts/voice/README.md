# Voice track (Kokoro, local → `public/voice/`)

The voice-over is a short, written script per realm: what is said at each moment of the flow, and who says it
(`docs/product/VOICE.md`). It is generated once, locally, with the open Kokoro-82M model and shipped as small MP3 clips; nothing here ships to
the browser except `public/voice/*.mp3` and `public/voice/manifest.json`.

```
scripts/voice/
  track.json      the script: voices (Kokoro voice names) + lines [{id, on|match, say, say_id, voice, by, who?, tone?}]
  kokoro.py       track → raw takes (<line id>.wav), Kokoro-82M on this machine
  extract.mjs     every anchor the platform fires → anchors.json   (node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs)
  anchors.json    generated; build.mjs --check reads it
  build.mjs       raw takes → public/voice/<id>.mp3 + manifest.json (trim, −16 LUFS, mono 64 kb/s, envelope, sentence ends)
  register.mjs / hooks.mjs   lets Node import the app's extensionless modules
```

## 1. Write or change a line

- `on`: the anchor texts, exactly as the platform fires them (the on-screen text at that moment). `match`: a regex for
  runtime text with numbers (`^Kirimin memegang \d+% pasar\.$`).
- `say`: what is heard, in **English** (the voice model speaks English). Written for the ear: context, not a reading
  of the screen; short sentences (one to three). The engine only ever ends a line early at the end of a sentence, so
  short sentences keep it responsive. Numbers in words (`ninety-day`, `forty percent`). `say_id` keeps the Indonesian
  line for an Indonesian voice later. `"tone": "tense"` says the line a little faster (radio emergencies).
- `voice`: a key of `voices`. `narrator` for everything that is not a person; a person keeps one voice everywhere.
- `by`: the role (`narrator`, `mentor`, `character`, `radio`, …): picks the channel (radio filter, room) and the chip.
  `who`: the person's name for the chip.

```bash
node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs   # after content changes
node scripts/voice/build.mjs --check                                   # every anchor still fired? ids, voices ok?
```

## 2. Generate

Kokoro-82M runs on this machine (CPU is fine: the whole track takes about three minutes). No text is sent anywhere.

```bash
pip install kokoro-onnx soundfile
# once: kokoro-v1.0.onnx and voices-v1.0.bin from
# https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0  →  <models dir>
python3 scripts/voice/kokoro.py --models <models dir> --out <raw dir>                 # every line
python3 scripts/voice/kokoro.py --models <models dir> --out <raw dir> --only grid-e1
```

Each line uses `voices[line.voice].kokoro` (American `a*` voices speak en-US, British `b*` en-GB) at
`voices[...].speed`. Kokoro is English-only; for an Indonesian voice, swap the generator and use `say_id`.

## 3. Build

```bash
node scripts/voice/build.mjs --raw /path/to/raw              # every line with a raw take (.wav or .mp3)
node scripts/voice/build.mjs --raw /path/to/raw --only grid-e1,grid-e2
node scripts/voice/build.mjs                                 # rebuild the manifest from the clips already in public/voice
```

Lines with no clip are left out of the manifest: their moment is silent. Clips no line points at are deleted.

## 4. Check by ear and by machine

Listen to every new clip (or transcribe it back and compare with `say`); regenerate a take that mispronounces a name or
an acronym, or rewrite the line so it reads naturally. Keep the take that sounds most natural, not the first.
