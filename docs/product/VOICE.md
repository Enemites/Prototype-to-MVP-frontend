---
created: 2026-11-13
last_updated: 2026-11-14
version: 3
---

# Voice layer: the world speaks

Text costs most people effort. Visuals and cartoon humans already make the arena lighter; voice is the next layer.
Short, important lines are **heard as well as read**: the narrator frames a scene, the field radio reports, the
announcer cuts in on a crisis, advisors answer when you tap them, and the mentor reacts to your call.

The layer is part of the **platform**. Content packs stay pure text: no audio, no voice ids, no timing.

## 1. Experience rules (why it feels light, not chatty)

Based on the multimedia-learning and game voice-over research (scratch notes: `research-ux.md`):

| Rule | What it means here |
|---|---|
| Text is the floor | Everything works on mute. A missing clip, blocked audio or the iOS silent switch is silent, never an error. Nothing waits for a line to end. |
| Short lines only | Titles, crisis calls, consequences, reactions: about 1–8 s. Long prose (briefs, prompts, arguments, option cards) stays text. Hard cap 170 characters. |
| Speak in the pauses | Scene open, crisis inject, right after a commit, when a consequence lands, the debrief. A touch on the world fades the framing line being heard (narrator, coach, mentor, whisper at P2+) and withdraws framing lines still waiting; crisis calls, responses and lines the player asked for keep playing. Touching a voice control (the chip's skip, the HUD button and its menu: `data-vx-control`) is not a touch on the world. |
| One voice at a time | Priority queue: 0 crisis · 1 response to the player · 2 framing · 3 on demand (tap to listen) · 4 ambient. Urgent lines cut in; stale lines are dropped, never played late; at most 2 waiting. |
| Silence beats repetition | The same line is not repeated within 20 s; ambient lines only play into silence; the mentor speaks sometimes, not always. |
| The world talks back | Consequences of *your* choices are voiced: a card thrown, a token placed, a breaker flipped, an advisor reacting. |
| Diegetic channels | Field reports go through a radio filter (band-pass, soft clip, squelch), announcements through a PA, system notes through a device filter, hints as a whisper. Applied live in Web Audio; zero extra bytes. |
| Faces that talk | Cartoon advisors move their mouth from the clip's envelope (closed · half · open, held two frames, off under reduced motion). |
| The player holds the tempo | A small speaker chip at the top names who is talking (badge, name, level bars) with a skip button; it adds the words only when the line is not printed anywhere else on screen (`caption: 'full'`). HUD control: tap cycles **Semua → Penting → Mati**; long-press opens speed (1× / 1,2×) and the last five lines to replay. Save-Data starts at *Penting*. |
| Never before a gesture | Audio unlocks on the first tap. A hidden tab stops speech and accepts no new lines; leaving a page (any route change) stops what the old page was saying. |
| A line belongs to its moment | A line goes when what it describes goes: the mentor's line with its card, the crisis title once the crisis is answered, a whisper when another card is lifted (`voice.cancel(id)`). |

## 2. Architecture

```
content packs (text)                  platform
───────────────────                   ─────────────────────────────────────────────
pack.title, script[].after, …  ──►  voice/plan.js   which fields are voiced, by whom, when
characters: name, persona,     ──►  voice/cast.js   roles → voice + channel + priority;
  presents ('f'|'m', optional)                       characters → a distinct voice per scene
                                     scripts/voice/extract.mjs → scripts/voice/lines.json
                                     scripts/voice/bake.py  (offline, open-source TTS)
                                       → public/voice/<key>.mp3 + manifest.json
                                     voice/engine.js  queue · channels · ducking · mouths
module code ── voice.say(text, { by, who, pri }) ─┘   voice/VoiceLayer.jsx speaker chip + control
```

- **Key = hash of the exact text** (`voice/key.js`). Editing a line makes it silent until it is re-baked, so audio and
  caption never drift apart.
- **Runtime text** (the live world model, numbers in templates) has no clip. Crisis and response lines (P0/P1) up to
  170 characters fall back to the device's Indonesian voice when one exists; the rest stays text.
- **Content-agnostic:** every content pack is baked, including the neutral `*-platform` packs the Lab opens first.

### Engine contract (for module code)

| Call | What it does |
|---|---|
| `voice.say(text, { by, who, pri, delay, caption, onStart, onEnd })` | Asks for a line; returns an id or `null` (voice off, before the first tap, *Penting* level and not P0/P1/P3, said < 20 s ago, ambient while busy). Never awaited. |
| `onEnd({ heard, reason })` | Called **exactly once** for every id: `ended` · `cut` · `skip` · `stale` · `missing` (no clip) · `dropped` · `stop` · `level`. A `null` gets no callback. Chains ask for the next line here; `stop` ends a chain. |
| `voice.cancel(id)` · `voice.pending(id)` | Withdraw one line (dropped silently if still waiting, faded if heard; its onEnd comes with `skip`) · is it still waiting or heard. Prefer this to `skip()` whenever you hold the id. |
| `voice.duration(text)` · `voice.has(text)` · `voice.prime(texts)` | Clip length in s (0 if unbaked, e.g. to hold a card or a clock) · baked? · warm crisis clips. |
| `voice.skip()` · `voice.stop()` | Skip the line heard · stop everything (scene change; the tab hiding does it too). |
| `useSayOnShow(text, opts, when)` · `useMouth(who)` · `useSpeaking(who)` | Say a line when it appears · mouth shape −1/0/1/2 for lip-flap · speaking or not. |
| `useVoiceRun()` (`voice/useVoiceRun.js`) | A run of lines where the world answers (a reaction, then what it set off): `say(lines, { replace, next })`, `stop()`, `whenIdle(fn, cap)`. Framing lines wait for a finger to lift; nothing is said after unmount. The arena's briefing/outcome chains use `useVoiceChain(lines, on)` in `stage/Narrative.jsx`. |

`caption`: `true` (default) shows the speaker chip; `'full'` adds the words, for a line whose text is not on screen at
that moment (a note that only showed while dragging, a field report on a phone without the log); `false` shows nothing.
The chip sits at the top centre and moves below anything a host marks `data-vx-avoid` (the arena's fuse timer).

## 3. What is voiced

Per module, from `src/experience/voice/plan.js`. Every module also speaks its title when it opens; live modules speak the mission instead.

| Module | Voiced | Speaker |
|---|---|---|
| Arena | briefing lines, beat headline, beat title, outcome headline + why, mentor reactions, "Sepuluh detik.", ending | narrator, announcer, mentor |
| Pipe / Spatial | mission, script forecasts and events, crisis title, chosen option result, verdict | narrator, radio, announcer |
| Bot Council | stance (tap to listen), challenge answer, reaction after the decision | each advisor (lip-flap) |
| Voting | a faction's argument when its seat is tapped | each faction |
| Crisis Interrupt | interrupt title (clock waits for it), escalation cues, outcome, deferred effect | announcer, radio |
| Mission Board | the order, played action result, signal landing | announcer, radio |
| Constraint Switchboard | breaker on/off result, conflicts, no option left | system, announcer |
| Consequence Domino | why of the first two dominoes, impact title | narrator |
| Alternate Timeline | divergence, lesson markers, segments when pace allows | narrator, coach |
| Swipe, Drag & Drop, Pulse Lock, Flow, Implication, Text Input | the consequence of the player's move | narrator, system |
| Fast Implication, Prompt Suggestion | the predicted effect / the suggestion (the player's own prompt stays text) | whisper |

Never voiced: option cards, prompts, long arguments, evidence, numbers-only labels, the chatter feed, stamps.

## 4. Voices and model

**Model:** [Chatterbox](https://github.com/resemble-ai/chatterbox) (Resemble AI, MIT) with the Indonesian fine-tune
[`grandhigh/Chatterbox-TTS-Indonesian`](https://huggingface.co/grandhigh/Chatterbox-TTS-Indonesian) (Apache-2.0),
chosen in a bake-off against other open models on word error rate (Whisper), naturalness (UTMOS) and Indonesian
accent. It runs offline on CPU (`scripts/voice/bake.py`); the browser only downloads small MP3 clips
(mono, 24 kHz, 40 kbps, about 5 KB per second) and a manifest. Text is normalised first (numbers, money, units,
clock times, acronyms: `scripts/voice/normalize_id.py`). Acronyms Indonesians say with Indonesian letters stay that way
(PLN, BBM, IGD, API, KPI, PLL…); English startup and engineering terms use English letter names (CEO, QA, PR, PO, CI,
CSV, ECO, GMV); `→` is read "ke". Very short lines get calmer settings and the best of several takes, checked by
speech recognition.

**Quality check** (`scripts/voice/README.md` §2): every clip is read back by Whisper and scored for naturalness (UTMOS).
The first full bake measured 4.3 % character error and UTMOS 3.78 over 508 clips; lines that read back badly were
re-rendered and a new take replaced the old one only when it scored better.

| Voice | Heard as | Speaks for |
|---|---|---|
| `narrator` | warm male storyteller | titles, briefings, consequences |
| `announcer` | urgent female PA | crisis calls, beat headlines, "Sepuluh detik." |
| `radio` | male field reporter, band-passed live | world events and answers in live modules |
| `mentor_f` · `mentor_m` | calm senior woman · man | arena mentors, senior advisors (Bu …, Pak …) |
| `f1` · `f2` · `m1` · `m2` | adult and younger women and men | characters: one distinct voice per person in a scene |
| `whisper` | soft, close female | hints, predicted effects |

The `system` role (switchboard, device notes) uses `f1` through the device filter; `coach` uses `mentor_f`.
Casting per character is automatic (`voice/cast.js`): seniors with an honorific get a mentor voice, the others a
distinct adult voice in the order they appear, with `presents: 'f' | 'm'` on a content character when the name alone
does not tell.

**Credits and consent.** The timbres come from voices donated for speech synthesis (Kyutai Unmute voice donations,
CC0), Alba MacKenna (CC-BY-4.0) and Resemble AI's default voice (MIT). The Indonesian accent prompt for the male
voices is a Google FLEURS speaker (CC-BY-4.0); that speaker agreed to a dataset recording, not explicitly to voice
cloning, so **before a public launch, replace the references with consented Indonesian voice actors** (8–12 s each,
`scripts/voice/README.md` §3) and re-bake. No code changes. Every clip keeps Chatterbox's inaudible watermark.
Per-voice credit and licence strings ship in `public/voice/manifest.json`.

See `scripts/voice/README.md` for setup, the full palette with settings and scores, throughput, and how to re-bake.

## 5. Adding voice to a new module

1. Add an entry to `MODULE_VOICE` in `voice/plan.js` (paths, `by`, `pri`, `when`).
2. Call `voice.say(exactPackString, { by, who, pri })` at that trigger, from an event handler or an effect keyed on
   the event (never in render). Pass the pack string itself: the clip is found by the hash of the exact text. Chain a
   sequence with `useVoiceRun` (or `onEnd`), never by queueing it at once.
3. Run `node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs`, then the bake
   (`scripts/voice/bake.py`, incremental: only new or changed lines are rendered). Lines without a clip stay text.
