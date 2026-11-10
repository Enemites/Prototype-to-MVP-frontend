// CONTENT (neutral) · Fast Implication with placeholders only.
export default {
  id: 'fast-implication-platform',
  module: 'fast-implication',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Pilih satu sebelum waktu habis',
  context: 'Semua nama adalah placeholder. Angkat kartu: dunia membisikkan petunjuk singkat tentang apa yang mungkin terjadi — tanpa membocorkan jawaban.',
  non_spoiler_rule: 'Arah saja, tanpa angka pasti.',
  pending_actions: [
    { id: 'a', kicker: 'Opsi A', label: 'Jalan cepat', description: 'Menghemat waktu.', predicted_effect: 'Ada yang akan menagih harga untuk kecepatan ini.', severity_hint: 'risky', confidence: 0.6, scope: ['Variabel X', 'Aktor 2'] },
    { id: 'b', kicker: 'Opsi B', label: 'Jalan aman', description: 'Menjaga stabilitas.', predicted_effect: 'Tenang hari ini; pertanyaannya, apakah besok masih sempat.', severity_hint: 'warning', confidence: 0.7, scope: ['Waktu'] },
    { id: 'c', kicker: 'Opsi C', label: 'Tunda', description: 'Mengumpulkan informasi.', predicted_effect: 'Lawan juga sedang menunggu kamu bergerak.', severity_hint: 'safe', confidence: 0.5, scope: ['Variabel Y'] },
  ],
};
