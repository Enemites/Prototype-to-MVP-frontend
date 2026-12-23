// CONTENT (example) · Engineering — production incident, pick up to two mitigations.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'selection-insiden',
  module: 'selection',
  label: 'Insiden produksi',
  kicker: 'Engineering · on-call',
  title: 'Checkout melambat. Apa yang kamu lakukan dulu?',
  prompt: 'Sejak rilis pagi, halaman bayar butuh 1,8 detik. Promo mulai 30 menit lagi, dan timnya hanya sempat dua langkah.',

  selection_mode: 'multi',
  required: true,
  constraints: { min: 1, max: 2 },

  vitals: [
    { id: 'uptime', label: 'Ketersediaan', unit: '%', value: 96.2, min: 90, max: 100, decimals: 1, danger: { below: 97 } },
    { id: 'p95', label: 'Waktu muat', unit: 'ms', value: 1800, min: 200, max: 3000, danger: { above: 1500 }, invert: true },
    { id: 'risk', label: 'Risiko data', unit: '', value: 22, min: 0, max: 100, danger: { above: 60 }, invert: true },
    { id: 'fatigue', label: 'Beban tim', unit: '', value: 58, min: 0, max: 100, danger: { above: 80 }, invert: true },
  ],
  options: [
    {
      id: 'scale',
      kicker: 'Kapasitas',
      label: 'Tambah server tiga kali lipat',
      description: 'Antrean cepat turun, tetapi penyebabnya tetap ada.',
      hint: 'Halaman lebih cepat dalam lima menit. Tagihan server naik Rp 40 juta per hari.',
      tags: ['+Rp 40 jt/hari', '5 menit'],
      glyph: 'server',
    },
    {
      id: 'flag',
      kicker: 'Fitur',
      label: 'Matikan kotak rekomendasi',
      description: 'Kotak baru ini meminta data tiga kali di setiap halaman.',
      hint: 'Beban turun tanpa rilis baru. Penjualan dari rekomendasi berhenti selama kotaknya mati.',
      tags: ['tanpa rilis baru', '2 menit'],
      glyph: 'filter',
    },
    {
      id: 'rollback',
      kicker: 'Rilis',
      label: 'Kembali ke versi kemarin',
      description: 'Versi terakhir yang stabil, termasuk bentuk databasenya.',
      hint: 'Paling cepat memulihkan halaman, tetapi database pesanan harus diubah saat pesanan masih masuk.',
      tags: ['ubah database', '15 menit'],
      glyph: 'layers',
    },
    {
      id: 'region',
      kicker: 'Lalu lintas',
      label: 'Alihkan 30% ke server cadangan',
      description: 'Server cadangan belum pernah dipakai hari ini.',
      hint: 'Beban terbagi, tetapi pengguna yang dialihkan menunggu lebih lama di awal.',
      tags: ['lambat di awal', '10 menit'],
      glyph: 'network',
    },
    {
      id: 'hotfix',
      kicker: 'Kode',
      label: 'Perbaiki kodenya sekarang',
      description: 'Menyentuh penyebabnya: tiga baris di layanan pesanan.',
      tags: [],
      glyph: 'cpu',
    },
  ],
  effects: {
    scale: { uptime: 1.6, p95: -650, risk: 0, fatigue: 4 },
    flag: { uptime: 1.1, p95: -480, risk: -2, fatigue: -4 },
    rollback: { uptime: 2.6, p95: -1050, risk: 24, fatigue: 14 },
    region: { uptime: 1.4, p95: 180, risk: 6, fatigue: 9 },
    hotfix: { uptime: 2.2, p95: -1200, risk: 8, fatigue: 6 },
  },
  disabled_state: { hotfix: 'Perlu diperiksa dua orang, dan orang kedua sedang menangani gangguan lain.' },
};
