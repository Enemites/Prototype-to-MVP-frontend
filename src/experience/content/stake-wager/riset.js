// CONTENT · Stake Wager — investment research: an analyst stakes credibility on a call.
// Pure data. No visuals.

export default {
  id: 'stake-wager-riset',
  module: 'stake-wager',
  label: 'Riset investasi',
  kicker: 'Riset investasi',
  title: 'Seberapa yakin usaha pupuk ini balik modal setahun lagi?',
  prompt: 'Kamu yang memberi saran ke pemilik uang. Makin yakin kamu, makin besar nama baikmu yang ikut dipasang.',

  timing: 'before',
  revisable: true,
  confidence: { min: 0, max: 100, start: 0 },
  risk_budget: { label: 'Nama baik', unit: 'poin', max: 100, step: 1 },

  decision: { kicker: 'Saranmu', label: 'Lumbung balik modal dalam setahun', description: 'Kalau benar, uangnya masuk ke sini.' },
  evidence: [
    { id: 'rev', label: 'Penjualannya naik 11% tiap bulan', detail: 'Enam bulan berturut-turut', strength: 'strong' },
    { id: 'margin', label: 'Untung per karung ikut naik', detail: 'Setelah pindah gudang', strength: 'medium' },
    { id: 'churn', label: 'Petani yang berhenti makin banyak', detail: 'Dari 4% jadi 7%', strength: 'against' },
  ],
  stake_options: [
    { id: 'hedge', label: 'Ragu', confidence: [0, 35], risk_budget: [5, 12], reward_multiplier: 1.2, penalty_multiplier: 0.6 },
    { id: 'lean', label: 'Condong iya', confidence: [35, 60], risk_budget: [12, 25], reward_multiplier: 1.5, penalty_multiplier: 1 },
    { id: 'firm', label: 'Yakin', confidence: [60, 85], risk_budget: [25, 45], reward_multiplier: 1.8, penalty_multiplier: 1.4 },
    { id: 'conviction', label: 'Pasang semuanya', confidence: [85, 100], risk_budget: [45, 80], reward_multiplier: 2.2, penalty_multiplier: 2.5 },
  ],
  after: [
    { id: 'semua', if: { confidence: { min: 85 } }, tone: 'bad', say: 'Baru balik modal di bulan ke-14. Dua bulan itu cukup untuk membuat namamu dihindari.', why: 'Arahnya benar, tanggalnya meleset, dan kamu memasang semuanya pada tanggal.' },
    { id: 'yakin', if: { confidence: { min: 60 } }, tone: 'mixed', say: 'Baru balik modal di bulan ke-14. Sebagian uang sudah ditarik duluan.', why: 'Petani yang berhenti ternyata memperlambat semuanya.' },
    { id: 'condong', if: { confidence: { min: 35 } }, tone: 'good', say: 'Balik modal di bulan ke-14. Pemilik uang bilang kamu satu-satunya yang menyebut kemungkinan telat.', why: 'Dua bukti mendukung, satu menahan. Keyakinanmu ikut menahan.' },
    { id: 'ragu', tone: 'mixed', say: 'Balik modal di bulan ke-14, dengan uang orang lain. Punya pemilikmu sudah dialihkan.', why: 'Dua dari tiga buktinya mendukung.' },
  ],
};
