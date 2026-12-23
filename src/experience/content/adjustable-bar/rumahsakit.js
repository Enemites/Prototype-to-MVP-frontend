// CONTENT (example) · hospital night shift staffing.
export default {
  id: 'adjustable-bar-rumahsakit',
  module: 'adjustable-bar',
  label: 'Jadwal perawat',
  title: 'Bagi 24 perawat ke empat bangsal malam ini',
  context: 'Musim demam berdarah. IGD penuh dan ICU hampir penuh. Tiap baris menunjukkan akibat jumlah yang kamu beri.',
  prompt: 'Tarik pembatas untuk membagi perawat jaga.',
  unit: 'orang',
  proposal: 'jadwal malam yang biasa',
  budget_rule: { type: 'sum', limit: 24 },
  effect_curve: 'exponential_risk',
  variables: [
    { id: 'igd', label: 'IGD', min: 2, max: 24, step: 1, default: 7, thresholds: { tense: [5, 25], critical: [3, 25] }, levels: [[0, 'Pasien baru menunggu lebih dari dua jam'], [5, 'Menunggu sekitar satu jam'], [9, 'Menunggu sekitar 30 menit']] },
    { id: 'icu', label: 'ICU', min: 2, max: 24, step: 1, default: 7, thresholds: { tense: [6, 25], critical: [4, 25] }, levels: [[0, 'Satu perawat menjaga tiga pasien kritis'], [6, 'Satu perawat menjaga dua pasien'], [10, 'Satu perawat untuk tiap pasien']] },
    { id: 'anak', label: 'Bangsal anak', min: 1, max: 24, step: 1, default: 5, levels: [[0, 'Bel dijawab setelah 20 menit'], [4, 'Bel dijawab dalam 10 menit'], [7, 'Bel dijawab dalam 3 menit']] },
    { id: 'umum', label: 'Bangsal umum', min: 1, max: 24, step: 1, default: 5, levels: [[0, 'Obat malam terlambat dua jam'], [4, 'Obat malam terlambat sedikit'], [6, 'Obat malam tepat waktu']] },
  ],
};
