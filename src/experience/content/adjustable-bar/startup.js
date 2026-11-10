// CONTENT (example) · startup quarterly budget (same as the Runway arena beat).
export default {
  id: 'adjustable-bar-startup',
  module: 'adjustable-bar',
  label: 'Contoh · Anggaran startup',
  kicker: 'Startup · rapat anggaran kuartal',
  title: 'Rp 1,2 M untuk kuartal ini',
  context: 'Gudangku baru mendapat pendanaan tiga kali lipat. Setiap rupiah yang kamu taruh di satu pos adalah rupiah yang tidak ada di pos lain.',
  prompt: 'Tarik pembatas untuk membagi anggaran.',
  unit: 'jt',
  budget_rule: { type: 'sum', limit: 1200 },
  effect_curve: 'diminishing',
  variables: [
    { id: 'marketing', label: 'Pemasaran', hint: 'Traksi ↑ · tekanan pasar ↓', min: 0, max: 1200, step: 50, default: 400 },
    { id: 'engineering', label: 'Engineering', hint: 'Kualitas ↑', min: 0, max: 1200, step: 50, default: 400 },
    { id: 'support', label: 'Support', hint: 'Moral ↑ · pelanggan ↑', min: 0, max: 1200, step: 50, default: 200 },
    { id: 'reserve', label: 'Cadangan', hint: 'Runway ↑', min: 0, max: 1200, step: 50, default: 200, thresholds: { tense: [150, 1200], critical: [50, 1200] } },
  ],
};
