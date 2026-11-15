---
created: 2026-11-15
last_updated: 2026-11-15
version: 2
---

# People on screen

Attention goes to human faces before almost anything else: a face is read faster than a word, and a face that reacts
makes a consequence felt. So the arena shows people often, and they are alive.

The platform draws every person (`src/experience/people/`); content only names them. A name, a role and an honorific
("Bu Ratna · Mentor · eks-COO", "Serikat pekerja · 1.400 anggota", "Rudi · Truk dingin") become the same cartoon
person every time: skin, hair, clothes, a hijab, a helmet, a tie, glasses or a headset, an elder's grey hair. A
collective ("Serikat", "Dewan", "Warga", "Tim…", "Kurir mitra") is drawn as three people.

## Two sizes, two jobs

| Size | Job | Where |
|---|---|---|
| Small profile (`Person`, a bust) | Lowers reading cost: you know "these are people" (Tim produk, Serikat, Dewan) before reading a word | Rails, strips, cards, chips, tokens, the Lab |
| Big scene (`Scene`, whole bodies in a place) | Raises attention and reward: a body with a gesture, in a place that matches the situation | The dossier, every cut between beats, every outcome, the debrief |

They do not have to appear together. The decision screen keeps the small faces (the table needs the room); the big
scene comes at the moments between decisions, which is often (every beat, every decision) without crowding any screen.

### A scene

Content names a place and who is in it, nothing else:

```js
scene: { setting: 'gate', cast: [
  { who: 'union', pose: 'sign', sign: 'UPAH & K3', x: 450, s: 1, flip: true },
  { who: 'you', pose: 'talk', x: 190, s: 1.06 },
] }
```

- `scenario.scene`: the realm's picture (dossier; its place is reused by outcomes and the debrief).
- `beats.<id>.scene`: the beat's picture (the cut that opens the beat; its place is reused by the outcome).
- `who`: `'you'` (the player, in their role), `'mentor'` (the realm's advisor), a stakeholder id (their live mood is
  used), or an inline `{ name, role }`. A collective stands as three people, the front one doing the pose.
- `pose`: `idle`, `crossed`, `point`, `phone`, `cheer`, `worry`, `sign`, `megaphone`, `clipboard`, `shrug`, `desk`,
  `talk`, `wave`, `walk`. `x` 0..640 across the stage, `s` scale (front people larger), `flip` faces left, `march`
  walks to and fro.
- `setting`: `port`, `gate`, `control`, `office` (`finance`), `board`, `press`, `startup`, `warehouse`, `street`
  (`hospital`). The platform draws the place, warm silhouettes with nothing to read.

The platform builds two scenes itself: the outcome shows the stakeholder the decision moved most, big, cheering or
with their hands on their head, you to the side (`reactionScene`); the debrief stands everyone together, posed by how
far their mood moved (`groupScene`). The camera frames the people, so they stay big on a phone.

## What a person does

| Sign of life | When |
|---|---|
| Breathes, blinks, looks around | Always, out of sync with the others (off under reduced motion) |
| Wears their mood | Smile, flat, frown, angry brows, blush, a sweat drop under stress |
| Previews a choice (`ghost`) | While you hold a card or lean a swipe, their face shows how it would land, before you commit |
| Nods or shakes their head | When their mood rises or falls (and on screens that report news to them) |
| Waves | When introduced (the dossier) |
| Talks | Their mouth follows their voice-over line (lip-flap); a head bob while you type |

## Where people appear

| Screen | Who |
|---|---|
| Dossier | The realm's scene (you, in it, with them); then "Orang-orang di situasi ini": every stakeholder and the mentor, waving hello |
| Every beat | The stakeholders (side rail on desktop, a strip under the situation on phones), reacting to the card you hold |
| Swipe | The person behind each card, worried while they wait, smiling or frowning as you lean |
| Team placement | Every team member's face on their token |
| Written answer | The room you answer, nodding as your answer gains numbers, dates and honest trade-offs |
| Cut between beats | The beat's scene, big, under the headline |
| Outcome | The one it landed on hardest, big in the beat's place; then the chips of everyone it touched, nodding or shaking their head |
| Mentor card | The mentor in person, talking with their line |
| Debrief | All of them together, big, posed by how their mood moved; then each face with "lebih percaya / kecewa" |
| Lab modules | Voting factions and you; drivers and team members in assignment boards; people tokens in drag & drop; patients in triage; the sender and the reader of a message; whoever calls in a crisis; the advisors' side portraits |

Things stay things: trucks, bots, crates and routes keep their icons.

## Using it

```jsx
import { Person } from '../people/Person';
<Person who={{ id, name, role }} mood={-1..1} ghost={-1..1 | null} size={48} round wave talking react="nod" />
```

```jsx
import { Scene } from '../people/Scene';           // big: <Scene setting cast height />
import { SceneCard } from '../stage/SceneCard';    // framed, with a spring and an optional caption
import { resolveScene, reactionScene, groupScene } from '../people/cast';
```

`round` clips to a circle for rings and chips; `x` / `y` place it inside an SVG scene. Content may add
`presents: 'f' | 'm'`, `kind: 'person'`, or `look: { skin, coat, hair, hijab }` when the name alone does not tell.
