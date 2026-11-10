// CONTENT (example · healthcare) · a night-shift hypothesis for the ER team.
// Same module, a different response type: the user proposes a hypothesis
// and says what would prove it.

export default {
  id: 'text-input-igd',
  module: 'text-input',
  label: 'Contoh · IGD malam',
  kicker: 'Catatan jaga · 23.10',
  title: 'Antrean IGD naik tiga kali lipat.',

  prompt: 'Sejak pukul 22.00 waktu tunggu triase naik dari 12 ke 38 menit. Tulis dugaanmu untuk tim jaga: apa penyebabnya, dan apa yang akan membuktikannya?',
  placeholder: 'Dugaan saya, antrean naik karena…',
  recipient: { name: 'Tim Jaga IGD', role: 'kepala perawat + dokter jaga', skin: 'ward' },
  slip: { kind: 'Catatan jaga', from: 'Koordinator', number: '2310' },

  expected_response_type: 'hypothesis',
  minimum_depth: { level: 'reasoned', min_words: 18 },
  validation_rule: {
    required: true,
    min_chars: 60,
    max_chars: 520,
    relevance: { terms: ['triase', 'antre', 'pasien', 'perawat', 'dokter', 'ranjang', 'lab', 'ambulans', 'tunggu'], mode: 'warn' },
  },
  interpretation_target: [
    { id: 'penyebab', label: 'Penyebab', hint: 'satu dugaan utama', detect: ['reason'], cues: ['penyebab', 'akibat'], scaffold: 'Dugaan saya, antrean naik karena ' },
    { id: 'bukti', label: 'Cara menguji', hint: 'data apa yang dicek', detect: ['test'], scaffold: 'Kalau benar, kita akan melihat ' },
    { id: 'tindakan', label: 'Langkah sementara', hint: 'sambil menunggu bukti', cues: ['sementara', 'pindahkan', 'buka', 'tambah', 'alihkan', 'panggil'], scaffold: 'Sementara itu, ' },
  ],
  follow_up_policy: { allowed: true, max_questions: 1 },

  scaffolds: ['Bisa jadi bukan soal jumlah pasien, tapi ', 'Saya tidak yakin tentang '],
  reception: {
    strong: 'Kepala perawat membacakan dugaanmu di nurse station. Dua perawat langsung mengecek log lab.',
    partial: 'Tim jaga menerima catatanmu dan menunggu satu detail lagi.',
    thin: 'Catatanmu ditempel di papan, belum ada yang bergerak.',
  },
};
