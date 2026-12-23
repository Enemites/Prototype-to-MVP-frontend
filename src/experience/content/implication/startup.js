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
  replies: [
    { id: 'naik', label: 'Naikkan harga hari Kamis' },
    { id: 'ongkir', label: 'Harga normal, ongkir gratis' },
    { id: 'tahan', label: 'Tahan diskon dua pekan lagi' },
  ],
  why: 'Gudangku punya uang lebih banyak, jadi mereka sanggup menahan harga ini lebih lama darimu.',
  after: [
    { id: 'naik', if: { reply: 'naik' }, tone: 'mixed', say: 'Separuh pelanggan pergi lagi, tapi kasmu berhenti bocor.', why: 'Harganya naik sekaligus, tanpa alasan untuk tinggal.' },
    { id: 'ongkir', if: { reply: 'ongkir' }, tone: 'good', say: 'Pelanggan besar bertahan, dan tiap pesanan untung lagi.', why: 'Mereka menghitung ongkir lebih dulu daripada harga.' },
    { id: 'tahan', tone: 'bad', say: 'Gudangku juga menahan harganya. Uangmu tinggal untuk tiga bulan.', why: 'Mereka punya uang tiga kali lebih banyak untuk perang ini.' },
  ],
};
