// CONTENT (example) · a security incident, before confirming the response.
export default {
  id: 'fast-implication-keamanan',
  module: 'fast-implication',
  label: 'Insiden siber',
  kicker: 'SOC · 02.47',
  title: 'Akun admin masuk dari dua negara. Apa langkah pertamamu?',
  context: 'Pola login tidak wajar pada akun admin keuangan. Pilih respons pertama. Ketuk kartu untuk melihat dugaan akibatnya.',
  pending_actions: [
    { id: 'lock', kicker: 'Isolasi', label: 'Kunci akun sekarang', description: 'Hentikan akses seketika.', predicted_effect: 'Penggajian besok pagi bergantung pada akun ini.', severity_hint: 'warning', confidence: 0.8, scope: ['Operasional', 'Keuangan'] },
    { id: 'watch', kicker: 'Amati', label: 'Pantau 30 menit', description: 'Pelajari pola penyerang.', predicted_effect: 'Penyerang yang sabar jarang hanya mengambil satu hal.', severity_hint: 'critical', confidence: 0.55, scope: ['Data pelanggan'] },
    { id: 'call', kicker: 'Verifikasi', label: 'Telepon pemilik akun', description: 'Pastikan dulu, baru bertindak.', predicted_effect: 'Jam segini tidak semua orang mengangkat telepon.', severity_hint: 'risky', confidence: 0.65, scope: ['Waktu respons'] },
  ],
};
