// CONTENT (neutral) · Pulse Lock with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'pulse-lock-platform',
  module: 'pulse-lock',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Konsol Denyut',
  prompt:
    'Semua nama adalah placeholder. Tiap lajur berdenyut dengan tempo sendiri. Kunci denyut saat ia berada di jendela terang — tombol 1–3, atau tekan pad di bawah. Jendela misi baru berjalan setelah kunci pertama.',

  // Parameters
  tempo_bpm: 60, // 1 ketukan = 1 detik pada mode Normal
  mission_beats: 14, // berapa ketukan tersedia setelah kunci pertama
  max_attempts: 3,
  allow_lock_all: true,

  // Content: the streams that must line up
  lanes: [
    {
      id: 'lane_a',
      kicker: 'Lajur A',
      label: 'Aliran α',
      glyph: 'circle',
      period: 2.8, // ketukan untuk satu ayunan pulang-pergi
      phase: 0.05,
      window: { at: 0.74, width: 0.2 },
      weight: 1,
      ends: ['rendah', 'tinggi'],
      hint: 'Makna mengunci lajur ini ditulis konten.',
    },
    {
      id: 'lane_b',
      kicker: 'Lajur B',
      label: 'Aliran β',
      glyph: 'triangle',
      period: 3.4,
      phase: 0.6,
      window: { at: 0.3, width: 0.2 },
      weight: 1,
      ends: ['rendah', 'tinggi'],
      hint: 'Tempo lajur ini berubah bila α dikunci lebih dulu.',
    },
    {
      id: 'lane_c',
      kicker: 'Lajur C',
      label: 'Aliran γ',
      glyph: 'square',
      period: 2.4,
      phase: 0.32,
      window: { at: 0.56, width: 0.2, drift: 0.14, drift_period: 9 },
      weight: 1,
      ends: ['rendah', 'tinggi'],
      hint: 'Jendela lajur ini sendiri ikut bergeser pelan.',
    },
  ],

  // Rules: what locking one lane does to another, and what may not be locked together
  couplings: [{ when: 'lane_a', lane: 'lane_b', tempo: 1.25, note: 'Mengunci α membuat β berdenyut lebih cepat.' }],
  conflicts: [],
  thresholds: { clean: 80 },

  // Downstream: what the lock feeds into, per outcome
  stake: { label: 'Metrik risiko', unit: 'idx', value: 50, invert: true },
  outcomes: {
    clean: { text: 'Semua lajur selaras di tengah jendela — akibat hilir paling ringan.', delta: -14 },
    rough: { text: 'Selaras, tapi di tepi jendela. Lolos dengan gesekan.', delta: -5 },
    early: { text: 'Dikunci sebelum lajurnya siap. Hilir menunggu yang belum matang.', delta: 8 },
    late: { text: 'Dikunci setelah momennya lewat. Hilir mengejar ketertinggalan.', delta: 9 },
    unstable: { text: 'Sebagian terlalu awal, sebagian terlambat: tidak ada ritme bersama.', delta: 11 },
    missed: { text: 'Ada lajur yang tidak terkunci sebelum jendela misi tutup.', delta: 16 },
    conflict: { text: 'Dua lajur yang saling mengganggu dikunci bersamaan.', delta: 12 },
  },
};
