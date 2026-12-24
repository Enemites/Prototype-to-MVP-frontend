// CONTENT (example) · river flood watch.
export default {
  id: 'data-sungai',
  module: 'data',
  label: 'Siaga banjir',
  title: 'Seberapa cepat Kali Raya naik?',
  context: 'Tanggul meluap di ketinggian 300 cm. Kamu akan menelepon camat setelah ini.',
  data_points: [
    { id: 'tma', title: 'Tinggi air', display_mode: 'line_chart', unit: 'cm', series: [180, 195, 214, 236, 262, 288].map((value, i) => ({ label: ['22.00', '23.00', '00.00', '01.00', '02.00', '03.00'][i], value })), state_label: 'critical', source: 'arena', freshness: '5 menit lalu', note: 'Dalam satu jam terakhir naik 26 cm.' },
    { id: 'hujan', title: 'Curah hujan hulu', display_mode: 'metric', value: '42 mm/jam', delta: 'belum turun sejak 01.00', state_label: 'warning', source: 'simulation', freshness: '15 menit lalu' },
    { id: 'warga', title: 'Warga di zona merah', display_mode: 'metric', value: '2.140', delta: '312 di antaranya lansia', state_label: 'unknown', source: 'history', freshness: 'sensus 2025' },
  ],
  question: {
    ask: 'Berapa lama lagi air mencapai 300 cm?',
    options: [
      { id: 'half', label: 'Sekitar 30 menit' },
      { id: 'one', label: 'Sekitar 1 jam' },
      { id: 'two', label: 'Lebih dari 2 jam' },
    ],
    answer: 'half',
    look: 'tma',
    why: 'Sisa 12 cm dan airnya naik 26 cm per jam, jadi camat harus ditelepon sekarang.',
  },
  quiz: true,
  after: [
    { id: 'tepat', if: { 'answer.correct': true }, tone: 'good', say: 'Betul, sekitar setengah jam lagi.', why: 'Sisa 12 cm dan airnya naik 26 cm per jam, jadi camat harus ditelepon sekarang.' },
    { id: 'meleset', tone: 'mixed', say: 'Waktunya lebih sempit dari itu.', why: 'Sisa 12 cm dan airnya naik 26 cm per jam, jadi camat harus ditelepon sekarang.' },
  ],
};
