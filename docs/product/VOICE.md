---
created: 2026-11-13
last_updated: 2026-11-13
version: 1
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
| Speak in the pauses | Scene open, crisis inject, right after a commit, when a consequence lands, the debrief. Framing lines fade the moment the player touches the screen. |
| One voice at a time | Priority queue: 0 crisis · 1 response to the player · 2 framing · 3 on demand (tap to listen) · 4 ambient. Urgent lines cut in; stale lines are dropped, never played late; at most 2 waiting. |
| Silence beats repetition | The same line is not repeated within 20 s; ambient lines only play into silence; the mentor speaks sometimes, not always. |
| The world talks back | Consequences of *your* choices are voiced: a card thrown, a token placed, a breaker flipped, an advisor reacting. |
| Diegetic channels | Field reports go through a radio filter (band-pass, soft clip, squelch), announcements through a PA, system notes through a device filter, hints as a whisper. Applied live in Web Audio; zero extra bytes. |
| Faces that talk | Cartoon advisors move their mouth from the clip's envelope (closed · half · open, held two frames, off under reduced motion). |
| The player holds the tempo | Subtitle at the bottom with a skip button; HUD control: tap cycles **Semua → Penting → Mati**; long-press opens speed (1× / 1,2×) and the last five lines to replay. Save-Data starts at *Penting*. |
| Never before a gesture | Audio unlocks on the first tap; the tab going to the background stops speech. |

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
module code ── voice.say(text, { by, who, pri }) ─┘   voice/VoiceLayer.jsx subtitle + control
```

- **Key = hash of the exact text** (`voice/key.js`). Editing a line makes it silent until it is re-baked, so audio and
  caption never drift apart.
- **Runtime text** (the live world model, numbers in templates) has no clip. Crisis and response lines (P0/P1)
  fall back to the device's Indonesian voice when one exists; the rest stays text.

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
| Fast Implication, Prompt Suggestion | the predicted effect / the suggestion | whisper |

Never voiced: option cards, prompts, long arguments, evidence, numbers-only labels, the chatter feed, stamps.

## 4. Voices and model

See `scripts/voice/README.md` for the TTS model, the voice palette, credits and how to re-bake. Swap any reference
voice for a consented voice-actor recording and re-bake; no code changes.

## 5. Adding voice to a new module

1. Add an entry to `MODULE_VOICE` in `voice/plan.js` (paths, `by`, `pri`, `when`).
2. Call `voice.say(exactPackString, { by, who, pri })` at that trigger (chain sequences with `onEnd`).
3. Run `node --import ./scripts/voice/register.mjs scripts/voice/extract.mjs`, then the bake (`scripts/voice/README.md`).
