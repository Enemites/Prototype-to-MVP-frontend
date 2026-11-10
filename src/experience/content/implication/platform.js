// CONTENT (neutral) · Implication with placeholders only.
export default {
  id: 'implication-platform',
  module: 'implication',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  source_action: { id: 'aksi_1', label: 'Opsi A' },
  headline: 'Opsi A diterapkan. Variabel X naik, Y membayar harganya.',
  causal_chain: ['Opsi A', 'Variabel X naik', 'Aktor 2 bereaksi', 'Variabel Y turun'],
  affected_variables: [
    { id: 'x', label: 'Variabel X', value: 64, delta: 12, min: 0, max: 100, good: 'up' },
    { id: 'y', label: 'Variabel Y', value: 41, delta: -9, min: 0, max: 100, good: 'up' },
  ],
  severity: 'medium',
  reversibility: 'partial',
  follow_up_pressure: 'Aktor 2 kini menunggu jawaban atas Variabel Y.',
  why: 'Semua teks di sini placeholder; yang terlihat hanyalah koreografi akibat: rantai sebab, angka yang bergerak, tingkat dan sifat akibatnya.',
};
