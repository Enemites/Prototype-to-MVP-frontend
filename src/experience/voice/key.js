// PLATFORM · voice clip keys.
//
// A clip is named after the text it speaks: the same canonical text gives the
// same key in the browser (to find the clip) and in the bake script (to name
// it). Editing a line changes its key, so audio can never drift from the
// caption: an edited line is simply silent until it is baked again.

/** Canonical form of a line: Unicode NFC, single spaces, trimmed. */
export function canon(text) {
  return String(text ?? '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

// cyrb53: a small, fast, well-distributed 53-bit string hash (public domain).
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/** Clip key of a line (11 base-36 chars), or '' for empty text. */
export function voiceKey(text) {
  const c = canon(text);
  return c ? cyrb53(c).toString(36).padStart(11, '0') : '';
}
