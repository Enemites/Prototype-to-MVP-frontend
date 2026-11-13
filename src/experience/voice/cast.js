// PLATFORM · who speaks with which voice, through which channel.
//
// Content only says WHO speaks (a platform role, or a character it already
// describes: name, role, persona, optional `presents: 'f' | 'm'` and
// `age: 'senior'`). The platform owns the voices: a small palette baked
// offline (scripts/voice), the channel each role is heard through (clean room,
// field radio, PA, whisper) and how urgent each role is by default.

/** The baked voice palette (see scripts/voice/README.md for sources and credits). */
export const VOICES = ['narrator', 'announcer', 'radio', 'mentor_f', 'mentor_m', 'f1', 'f2', 'm1', 'm2', 'whisper'];

/**
 * Platform roles. `pri` is the default priority:
 *   0 critical (crisis, alarm) · 1 response to the player · 2 framing ·
 *   3 on demand (the player asked: tap to listen) · 4 ambient.
 * `channel` is the real-time treatment in the browser (no extra bytes).
 */
export const ROLES = {
  narrator: { voice: 'narrator', channel: 'room', pri: 2, label: 'Narator' },
  announcer: { voice: 'announcer', channel: 'pa', pri: 0, label: 'Pengumuman' },
  radio: { voice: 'radio', channel: 'radio', pri: 2, label: 'Radio lapangan' },
  system: { voice: 'f1', channel: 'device', pri: 1, label: 'Sistem' },
  whisper: { voice: 'whisper', channel: 'whisper', pri: 2, label: 'Bisikan' },
  coach: { voice: 'mentor_f', channel: 'room', pri: 2, label: 'Pelatih' },
  mentor: { voice: 'mentor_f', channel: 'room', pri: 1, label: 'Mentor' },
  character: { voice: 'm1', channel: 'room', pri: 1, label: 'Tokoh' },
};

export const roleOf = (by) => ROLES[by] ?? ROLES.narrator;

/** 'f' | 'm' | '' — from the content hint, else an Indonesian honorific. */
export function presentsOf(who) {
  if (!who) return '';
  if (who.presents === 'f' || who.presents === 'm') return who.presents;
  const n = String(who.name ?? '').trim();
  if (/^(bu|ibu|mbak|nyonya|bunda)\b/i.test(n)) return 'f';
  if (/^(pak|bapak|mas|tuan|bang)\b/i.test(n)) return 'm';
  return '';
}

const isSenior = (who) => who?.age === 'senior' || /^(bu|ibu|pak|bapak)\b/i.test(String(who?.name ?? '').trim());

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const POOL = { f: ['f1', 'f2'], m: ['m1', 'm2'], '': ['m1', 'f1', 'm2', 'f2'] };

/**
 * Cast every character of one scene so that no two share a voice while the
 * palette allows it (bake time). `chars` is an ordered list of who-objects.
 * Returns Map(whoKey → voice id).
 */
export function castScene(chars) {
  const out = new Map();
  const used = new Set();
  for (const who of chars) {
    const k = whoKey(who);
    if (!k || out.has(k)) continue;
    const g = presentsOf(who);
    const senior = isSenior(who) && g ? [g === 'f' ? 'mentor_f' : 'mentor_m'] : [];
    const pool = [...senior, ...POOL[g]];
    const start = hash(k) % POOL[g].length;
    const ordered = [...senior, ...POOL[g].slice(start), ...POOL[g].slice(0, start)];
    const pick = ordered.find((v) => !used.has(v)) ?? pool[hash(k) % pool.length];
    used.add(pick);
    out.set(k, pick);
  }
  return out;
}

/** Stable identity of a speaker (for casting and for lip-flap). */
export const whoKey = (who) => (who ? String(who.id ?? who.name ?? '').trim() : '');
