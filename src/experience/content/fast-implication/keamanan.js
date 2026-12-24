// CONTENT (example) · a security incident, before confirming the response.
export default {
  id: 'fast-implication-keamanan',
  module: 'fast-implication',
  label: 'Insiden siber',
  kicker: 'SOC · 02.47',
  title: 'Apa langkah pertamamu?',
  context: 'Pukul 02.47. Akun admin keuangan sedang dipakai dari dua negara sekaligus.',
  pending_actions: [
    { id: 'lock', kicker: 'Isolasi', label: 'Kunci akun sekarang', description: 'Hentikan akses seketika.', predicted_effect: 'Penggajian besok pagi bergantung pada akun ini.', severity_hint: 'warning', confidence: 0.8, scope: ['Operasional', 'Keuangan'] },
    { id: 'watch', kicker: 'Amati', label: 'Pantau 30 menit', description: 'Pelajari pola penyerang.', predicted_effect: 'Penyerang yang sabar jarang hanya mengambil satu hal.', severity_hint: 'critical', confidence: 0.55, scope: ['Data pelanggan'] },
    { id: 'call', kicker: 'Verifikasi', label: 'Telepon pemilik akun', description: 'Pastikan dulu, baru bertindak.', predicted_effect: 'Jam segini tidak semua orang mengangkat telepon.', severity_hint: 'risky', confidence: 0.65, scope: ['Waktu respons'] },
  ],
  after: [
    { id: 'lock', if: { pending_action_id: 'lock' }, tone: 'good', say: 'Penyusupnya terputus pukul 02.48. Gaji telat dua jam, dan tidak ada yang hilang.', why: 'Kunci bisa dibuka lagi. Data yang sudah keluar tidak bisa ditarik.' },
    { id: 'call', if: { pending_action_id: 'call' }, tone: 'mixed', say: 'Pemiliknya mengangkat setelah dua belas menit. Satu nomor rekening sudah diganti.', why: 'Kamu yakin dulu, dan penyusupnya memakai waktu itu.' },
    { id: 'watch', tone: 'bad', say: 'Dalam 30 menit, daftar gaji 900 orang sudah disalin.', why: 'Kamu jadi tahu caranya, setelah ia selesai.' },
  ],
};
