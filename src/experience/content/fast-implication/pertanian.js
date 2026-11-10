// CONTENT (example) · a farming cooperative before a planting decision.
export default {
  id: 'fast-implication-pertanian',
  module: 'fast-implication',
  label: 'Contoh · Koperasi tani',
  kicker: 'Koperasi · awal musim tanam',
  title: 'Benih apa untuk 40 hektare?',
  context: 'Ramalan BMKG menyebut kemarau datang lebih awal. Angkat satu kartu untuk mendengar bisikan pasar dan cuaca.',
  pending_actions: [
    { id: 'padi', kicker: 'Biasa', label: 'Padi lagi', description: 'Petani sudah terbiasa.', predicted_effect: 'Air di akhir musim bisa jadi rebutan.', severity_hint: 'risky', confidence: 0.7, scope: ['Irigasi', 'Panen'] },
    { id: 'jagung', kicker: 'Hemat air', label: 'Jagung hibrida', description: 'Lebih tahan kering.', predicted_effect: 'Harga jual bergantung pada satu pabrik pakan.', severity_hint: 'warning', confidence: 0.6, scope: ['Harga', 'Pembeli'] },
  ],
};
