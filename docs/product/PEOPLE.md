---
created: 2026-11-15
last_updated: 2026-11-15
version: 1
---

# People on screen

Attention goes to human faces before almost anything else: a face is read faster than a word, and a face that reacts
makes a consequence felt. So the arena shows people often, and they are alive.

The platform draws every person (`src/experience/people/`); content only names them. A name, a role and an honorific
("Bu Ratna · Mentor · eks-COO", "Serikat pekerja · 1.400 anggota", "Rudi · Truk dingin") become the same cartoon
person every time: skin, hair, clothes, a hijab, a helmet, a tie, glasses or a headset, an elder's grey hair. A
collective ("Serikat", "Dewan", "Warga", "Tim…", "Kurir mitra") is drawn as three people.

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
| Dossier | "Orang-orang di situasi ini": every stakeholder and the mentor, waving hello |
| Every beat | The stakeholders (side rail on desktop, a strip under the situation on phones), reacting to the card you hold |
| Swipe | The person behind each card, worried while they wait, smiling or frowning as you lean |
| Team placement | Every team member's face on their token |
| Written answer | The room you answer, nodding as your answer gains numbers, dates and honest trade-offs |
| Outcome | The people it landed on, nodding or shaking their head |
| Mentor card | The mentor in person, talking with their line |
| Debrief | How each of them looks at you now |
| Lab modules | Voting factions and you; drivers and team members in assignment boards; people tokens in drag & drop; patients in triage; the sender and the reader of a message; whoever calls in a crisis; the advisors' side portraits |

Things stay things: trucks, bots, crates and routes keep their icons.

## Using it

```jsx
import { Person } from '../people/Person';
<Person who={{ id, name, role }} mood={-1..1} ghost={-1..1 | null} size={48} round wave talking react="nod" />
```

`round` clips to a circle for rings and chips; `x` / `y` place it inside an SVG scene. Content may add
`presents: 'f' | 'm'`, `kind: 'person'`, or `look: { skin, coat, hair, hijab }` when the name alone does not tell.
