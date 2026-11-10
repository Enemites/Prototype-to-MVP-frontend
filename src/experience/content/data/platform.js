// CONTENT (neutral) · Data with placeholders only.
const wave = [40, 44, 47, 52, 58, 55, 61, 66];
export default {
  id: 'data-platform',
  module: 'data',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Keadaan sebelum memutuskan',
  context: 'Semua nama adalah placeholder. Setiap data point adalah instrumen di meja: satu angka besar atau satu seri, label keadaan, sumber, dan kesegaran.',
  display_mode: 'custom',
  visibility_rule: 'all',
  data_points: [
    { id: 'x', title: 'Variabel X', display_mode: 'metric', value: '72', delta: '+4 sejak tadi', state_label: 'stable', source: 'arena', freshness: 'langkah ini' },
    { id: 'y', title: 'Variabel Y', display_mode: 'line_chart', unit: 'satuan', series: wave.map((value, i) => ({ label: `T${i + 1}`, value })), state_label: 'warning', source: 'simulation', freshness: '2 langkah lalu', note: 'Naik terus sejak T4; jika berlanjut, melewati ambang di T10.' },
    { id: 'z', title: 'Variabel Z', display_mode: 'bar_chart', unit: '%', series: [{ label: 'A', value: 34 }, { label: 'B', value: 51 }, { label: 'C', value: 15 }], state_label: 'predicted', source: 'ai', freshness: 'perkiraan' },
    { id: 'w', title: 'Variabel W', display_mode: 'metric', value: '9%', delta: '−3 poin', state_label: 'critical', source: 'history', freshness: 'kemarin' },
  ],
};
