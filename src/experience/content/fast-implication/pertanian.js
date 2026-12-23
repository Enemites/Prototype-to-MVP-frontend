// CONTENT (example) · a farming cooperative before a planting decision.
export default {
  id: 'fast-implication-pertanian',
  module: 'fast-implication',
  label: 'Koperasi tani',
  kicker: 'Koperasi · awal musim tanam',
  title: 'Benih apa untuk 40 hektare?',
  context: 'Kemarau tahun ini diramalkan datang lebih awal.',
  pending_actions: [
    { id: 'padi', kicker: 'Biasa', label: 'Padi lagi', description: 'Petani sudah terbiasa.', predicted_effect: 'Air di akhir musim bisa jadi rebutan.', severity_hint: 'risky', confidence: 0.7, scope: ['Irigasi', 'Panen'] },
    { id: 'jagung', kicker: 'Hemat air', label: 'Jagung hibrida', description: 'Lebih tahan kering.', predicted_effect: 'Harga jual bergantung pada satu pabrik pakan.', severity_hint: 'warning', confidence: 0.6, scope: ['Harga', 'Pembeli'] },
    { id: 'campur', label: 'Separuh-separuh', description: 'Padi di dekat saluran air, jagung di atas.', predicted_effect: 'Petani harus belajar dua cara tanam sekaligus.', severity_hint: 'warning', confidence: 0.6, scope: ['Tenaga'] },
  ],
  after: [
    { id: 'padi', if: { pending_action_id: 'padi' }, tone: 'bad', say: 'Air habis tiga pekan sebelum panen. Separuh bulir padinya kosong.', why: 'Padi butuh air paling banyak justru di akhir musim.' },
    { id: 'jagung', if: { pending_action_id: 'jagung' }, tone: 'mixed', say: 'Jagungnya panen penuh. Pabrik pakan tahu tidak ada pembeli lain, dan menawar murah.', why: 'Kering bukan masalah lagi. Pembelinya yang cuma satu.' },
    { id: 'campur', tone: 'good', say: 'Padinya cukup, jagungnya penuh. Tidak ada petani yang pulang dengan tangan kosong.', why: 'Kalau satu gagal, yang lain masih ada.' },
  ],
};
