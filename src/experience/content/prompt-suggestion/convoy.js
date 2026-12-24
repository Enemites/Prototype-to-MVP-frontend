// CONTENT (example · logistics under threat) · a convoy route with a gap in evidence.
// The assist appears when the user leans on the fast corridor nobody has scouted.

export default {
  id: 'prompt-suggestion-convoy',
  module: 'prompt-suggestion',
  label: 'Konvoi logistik',
  kicker: 'Konvoi logistik',
  title: 'Obat dan air untuk Pos Timur. Lewat mana?',
  prompt: 'Truknya berangkat jam lima pagi dan harus sampai sebelum gelap.',

  host: {
    kind: 'decision',
    origin: { label: 'Gudang Barat', sub: '12 truk' },
    destination: { label: 'Pos Timur', sub: '1.400 orang' },
    metrics: [
      { id: 'risk', label: 'Terhadang', unit: '%', better: 'low' },
      { id: 'time', label: 'Tiba', unit: 'jam', better: 'low' },
    ],
    options: [
      { id: 'jalur-pesisir', label: 'Jalan pesisir', sub: 'Lancar, memutar', values: { risk: 10, time: 9 }, evidence: 'ok' },
      { id: 'jalan-gunung', label: 'Jalan gunung', sub: 'Sempit', values: { risk: 35, time: 7 }, evidence: 'partial' },
      { id: 'koridor-utara', label: 'Jalan utara', sub: 'Paling cepat', values: { risk: 55, time: 5 }, evidence: 'missing' },
    ],
    commit_label: 'Berangkat lewat ',
  },

  doubts: {
    'koridor-utara': 'Kabar terakhir dari jalan ini sudah dua hari. Mau dipastikan dulu?',
    'jalan-gunung': 'Kemarin ada longsor kecil di atas. Mau tanya warga dulu?',
  },
  suggestions: [
    { id: 'scout-corridor', for: 'koridor-utara', suggestion: 'Kirim dua motor dulu', effect: { values: { risk: -40, time: 2 }, evidence: 'ok' } },
    { id: 'delay-dawn', for: 'koridor-utara', suggestion: 'Tunggu sampai terang', effect: { values: { risk: -15, time: 3 }, evidence: 'partial' } },
    { id: 'call-village', for: 'jalan-gunung', suggestion: 'Telepon warga di atas', effect: { values: { risk: -20, time: 1 }, evidence: 'ok' } },
  ],
  after: [
    { id: 'motor', if: { suggestion_id: 'scout-corridor' }, tone: 'good', say: 'Motornya menemukan pohon tumbang di km 14 dan menyingkirkannya. Truk lewat tanpa berhenti.', why: 'Dua jam menunggu, dan tetap lebih cepat daripada memutar.' },
    { id: 'terang', if: { suggestion_id: 'delay-dawn' }, tone: 'mixed', say: 'Pohon tumbangnya terlihat dari jauh. Truk sempat memutar, dan sampai sedikit sebelum gelap.', why: 'Terang membuatnya terlihat, tapi pohonnya tetap ada di sana.' },
    { id: 'utara', if: { target_id: 'koridor-utara' }, tone: 'bad', say: 'Di km 14 ada pohon tumbang. Dua belas truk mundur dalam gelap dan baru sampai malam.', why: 'Jalannya memang paling cepat dua hari yang lalu.' },
    { id: 'warga', if: { suggestion_id: 'call-village' }, tone: 'good', say: 'Warga menunjukkan lajur yang masih aman. Truk sampai jam satu siang.', why: 'Satu telepon menggantikan satu hari menebak.' },
    { id: 'gunung', if: { target_id: 'jalan-gunung' }, tone: 'bad', say: 'Longsornya menutup satu lajur. Empat truk bermalam di atas gunung.', why: 'Kabarnya ada, cuma belum ditanyakan.' },
    { id: 'pesisir', tone: 'mixed', say: 'Sampai jam dua siang tanpa kejadian apa-apa. Pos Timur sudah kehabisan air sejak pagi.', why: 'Jalan yang paling pasti juga yang paling lama.' },
  ],
};
