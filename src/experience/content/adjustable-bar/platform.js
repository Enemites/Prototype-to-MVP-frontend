// CONTENT (neutral) · Adjustable Bar with placeholders only.
export default {
  id: 'adjustable-bar-platform',
  module: 'adjustable-bar',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Bagi 100 satuan ke empat pos',
  context: 'Semua nama adalah placeholder. Yang terlihat hanyalah cara menakar: tarik pembatas, lihat akibat tiap pos, lalu tahan untuk memutuskan.',
  prompt: 'Tarik pembatas untuk membagi sumber daya.',
  unit: 'satuan',
  budget_rule: { type: 'sum', limit: 100 },
  effect_curve: 'linear',
  variables: [
    { id: 'a', label: 'Pos A', hint: 'Variabel X ↑', min: 0, max: 100, step: 5, default: 25, thresholds: { tense: [10, 60], critical: [5, 75] } },
    { id: 'b', label: 'Pos B', hint: 'Variabel Y ↑', min: 0, max: 100, step: 5, default: 25 },
    { id: 'c', label: 'Pos C', hint: 'Variabel Z ↑', min: 0, max: 100, step: 5, default: 25 },
    { id: 'd', label: 'Cadangan', hint: 'Waktu ↑', min: 0, max: 100, step: 5, default: 25, thresholds: { tense: [10, 100], critical: [5, 100] } },
  ],
};
