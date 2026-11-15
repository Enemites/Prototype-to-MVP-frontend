---
created: 2026-11-13
last_updated: 2026-11-15
version: 5
---

# Voice: a voice-over and a reader

Text costs most people effort. The arena has two separate voices, each with one job:

| | **Voice-over** (`voice/engine.js`) | **Read-aloud, "Bacakan layar"** (`voice/reader.js`) |
|---|---|---|
| What it is | The flow of a realm, heard: one narrator carries it, people in the world speak in their own voices | The device's text-to-speech reading what a screen needs read |
| When | At the seams of the flow only (see §2) | When a screen appears, if the player switched it on |
| Words | Written for the ear, in context; never a reading of the screen | The screen's own text, in reading order |
| Voices | Kokoro-82M, generated locally, English (§5) | The device's Indonesian voice (Edge/Chrome natural voices, Apple Damayanti, Android) |
| Control | HUD button: **Semua → Penting → Mati** (long-press: speed, replay) | Book button: on / off (off by default), remembered |
| Together | Has the floor, but waits for the reader to finish its sentence | Never starts a sentence while the voice-over has something to say; skips what the voice-over says word for word, so nothing is heard twice (with an English voice-over and an Indonesian screen nothing is word for word, so the reader reads the screen in full) |

Both are part of the **platform**. Content packs stay pure text: no audio, no voice ids, no timing.

## 1. Experience rules

| Rule | What it means here |
|---|---|
| Text is the floor | Everything works on mute. A missing clip, blocked audio or the iOS silent switch is silent, never an error. Nothing waits for a line to end. |
| Speak at the seams, never over a decision | The voice-over speaks when the player is not reading or deciding: a realm opening, the cut between two beats, a consequence landing, a person cutting in, the ending. On the decision screen itself it is silent (except a character asking the question, the mentor after a long idle, and "Sepuluh detik."). |
| Context, not a reading | A line says what the moment means ("The board wants growth. The team wants time to fix the foundation. You can only give one."), not the headline on screen ("Tujuh bulan."). The chip at the top shows its words. |
| One narrator, many people | Everything that is not a person is the same narrator voice. A person (a mentor, the board chair, a field crew on the radio, a reporter) always has a voice of their own, kept for the whole realm. |
| **Never cut mid-sentence** | A voice that stops mid-sentence sounds broken: the pitch is left hanging, a phrase like "ini berdasarkan…" dangles. So a line that has started only ever ends **at the end of a sentence**. Whatever ends it early (its moment is over, a more urgent line, leaving the page) waits for the sentence being said to finish and fades out inside the pause after it, where nothing is heard. In its last sentence it just plays out. Each clip carries the times its sentences end (`b`, measured from the clip's own pauses at build time). The read-aloud follows the same rule (§3). Only the player's own skip (the chip's ✕, closing the mentor's card) and a hidden tab stop a line at once. |
| Taps don't silence | A tap on the world (choosing, pressing "Lanjut", dragging) never fades the voice-over. A tap only stops a framing *chain* from going on to its next line. |
| One voice at a time | Priority queue: 0 crisis · 1 response to the player · 2 framing · 3 on demand · 4 ambient. An urgent line goes next and the line being heard ends with its sentence; a line waiting for a sentence to end is not aged by that wait. Stale lines are dropped, never played late; at most 2 waiting. |
| A line belongs to its moment | When its moment is over (leaving the outcome, answering the crisis, a new page) a line still waiting is dropped and the one being heard ends with its sentence; it never trails on into the next one. |
| Never late, never truncated | Every clip is fetched once, quietly, after the first tap, so a line starts the instant its moment comes. The safety timer that closes a line counts from when its sound really plays (again after any stall), so a slow network never cuts the end of a sentence. |
| Silence beats repetition | The same line is not repeated within 20 s; ambient lines only play into silence; most anchors have no line at all. |
| Diegetic channels | Radio voices go through a radio filter (band-pass, soft clip, squelch), announcements through a PA; applied live in Web Audio, zero extra bytes. Mentors' avatars move their mouth with the clip's envelope. |
| Never before a gesture | Audio unlocks on the first tap. A hidden tab stops both voices; any route change stops both. |

## 2. Where the voice-over speaks

The platform fires an **anchor** at each moment: the text on screen at that moment (`voice/plan.js` lists them per
module; `scripts/voice/anchors.json` is the generated list). The **voice track** (`scripts/voice/track.json`) decides
which anchors speak, the words, and the voice. Today the track covers the two realms; Lab modules fire their anchors but
have no lines, so the Lab is quiet and the read-aloud carries it.

| Moment in a realm | Anchor | Who | Example |
|---|---|---|---|
| Realm opens (dossier) | first brief line | narrator | "Sebelas juta pelanggan, satu ruang kendali. Malam ini, denyut jaringan Jawa Bali ada di tanganmu." |
| Cut between beats | beat headline | narrator | "Matahari turun, beban naik. Cadangan cuma cukup untuk satu gangguan, tidak untuk dua." |
| A person asks the question | beat title | that person | Ketua dewan: "…kenapa kami harus percaya rencana sembilan puluh harimu?" |
| Consequence lands | outcome headline (patterns for runtime numbers) | narrator, or the person who reacts | "Pelanggan tetap tinggal, tapi setiap order kini menggerus runway." · Ketua dewan: "Itu terdengar seperti harapan, bukan rencana." |
| The live world reports | live script lead / event / crisis title | field crew, reporter (radio) | "Pusat, darurat! Genset Rumah Sakit Harapan mati…" |
| Mentor | advisor good / bad / idle | the realm's mentor | Bu Ratna, Pak Hendro |
| Clock | "Sepuluh detik.", time out | narrator | "Waktu habis. Keadaan memilih untukmu." |
| Ending | ending title | narrator | "Uangnya habis lebih dulu. Coba lihat lagi, di titik mana runway mulai bocor." |

Never voiced: option cards, prompts, the dispatch prose, swipe cards, numbers, the chatter feed (the read-aloud
covers what of these a screen needs).

## 3. Read-aloud: what a screen reads

Hosts register the text a screen needs, in reading order, with `useReadAloud(texts, active)`:

| Screen | Read |
|---|---|
| Dossier | realm title, role, brief |
| Beat | question, dispatch, narrative notes |
| Outcome | headline, why |
| Ending | title, reason |
| Lab module (`ModuleStage`) | title, prompt |
| Live module | the coach card (situation + tips), a crisis card (title + body) |
| Swipe | the card on top (who, what), card by card |

Several parts of one screen are read one after another; a part that changes (the next card) replaces its own sentences;
a part that leaves drops what it had left to read. Text the voice-over says word for word (a mentor's line on its card)
is left out. Switching the reader on reads the screen in front.

Never cut mid-sentence, here too: the reader reads sentence by sentence and never starts one while the voice-over
speaks or has a line waiting; when the voice-over needs the floor, the sentence being read finishes first (the
voice-over waits for it), and a screen that leaves lets its sentence finish. Only switching the reader off (or a hidden
tab) stops the device voice at once.

## 4. Engine contract (module code)

| Call | What it does |
|---|---|
| `voice.say(anchor, { by, who, pri, delay, caption, onStart, onEnd })` | Fires a moment; returns an id or `null` (voice off, before the first tap, *Penting* and not P0/P1/P3, said < 20 s ago). The track decides if anything is heard and by whom; `by` / `pri` are the moment's defaults. Never awaited. |
| `onEnd({ heard, reason })` | Exactly once per id: `ended` · `cut` · `skip` · `stale` · `missing` (no line at this anchor) · `dropped` · `stop` · `level`. |
| `voice.cancel(id)` · `voice.cut(id)` | Withdraw a line whose moment is over: dropped if waiting, ends **with its sentence** if heard · the player's own skip: faded at once. |
| `voice.stop()` · `voice.stop({ now: true })` | A new page: waiting lines dropped, the line heard ends with its sentence · a hidden tab: at once. |
| `voice.pending(id)` · `voice.heard(id)` · `voice.busy()` | Still waiting or heard? · being heard now? · anything heard or waiting (the reader waits on it). |
| `voice.holdWhile(fn)` · `voice.poke()` | The reader holds the floor while finishing a sentence · lets go. |
| `voice.has(anchor)` · `voice.duration(anchor)` · `voice.prime(anchors)` | A line here? · its length in s · warm crisis clips. |
| `useVoiceChain(lines, on)` · `useVoiceRun()` · `useSayOnShow(text, opts)` | Anchors one after another (dossier, outcome, ending) · a run where the world answers · fire when shown. |
| `useReadAloud(texts, active)` · `reader.toggle()` | Register what a screen needs read · the reader on/off. |

`caption`: `true` shows the speaker chip; a track line whose words are not the anchor's shows them in the chip
(`'full'`); `false` shows nothing. The chip moves below anything marked `data-vx-avoid` (the fuse timer).

## 5. Voices and model

**Voice-over:** Kokoro-82M (open weights, Apache-2.0), run locally by `scripts/voice/kokoro.py`: no script text
leaves the machine and nothing is billed per character. Kokoro speaks English, so the voice-over is **English** while
the screen stays Indonesian: it adds context in a second language and never repeats the screen (each track line keeps
its Indonesian wording as `say_id`, ready for an Indonesian voice model). Clips ship as small MP3s
(`public/voice/<line id>.mp3`, mono 44.1 kHz 64 kb/s, levelled to −16 LUFS, silence trimmed) plus `manifest.json`,
which carries each clip's length, mouth envelope and sentence ends (`b`). Lines are written in short sentences, so a
sentence end is never far. Numbers are written out in words.

| Track voice | Kokoro voice | Speaks for |
|---|---|---|
| `narrator` | `af_heart` (warm, clear; Kokoro's best-rated voice) | the one voice-over |
| `ratna` | `af_bella` | Bu Ratna, mentor, Runway |
| `hendro` | `am_fenrir` (a little slower) | Pak Hendro, mentor, Grid Senja |
| `chair` | `am_michael` | Ketua dewan, Runway |
| `reporter` | `am_puck` (radio) | Tim lapangan Kirimin, Runway |
| `crew` | `af_kore` (radio) | Regu lapangan, Grid Senja |
| `sekar` | `bf_emma` | Bu Sekar, mediator, Pelabuhan Mogok |
| `journalist` | `af_sarah` | Wartawan at the press conference, Pelabuhan Mogok |
| `johan` | `bm_george` (a little slower) | Pak Johan, eks-auditor, Kas Bocor |
| `commissioner` | `bm_fable` | Ketua komisaris, Kas Bocor |

**Check.** Every take is transcribed back locally (Whisper `base.en`) and compared with `say`: the whole track reads
back at about 1.5% word difference, almost all of it numbers written as digits.

**Read-aloud:** the browser's `speechSynthesis`, Indonesian voice picked in this order: natural/online voices (Edge),
Google (Chrome), Damayanti / Gadis / Ardi, then any `id-ID` voice. No voice on the device: the button is disabled with
a reason.

## 6. Adding a line

1. Make sure the moment fires an anchor (`voice/plan.js`, and `voice.say(screenText, …)` at that moment in the code).
2. Add a line to `scripts/voice/track.json`: `id`, `on` (anchor texts) or `match` (regex for runtime text), `say`,
   `voice`, `by`, and `who` for a person. Check it: `node scripts/voice/build.mjs --check`.
3. Generate the take (`python3 scripts/voice/kokoro.py --models <dir> --out <raw> --only <id>`, see
   `scripts/voice/README.md`), then `node scripts/voice/build.mjs --raw <raw> --only <id>`.
   An anchor whose text is edited in the content goes silent until the track follows (`--check` names it).
