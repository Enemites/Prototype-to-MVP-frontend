# Voice track (Supertonic 3, local → `public/voice/`)

The voice-over is a short, written script per realm: what is said at each moment of the flow, and who says it
(`docs/product/VOICE.md`). It is generated once, locally, with the Supertonic 3 model and shipped as small MP3 clips; nothing here ships to
the browser except `public/voice/*.mp3` and `public/voice/manifest.json`.

```
scripts/voice/
  track.json      the script: voices (Supertonic speaker ids) + lines [{id, on|match, say, voice, by, who?, tone?}]
  supertonic.py   track → raw takes (<line id>.wav), Supertonic 3 on this machine
  track.en.json   the earlier English track; kokoro.py speaks it
  extract.mjs     every anchor the platform fires → anchors.json   (node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs)
  anchors.json    generated; build.mjs --check reads it
  build.mjs       raw takes → public/voice/<id>.mp3 + manifest.json (trim, −16 LUFS, mono 64 kb/s, envelope, sentence ends)
  register.mjs / hooks.mjs   lets Node import the app's extensionless modules
```

## 1. Write or change a line

- `on`: the anchor texts, exactly as the platform fires them (the on-screen text at that moment). `match`: a regex for
  runtime text with numbers (`^Kirimin memegang \d+% pasar\.$`).
- `say`: what is heard, in Indonesian. A situation is said as it is written on the page; radio lines are written for the
  ear. Short sentences (one to three): the engine only ends a line early at the end of a sentence. Numbers in words
  (`tiga puluh persen`). `"tone": "tense"` says the line a little faster (radio emergencies).
- `voice`: a key of `voices`. `narrator` for everything that is not a person; a person keeps one voice everywhere.
- `by`: the role (`narrator`, `mentor`, `character`, `radio`, …): picks the channel (radio filter, room) and the chip.
  `who`: the person's name for the chip.

```bash
node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs   # after content changes
node scripts/voice/build.mjs --check                                   # every anchor still fired? ids, voices ok?
```

## 2. Generate

Supertonic 3 runs on this machine (CPU is fine: the whole track takes about two minutes). No text is sent anywhere.

```bash
pip install sherpa-onnx soundfile
# once: unpack sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2 from
# https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models  →  <model dir>
python3 scripts/voice/supertonic.py --model <model dir> --out <raw dir>                 # every line
python3 scripts/voice/supertonic.py --model <model dir> --out <raw dir> --only grid-e1
```

Each line uses `voices[line.voice].sid`. The weights have their own licence: read it before a commercial release.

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
