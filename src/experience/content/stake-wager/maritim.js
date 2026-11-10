// CONTENT · Stake Wager — maritime logistics: how much fuel reserve to risk on a storm route.
// Pure data. No visuals.

export default {
  id: 'stake-wager-maritim',
  module: 'stake-wager',
  label: 'Contoh · Logistik maritim',
  kicker: 'Logistik · kapal kontainer MV Arunika',
  title: 'Tetap lewat Selat Timur?',
  prompt: 'Kamu memutuskan memotong lewat Selat Timur meski ada peringatan badai. Seberapa yakin? Taruhannya cadangan BBM — makin yakin, makin tipis cadangan yang kamu sisakan untuk memutar.',

  timing: 'after',
  revisable: true,
  confidence: { min: 10, max: 100, start: 10 },
  risk_budget: { label: 'Cadangan BBM', unit: 'ton', max: 40, step: 0.5, decimals: 1 },

  decision: { kicker: 'Keputusanmu', label: 'Rute Selat Timur, berangkat 18.00', description: 'Hemat 31 jam dibanding memutar lewat selatan — jika badai bergeser sesuai model.' },
  evidence: [
    { id: 'model', label: 'Model cuaca: 72% badai bergeser ke utara', detail: 'BMKG, pembaruan 6 jam lalu', strength: 'strong' },
    { id: 'kapten', label: 'Laporan kapal lain di selat', detail: 'Gelombang 2,5 m, masih aman', strength: 'medium' },
    { id: 'sejarah', label: 'Dua kali tahun lalu model meleset', detail: 'Badai berbalik arah dalam 12 jam', strength: 'against' },
    { id: 'asuransi', label: 'Klausul asuransi cuaca', detail: 'Tidak menanggung bila peringatan diabaikan', strength: 'against' },
  ],
  stake_options: [
    { id: 'cautious', label: 'Cadangan penuh', confidence: [10, 45], risk_budget: [2, 8], reward_multiplier: 1.1, penalty_multiplier: 0.5, hint: 'Sisakan BBM untuk memutar kapan saja.' },
    { id: 'medium', label: 'Cadangan tipis', confidence: [45, 70], risk_budget: [8, 18], reward_multiplier: 1.6, penalty_multiplier: 1.2 },
    { id: 'high', label: 'Tanpa putar balik', confidence: [70, 90], risk_budget: [18, 30], reward_multiplier: 2, penalty_multiplier: 1.8 },
    { id: 'all_in', label: 'Kejar jadwal', confidence: [90, 100], risk_budget: [30, 40], reward_multiplier: 2.4, penalty_multiplier: 2.6 },
  ],
  justification: {
    required: false,
    options: ['Model cuaca terbaru cukup kuat', 'Jadwal pelabuhan tidak bisa mundur', 'Laporan kapal lain menenangkan', 'Saya belum yakin, tapi waktu mendesak'],
  },
};
