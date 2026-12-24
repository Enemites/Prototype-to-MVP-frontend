// CONTENT (example · healthcare) · a night-shift hypothesis for the ER team.
// Same module, a different response type: the user proposes a hypothesis
// and says what would prove it.

export default {
  id: 'text-input-igd',
  module: 'text-input',
  label: 'IGD malam',
  kicker: 'Catatan jaga · 23.10',
  title: 'Kenapa antrean IGD naik tiga kali lipat?',

  prompt: 'Sejak pukul 22.00 waktu tunggu naik dari 12 ke 38 menit. Jumlah pasien dan perawatnya sama seperti kemarin.',
  placeholder: 'Dugaan saya, antrean naik karena…',
  recipient: { name: 'Tim Jaga IGD', role: 'kepala perawat + dokter jaga', skin: 'ward' },
  slip: { kind: 'Catatan jaga', from: 'Koordinator', number: '2310' },

  expected_response_type: 'hypothesis',
  minimum_depth: 'brief',
  validation_rule: { required: true, min_chars: 1, max_chars: 520 },
  interpretation_target: [
    { id: 'sebab', label: 'Sebabnya', ask: 'Menurutmu kenapa?', cues: ['karena', 'sebab', 'akibat', 'lambat', 'kurang', 'penuh', 'macet', 'mati', 'rusak'], ideas: ['Hasil lab keluar terlalu lambat.', 'Perawat di pintu depan kurang.', 'Ranjangnya penuh, jadi pasien tidak bisa pindah.'] },
    { id: 'bukti', label: 'Buktinya', ask: 'Apa yang bisa membuktikannya?', cues: ['cek', 'periksa', 'hitung', 'lihat', 'catat', 'bandingkan'], ideas: ['Cek jam keluar lima hasil lab terakhir.', 'Hitung orang yang menunggu di pintu depan.', 'Lihat berapa ranjang yang kosong.'] },
    { id: 'tindakan', label: 'Sementara ini', ask: 'Sambil menunggu, apa yang dikerjakan?', cues: ['sementara', 'pindahkan', 'buka', 'tambah', 'alihkan', 'panggil', 'kirim'], ideas: ['Sementara ini, kirim sampel ke lab sebelah.', 'Sementara ini, pindahkan satu perawat ke depan.', 'Sementara ini, buka ruang observasi.'] },
  ],
  topics: [{ id: 'lab', cues: ['lab', 'sampel', 'hasil tes'] }],
  follow_up_policy: { allowed: true, max_questions: 1 },
  after: [
    { id: 'tebak', if: { 'summary.parts': { not: { has: 'bukti' } } }, tone: 'bad', say: 'Tim memindahkan orang sampai pagi. Antreannya tetap panjang, dan belum ada yang tahu kenapa.', why: 'Dugaanmu tidak pernah dicek.' },
    { id: 'lab', if: { 'summary.topics': { has: 'lab' } }, tone: 'good', say: 'Lima menit kemudian ketahuan mesin labnya mati sejak pukul 21.50. Antrean turun sebelum subuh.', why: 'Kamu menduga lab, dan memberi cara mengeceknya.' },
    { id: 'salah', tone: 'mixed', say: 'Dugaanmu dicek dalam sepuluh menit, dan ternyata bukan itu. Tim langsung beralih ke lab.', why: 'Dugaan yang salah pun cepat gugur kalau ada cara mengeceknya.' },
  ],
};
