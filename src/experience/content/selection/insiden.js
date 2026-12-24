// CONTENT (example) · Engineering — production incident, pick up to two mitigations.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'selection-insiden',
  module: 'selection',
  label: 'Insiden produksi',
  kicker: 'Insiden produksi',
  title: 'Halaman bayar melambat. Apa yang kamu lakukan dulu?',
  prompt: 'Promo mulai 30 menit lagi, dan timnya cuma sempat dua langkah.',

  selection_mode: 'multi',
  required: true,
  constraints: { min: 1, max: 2 },

  vitals: [
    { id: 'uptime', label: 'Berhasil bayar', unit: '%', value: 92, min: 80, max: 100, danger: { below: 95 } },
    { id: 'p95', label: 'Waktu muat', unit: 'dtk', value: 4.8, min: 0, max: 8, decimals: 1, danger: { above: 4 }, invert: true },
    { id: 'risk', label: 'Risiko data', unit: '%', value: 8, min: 0, max: 60, danger: { above: 30 }, invert: true },
    { id: 'fatigue', label: 'Lelah tim', unit: '%', value: 58, min: 0, max: 100, danger: { above: 80 }, invert: true },
  ],
  options: [
    { id: 'flag', label: 'Matikan kotak rekomendasi', description: 'Baru dipasang tadi pagi. Ia ikut dimuat di tiap halaman.', glyph: 'filter' },
    { id: 'scale', label: 'Tambah server', description: 'Siap dalam lima menit. Rp40 juta sehari.', glyph: 'server' },
    { id: 'rollback', label: 'Kembali ke versi kemarin', description: 'Pesanan masih masuk selama databasenya diubah.', glyph: 'layers' },
    { id: 'region', label: 'Pindahkan sebagian pembeli', description: 'Ke server cadangan yang hari ini belum dipakai.', glyph: 'network' },
  ],
  effects: {
    flag: { uptime: 4, p95: -2.4, risk: 0, fatigue: -4 },
    scale: { uptime: 3, p95: -1.6, risk: 0, fatigue: 4 },
    rollback: { uptime: 5, p95: -3, risk: 30, fatigue: 14 },
    region: { uptime: 2, p95: 0.6, risk: 6, fatigue: 9 },
  },
  after: [
    { id: 'hilang', if: { selected_option_ids: { has: 'rollback' } }, tone: 'bad', say: 'Halamannya cepat lagi, dan 40 pesanan hilang saat databasenya diubah.', why: 'Versi kemarin memang stabil. Pesanan pagi ini tidak ada di dalamnya.' },
    { id: 'siap', if: { selected_option_ids: { all: ['flag', 'scale'] } }, tone: 'good', say: 'Promo dibuka tepat waktu dan halamannya tetap ringan sampai malam.', why: 'Satu langkah membuang bebannya, satu lagi menyiapkan ruang untuk pembeli baru.' },
    { id: 'ringan', if: { selected_option_ids: { has: 'flag' } }, tone: 'mixed', say: 'Halamannya kembali ringan. Di puncak promo, antreannya sempat dua menit.', why: 'Bebannya sudah hilang, tapi pembelinya datang tiga kali lipat.' },
    { id: 'sebentar', if: { selected_option_ids: { has: 'scale' } }, tone: 'mixed', say: 'Cepat selama dua puluh menit, lalu melambat lagi di puncak promo.', why: 'Servernya bertambah. Kotak yang memberatinya masih terpasang.' },
    { id: 'pindah', tone: 'bad', say: 'Pembeli yang dipindah menunggu enam detik. Separuhnya pergi.', why: 'Server yang belum dipakai hari ini perlu waktu untuk bangun.' },
  ],
};
