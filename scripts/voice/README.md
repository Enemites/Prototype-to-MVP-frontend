# Voice bake (offline TTS → `public/voice/`)

Static lines from the content packs are pre-rendered into small MP3 clips that the browser
plays (`src/experience/voice/`). Nothing here ships to the browser except `public/voice/*.mp3`
and `public/voice/manifest.json`.

```
scripts/voice/
  extract.mjs        packs → lines.json            (node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs)
  lines.json         [{key, text, voice, by, pri, module, pack, path, who?}]  (input, generated)
  normalize_id.py    display text → speakable Indonesian (pure Python, no deps)
  engine.py          deterministic CPU wrapper around Chatterbox-TTS-Indonesian
  bake.py            lines.json → public/voice/<key>.mp3 + manifest.json
  asr_gate.py        optional Whisper CER gate (runs in a separate venv)
  prep_ref.py        clean a raw recording into a reference clip (ffmpeg + numpy)
  voices.json        voice palette: reference clip + generation settings + credit/licence per voice id
  refs/<voice>.wav   processed reference clips (8–10 s, 24 kHz mono)
  bake-log.jsonl     one JSON row per synthesis attempt (appended)
```

## 1. Setup (once)

Python 3.11–3.13, ffmpeg with libmp3lame on PATH, ~6 GB RAM per bake process, ~3 GB disk.

```bash
python3 -m venv scripts/voice/.cache/venv
scripts/voice/.cache/venv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch==2.6.0 torchaudio==2.6.0
scripts/voice/.cache/venv/bin/pip install chatterbox-tts==0.1.7      # pulls transformers, librosa, s3tokenizer, resemble-perth …
```

Tested with: chatterbox-tts 0.1.7, torch 2.6.0+cpu, transformers 5.2.0, librosa 0.11.0, numpy 2.x.

**Checkpoint** (`--ckpt`, default `scripts/voice/.cache/chatterbox-id`, or env `CHATTERBOX_ID_CKPT`):

```bash
D=scripts/voice/.cache/chatterbox-id; mkdir -p $D
for f in t3_cfg.safetensors s3gen.safetensors ve.safetensors tokenizer.json; do
  curl -L -o $D/$f https://huggingface.co/grandhigh/Chatterbox-TTS-Indonesian/resolve/main/$f; done
# the built-in "narrator" voice = Resemble AI's default conditioning (MIT), not in the fine-tune repo:
curl -L -o $D/conds.pt https://huggingface.co/ResembleAI/chatterbox/resolve/main/conds.pt
```

`s3gen.safetensors` and `ve.safetensors` in the fine-tune repo are byte-identical to
`ResembleAI/chatterbox`; only the T3 text→speech-token model and the tokenizer are fine-tuned.

**Optional ASR gate** (re-rolls lines Whisper can't read back): a second venv with
`faster-whisper==1.2.1`; pass `--asr-python /path/to/that/python` (env `VOICE_ASR_PYTHON`) and
optionally `--asr-model` (local CTranslate2 dir or HF id, default
`mobiuslabsgmbh/faster-whisper-large-v3-turbo`, env `VOICE_ASR_MODEL`).

## 2. Run

```bash
PY=scripts/voice/.cache/venv/bin/python
$PY scripts/voice/bake.py --dry-run --limit 20        # normalise + print, no audio
$PY scripts/voice/bake.py                             # bake everything missing → public/voice/
$PY scripts/voice/bake.py --prune                     # also delete clips whose key left lines.json
$PY scripts/voice/bake.py --only KEY1,KEY2 --force    # re-render specific lines
$PY scripts/voice/bake.py --voice mentor_f --force    # re-render one voice (after changing its ref)
$PY scripts/voice/bake.py --out /tmp/trial --lines my-lines.json --limit 20
```

Flags: `--procs P --threads T` (P worker processes, each loads the model once and pulls from a
shared queue; T torch threads each), `--attempts 3`, `--save-every 10`, `--asr-python …`,
`--asr-threads 1`, `--no-asr`.

* **Incremental / resume-safe.** A key is skipped when `<key>.mp3` exists **and**
  `manifest.clips[key].v == line.voice` (a voice change re-renders; the key hashes the text only).
  A change to `normalize_id.py` re-renders nothing: list the keys whose normalised text changed
  and pass them with `--only … --force`.
  The manifest is rewritten atomically every `--save-every` clips and on exit / Ctrl-C.
* **Order.** Lines are rendered in `lines.json` file order (sorted by `pri`, crisis first);
  re-rolls jump the queue.
* **Deterministic.** Seed = f(key, voice, attempt). Same machine, same `--threads` → same audio.

### Per line

1. `normalize_id.normalize()` – numbers, money, units, clock times, symbols, acronyms (see the
   lexicon at the top of `normalize_id.py`; `python scripts/voice/normalize_id.py --test`).
2. Chatterbox synthesis with the voice's ref + settings and the fixed seed.
3. Trim: leading silence ≤ 40 ms, trailing ≤ 120 ms (5/15 ms fades).
4. Gate: duration vs. ~14 normalised chars/s (fail < 0.45× or > 2.2×), internal silence > 1.2 s,
   no end-of-speech token; optionally Whisper CER > 0.25. Up to 3 attempts, best one kept.
   **Short lines** (≤ 24 normalised characters, e.g. "Sepuluh detik.", "Ruang dewan.") are where
   T3 slips most (lost first consonant, drift into English: measured CER 0.30 at the announcer's
   exag 0.8 / cfg 0.3). They render with calmer settings (exag ≤ 0.5, cfg ≥ 0.5, temp ≤ 0.7:
   CER 0.15) and, with the ASR gate on, up to 6 takes; a take read back perfectly is accepted at
   once, otherwise the best is kept. Bake them with the gate on.
5. ffmpeg two-pass `loudnorm` → −18 LUFS integrated, −1 dBTP.
6. MP3 mono 24 kHz 40 kbps CBR (`libmp3lame`).
7. Envelope: RMS at 15 fps, divided by the clip's 95th-percentile frame RMS, ×9, clamped to one
   digit per frame (`"0"`–`"9"`), joined into a string (drives the mouth flaps).

`manifest.json`:
```json
{"v":1,"voices":{"narrator":{"credit":"…","license":"…"}},"clips":{"<key>":{"d":2.41,"e":"0003799…","v":"narrator"}}}
```

## 3. Voices

| id | role | timbre ref | T3 (accent) prompt | exag / cfg / temp | F0 Hz | UTMOS | WER | licence |
|---|---|---|---|---|---|---|---|---|
| `narrator` | warm neutral storyteller (male) | builtin | t3_native_m.wav | 0.5 / 0.5 / 0.8 | 130 | 4.13 | 0.00 | MIT (timbre) + CC-BY-4.0 (prompt) |
| `announcer` | urgent PA / crisis calls (female) | announcer.wav | t3_native_f.wav | 0.8 / 0.3 / 0.8 | 151 | 4.03 | 0.00 | CC-BY-4.0 (Alba MacKenna) + CC0-1.0 |
| `radio` | male field reporter (band-passed at runtime) | radio.wav | t3_native_m.wav | 0.6 / 0.5 / 0.8 | 125 | 3.74 | 0.08 | CC0-1.0 + CC-BY-4.0 |
| `mentor_f` | calm senior female mentor | mentor_f.wav | (same) | 0.4 / 0.5 / 0.7 | 175 | 3.87 | 0.08 | CC0-1.0 |
| `mentor_m` | calm senior male (deep) | mentor_m.wav | t3_native_m.wav | 0.4 / 0.5 / 0.7 | 100 | 3.86 | 0.08 | CC0-1.0 + CC-BY-4.0 |
| `f1` | adult professional female | f1.wav | t3_native_f.wav | 0.5 / 0.5 / 0.8 | 209 | 3.95 | 0.08 | CC0-1.0 |
| `f2` | younger, brighter female | f2.wav | t3_native_f.wav | 0.6 / 0.5 / 0.8 | 235 | 3.95 | 0.08 | CC0-1.0 |
| `m1` | adult professional male | m1.wav | t3_native_m.wav | 0.5 / 0.5 / 0.8 | 119 | 3.90 | 0.08 | CC0-1.0 + CC-BY-4.0 |
| `m2` | younger male | m2.wav | t3_native_m.wav | 0.6 / 0.5 / 0.8 | 133 | 3.82 | 0.00 | CC0-1.0 + CC-BY-4.0 |
| `whisper` | soft, close (female, low exaggeration) | whisper.wav | t3_native_f.wav | 0.3 / 0.5 / 0.7 | 209 | 3.76 | 0.08 | CC0-1.0 |

F0/UTMOS/WER: casting test lines (2 lines per voice, seed 1234, exag 0.5 / cfg 0.5 / temp 0.8),
scored with faster-whisper large-v3-turbo + UTMOS22. All voices run with `cfm_steps` 5.

**Why two references per voice.** Cloning an English-speaking reference end to end leaks an
English accent into the Indonesian output (Whisper language-ID on the output: P(id) 0.00–0.45,
WER 0.25–0.47: "Barangkat", "pukul Inam", "Mamotong"). Taking the T3 speech-token prompt
(`t3_ref`, 6 s) from a native Indonesian speaker and only the S3Gen timbre prompt (`ref`) from
the donor fixes it (P(id) 0.93–1.00, WER ≤ 0.08). `t3_native_m.wav` = Google FLEURS Indonesian
speaker (train row 467), `t3_native_f.wav` = voice donation "Lara" (reads as native Indonesian).


Swapping in a consented voice actor later: record 8–12 s of clean, continuous, expressive speech
(ideally Indonesian, 24 kHz+, quiet room, no music), then

```bash
python3 scripts/voice/prep_ref.py raw.wav scripts/voice/refs/mentor_f.wav --nr 10   # HPF 70 Hz, light afftdn, silence squeeze, loudnorm, ≤10 s
# edit voices.json: "ref": "refs/mentor_f.wav", "source"/"license"/"credit" for the actor; drop "t3_ref"
$PY scripts/voice/bake.py --voice mentor_f --force
```

`ref` drives timbre (S3Gen prompt); the optional `t3_ref` drives the T3 speech-token prompt
(prosody/accent). The palette uses a native-Indonesian `t3_ref` where the timbre donor is not an
Indonesian speaker. A voice actor recording in Indonesian needs only `ref`.

## 4. Credits and licences

* **Model:** [Chatterbox](https://github.com/resemble-ai/chatterbox) by Resemble AI, MIT
  (`s3gen`, `ve`, tokenizer code, default voice `conds.pt`) and the Indonesian T3 fine-tune
  [`grandhigh/Chatterbox-TTS-Indonesian`](https://huggingface.co/grandhigh/Chatterbox-TTS-Indonesian),
  Apache-2.0 (training data includes Google FLEURS, CC-BY-4.0).
* **Resemble AI default voice** (`narrator` timbre): `conds.pt` from `ResembleAI/chatterbox`, MIT.
* **Kyutai Unmute Voice Donation Project** ([kyutai/tts-voices](https://huggingface.co/kyutai/tts-voices),
  `voice-donations/*_enhanced.wav`, CC0-1.0; Volhejn, 2025, unmute.sh/voice-donation): voices
  "Lara" (`mentor_f`, female accent prompt), "4b70" (`f1`), "Hannah" (`f2`), "3973" (`whisper`),
  "Jeffrey" (`radio`), "The other brother" (`mentor_m`), "MrHat" (`m1`), "Hugo the frenchie" (`m2`).
  These voices were donated for TTS use.
* **Alba MacKenna**, "Announcer" character (`announcer` timbre), kyutai/tts-voices `alba-mackenna/`,
  CC-BY-4.0: credit "Voice: Alba MacKenna".
* **Google FLEURS** Indonesian (`google/fleurs` id_id via the `cobrayyxx/FLEURS_ID-EN` mirror),
  CC-BY-4.0: male accent prompt (`t3_native_m.wav`) for narrator, radio, mentor_m, m1, m2.
* Not used: Kyutai `expresso/` and `ears/` (non-commercial).

`public/voice/manifest.json` carries a per-voice `credit` and `license` string for the in-app
credits screen.

The engine keeps Resemble AI's Perth implicit watermark on every clip (inaudible), as shipped
by Chatterbox.

## 5. Throughput

Measured on the 4 vCPU / 15 GB / no-GPU build box (Xeon with AVX-512/AMX), one process:

| config (cfg 0.5 unless noted) | T3 RTF | S3Gen RTF | total RTF |
|---|---|---|---|
| upstream `generate()`, 10 CFM steps, 4 threads | – | – | 4.27 |
| `engine.py` lean fp32 T3 + bf16 S3Gen estimator, 6 steps, 4 thr | 1.87 | 0.75 | **2.63** |
| same, 4 CFM steps (fp32 S3Gen) | – | – | quality = 10 steps (UTMOS 4.25 vs 4.21) |
| cfg_weight 0 (T3 batch 1) | 2.0 | – | rejected: WER 0.33–0.38 vs 0.04 ("Barangkapukul inam") |
| T3 bf16 weights / int8 dynamic | 1.84 / 1.17 | – | rejected: phrase repetition / hallucination |
| 2 procs × 2 threads (T3 decode step) | – | – | ~75 ms/step aggregate vs 59 ms at 1×4 → use 1×4 |

T3 decoding is memory-bandwidth bound (~2 GB of fp32 weights read per speech token, ~13 tokens/s
with the CFG batch of 2), so more processes don't help; `--procs 1 --threads 4` is the default.
Expect ~6 lines/min (avg line 3.5 s of audio) on an idle box → the 508-line / ~30 min set in
~80 min. Other CPU load on the box (e.g. a headless browser) roughly doubles that (trial: RTF 7.6
with the ASR gate on). The ASR gate costs ~11 s of one core per clip (Whisper always encodes a
30 s window), so for a full bake leave it off and QA afterwards with the harness, then re-render
flagged keys with `--only K1,K2 --force --seed-offset 1`.
Generation settings: `cfm_steps` 5, T3 fp32 with CFG, S3Gen flow estimator bf16 (`--s3-fp32` to
disable), seeds fixed per key/voice/attempt.
