// PLATFORM · the roles a line can be spoken in, and the channel each is
// heard through (clean room, field radio, PA, whisper, device), built in Web
// Audio at play time so it costs no bytes.
//
// Content only says WHO is present (a platform role, or a character it already
// describes: name, role, persona). Which voice speaks a line is the voice
// track's call (scripts/voice/track.json): one narrator voice for everything
// that is not a person, and each person in a voice of their own.

/**
 * Platform roles. `pri` is the default priority:
 *   0 critical (crisis, alarm) · 1 response to the player · 2 framing ·
 *   3 on demand (the player asked: tap to listen) · 4 ambient.
 * `channel` is the real-time treatment in the browser (no extra bytes).
 */
export const ROLES = {
  narrator: { channel: 'room', pri: 2, label: 'Narator' },
  announcer: { channel: 'pa', pri: 0, label: 'Pengumuman' },
  radio: { channel: 'radio', pri: 2, label: 'Radio lapangan' },
  system: { channel: 'device', pri: 1, label: 'Sistem' },
  whisper: { channel: 'whisper', pri: 2, label: 'Bisikan' },
  coach: { channel: 'room', pri: 2, label: 'Pelatih' },
  mentor: { channel: 'room', pri: 1, label: 'Mentor' },
  character: { channel: 'room', pri: 1, label: 'Tokoh' },
};

export const roleOf = (by) => ROLES[by] ?? ROLES.narrator;

/** Stable identity of a speaker (for casting and for lip-flap). */
export const whoKey = (who) => (who ? String(who.id ?? who.name ?? '').trim() : '');
