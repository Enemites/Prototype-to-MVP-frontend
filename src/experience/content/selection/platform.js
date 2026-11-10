// CONTENT (neutral) · Selection with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'selection-platform',
  module: 'selection',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Meja Kartu',
  prompt: 'Semua nama adalah placeholder. Angkat satu kartu ke meja — papan akibat menunjukkan apa yang akan bergeser sebelum kamu memutuskan.',

  // Parameters
  selection_mode: 'single',
  required: true,
  constraints: { min: 1, max: 1 },

  // Content: the world the effects act on (the arena passes its own vitals)
  vitals: [
    { id: 'm1', label: 'Metrik α', unit: 'idx', value: 46, min: 0, max: 100, danger: { below: 25 } },
    { id: 'm2', label: 'Metrik β', unit: 'idx', value: 58, min: 0, max: 100, danger: { below: 30 } },
    { id: 'm3', label: 'Metrik γ', unit: 'idx', value: 62, min: 0, max: 100, danger: { above: 80 }, invert: true },
    { id: 'm4', label: 'Metrik δ', unit: 'unit', value: 7, min: 0, max: 12, decimals: 1, danger: { below: 3 } },
  ],
  options: [
    { id: 'opt_a', kicker: 'Opsi A', label: 'Opsi A', description: 'Teks singkat yang menjelaskan apa yang dilakukan opsi ini.', hint: 'Akibat cepat opsi A muncul di sini sebelum kamu memutuskan.', tags: ['biaya 3', 'durasi 2'], glyph: 'diamond' },
    { id: 'opt_b', kicker: 'Opsi B', label: 'Opsi B', description: 'Teks singkat yang menjelaskan apa yang dilakukan opsi ini.', hint: 'Akibat cepat opsi B: naik di satu sisi, turun di sisi lain.', tags: ['biaya 1', 'durasi 4'], glyph: 'circle' },
    { id: 'opt_c', kicker: 'Opsi C', label: 'Opsi C', description: 'Teks singkat yang menjelaskan apa yang dilakukan opsi ini.', hint: 'Akibat cepat opsi C: aman sekarang, mahal nanti.', tags: ['biaya 2', 'durasi 1'], glyph: 'triangle' },
    { id: 'opt_d', kicker: 'Opsi D', label: 'Opsi D', description: 'Opsi yang belum terbuka — alasannya ditulis konten.', tags: ['syarat X'], glyph: 'square' },
  ],

  // Rules: consequence attached to each option, and why an option is closed
  effects: {
    opt_a: { m1: 18, m2: -9, m3: 8, m4: -1.6 },
    opt_b: { m1: -4, m2: 14, m3: -10, m4: -0.8 },
    opt_c: { m1: 2, m2: -2, m3: -4, m4: 2.6 },
    opt_d: { m1: 10, m2: 10, m3: -6 },
  },
  disabled_state: { opt_d: 'Butuh syarat X terpenuhi lebih dulu.' },
};
