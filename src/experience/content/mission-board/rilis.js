// CONTENT · product/team mission. Reproduces the Confluence example
// (risk-ping · assign_token · qa-shield · delivery-lane · risk −8 / focus +6).

export default {
  id: 'mission-board-rilis',
  module: 'mission-board',
  label: 'Rilis produk',
  module_type: 'visual_mission_board',
  kicker: 'Startup · tim produk',
  title: 'Rilis jam 17.00 tetap jalan?',
  prompt: 'Laporan kerusakan naik sejak pagi. Kamu sempat dua langkah sebelum rapat keputusan.',
  parameters: {
    max_moves: 2,
    min_moves: 1,
    ground: 'blueprint',
  },
  content: {
    mission: 'Rilis tanpa insiden: risiko paling tinggi 40, tim tetap fokus.',
    ask: {
      title: 'Halaman bayar sering berhenti.',
      body: 'Laporan naik tiga kali sejak pagi. Apa jawabanmu sebelum rapat keputusan?',
      focus_id: 'risk-ping',
    },
    pressure: [
      { id: 'risk', label: 'Risiko rilis', short: 'risiko', value: 58, max: 100, better: 'low', limit: 40 },
      { id: 'focus', label: 'Fokus tim', short: 'fokus', value: 46, max: 100, better: 'high', limit: 50 },
    ],
    zones: [
      { id: 'delivery-lane', label: 'Jalur Rilis', ground: 'road', hint: 'Dari uji sampai ke pengguna' },
      { id: 'qa-bay', label: 'Ruang QA', ground: 'yard', hint: 'Uji & otomasi' },
      { id: 'customer-front', label: 'Garda Pelanggan', ground: 'urban', hint: 'Klien & dukungan' },
      { id: 'vendor-zone', label: 'Pihak Luar', ground: 'circuit', hint: 'Layanan pihak ketiga' },
    ],
    actors: [
      { id: 'squad-core', label: 'Tim Inti', role: '5 orang', zone_id: 'delivery-lane', skin: 'team', side: 'own' },
      { id: 'po', label: 'Pemilik Produk', role: 'pemutus rilis', zone_id: 'delivery-lane', skin: 'hq', side: 'own' },
      { id: 'ci-bot', label: 'Penguji Otomatis', role: 'uji otomatis', zone_id: 'qa-bay', skin: 'bot', side: 'own' },
      { id: 'support', label: 'Tim Dukungan', role: 'garis depan', zone_id: 'customer-front', skin: 'team', side: 'ally' },
      { id: 'enterprise', label: 'Klien Besar', role: '40% pendapatan', zone_id: 'customer-front', skin: 'crowd', side: 'neutral' },
      { id: 'pay-gw', label: 'Penyedia Bayar', role: 'pihak luar', zone_id: 'vendor-zone', skin: 'server', side: 'neutral' },
    ],
    signals: [
      { id: 'risk-ping', label: 'Halaman bayar berhenti', kind: 'warning', zone_id: 'delivery-lane', severity: 3, detail: 'Laporan naik tiga kali sejak versi 08.40. Penyebabnya belum jelas.' },
      { id: 'flaky', label: 'Uji sering gagal acak', kind: 'blocker', actor_id: 'ci-bot', severity: 2, detail: 'Tujuh uji gagal tanpa pola. Penguji tertahan.' },
      {
        id: 'demo-call',
        label: 'Klien minta demo',
        kind: 'pending',
        actor_id: 'enterprise',
        severity: 2,
        eta: 2,
        detail: 'Klien besar akan meminta demo fitur baru besok pagi.',
        on_land: { delta: { focus: -10, risk: 6 }, text: 'Demo dadakan menarik Tim Inti dari rilis.' },
      },
      { id: 'cert', label: 'Ketergantungan tak tercatat', kind: 'dependency', actor_id: 'pay-gw', severity: 3, hidden: true, detail: 'Izin keamanan penyedia bayar habis Jumat. Pembayaran akan berhenti.' },
      { id: 'early-win', label: 'Fitur unduh data siap lebih awal', kind: 'opportunity', actor_id: 'squad-core', severity: 1, eta: 1, detail: 'Fitur yang diminta klien sudah lulus uji. Bisa ikut rilis, bila diambil sekarang.' },
    ],
    tokens: [
      { id: 'qa-shield', label: 'Uji Tambahan', glyph: 'shieldcheck', count: 1, hint: 'Satu putaran uji lagi' },
      { id: 'proof', label: 'Bukti Uji', glyph: 'filecheck', count: 1, hint: 'Laporan uji yang bisa dibagikan' },
      { id: 'audit', label: 'Periksa Pihak Luar', glyph: 'scan', count: 1, hint: 'Membaca yang tersembunyi' },
    ],
    links: [
      { id: 'l-ci', from: 'ci-bot', to: 'squad-core', label: 'versi' },
      { id: 'l-sup', from: 'support', to: 'enterprise', label: 'akun' },
      { id: 'l-gw', from: 'pay-gw', to: 'squad-core', label: 'izin', hidden: true },
    ],
    actions: [
      { id: 'shield-ping', verb: 'assign_token', token: 'qa-shield', on: 'risk-ping', label: 'Uji sekali lagi', delta: { risk: -8, focus: 6 }, resolves: ['risk-ping'], text: 'Satu putaran uji lagi dijalankan.' },
      { id: 'raise-ping', verb: 'escalate', on: 'risk-ping', label: 'Bawa ke Pemilik Produk', delta: { risk: -14, focus: -8 }, resolves: ['risk-ping'], text: 'Pemilik Produk menutup fitur itu sementara; tim ditarik ke rapat.' },
      { id: 'cut-ping', verb: 'cut', on: 'risk-ping', label: 'Tunda halaman bayar baru', delta: { risk: -20, focus: -4 }, resolves: ['risk-ping'], text: 'Halaman bayar baru ditunda ke rilis berikutnya.' },
      { id: 'proof-flaky', verb: 'assign_token', token: 'proof', on: 'flaky', label: 'Pisahkan uji yang acak', delta: { risk: -6, focus: 8 }, resolves: ['flaky'], text: 'Uji yang acak dipisahkan. Penguji bisa lanjut.' },
      { id: 'scale-ci', verb: 'scale', on: 'ci-bot', label: 'Tambah mesin uji', delta: { focus: 4, risk: -2 }, text: 'Mesin uji ditambah.' },
      { id: 'hold-demo', verb: 'hold', on: 'demo-call', label: 'Jadwalkan ulang demo', delta: { focus: -2, risk: 2 }, delay: 2, text: 'Demo digeser ke Senin.' },
      { id: 'guard-squad', verb: 'protect', on: 'squad-core', label: 'Lindungi Tim Inti', delta: { focus: 6 }, text: 'Tim Inti dilindungi dari permintaan luar.' },
      { id: 'move-support', verb: 'move', on: 'support', move_to: 'delivery-lane', label: 'Tarik Dukungan ke Jalur Rilis', delta: { risk: -6, focus: 2 }, text: 'Tim Dukungan membantu memilah laporan.' },
      { id: 'audit-gw', verb: 'reveal', token: 'audit', on: 'cert', label: 'Periksa penyedia bayar', delta: { focus: -2 }, reveals: ['cert', 'l-gw'], text: 'Ternyata izin keamanannya hampir habis.' },
      { id: 'raise-cert', verb: 'escalate', on: 'cert', label: 'Minta perpanjangan izin', delta: { risk: -10, focus: -2 }, resolves: ['cert'], text: 'Izinnya diperpanjang.' },
      { id: 'take-export', verb: 'reinforce', on: 'early-win', label: 'Ikutkan fitur unduh', delta: { focus: 8, risk: 6 }, resolves: ['early-win'], text: 'Fitur unduh ikut rilis.' },
    ],
  },
  rules: {
    objectives: [
      { id: 'o-ask', kind: 'act_on', target: 'risk-ping', label: 'Jawab laporan', required: true },
      { id: 'o-risk', kind: 'pressure', pressure: 'risk', max: 40, label: 'Risiko paling tinggi 40' },
      { id: 'o-focus', kind: 'pressure', pressure: 'focus', min: 50, label: 'Fokus paling rendah 50' },
    ],
  },
  after: [
    { id: 'izin', if: { 'board_result.revealed_ids': { has: 'cert' } }, tone: 'good', say: 'Izin penyedia bayar ternyata habis hari Jumat.', why: 'Tidak ada yang mencatatnya. Kamu memperpanjangnya sebelum pembayaran ikut mati.' },
    { id: 'mulus', if: { 'board_result.pressure_after.risk': { max: 40 }, 'board_result.pressure_after.focus': { min: 50 } }, tone: 'good', say: 'Rilis keluar jam 17.05, dan semua orang pulang.', why: 'Risikonya turun tanpa memecah perhatian tim.' },
    { id: 'lembur', if: { 'board_result.pressure_after.risk': { max: 40 } }, tone: 'mixed', say: 'Rilis aman. Tim Inti pulang jam sebelas malam.', why: 'Permintaan demo tetap datang sore itu, dan tim mengerjakan keduanya.' },
    { id: 'ulang', if: { 'board_result.pressure_after.focus': { min: 50 } }, tone: 'mixed', say: 'Rilis keluar. Jam delapan, halaman bayar berhenti lagi.', why: 'Timnya tetap fokus, tetapi risikonya belum cukup turun.' },
    { id: 'tunda', tone: 'bad', say: 'Jam 17.00 lewat, dan rilisnya belum keluar.', why: 'Risiko masih tinggi, sementara tim sudah terbagi ke urusan lain.' },
  ],
};
