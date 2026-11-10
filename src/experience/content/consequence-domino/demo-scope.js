// CONTENT (example) · Product team — freezing scope two weeks before a demo.
// Pure data: names, rules, explanations. The platform draws everything.

export default {
  id: 'consequence-domino-demo-scope',
  module: 'consequence-domino',
  label: 'Contoh · Tim produk',
  kicker: 'Produk · dua minggu ke demo investor',
  title: 'Scope dibekukan hari ini',
  prompt: 'PM membekukan scope rilis 2.0 — tidak ada fitur baru sampai demo. Apa yang bergerak setelahnya, dan dalam urutan apa?',

  chain_length: 4,
  partial_feedback: false,

  source_action: {
    id: 'freeze_scope',
    kicker: 'Keputusan',
    label: 'Bekukan scope rilis 2.0',
    detail: 'Backlog dikunci; tiga fitur setengah jadi ditunda ke kuartal depan.',
  },
  domino_cards: [
    { id: 'demo_narrows', kicker: 'Demo', label: 'Cerita demo menyempit', detail: 'Demo hanya memamerkan alur inti — tidak ada lagi slide "segera hadir".', tag: 'narasi' },
    { id: 'velocity_up', kicker: 'Tim', label: 'Velocity sprint melonjak', detail: 'Tim terlihat lebih cepat karena ada lebih sedikit pekerjaan.', tag: 'ilusi' },
    { id: 'scope_trimmed', kicker: 'Backlog', label: 'Tiket aktif dipangkas 40%', detail: 'Tiket fitur ditunda; yang tersisa hanya perbaikan dan polesan.', tag: 'langsung' },
    { id: 'confidence_recovers', kicker: 'Stakeholder', label: 'Kepercayaan investor pulih', detail: 'Demo yang stabil dan jujur membuat investor percaya pada tanggal rilis.', tag: 'ujung' },
    { id: 'qa_stabilizes', kicker: 'QA', label: 'Bug kritis turun tiap hari', detail: 'QA punya waktu menguji ulang alur inti; regresi tertangkap lebih awal.', tag: 'kualitas' },
    { id: 'churn_drops', kicker: 'Pengguna', label: 'Churn pengguna turun', detail: 'Pengguna lama berhenti pergi bulan ini.', tag: 'jauh' },
  ],

  hidden_rule: {
    expected_order: ['scope_trimmed', 'qa_stabilizes', 'demo_narrows', 'confidence_recovers'],
    why: {
      scope_trimmed: 'Pembekuan langsung memangkas tiket aktif — inilah domino yang pertama tersentuh.',
      qa_stabilizes: 'Dengan tiket lebih sedikit, QA bisa menguji ulang alur inti; bug kritis turun.',
      demo_narrows: 'Karena hanya alur yang stabil yang aman ditampilkan, cerita demo ikut menyempit.',
      confidence_recovers: 'Demo sempit yang tidak pernah crash lebih meyakinkan daripada demo lebar yang goyah.',
      velocity_up: 'Velocity naik di papan, tapi itu efek pengukuran — tidak menggerakkan domino berikutnya.',
      churn_drops: 'Churn tidak tersentuh dalam dua minggu: rilisnya bahkan belum sampai ke pengguna.',
    },
  },

  impact_summary: {
    kicker: 'Hari demo',
    title: 'Demo stabil, ronde lanjutan dijadwalkan',
    text: 'Tanpa fitur baru, demo berjalan 12 menit tanpa crash. Investor meminta data retensi — bukan fitur.',
    chips: [
      { label: 'Bug kritis', delta: '14 → 3', tone: 'good' },
      { label: 'Fitur didemokan', delta: '9 → 5', tone: 'bad' },
      { label: 'Keyakinan investor', delta: '+18', tone: 'good' },
    ],
  },
};
