// CONTENT (example) · Startup — demo day: scope, team and demo script must line up.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'pulse-lock-demo',
  module: 'pulse-lock',
  label: 'Contoh · Startup demo day',
  kicker: 'Startup · H-1 demo day',
  title: 'Tiga ritme, satu panggung',
  prompt:
    'Besok pukul 10 kamu demo di depan investor. Scope masih bergeser, tim naik-turun, skrip demo belum stabil. Kunci tiap lajur saat ia berada di jendela aman — urutan menguncinya ikut menentukan.',

  tempo_bpm: 60,
  mission_beats: 14,
  max_attempts: 3,
  allow_lock_all: true,

  lanes: [
    {
      id: 'scope',
      kicker: 'Produk',
      label: 'Scope fitur',
      glyph: 'layers',
      period: 3.0,
      phase: 0.12,
      window: { at: 0.32, width: 0.2 },
      weight: 1.2,
      ends: ['dibekukan', 'melebar'],
      hint: 'Bekukan saat cukup untuk cerita demo — bukan saat semua ide masuk.',
    },
    {
      id: 'team',
      kicker: 'Orang',
      label: 'Energi tim',
      glyph: 'users',
      period: 2.4,
      phase: 0.55,
      window: { at: 0.7, width: 0.18 },
      weight: 1,
      ends: ['lelah', 'panik'],
      hint: 'Kunci jadwal tim saat fokus, sebelum berubah jadi lembur panik.',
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
      hint: 'Jendela bergeser mengikuti build terakhir: kunci saat skrip mengalir.',
    },
  ],

  couplings: [
    { when: 'scope', lane: 'team', tempo: 0.75, window: 1.2, note: 'Scope beku → tim tenang: denyutnya melambat, jendelanya melebar.' },
    { when: 'team', lane: 'demo', window: 0.8, note: 'Jadwal tim terkunci → demo harus ikut build final: jendelanya menyempit.' },
  ],
  conflicts: [],
  thresholds: { clean: 80 },

  stake: { label: 'Risiko demo gagal', unit: 'idx', value: 58, invert: true },
  outcomes: {
    clean: { text: 'Scope, tim, dan skrip bertemu di satu titik. Demo mengalir, investor melihat produk utuh.', delta: -18 },
    rough: { text: 'Semua siap, tapi di tepi. Demo jalan dengan satu-dua jeda canggung.', delta: -6 },
    early: { text: 'Dibekukan terlalu cepat: fitur kunci belum masuk, cerita demo kehilangan puncaknya.', delta: 9 },
    late: { text: 'Dikunci terlambat: build terakhir masuk tengah malam, tidak ada waktu gladi.', delta: 12 },
    unstable: { text: 'Scope sudah beku tapi tim masih panik — demo bergantung pada keberuntungan.', delta: 14 },
    missed: { text: 'Ada lajur yang tidak pernah terkunci. Besok pagi masih ada yang berubah.', delta: 20 },
    conflict: { text: 'Dua keputusan saling bertabrakan di jam yang sama.', delta: 12 },
  },
};
