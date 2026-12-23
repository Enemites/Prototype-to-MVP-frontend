// CONTENT (example) · startup quarterly budget (same as the Runway arena beat).
export default {
  id: 'adjustable-bar-startup',
  module: 'adjustable-bar',
  label: 'Anggaran startup',
  title: 'Bagi Rp 1,2 M untuk kuartal ini',
  context: 'Gudangku baru dapat pendanaan tiga kali lipat. Tiap baris menunjukkan apa yang terjadi dengan jumlah yang kamu beri.',
  prompt: 'Tarik pembatas untuk membagi anggaran.',
  unit: 'jt',
  proposal: 'usulan tim keuangan',
  budget_rule: { type: 'sum', limit: 1200 },
  effect_curve: 'diminishing',
  variables: [
    { id: 'marketing', label: 'Pemasaran', min: 0, max: 1200, step: 50, default: 400, levels: [[0, 'Pelanggan baru berhenti datang'], [150, '60 pelanggan baru per pekan'], [400, '110 per pekan'], [650, '130 per pekan, hasilnya mulai seret']] },
    { id: 'engineering', label: 'Engineering', min: 0, max: 1200, step: 50, default: 400, levels: [[0, 'Bug pesanan ganda tidak diperbaiki'], [200, 'Bug selesai dalam enam pekan'], [400, 'Bug selesai dalam dua pekan']] },
    { id: 'support', label: 'Layanan pelanggan', min: 0, max: 1200, step: 50, default: 200, levels: [[0, 'Tiket dijawab setelah tiga hari'], [150, 'Dijawab dalam sehari'], [300, 'Dijawab dalam dua jam']] },
    { id: 'reserve', label: 'Cadangan', min: 0, max: 1200, step: 50, default: 200, thresholds: { tense: [150, 1201], critical: [50, 1201] }, levels: [[0, 'Satu bulan sepi langsung menghentikan gaji'], [100, 'Cukup untuk satu bulan sepi'], [200, 'Cukup untuk dua bulan sepi']] },
  ],
};
