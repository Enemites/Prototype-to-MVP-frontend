// PLATFORM · how a person looks, derived from what content already says about
// them (name, role, an optional `presents: 'f' | 'm'` or `look` hint). Content
// never draws people: the platform turns a name like "Bu Ratna · Mentor ·
// eks-COO" or "Serikat pekerja · 1.400 anggota" into a cartoon person (or a
// small crowd) the same way every time.

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Linear mix of two #rrggbb colours → #rrggbb. */
export function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

function seedOf(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pickOf = (r, list) => list[Math.floor(r() * list.length) % list.length];

// warm Indonesian skin range, dark hair, coats muted enough for a dark table
const SKIN = ['#f0c8a2', '#e5b38b', '#d9a47a', '#c98f66', '#b67a52', '#a06844', '#875636'];
const HAIR = ['#17110d', '#1f1712', '#2a1f17', '#34261b'];
const GREY = ['#8f8a80', '#a8a296', '#bdb7ab'];
const COAT = ['#3d5a6c', '#6b4e3d', '#4f6b4a', '#7a3f3a', '#5a5470', '#8a6a3a', '#2f5450', '#6a5a48', '#44506a'];
const HIJAB = ['#b8836b', '#6f7f6a', '#8a5a6a', '#c9b08a', '#4f6276', '#9a6a52'];
const BATIK = ['#7a4a2a', '#5a3a2a', '#3a4a5a'];

const has = (rx, s) => rx.test(s);

/** Collective names (an organisation, a crowd): drawn as three people. */
const GROUP = /^(tim|dewan|serikat|warga|pelanggan|industri|perusahaan|pemilik|eksportir|layanan|media|komunitas|pemasok|kurir|karyawan|orang|para|rakyat|masyarakat|pekerja|buruh|investor\s+ritel)/i;

/**
 * The look of one person (or crowd). `who`: { id?, name?, role?, initials?,
 * presents?, look? }. Returns colours, kit and flags; stable for the same who.
 */
export function lookOf(who = {}, index = 0) {
  const name = String(who.name ?? who.label ?? '').trim();
  const role = String(who.role ?? who.meta ?? '').trim();
  const text = `${name} ${role}`.toLowerCase();
  const r = rng(seedOf(`${who.id ?? ''}|${name}|${index}`));
  const presents = who.presents ?? (/(^|\s)(bu|ibu|mbak|nyonya|bunda|oma|nenek)\b/i.test(name) ? 'f' : /(^|\s)(pak|bapak|mas|tuan|bang|opa|kakek|mbah)\b/i.test(name) ? 'm' : r() < 0.45 ? 'f' : 'm');
  const age = Number(/(\d{1,3})\s*th\b/i.exec(text)?.[1]);
  const senior = /^(oma|opa|nenek|kakek|mbah)\b/i.test(name) || age >= 60 || (/^(bu|ibu|pak|bapak)\b/i.test(name) && has(/senior|eks|mentor|tahun|ketua|kepala|direktur|komisaris/, text));
  const group = who.group ?? (!/^(bu|ibu|pak|bapak|mbak|mas)\b/i.test(name) && (GROUP.test(name) || has(/\d[\d.]*\s*(anggota|orang|pelanggan|warga|karyawan)|juta pelanggan/, role)));

  let kit = 'none';
  if (has(/operator|derek|pekerja|buruh|serikat|lapangan|teknisi|pabrik|industri|konstruksi|regu|k3|keselamatan|smelter|gudang|dermaga/, text)) kit = 'helmet';
  else if (has(/\brs\b|rumah sakit|dokter|perawat|layanan vital|medis|icu/, text)) kit = 'doctor';
  else if (has(/dispatch|support|call|humas|kendali|radio/, text)) kit = 'headset';
  else if (has(/kurir|nelayan|petani|warga|ojek|pedagang|umkm|toko/, text)) kit = 'cap';
  const tie = has(/dewan|komisaris|direktur|direksi|ceo|investor|bank|ketua|kementerian|menteri|pejabat|cfo|auditor|legal|pemilik|perusahaan|pelayaran/, text);
  const glasses = has(/akuntan|auditor|analis|\bit\b|erp|pajak|data|engineer|backend|frontend|treasury|cfo|riset|mentor/, text) ? true : r() < 0.12;
  const vest = has(/k3|keselamatan|lapangan|regu|kurir|operator|dermaga/, text);
  const batik = !tie && has(/kementerian|pejabat|ketua|komunitas|warga|serikat|hr/, text) && r() < 0.7;
  const hijab = presents === 'f' && kit !== 'helmet' && (who.look?.hijab ?? r() < 0.45);

  return {
    seed: seedOf(name || who.id || index),
    presents,
    senior,
    group,
    skin: who.look?.skin ?? pickOf(r, SKIN),
    hair: who.look?.hair ?? (senior ? pickOf(r, GREY) : pickOf(r, HAIR)),
    coat: who.look?.coat ?? (batik ? pickOf(r, BATIK) : pickOf(r, COAT)),
    hijab: hijab ? pickOf(r, HIJAB) : null,
    long: presents === 'f' && r() < 0.6,
    kit,
    tie,
    glasses,
    vest,
    batik,
    beard: presents === 'm' && !senior && r() < 0.15,
    phase: r(), // de-syncs breathing and blinking between people
  };
}

/** The three looks of a crowd: two behind, one in front, varied but of a kind. */
export function crowdOf(who = {}) {
  return [1, 2, 0].map((i) => lookOf({ ...who, name: `${who.name ?? who.id}·${i}`, role: `${who.name ?? ''} ${who.role ?? ''}`, presents: undefined }, i));
}
