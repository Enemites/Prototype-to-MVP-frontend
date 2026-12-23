// CONTENT · Voting — city governance: a flood-policy vote where any faction may veto.
// Pure data: factions, what they say, the rule. No visuals.

export default {
  id: 'voting-kota',
  module: 'voting',
  label: 'Tata kelola kota',
  kicker: 'Simulasi tata kelola · sidang darurat banjir',
  title: 'Kebijakan banjir mana yang dipakai?',
  prompt: 'Enam fraksi ikut memilih, dan suaramu satu di antaranya. Ada yang berubah setelah tahu pilihanmu.',

  ballot_type: 'single',
  quorum: { min: 5, label: 'lima dari tujuh kursi' },
  tie_breaker: 'chair',
  challenge_allowed: false,

  user: { id: 'ketua', name: 'Kamu', role: 'Ketua dewan' },
  options: [
    { id: 'tanggul', label: 'Tanggul pesisir', glyph: 'waves' },
    { id: 'relokasi', label: 'Relokasi bertahap', glyph: 'home' },
    { id: 'drainase', label: 'Drainase & sumur resapan', glyph: 'droplets' },
  ],
  actors: [
    { id: 'industri', name: 'Fraksi Industri', role: 'Pelabuhan & pabrik', initials: 'FI', lean: 'tanggul', certainty: 0.9 },
    { id: 'warga', name: 'Forum Warga', role: 'Kampung pesisir', initials: 'FW', lean: 'drainase', certainty: 0.7 },
    { id: 'hijau', name: 'Fraksi Hijau', role: 'Lingkungan', initials: 'FH', lean: 'relokasi', certainty: 0.8 },
    { id: 'pedagang', name: 'Asosiasi Pasar', role: 'Pedagang', initials: 'AP', lean: 'drainase', certainty: 0.5, sway: { tanggul: 'tanggul' } },
    { id: 'akademisi', name: 'Dewan Pakar', role: 'Universitas', initials: 'DP', lean: 'drainase', certainty: 0.65, vote: 'relokasi' },
    { id: 'oposisi', name: 'Oposisi', role: 'Minoritas', initials: 'OP', lean: 'tanggul', certainty: 0.4, hidden: true },
  ],
  discussion_state: {
    arguments: [
      { actor_id: 'industri', option_id: 'tanggul', text: 'Pelabuhan berhenti tiga hari tiap banjir rob. Tanggul melindungi 40 ribu pekerjaan. Relokasi kami tolak.' },
      { actor_id: 'warga', option_id: 'drainase', text: 'Kampung kami tergenang dari hujan, bukan laut. Drainase bisa jalan bulan ini.' },
      { actor_id: 'hijau', option_id: 'relokasi', text: 'Tanggul memindahkan banjir ke kampung sebelah. Kami tidak akan memilih tanggul.' },
      { actor_id: 'pedagang', text: 'Pasar butuh kepastian. Kalau ketua mendukung tanggul, kami ikut tanggul.' },
      { actor_id: 'akademisi', option_id: 'drainase', text: 'Data menunjukkan drainase menutup 60% genangan, tetapi permukaan tanah turun 8 cm per tahun.' },
      { actor_id: 'oposisi', text: 'Oposisi menunggu sampai kotak dibuka.' },
    ],
  },
  after: [
    { id: 'tanggul', if: { result_option_id: 'tanggul' }, tone: 'mixed', say: 'Pelabuhan tetap jalan saat rob. Airnya pindah ke kampung sebelah.', why: 'Asosiasi Pasar ikut begitu tahu kamu mendukung tanggul.' },
    { id: 'relokasi', if: { result_option_id: 'relokasi' }, tone: 'good', say: 'Delapan ratus keluarga pindah sebelum musim hujan. Tidak ada korban tahun itu.', why: 'Dewan Pakar bicara soal drainase, lalu memilih relokasi bersamamu.' },
    { id: 'drainase', tone: 'mixed', say: 'Hujan pertama surut dalam dua jam. Tanahnya tetap turun 8 cm setahun.', why: 'Forum Warga dan pedagang sudah condong ke sana.' },
  ],
};
