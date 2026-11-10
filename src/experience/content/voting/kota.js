// CONTENT · Voting — city governance: a flood-policy vote where any faction may veto.
// Pure data: factions, what they say, the rule. No visuals.

export default {
  id: 'voting-kota',
  module: 'voting',
  label: 'Contoh · Tata kelola kota',
  kicker: 'Simulasi tata kelola · sidang darurat banjir',
  title: 'Kebijakan banjir sebelum musim hujan',
  prompt: 'Enam fraksi dewan kota, satu suara masing-masing, dan setiap fraksi memegang satu veto. Opsi yang diveto gugur. Kamu memimpin sidang: suaramu dan vetomu juga dihitung.',

  ballot_type: 'veto',
  quorum: { min: 5, label: 'lima dari tujuh kursi' },
  tie_breaker: 'chair',
  challenge_allowed: true,

  user: { id: 'ketua', name: 'Kamu', role: 'Ketua dewan' },
  options: [
    { id: 'tanggul', kicker: 'Kebijakan', label: 'Tanggul pesisir', glyph: 'waves' },
    { id: 'relokasi', kicker: 'Kebijakan', label: 'Relokasi bertahap', glyph: 'home' },
    { id: 'drainase', kicker: 'Kebijakan', label: 'Drainase & sumur resapan', glyph: 'droplets' },
  ],
  actors: [
    { id: 'industri', name: 'Fraksi Industri', role: 'Pelabuhan & pabrik', initials: 'FI', lean: 'tanggul', certainty: 0.9, veto: 'relokasi' },
    { id: 'warga', name: 'Forum Warga', role: 'Kampung pesisir', initials: 'FW', lean: 'drainase', certainty: 0.7 },
    { id: 'hijau', name: 'Fraksi Hijau', role: 'Lingkungan', initials: 'FH', lean: 'relokasi', certainty: 0.8, veto: 'tanggul' },
    { id: 'pedagang', name: 'Asosiasi Pasar', role: 'Pedagang', initials: 'AP', lean: 'drainase', certainty: 0.5, sway: { tanggul: 'tanggul' } },
    { id: 'akademisi', name: 'Dewan Pakar', role: 'Universitas', initials: 'DP', lean: 'drainase', certainty: 0.65, vote: 'relokasi' },
    { id: 'oposisi', name: 'Oposisi', role: 'Minoritas', initials: 'OP', lean: 'tanggul', certainty: 0.4, hidden: true },
  ],
  discussion_state: {
    arguments: [
      { actor_id: 'industri', option_id: 'tanggul', text: 'Pelabuhan berhenti tiga hari tiap banjir rob. Tanggul melindungi 40 ribu pekerjaan. Relokasi kami veto.' },
      { actor_id: 'warga', option_id: 'drainase', text: 'Kampung kami tergenang dari hujan, bukan laut. Drainase bisa jalan bulan ini.' },
      { actor_id: 'hijau', option_id: 'relokasi', text: 'Tanggul memindahkan banjir ke kampung sebelah. Kami akan memveto tanggul.' },
      { actor_id: 'pedagang', text: 'Pasar butuh kepastian. Kalau ketua mendukung tanggul, kami ikut tanggul.' },
      { actor_id: 'akademisi', option_id: 'drainase', text: 'Data menunjukkan drainase menutup 60% genangan — tetapi permukaan tanah turun 8 cm per tahun.' },
      { actor_id: 'oposisi', text: 'Oposisi menunggu sampai kotak dibuka.' },
    ],
  },
};
