// CONTENT · Voting — startup: the founding team ranks the next growth channel.
// Pure data: who sits at the table, what each has said, the rule. No visuals.

export default {
  id: 'voting-startup',
  module: 'voting',
  label: 'Startup',
  kicker: 'Startup · rapat arah kuartal',
  title: 'Jalur penjualan mana yang didanai kuartal ini?',
  prompt: 'Uangnya cukup untuk dua jalur, jadi setiap orang memilih dua. Pilihan pertama bernilai lebih besar.',

  ballot_type: 'ranked',
  rank_depth: 2,
  quorum: { ratio: 0.6 },
  tie_breaker: 'chair',
  challenge_allowed: false,

  user: { id: 'ceo', name: 'Kamu', role: 'CEO' },
  options: [
    { id: 'ch_content', label: 'Konten & SEO' },
    { id: 'ch_partner', label: 'Kemitraan distributor' },
    { id: 'ch_ads', label: 'Iklan berbayar' },
    { id: 'ch_sales', label: 'Penjualan langsung', status_quo: true },
  ],
  actors: [
    { id: 'cto', name: 'Dimas', presents: 'm', role: 'CTO', initials: 'DM', lean: ['ch_content', 'ch_partner', 'ch_sales'], certainty: 0.8 },
    { id: 'cmo', name: 'Sinta', presents: 'f', role: 'Kepala growth', initials: 'SN', lean: ['ch_ads', 'ch_content', 'ch_partner'], certainty: 0.9 },
    { id: 'coo', name: 'Raka', presents: 'm', role: 'COO', initials: 'RK', lean: ['ch_partner', 'ch_sales', 'ch_content'], certainty: 0.45, sway: { ch_content: 'ch_content', ch_ads: 'ch_ads', ch_sales: 'ch_sales' } },
    { id: 'cfo', name: 'Maya', presents: 'f', role: 'Keuangan', initials: 'MY', lean: ['ch_sales', 'ch_partner', 'ch_content'], certainty: 0.6, vote: ['ch_partner', 'ch_sales', 'ch_content'] },
    { id: 'adv', name: 'Pak Hadi', presents: 'm', role: 'Penasihat', initials: 'PH', lean: ['ch_partner', 'ch_content', 'ch_ads'], certainty: 0.7 },
  ],
  discussion_state: {
    arguments: [
      { actor_id: 'cto', option_id: 'ch_content', text: 'Konten murah. Butuh tiga bulan, tapi setelah itu biaya per pelanggan turun terus.' },
      { actor_id: 'cmo', option_id: 'ch_ads', text: 'Iklan memberi pelanggan minggu depan, sebelum rapat dengan investor.' },
      { actor_id: 'coo', text: 'Saya condong ke distributor, tapi saya ikut prioritas CEO kalau sudah jelas.' },
      { actor_id: 'cfo', option_id: 'ch_sales', text: 'Penjualan langsung paling mudah diukur. Distributor meminta potongan 18%.' },
      { actor_id: 'adv', option_id: 'ch_partner', text: 'Distributor membuka tiga kota sekaligus tanpa menambah tim.' },
    ],
  },
  after: [
    { id: 'kalah', if: { 'votes.0.option_id': 'ch_sales' }, tone: 'mixed', say: 'Kamu kalah suara. Dananya pergi ke distributor.', why: 'Maya bicara soal penjualan langsung, lalu memilih distributor.' },
    { id: 'konten', if: { result_option_id: 'ch_content' }, tone: 'good', say: 'Tiga bulan sepi, lalu pelanggan datang sendiri lewat pencarian.', why: 'Raka ikut pilihan pertamamu, dan itu cukup untuk menang.' },
    { id: 'iklan', if: { result_option_id: 'ch_ads' }, tone: 'mixed', say: 'Pelanggan ramai minggu depan, lalu berhenti begitu anggaran iklannya habis.', why: 'Suaranya seri, dan kamu yang memutuskan.' },
    { id: 'mitra', tone: 'good', say: 'Tiga kota terbuka sekaligus. Distributor mengambil 18% dari setiap penjualan.', why: 'Pak Hadi dan Raka sudah condong ke sana sejak awal.' },
  ],
};
