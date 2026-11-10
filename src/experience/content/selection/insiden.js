// CONTENT (example) · Engineering — production incident, pick up to two mitigations.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'selection-insiden',
  module: 'selection',
  label: 'Contoh · Insiden produksi',
  kicker: 'Engineering · on-call',
  title: 'Checkout melambat sejak rilis 4.12',
  prompt: 'p95 checkout naik ke 1,8 detik dan uptime turun. Kamu punya 30 menit sebelum promo jam 12. Pilih paling banyak dua langkah mitigasi.',

  selection_mode: 'multi',
  required: true,
  constraints: { min: 1, max: 2 },

  vitals: [
    { id: 'uptime', label: 'Ketersediaan', unit: '%', value: 96.2, min: 90, max: 100, decimals: 1, danger: { below: 97 } },
    { id: 'p95', label: 'Latensi p95', unit: 'ms', value: 1800, min: 200, max: 3000, danger: { above: 1500 }, invert: true },
    { id: 'risk', label: 'Risiko data', unit: 'idx', value: 22, min: 0, max: 100, danger: { above: 60 }, invert: true },
    { id: 'fatigue', label: 'Beban tim', unit: 'idx', value: 58, min: 0, max: 100, danger: { above: 80 }, invert: true },
  ],
  options: [
    {
      id: 'scale',
      kicker: 'Kapasitas',
      label: 'Autoscale 3× pod checkout',
      description: 'Tambah replika sampai antrean turun. Cepat, tapi menutupi gejala.',
      hint: 'Latensi turun dalam lima menit — tagihan cloud naik dan query lambatnya tetap ada.',
      tags: ['+Rp 40 jt/hari', '5 menit'],
      glyph: 'server',
    },
    {
      id: 'flag',
      kicker: 'Feature flag',
      label: 'Matikan widget rekomendasi',
      description: 'Widget baru memanggil layanan katalog tiga kali per halaman.',
      hint: 'Beban turun tanpa deploy. Tim growth akan bertanya ke mana konversinya.',
      tags: ['tanpa deploy', '2 menit'],
      glyph: 'filter',
    },
    {
      id: 'rollback',
      kicker: 'Rilis',
      label: 'Rollback ke 4.11',
      description: 'Kembali ke rilis terakhir yang stabil, termasuk migrasi skemanya.',
      hint: 'Paling bersih untuk latensi — tapi migrasi mundur menyentuh tabel pesanan yang sedang ditulis.',
      tags: ['migrasi mundur', '15 menit'],
      glyph: 'layers',
    },
    {
      id: 'region',
      kicker: 'Trafik',
      label: 'Alihkan 30% ke region cadangan',
      description: 'Region cadangan dingin; cache-nya kosong.',
      hint: 'Beban terbagi, tapi pengguna di region cadangan menunggu cache hangat.',
      tags: ['cache dingin', '10 menit'],
      glyph: 'network',
    },
    {
      id: 'hotfix',
      kicker: 'Kode',
      label: 'Hotfix query N+1 langsung',
      description: 'Perbaikan sebenarnya. Tiga baris kode di layanan pesanan.',
      tags: ['akar masalah'],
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
  disabled_state: { hotfix: 'Butuh review dua orang — reviewer kedua sedang menangani insiden lain.' },
};
