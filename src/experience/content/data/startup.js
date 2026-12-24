// CONTENT (example) · a startup's weekly numbers (shapes match the Runway arena).
export default {
  id: 'data-startup',
  module: 'data',
  label: 'Metrik startup',
  title: 'Apa yang berubah di pekan kedelapan?',
  context: 'Pesaingmu, Gudangku, membuka promo empat pekan lalu.',
  data_points: [
    { id: 'signup', title: 'Pendaftar per pekan', display_mode: 'line_chart', unit: 'UMKM', series: [88, 96, 112, 131, 140, 138, 129, 124].map((value, i) => ({ label: `Pekan ${i + 1}`, value })), state_label: 'warning', source: 'arena', freshness: 'Senin 08.00', note: 'Puncaknya 140 di pekan kelima.' },
    { id: 'burn', title: 'Pengeluaran per bulan', display_mode: 'metric', value: 'Rp 410 jt', delta: '+6% dari bulan lalu', state_label: 'critical', source: 'history', freshness: 'akhir bulan' },
    { id: 'runway', title: 'Umur kas', display_mode: 'metric', value: '7,0 bulan', delta: '−0,4 bulan', state_label: 'warning', source: 'simulation', freshness: 'pekan ini' },
    { id: 'share', title: 'Pangsa pasar', display_mode: 'bar_chart', unit: '%', series: [{ label: 'Kirimin', value: 38 }, { label: 'Gudangku', value: 31 }, { label: 'Lainnya', value: 31 }], state_label: 'predicted', source: 'ai', freshness: 'perkiraan' },
  ],
  question: {
    ask: 'Apa yang terjadi pada pendaftar sejak promo itu?',
    options: [
      { id: 'drop', label: 'Turun sekitar 11%' },
      { id: 'slow', label: 'Tetap naik, lebih pelan' },
      { id: 'flat', label: 'Tidak banyak berubah' },
    ],
    answer: 'drop',
    look: 'signup',
    why: 'Pendaftar berhenti di 140 pada pekan kelima, lalu turun tiga pekan berturut-turut sampai 124.',
  },
  quiz: true,
  after: [
    { id: 'tepat', if: { 'answer.correct': true }, tone: 'good', say: 'Betul, pendaftarnya turun 11%.', why: 'Pendaftar berhenti di 140 pada pekan kelima, lalu turun tiga pekan berturut-turut sampai 124.' },
    { id: 'meleset', tone: 'mixed', say: 'Bukan itu, pendaftarnya turun 11%.', why: 'Pendaftar berhenti di 140 pada pekan kelima, lalu turun tiga pekan berturut-turut sampai 124.' },
  ],
};
