// CONTENT (neutral) · Stake Wager with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'stake-wager-platform',
  module: 'stake-wager',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Meja Taruhan',
  prompt: 'Semua nama adalah placeholder. Keputusan sudah di meja — dorong tumpukan chip sejauh keyakinanmu. Garis impas menunjukkan kapan taruhan merugi menurut perkiraanmu sendiri.',

  // Parameters
  timing: 'after', // before | after the decision
  revisable: true,
  confidence: { min: 0, max: 100, start: 30, step: 1 },
  risk_budget: { label: 'Sumber daya', unit: 'poin', max: 100 },

  // Content
  decision: { kicker: 'Keputusan yang kamu ambil', label: 'Opsi A', description: 'Ringkasan keputusan yang sedang dipertaruhkan.' },
  evidence: [
    { id: 'e1', label: 'Bukti 1', detail: 'Mendukung, sumber kuat', strength: 'strong' },
    { id: 'e2', label: 'Bukti 2', detail: 'Mendukung, sumber sedang', strength: 'medium' },
    { id: 'e3', label: 'Bukti 3', detail: 'Bertentangan', strength: 'against' },
  ],
  stake_options: [
    { id: 'cautious', label: 'Hati-hati', confidence: [0, 40], risk_budget: [5, 15], reward_multiplier: 1.2, penalty_multiplier: 0.6 },
    { id: 'medium', label: 'Sedang', confidence: [40, 65], risk_budget: [15, 30], reward_multiplier: 1.5, penalty_multiplier: 1 },
    { id: 'high', label: 'Tinggi', confidence: [65, 88], risk_budget: [30, 55], reward_multiplier: 1.8, penalty_multiplier: 1.4 },
    { id: 'all_in', label: 'All-in', confidence: [88, 100], risk_budget: [55, 100], reward_multiplier: 2.4, penalty_multiplier: 2.2 },
  ],

  // Rules
  justification: { required: false, options: ['Alasan 1', 'Alasan 2', 'Alasan 3'] },
};
