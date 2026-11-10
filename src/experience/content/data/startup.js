// CONTENT (example) · a startup's weekly numbers (shapes match the Runway arena).
export default {
  id: 'data-startup',
  module: 'data',
  label: 'Contoh · Metrik startup',
  kicker: 'Startup · rapat Senin pagi',
  title: 'Minggu ke-8 setelah rival masuk',
  context: 'Pendaftar melambat dua minggu berturut-turut, burn naik. Baca dulu meja ini sebelum rapat dimulai.',
  data_points: [
    { id: 'signup', title: 'Pendaftar mingguan', display_mode: 'line_chart', unit: 'UMKM', series: [88, 96, 112, 131, 140, 138, 129, 124].map((value, i) => ({ label: `M-${8 - i}`, value })), state_label: 'warning', source: 'arena', freshness: 'Senin 08.00', note: 'Puncak di M-4, turun sejak Gudangku membuka promo.' },
    { id: 'burn', title: 'Burn bulanan', display_mode: 'metric', value: 'Rp 410 jt', delta: '+6% MoM', state_label: 'critical', source: 'history', freshness: 'akhir bulan' },
    { id: 'runway', title: 'Runway', display_mode: 'metric', value: '7,0 bln', delta: '−0,4 bln', state_label: 'warning', source: 'simulation', freshness: 'langkah ini' },
    { id: 'share', title: 'Pangsa pasar', display_mode: 'bar_chart', unit: '%', series: [{ label: 'Kirimin', value: 38 }, { label: 'Gudangku', value: 31 }, { label: 'Lainnya', value: 31 }], state_label: 'predicted', source: 'ai', freshness: 'perkiraan' },
  ],
};
