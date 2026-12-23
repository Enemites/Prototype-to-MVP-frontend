// CONTENT (example) · Logistics — disaster relief: dispatch four streams over one damaged bridge.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'pulse-lock-konvoi',
  module: 'pulse-lock',
  label: 'Logistik bencana',
  kicker: 'Logistik · tanggap darurat banjir',
  title: 'Kapan tiap kelompok berangkat?',
  prompt:
    'Majukan waktu, lalu lepas tiap kelompok saat titiknya di daerah hijau. Beri jeda antara helikopter dan konvoi: pemandu radionya hanya satu.',

  tempo_bpm: 60,
  mission_beats: 16,
  max_attempts: 3,
  allow_lock_all: false,

  lanes: [
    {
      id: 'heli',
      kicker: 'Udara',
      label: 'Helikopter',
      glyph: 'plane',
      period: 3.2,
      phase: 0.1,
      window: { at: 0.78, width: 0.18, drift: 0.08, drift_period: 8 },
      weight: 1,
      ends: ['kabut', 'angin kencang'],
      hint: 'Celah cuaca bergeser: terbang saat kabut naik, sebelum angin sore.',
    },
    {
      id: 'konvoi',
      kicker: 'Darat',
      label: 'Konvoi truk',
      glyph: 'truck',
      period: 2.6,
      phase: 0.45,
      window: { at: 0.36, width: 0.18 },
      weight: 1.5,
      ends: ['sungai surut', 'arus deras'],
      hint: 'Muatan terbesar. Berangkat hanya saat arus di bawah jembatan cukup tenang.',
    },
    {
      id: 'gudang',
      kicker: 'Hub',
      label: 'Gudang bongkar',
      glyph: 'warehouse',
      period: 2.2,
      phase: 0.7,
      window: { at: 0.6, width: 0.2 },
      weight: 1,
      ends: ['kosong', 'macet'],
      hint: 'Buka dok saat palet siap, sebelum antrean truk menumpuk.',
    },
    {
      id: 'relawan',
      kicker: 'Posko',
      label: 'Shift relawan',
      glyph: 'users',
      period: 3.6,
      phase: 0.3,
      window: { at: 0.48, width: 0.22 },
      weight: 0.8,
      ends: ['belum tiba', 'kelelahan'],
      hint: 'Pergantian shift harus pas dengan datangnya muatan.',
    },
  ],

  couplings: [{ when: 'gudang', lane: 'konvoi', tempo: 1.2, note: 'Gudang terbuka → konvoi didorong berangkat: denyutnya lebih cepat.' }],
  conflicts: [
    { lanes: ['heli', 'konvoi'], gap_beats: 1.5, penalty: 30, note: 'Satu pemandu radio untuk heli dan konvoi. Beri jeda minimal 1,5 ketukan.' },
  ],
  thresholds: { clean: 80 },

  stake: { label: 'Keluarga belum terjangkau', unit: 'KK', value: 340, invert: true },
  outcomes: {
    clean: { text: 'Keempat arus tiba berurutan. Bantuan masuk lembah sebelum gelap.', delta: -210 },
    rough: { text: 'Semua arus jalan, tapi mepet: sebagian muatan menunggu di tepi jembatan.', delta: -120 },
    early: { text: 'Dilepas terlalu cepat: konvoi tertahan di depan arus yang belum surut.', delta: -40 },
    late: { text: 'Dilepas terlambat: jendela jembatan tertutup sebelum muatan utama lewat.', delta: -30 },
    unstable: { text: 'Jadwalnya tidak bertemu: gudang penuh, relawan menunggu, truk kosong.', delta: -50 },
    missed: { text: 'Ada arus yang tidak pernah dilepas. Satu bagian lembah tidak terlayani malam ini.', delta: -20 },
    conflict: { text: 'Heli dan konvoi berebut satu pemandu radio. Keduanya menunggu, keduanya terlambat.', delta: -35 },
  },
  after: [
    { id: 'clean', if: { sync_label: 'clean lock' }, tone: 'good', say: 'Keempat arus tiba berurutan. Bantuan masuk lembah sebelum gelap.', why: 'Semua dikunci saat titiknya di tengah daerah hijau.' },
    { id: 'rough', if: { sync_label: 'rough lock' }, tone: 'mixed', say: 'Semua arus jalan, tapi mepet: sebagian muatan menunggu di tepi jembatan.', why: 'Kuncinya masuk daerah hijau, tetapi di pinggirnya.' },
    { id: 'early', if: { sync_label: 'early lock' }, tone: 'bad', say: 'Dilepas terlalu cepat: konvoi tertahan di depan arus yang belum surut.', why: 'Kuncinya jatuh sebelum titik sampai ke daerah hijau.' },
    { id: 'late', if: { sync_label: 'late lock' }, tone: 'bad', say: 'Dilepas terlambat: jendela jembatan tertutup sebelum muatan utama lewat.', why: 'Kuncinya jatuh setelah titik lewat dari daerah hijau.' },
    { id: 'missed', if: { sync_label: 'missed lane' }, tone: 'bad', say: 'Ada arus yang tidak pernah dilepas. Satu bagian lembah tidak terlayani malam ini.', why: 'Waktu habis sebelum semuanya dikunci.' },
    { id: 'conflict', if: { sync_label: 'conflicting lane' }, tone: 'bad', say: 'Heli dan konvoi berebut satu pemandu radio. Keduanya menunggu, keduanya terlambat.', why: 'Yang kedua dikunci sebelum yang pertama selesai.' },
    { id: 'unstable', tone: 'bad', say: 'Jadwalnya tidak bertemu: gudang penuh, relawan menunggu, truk kosong.', why: 'Ada yang tepat dan ada yang jauh dari daerah hijau.' },
  ],
};
