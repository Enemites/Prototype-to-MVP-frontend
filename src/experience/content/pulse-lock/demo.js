// CONTENT (example) · Startup — demo day: scope, team and demo script must line up.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'pulse-lock-demo',
  module: 'pulse-lock',
  label: 'Startup demo day',
  kicker: 'Startup · H-1 demo day',
  title: 'Kapan kamu mengunci fitur, jadwal, dan skrip demo?',
  prompt:
    'Demo investor besok pukul 10. Majukan waktu, lalu kunci tiap hal saat titiknya di daerah hijau. Yang kamu kunci lebih dulu mengubah yang lain.',

  tempo_bpm: 60,
  mission_beats: 14,
  max_attempts: 3,
  allow_lock_all: true,

  lanes: [
    {
      id: 'scope',
      kicker: 'Produk',
      label: 'Daftar fitur',
      glyph: 'layers',
      period: 3.0,
      phase: 0.12,
      window: { at: 0.32, width: 0.2 },
      weight: 1.2,
      ends: ['dibekukan', 'melebar'],
      hint: 'Kunci begitu fiturnya cukup untuk demo.',
    },
    {
      id: 'team',
      kicker: 'Orang',
      label: 'Jadwal tim',
      glyph: 'users',
      period: 2.4,
      phase: 0.55,
      window: { at: 0.7, width: 0.18 },
      weight: 1,
      ends: ['lelah', 'panik'],
      hint: 'Kunci jadwalnya saat tim sedang fokus.',
    },
    {
      id: 'demo',
      kicker: 'Panggung',
      label: 'Skrip demo',
      glyph: 'megaphone',
      period: 2.8,
      phase: 0.8,
      window: { at: 0.6, width: 0.2, drift: 0.12, drift_period: 10 },
      weight: 1.1,
      ends: ['mentah', 'dihafal kaku'],
      hint: 'Daerah amannya bergeser mengikuti versi terakhir.',
    },
  ],

  couplings: [
    { when: 'scope', lane: 'team', tempo: 0.75, window: 1.2, note: 'Kalau daftar fitur dikunci, tim lebih tenang: daerah amannya melebar.' },
    { when: 'team', lane: 'demo', window: 0.8, note: 'Kalau jadwal tim dikunci, skrip harus ikut versi terakhir: daerah amannya menyempit.' },
  ],
  conflicts: [],
  thresholds: { clean: 80 },

  stake: { label: 'Risiko demo gagal', unit: '%', value: 58, invert: true },
  outcomes: {
    clean: { text: 'Fitur, tim, dan skrip siap di waktu yang sama. Demo berjalan tanpa jeda.', delta: -18 },
    rough: { text: 'Semua siap di menit terakhir. Demo jalan dengan dua jeda canggung.', delta: -6 },
    early: { text: 'Dikunci terlalu cepat: fitur yang paling ingin dilihat investor belum masuk.', delta: 9 },
    late: { text: 'Dikunci terlambat: versi terakhir masuk tengah malam, tidak ada waktu latihan.', delta: 12 },
    unstable: { text: 'Daftar fitur sudah beku, tetapi tim masih lembur saat demo dimulai.', delta: 14 },
    missed: { text: 'Satu hal tidak pernah dikunci, jadi besok pagi masih berubah.', delta: 20 },
    conflict: { text: 'Dua keputusan saling bertabrakan di jam yang sama.', delta: 12 },
  },
};
