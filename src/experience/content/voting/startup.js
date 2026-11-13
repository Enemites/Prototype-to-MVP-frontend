// CONTENT · Voting — startup: the founding team ranks the next growth channel.
// Pure data: who sits at the table, what each has said, the rule. No visuals.

export default {
  id: 'voting-startup',
  module: 'voting',
  label: 'Contoh · Startup',
  kicker: 'Startup · rapat arah kuartal',
  title: 'Channel mana yang didanai kuartal ini?',
  prompt: 'Runway tujuh bulan, hanya cukup untuk dua channel. Tim pendiri mengurutkan pilihan; poin Borda menentukan. Urutanmu sebagai CEO juga dihitung — dan Raka biasanya mengikuti pilihan pertamamu.',

  ballot_type: 'ranked',
  rank_depth: 3,
  quorum: { ratio: 0.6 },
  tie_breaker: { rule: 'status_quo', option_id: 'ch_sales' },
  challenge_allowed: false,

  user: { id: 'ceo', name: 'Kamu', role: 'CEO' },
  options: [
    { id: 'ch_content', kicker: 'Channel', label: 'Konten & SEO' },
    { id: 'ch_partner', kicker: 'Channel', label: 'Kemitraan distributor' },
    { id: 'ch_ads', kicker: 'Channel', label: 'Iklan berbayar' },
    { id: 'ch_sales', kicker: 'Channel', label: 'Sales langsung', status_quo: true },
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
      { actor_id: 'cto', option_id: 'ch_content', text: 'Konten murah dan menumpuk. Butuh tiga bulan, tapi biaya per pelanggan turun terus.' },
      { actor_id: 'cmo', option_id: 'ch_ads', text: 'Iklan memberi angka minggu depan. Dewan butuh traksi sebelum rapat.' },
      { actor_id: 'coo', text: 'Saya condong ke distributor, tapi saya ikut prioritas CEO kalau sudah jelas.' },
      { actor_id: 'cfo', option_id: 'ch_sales', text: 'Sales langsung paling terukur. Distributor memotong margin 18%.' },
      { actor_id: 'adv', option_id: 'ch_partner', text: 'Distributor membuka tiga kota sekaligus tanpa menambah tim.' },
    ],
  },
};
