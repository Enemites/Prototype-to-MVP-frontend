# Voice track (ElevenLabs → `public/voice/`)

The voice-over is a short, written script per realm: what is said at each moment of the flow, and who says it
(`docs/product/VOICE.md`). It is generated once with ElevenLabs and shipped as small MP3 clips; nothing here ships to
the browser except `public/voice/*.mp3` and `public/voice/manifest.json`.

```
scripts/voice/
  track.json      the script: voices (ElevenLabs voice ids) + lines [{id, on|match, say, voice, by, who?}]
  extract.mjs     every anchor the platform fires → anchors.json   (node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs)
  anchors.json    generated; build.mjs --check reads it
  build.mjs       raw takes → public/voice/<id>.mp3 + manifest.json (trim, −16 LUFS, mono 64 kb/s, envelope, sentence ends)
  register.mjs / hooks.mjs   lets Node import the app's extensionless modules
```

## 1. Write or change a line

- `on`: the anchor texts, exactly as the platform fires them (the on-screen text at that moment). `match`: a regex for
  runtime text with numbers (`^Kirimin memegang \d+% pasar\.$`).
- `say`: written for the ear. Context, not a reading of the screen; short sentences (one to three). The engine only
  ever ends a line early at the end of a sentence, so short sentences keep it responsive. Numbers in words
  (`sembilan puluh`, `empat puluh persen`). Audio tags such as `[tense]` are allowed sparingly (`eleven_v4`); they are
  stripped from the caption.
- `voice`: a key of `voices`. `narrator` for everything that is not a person; a person keeps one voice everywhere.
- `by`: the role (`narrator`, `mentor`, `character`, `radio`, …): picks the channel (radio filter, room) and the chip.
  `who`: the person's name for the chip.

```bash
node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs   # after content changes
node scripts/voice/build.mjs --check                                   # every anchor still fired? ids, voices ok?
```

## 2. Generate

Each line is one ElevenLabs text-to-speech take: model `eleven_v4`, the line's voice id from `track.json`, text = `say`.
Save it as `<raw dir>/<line id>.mp3`. Any route works:

- the ElevenLabs connector in Claude (`creative_generate_speech`, one take per line, then download the generation's
  audio URL), or
- the API: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}` with `{"text": say, "model_id": "eleven_v4"}`
  and an `xi-api-key` header.

Cost: about one credit per character of `say` (the whole track is ~5 000). On the free plan (10 000 credits a month,
non-commercial, "ElevenLabs" credit required) generations can be queued as busy; try again later.

## 3. Build

```bash
node scripts/voice/build.mjs --raw /path/to/raw              # every line with a raw take
node scripts/voice/build.mjs --raw /path/to/raw --only grid-e1,grid-e2
node scripts/voice/build.mjs                                 # rebuild the manifest from the clips already in public/voice
```

Lines with no clip are left out of the manifest: their moment is silent. Clips no line points at are deleted.

## 4. Check by ear and by machine

Listen to every new clip (or transcribe it back and compare with `say`); regenerate a take that mispronounces a name or
an acronym, or rewrite the line so it reads naturally. Keep the take that sounds most natural, not the first.
