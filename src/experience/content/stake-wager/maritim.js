// CONTENT · Stake Wager — maritime logistics: how much fuel reserve to risk on a storm route.
// Pure data. No visuals.

export default {
  id: 'stake-wager-maritim',
  module: 'stake-wager',
  label: 'Logistik maritim',
  kicker: 'Logistik maritim',
  title: 'Seberapa yakin badainya akan lewat?',
  prompt: 'Kapalmu memotong lewat selat. Makin yakin kamu, makin sedikit solar cadangan untuk berputar.',

  timing: 'after',
  revisable: true,
  confidence: { min: 10, max: 100, start: 10 },
  risk_budget: { label: 'Solar cadangan', unit: 'ton', max: 40, step: 0.5, decimals: 1 },

  decision: { kicker: 'Keputusanmu', label: 'Lewat selat, berangkat jam enam sore', description: '31 jam lebih cepat daripada memutar.' },
  evidence: [
    { id: 'model', label: 'Prakiraan: 72% badainya bergeser', detail: 'Enam jam yang lalu', strength: 'strong' },
    { id: 'kapten', label: 'Kapal lain bilang masih aman', detail: 'Gelombang 2,5 meter', strength: 'medium' },
    { id: 'sejarah', label: 'Tahun lalu prakiraannya meleset dua kali', detail: 'Badainya berbalik arah', strength: 'against' },
  ],
  stake_options: [
    { id: 'cautious', label: 'Bisa putar balik', confidence: [10, 45], risk_budget: [2, 8], reward_multiplier: 1.1, penalty_multiplier: 0.5 },
    { id: 'medium', label: 'Cadangan tipis', confidence: [45, 70], risk_budget: [8, 18], reward_multiplier: 1.6, penalty_multiplier: 1.2 },
    { id: 'high', label: 'Tanpa putar balik', confidence: [70, 90], risk_budget: [18, 30], reward_multiplier: 2, penalty_multiplier: 1.8 },
    { id: 'all_in', label: 'Habis-habisan', confidence: [90, 100], risk_budget: [30, 40], reward_multiplier: 2.4, penalty_multiplier: 2.6 },
  ],
  after: [
    { id: 'habis', if: { confidence: { min: 90 } }, tone: 'bad', say: 'Badainya bergeser, tapi enam jam terlambat. Kapalmu kehabisan solar di tengah selat.', why: 'Kamu benar soal badainya. Yang tidak kamu sisakan adalah waktu.' },
    { id: 'nekat', if: { confidence: { min: 70 } }, tone: 'mixed', say: 'Badainya bergeser enam jam terlambat. Kapal menunggu di ombak, lalu sampai dengan tangki hampir kosong.', why: 'Prakiraan 72% masih menyisakan tiga dari sepuluh.' },
    { id: 'pas', if: { confidence: { min: 45 } }, tone: 'good', say: 'Badainya terlambat bergeser. Kapal sempat memutar sedikit dan tetap sampai lebih cepat sehari.', why: 'Cadangannya tipis, dan justru sebanyak itu yang terpakai.' },
    { id: 'aman', tone: 'mixed', say: 'Badainya bergeser. Kapal sampai dengan solar yang masih banyak dan untung yang kecil.', why: 'Buktinya lebih kuat daripada keyakinanmu.' },
  ],
};
