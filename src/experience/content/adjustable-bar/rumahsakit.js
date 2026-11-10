// CONTENT (example) · hospital night shift staffing.
export default {
  id: 'adjustable-bar-rumahsakit',
  module: 'adjustable-bar',
  label: 'Contoh · Jadwal perawat',
  kicker: 'Rumah sakit · shift malam',
  title: '24 perawat untuk empat bangsal',
  context: 'Musim DBD: IGD penuh, ICU hampir penuh. Bangsal mana yang kamu rela tipiskan malam ini?',
  prompt: 'Tarik pembatas untuk membagi perawat jaga.',
  unit: 'orang',
  budget_rule: { type: 'sum', limit: 24 },
  effect_curve: 'exponential_risk',
  variables: [
    { id: 'igd', label: 'IGD', hint: 'Waktu tunggu ↓', min: 2, max: 24, step: 1, default: 7, thresholds: { tense: [5, 24], critical: [3, 24] } },
    { id: 'icu', label: 'ICU', hint: 'Keselamatan ↑', min: 2, max: 24, step: 1, default: 7, thresholds: { tense: [6, 24], critical: [4, 24] } },
    { id: 'anak', label: 'Bangsal anak', hint: 'Kepuasan keluarga ↑', min: 1, max: 24, step: 1, default: 5 },
    { id: 'umum', label: 'Bangsal umum', hint: 'Kelelahan staf ↓', min: 1, max: 24, step: 1, default: 5 },
  ],
};
