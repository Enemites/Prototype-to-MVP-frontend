// CONTENT (example) · Product team — freezing scope two weeks before a demo.
// Pure data: names, rules, explanations. The platform draws everything.

export default {
  id: 'consequence-domino-demo-scope',
  module: 'consequence-domino',
  label: 'Tim produk',
  kicker: 'Produk · dua minggu ke demo investor',
  title: 'Daftar fitur dibekukan. Apa yang terjadi berikutnya?',
  prompt: 'Dua minggu lagi demo investor, dan tidak ada fitur baru sampai hari itu. Susun empat akibatnya.',

  chain_length: 4,
  partial_feedback: false,

  source_action: {
    id: 'freeze_scope',
    kicker: 'Keputusan',
    label: 'Bekukan daftar fitur rilis 2.0',
    detail: 'Tiga fitur setengah jadi ditunda ke kuartal depan.',
  },
  domino_cards: [
    { id: 'demo_narrows', kicker: 'Demo', label: 'Demo hanya memuat fitur inti', detail: 'Tidak ada lagi slide "segera hadir".' },
    { id: 'velocity_up', kicker: 'Tim', label: 'Tim menyelesaikan dua kali lebih banyak', detail: 'Tim terlihat jauh lebih cepat.' },
    { id: 'scope_trimmed', kicker: 'Pekerjaan', label: 'Pekerjaan aktif berkurang 40%', detail: 'Yang tersisa hanya perbaikan.' },
    { id: 'confidence_recovers', kicker: 'Investor', label: 'Investor percaya tanggal rilisnya', detail: 'Mereka melihat versi yang berjalan tanpa gangguan.' },
    { id: 'qa_stabilizes', kicker: 'QA', label: 'Bug kritis turun tiap hari', detail: 'QA punya waktu menguji ulang alur inti; kerusakan ketahuan lebih awal.' },
    { id: 'churn_drops', kicker: 'Pengguna', label: 'Lebih sedikit pengguna berhenti', detail: 'Pengguna lama berhenti pergi bulan ini.' },
  ],

  hidden_rule: {
    expected_order: ['scope_trimmed', 'qa_stabilizes', 'demo_narrows', 'confidence_recovers'],
    why: {
      scope_trimmed: 'Pembekuan langsung mengurangi pekerjaan yang sedang berjalan.',
      qa_stabilizes: 'Dengan pekerjaan lebih sedikit, penguji sempat mengulang uji fitur inti.',
      demo_narrows: 'Hanya fitur yang sudah stabil yang aman ditampilkan.',
      confidence_recovers: 'Investor melihat demo yang tidak pernah berhenti di tengah jalan.',
      velocity_up: 'Jumlahnya terlihat naik karena pekerjaannya berkurang, dan itu tidak mengubah apa pun setelahnya.',
      churn_drops: 'Dalam dua minggu rilisnya belum sampai ke pengguna.',
    },
  },

  impact_summary: {
    kicker: 'Hari demo',
    title: 'Demo stabil, ronde lanjutan dijadwalkan',
    text: 'Tanpa fitur baru, demo berjalan 12 menit tanpa crash. Investor lalu meminta data retensi.',
    chips: [
      { label: 'Bug kritis', delta: '14 → 3', tone: 'good' },
      { label: 'Fitur didemokan', delta: '9 → 5', tone: 'bad' },
      { label: 'Keyakinan investor', delta: '+18', tone: 'good' },
    ],
  },
};
