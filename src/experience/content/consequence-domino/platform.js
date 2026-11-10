// CONTENT (neutral) · Consequence Domino with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'consequence-domino-platform',
  module: 'consequence-domino',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Rantai Domino',
  prompt: 'Semua nama adalah placeholder. Susun domino akibat di belakang keputusan pertama, pasang pin di sambungan yang kamu yakini, lalu jatuhkan domino pertama untuk melihat rantai yang sebenarnya.',

  // Parameters
  chain_length: 4,
  partial_feedback: false,

  // Content: the cause that starts the chain, and the tiles on the table (true + decoys, shuffled)
  source_action: { id: 'src_x', kicker: 'Keputusan', label: 'Keputusan X', detail: 'Peristiwa atau keputusan yang memulai rantai.' },
  domino_cards: [
    { id: 'eff_c', kicker: 'Akibat', label: 'Akibat C', detail: 'Akibat tingkat ketiga: muncul setelah B bergerak.' },
    { id: 'eff_a', kicker: 'Akibat', label: 'Akibat A', detail: 'Akibat langsung dari keputusan X.' },
    { id: 'decoy_1', kicker: 'Akibat?', label: 'Akibat P', detail: 'Terdengar masuk akal, tapi tidak ditimbulkan oleh rantai ini.' },
    { id: 'eff_d', kicker: 'Akibat', label: 'Akibat D', detail: 'Akibat ujung: tampak paling jauh dari keputusan awal.' },
    { id: 'eff_b', kicker: 'Akibat', label: 'Akibat B', detail: 'Akibat tingkat kedua: menunggu A terjadi.' },
    { id: 'decoy_2', kicker: 'Akibat?', label: 'Akibat Q', detail: 'Kebetulan yang terjadi bersamaan, bukan karena X.' },
  ],

  // Rules: the chain the world model actually plays, and why each step follows
  hidden_rule: {
    expected_order: ['eff_a', 'eff_b', 'eff_c', 'eff_d'],
    why: {
      eff_a: 'A digerakkan langsung oleh X — tidak ada perantara.',
      eff_b: 'B butuh A lebih dulu; tanpa A, B tidak bergerak.',
      eff_c: 'C baru terasa ketika B sudah menumpuk.',
      eff_d: 'D adalah ujung rantai: hasil yang dilihat semua orang.',
      decoy_1: 'P tidak bersambung ke X maupun akibatnya — mata rantai palsu.',
      decoy_2: 'Q terjadi bersamaan, tetapi bukan karena X.',
    },
  },

  // Visible result after the chain is committed
  impact_summary: {
    kicker: 'Akhir rantai',
    title: 'Metrik ujung bergeser',
    text: 'Empat langkah setelah X, hasil akhirnya terlihat — pengguna menilai seberapa jauh ia meramalnya.',
    chips: [
      { label: 'Metrik α', delta: '+12', tone: 'good' },
      { label: 'Metrik β', delta: '−8', tone: 'bad' },
    ],
  },
};
