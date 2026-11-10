// CONTENT (neutral) · Voting with no domain at all.
// Placeholder names only: what remains is the interaction design itself —
// weights, a swing actor that follows the chair, one that keeps its stance to
// itself, one that will turn at the count, one absent seat.

export default {
  id: 'voting-platform',
  module: 'voting',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Ruang Sidang',
  prompt: 'Semua nama adalah placeholder. Baca sikap tiap kursi, jatuhkan tokenmu ke satu kotak, lalu buka kotak suara — yang diucapkan belum tentu yang dipilih.',

  // Parameters
  ballot_type: 'weighted', // single | ranked | weighted | veto | approval
  quorum: { min: 5 },
  weighting: { a1: 2, a4: 1.5, user: 1 },
  tie_breaker: 'chair', // chair | status_quo | weight | revote
  challenge_allowed: true,

  // Content
  user: { id: 'user', name: 'Kamu', role: 'Ketua sidang' },
  options: [
    { id: 'opt_a', label: 'Opsi A', description: 'Ringkasan opsi A.' },
    { id: 'opt_b', label: 'Opsi B', description: 'Ringkasan opsi B.' },
    { id: 'opt_c', label: 'Opsi C', description: 'Ringkasan opsi C.', status_quo: true },
  ],
  actors: [
    { id: 'a1', name: 'Aktor 1', role: 'Fraksi besar', lean: 'opt_a', certainty: 0.9 },
    { id: 'a2', name: 'Aktor 2', role: 'Fraksi kecil', lean: 'opt_b', certainty: 0.7 },
    { id: 'a3', name: 'Aktor 3', role: 'Penentu', lean: 'opt_c', certainty: 0.4, sway: { opt_a: 'opt_a', opt_b: 'opt_b' } },
    { id: 'a4', name: 'Aktor 4', role: 'Senior', lean: 'opt_b', certainty: 0.55, vote: 'opt_c' },
    { id: 'a5', name: 'Aktor 5', role: 'Tertutup', lean: 'opt_a', certainty: 0.5, hidden: true },
    { id: 'a6', name: 'Aktor 6', role: 'Pengamat', lean: 'opt_c', present: false },
  ],

  // Rules: arguments said before the vote
  discussion_state: {
    arguments: [
      { actor_id: 'a1', option_id: 'opt_a', text: 'Argumen Aktor 1 untuk Opsi A — konten mengisi alasan di sini.' },
      { actor_id: 'a2', option_id: 'opt_b', text: 'Argumen Aktor 2: Opsi B lebih aman untuk kelompoknya.' },
      { actor_id: 'a3', text: 'Aktor 3 belum memutuskan — ia akan mengikuti ke mana ketua menjatuhkan suara.' },
      { actor_id: 'a4', option_id: 'opt_b', text: 'Aktor 4 berkata mendukung B, tetapi keyakinannya tipis.' },
      { actor_id: 'a5', text: 'Aktor 5 tidak mengungkapkan sikap sebelum kotak dibuka.' },
    ],
  },
};
