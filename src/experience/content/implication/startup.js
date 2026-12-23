// CONTENT (example) · after a price war decision.
export default {
  id: 'implication-startup',
  module: 'implication',
  label: 'Perang harga',
  source_action: { id: 'b2_promo', label: 'Ikut menurunkan harga' },
  headline: 'Pelanggan kembali. Umur kas berkurang 1,4 bulan.',
  causal_chain: ['Harga turun 30%', 'Pelanggan yang pindah ke Gudangku kembali', 'Tiap pesanan sekarang rugi Rp 4.000', 'Kas terpakai lebih cepat'],
  affected_variables: [
    { id: 'traction', label: 'Pelanggan aktif', value: 46, delta: 8, unit: '%', good: 'up', why: 'Sebagian besar pelanggan lama mencoba lagi' },
    { id: 'runway', label: 'Umur kas', value: 5.6, delta: -1.4, min: 0, max: 12, unit: 'bln', good: 'up', why: 'Diskon dibayar dari kas selama dua pekan' },
    { id: 'morale', label: 'Tenaga tim', value: 61, delta: -6, unit: '%', good: 'up', why: 'Pesanan naik, jumlah orang tetap' },
  ],
  severity: 'high',
  reversibility: 'partial',
  follow_up_pressure: 'Investor meminta rencana menaikkan harga lagi sebelum Jumat.',
  why: 'Gudangku punya uang lebih banyak, jadi mereka sanggup menahan harga ini lebih lama darimu.',
};
