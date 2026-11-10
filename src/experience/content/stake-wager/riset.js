// CONTENT · Stake Wager — investment research: an analyst stakes credibility on a call.
// Pure data. No visuals.

export default {
  id: 'stake-wager-riset',
  module: 'stake-wager',
  label: 'Contoh · Riset investasi',
  kicker: 'Keuangan · komite investasi pagi',
  title: 'Berapa kredibilitas yang kamu pertaruhkan?',
  prompt: 'Sebelum komite memutuskan, kamu menyatakan prediksi: Lumbung (startup agritek) mencapai titik impas dalam 12 bulan. Kredibilitasmu sebagai analis ikut dipertaruhkan. Tetapkan keyakinanmu dari bukti yang ada.',

  timing: 'before',
  revisable: true,
  confidence: { min: 0, max: 100, start: 0 },
  risk_budget: { label: 'Kredibilitas analis', unit: 'poin', max: 100, step: 1 },

  decision: { kicker: 'Prediksi yang akan kamu ajukan', label: 'Lumbung impas dalam 12 bulan', description: 'Bila benar, komite masuk di putaran Seri A; bila salah, dana dialihkan.' },
  evidence: [
    { id: 'rev', label: 'Pendapatan tumbuh 11% per bulan', detail: '6 bulan berturut-turut', strength: 'strong' },
    { id: 'churn', label: 'Churn petani naik ke 7%', detail: 'Dua kuartal terakhir', strength: 'against' },
    { id: 'margin', label: 'Margin kotor naik 4 poin', detail: 'Setelah negosiasi gudang', strength: 'medium' },
    { id: 'harga', label: 'Harga pupuk diprediksi naik', detail: 'Analis pihak ketiga, satu sumber', strength: 'weak' },
  ],
  stake_options: [
    { id: 'hedge', label: 'Berhati-hati', confidence: [0, 35], risk_budget: [5, 12], reward_multiplier: 1.2, penalty_multiplier: 0.6 },
    { id: 'lean', label: 'Condong', confidence: [35, 60], risk_budget: [12, 25], reward_multiplier: 1.5, penalty_multiplier: 1 },
    { id: 'firm', label: 'Yakin', confidence: [60, 85], risk_budget: [25, 45], reward_multiplier: 1.8, penalty_multiplier: 1.4 },
    { id: 'conviction', label: 'Taruhan reputasi', confidence: [85, 100], risk_budget: [45, 80], reward_multiplier: 2.2, penalty_multiplier: 2.5 },
  ],
  justification: {
    required: true,
    options: ['Pertumbuhan pendapatan konsisten', 'Margin membaik lebih cepat dari biaya', 'Churn masih bisa ditekan', 'Belum cukup data, tapi arahnya benar'],
  },
};
