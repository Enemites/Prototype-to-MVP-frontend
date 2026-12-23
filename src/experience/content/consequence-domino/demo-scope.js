// CONTENT (example) · Product team — freezing scope two weeks before a demo.
// Pure data: names, rules, explanations. The platform draws everything.

export default {
  id: 'consequence-domino-demo-scope',
  module: 'consequence-domino',
  label: 'Tim produk',
  kicker: 'Produk · dua minggu ke demo investor',
  title: 'Tidak ada fitur baru sampai hari demo. Apa akibatnya?',

  quiz: true,
  chain_length: 4,

  source_action: {
    id: 'freeze_scope',
    kicker: 'Keputusan',
    label: 'Fitur baru dihentikan',
    detail: 'Tiga fitur setengah jadi ditunda ke kuartal depan.',
  },
  domino_cards: [
    { id: 'demo_narrows', kicker: 'Demo', label: 'Demo cuma menampilkan yang stabil', detail: 'Tidak ada lagi slide "segera hadir".' },
    { id: 'velocity_up', kicker: 'Tim', label: 'Tim jadi dua kali lebih cepat', detail: 'Tim terlihat jauh lebih cepat.' },
    { id: 'scope_trimmed', kicker: 'Pekerjaan', label: 'Pekerjaan tim berkurang', detail: 'Yang tersisa hanya perbaikan.' },
    { id: 'confidence_recovers', kicker: 'Investor', label: 'Investor percaya', detail: 'Mereka melihat versi yang berjalan tanpa gangguan.' },
    { id: 'qa_stabilizes', kicker: 'QA', label: 'Bug berkurang tiap hari', detail: 'QA punya waktu menguji ulang alur inti; kerusakan ketahuan lebih awal.' },
    { id: 'churn_drops', kicker: 'Pengguna', label: 'Pengguna lebih betah', detail: 'Pengguna lama berhenti pergi bulan ini.' },
  ],

  hidden_rule: {
    expected_order: ['scope_trimmed', 'qa_stabilizes', 'demo_narrows', 'confidence_recovers'],
    why: {
      scope_trimmed: 'Tiga fitur setengah jadi ditunda, jadi mejanya lebih kosong.',
      qa_stabilizes: 'Penguji akhirnya sempat menguji ulang.',
      demo_narrows: 'Yang masih goyah tidak dibawa ke panggung.',
      confidence_recovers: 'Dua belas menit tanpa macet sekali pun.',
      velocity_up: 'Tim tidak lebih cepat. Pekerjaannya saja yang lebih sedikit.',
      churn_drops: 'Dalam dua minggu, pengguna belum menerima apa-apa.',
    },
  },

  impact_summary: {
    kicker: 'Hari demo',
    title: 'Investor minta bertemu lagi',
    text: 'Tanpa fitur baru, demo berjalan 12 menit tanpa crash. Investor lalu meminta data retensi.',
    chips: [
      { label: 'Bug', delta: '14 → 3', tone: 'good' },
      { label: 'Fitur di demo', delta: '9 → 5', tone: 'bad' },
    ],
  },
  after: [
    { id: 'pas', if: { 'summary.missed': 0 }, tone: 'good', say: 'Empat-empatnya kamu tebak dari awal.', why: 'Berhenti menambah fitur ternyata yang membuat investor percaya.' },
    { id: 'hampir', if: { 'summary.missed': { max: 2 } }, tone: 'mixed', say: 'Kamu hampir melihat semuanya sebelum terjadi.', why: 'Berhenti menambah fitur ternyata yang membuat investor percaya.' },
    { id: 'kejutan', tone: 'mixed', say: 'Rantainya lebih panjang dari yang terlihat di awal.', why: 'Berhenti menambah fitur ternyata yang membuat investor percaya.' },
  ],
};
