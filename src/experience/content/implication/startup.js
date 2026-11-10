// CONTENT (example) · after a price war decision.
export default {
  id: 'implication-startup',
  module: 'implication',
  label: 'Contoh · Perang harga',
  kicker: 'Startup · dua minggu kemudian',
  source_action: { id: 'b2_promo', label: 'Balas perang harga' },
  headline: 'Pangsa bertahan, kas terbakar lebih cepat dari rencana.',
  causal_chain: ['Diskon 30%', 'Pelanggan kembali', 'Margin negatif', 'Runway memendek'],
  affected_variables: [
    { id: 'traction', label: 'Traksi', value: 46, delta: 8, good: 'up' },
    { id: 'runway', label: 'Runway', value: 5.6, delta: -1.4, min: 0, max: 12, unit: 'bln', good: 'up' },
    { id: 'morale', label: 'Moral tim', value: 61, delta: -6, good: 'up' },
  ],
  severity: 'high',
  reversibility: 'partial',
  follow_up_pressure: 'Investor meminta rencana keluar dari perang harga sebelum Jumat.',
  why: 'Perang harga membeli waktu dengan uang. Gudangku punya lebih banyak uang.',
};
