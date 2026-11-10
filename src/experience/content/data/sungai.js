// CONTENT (example) · river flood watch.
export default {
  id: 'data-sungai',
  module: 'data',
  label: 'Contoh · Siaga banjir',
  kicker: 'BPBD · pos pantau 03.00',
  title: 'Air Kali Raya naik',
  context: 'Hujan di hulu belum berhenti. Data inilah yang akan kamu bacakan ke camat sebelum memutuskan evakuasi.',
  data_points: [
    { id: 'tma', title: 'Tinggi muka air', display_mode: 'line_chart', unit: 'cm', series: [180, 195, 214, 236, 262, 288].map((value, i) => ({ label: ['22.00', '23.00', '00.00', '01.00', '02.00', '03.00'][i], value })), state_label: 'critical', source: 'arena', freshness: '5 menit lalu', note: 'Siaga 1 di 300 cm. Pada laju ini, tercapai sekitar 04.00.' },
    { id: 'hujan', title: 'Curah hujan hulu', display_mode: 'metric', value: '42 mm/jam', delta: 'tetap', state_label: 'warning', source: 'simulation', freshness: '15 menit lalu' },
    { id: 'warga', title: 'Warga di zona merah', display_mode: 'metric', value: '2.140', delta: '312 lansia', state_label: 'unknown', source: 'history', freshness: 'sensus 2025' },
  ],
};
