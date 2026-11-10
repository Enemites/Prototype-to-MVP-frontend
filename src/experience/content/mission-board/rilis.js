// CONTENT · product/team mission. Reproduces the Confluence example
// (risk-ping · assign_token · qa-shield · delivery-lane · risk −8 / focus +6).

export default {
  id: 'mission-board-rilis',
  module: 'mission-board',
  label: 'Contoh · Rilis produk',
  module_type: 'visual_mission_board',
  kicker: 'Startup · tim produk',
  title: 'Rilis v3 keluar pukul 17.00',
  prompt: 'Aplikasi pembayaran v3 harus rilis sore ini tanpa insiden. Dua langkah sebelum rapat go/no-go.',
  parameters: {
    max_moves: 2,
    min_moves: 1,
    ground: 'blueprint',
  },
  content: {
    mission: 'Rilis tanpa insiden: risiko ≤ 40 dan tim tetap fokus.',
    ask: {
      title: 'Lonjakan bug di checkout.',
      body: 'Laporan crash naik 3× sejak build pagi. Apa jawabanmu sebelum go/no-go?',
      focus_id: 'risk-ping',
    },
    pressure: [
      { id: 'risk', label: 'Risiko rilis', short: 'risiko', value: 58, max: 100, better: 'low', limit: 40 },
      { id: 'focus', label: 'Fokus tim', short: 'fokus', value: 46, max: 100, better: 'high', limit: 50 },
    ],
    zones: [
      { id: 'delivery-lane', label: 'Jalur Rilis', ground: 'road', hint: 'Build → staging → produksi' },
      { id: 'qa-bay', label: 'Ruang QA', ground: 'yard', hint: 'Uji & otomasi' },
      { id: 'customer-front', label: 'Garda Pelanggan', ground: 'urban', hint: 'Klien & dukungan' },
      { id: 'vendor-zone', label: 'Vendor & Mitra', ground: 'circuit', hint: 'Layanan pihak ketiga' },
    ],
    actors: [
      { id: 'squad-core', label: 'Tim Inti', role: 'engineer · 5 orang', zone_id: 'delivery-lane', skin: 'team', side: 'own' },
      { id: 'po', label: 'Product Owner', role: 'pemutus rilis', zone_id: 'delivery-lane', skin: 'hq', side: 'own' },
      { id: 'ci-bot', label: 'Bot CI', role: 'pipeline uji', zone_id: 'qa-bay', skin: 'bot', side: 'own' },
      { id: 'support', label: 'Tim Dukungan', role: 'garis depan', zone_id: 'customer-front', skin: 'team', side: 'ally' },
      { id: 'enterprise', label: 'Klien Enterprise', role: '40% pendapatan', zone_id: 'customer-front', skin: 'crowd', side: 'neutral' },
      { id: 'pay-gw', label: 'Gateway Bayar', role: 'API vendor', zone_id: 'vendor-zone', skin: 'server', side: 'neutral' },
    ],
    signals: [
      { id: 'risk-ping', label: 'Lonjakan bug checkout', kind: 'warning', zone_id: 'delivery-lane', severity: 3, detail: 'Crash di layar bayar naik 3× sejak build 08.40. Belum jelas penyebabnya.' },
      { id: 'flaky', label: 'Tes rapuh', kind: 'blocker', actor_id: 'ci-bot', severity: 2, detail: '7 tes end-to-end gagal acak; pipeline merah, QA tertahan.' },
      {
        id: 'demo-call',
        label: 'Klien minta demo',
        kind: 'pending',
        actor_id: 'enterprise',
        severity: 2,
        eta: 2,
        detail: 'Klien enterprise akan menuntut demo fitur baru besok pagi.',
        on_land: { delta: { focus: -10, risk: 6 }, text: 'Demo dadakan menyedot Tim Inti dari rilis.' },
      },
      { id: 'cert', label: 'Ketergantungan tak tercatat', kind: 'dependency', actor_id: 'pay-gw', severity: 3, hidden: true, detail: 'Sertifikat TLS gateway kedaluwarsa Jumat — checkout v3 akan gagal total.' },
      { id: 'early-win', label: 'Ekspor CSV siap lebih awal', kind: 'opportunity', actor_id: 'squad-core', severity: 1, eta: 1, detail: 'Fitur ekspor yang diminta klien sudah lulus uji. Bisa ikut rilis — bila diambil sekarang.' },
    ],
    tokens: [
      { id: 'qa-shield', label: 'QA Shield', glyph: 'shieldcheck', count: 1, hint: 'Gerbang uji tambahan' },
      { id: 'proof', label: 'Bukti Uji', glyph: 'filecheck', count: 1, hint: 'Laporan uji yang bisa dibagikan' },
      { id: 'audit', label: 'Audit Dependensi', glyph: 'scan', count: 1, hint: 'Membaca yang tersembunyi' },
    ],
    links: [
      { id: 'l-ci', from: 'ci-bot', to: 'squad-core', label: 'build' },
      { id: 'l-sup', from: 'support', to: 'enterprise', label: 'akun' },
      { id: 'l-gw', from: 'pay-gw', to: 'squad-core', label: 'sertifikat', hidden: true },
    ],
    actions: [
      { id: 'shield-ping', verb: 'assign_token', token: 'qa-shield', on: 'risk-ping', label: 'Pasang QA Shield', delta: { risk: -8, focus: 6 }, resolves: ['risk-ping'], text: 'QA Shield dipasang di Jalur Rilis.' },
      { id: 'raise-ping', verb: 'escalate', on: 'risk-ping', label: 'Bawa ke Product Owner', delta: { risk: -14, focus: -8 }, resolves: ['risk-ping'], text: 'PO memutuskan feature flag; tim ditarik ke rapat.' },
      { id: 'cut-ping', verb: 'cut', on: 'risk-ping', label: 'Potong checkout baru dari rilis', delta: { risk: -20, focus: -4 }, resolves: ['risk-ping'], text: 'Checkout baru ditunda ke v3.1.' },
      { id: 'proof-flaky', verb: 'assign_token', token: 'proof', on: 'flaky', label: 'Karantina tes rapuh', delta: { risk: -6, focus: 8 }, resolves: ['flaky'], text: 'Tes rapuh dikarantina; pipeline hijau.' },
      { id: 'scale-ci', verb: 'scale', on: 'ci-bot', label: 'Tambah runner CI', delta: { focus: 4, risk: -2 }, text: 'Runner CI ditambah.' },
      { id: 'hold-demo', verb: 'hold', on: 'demo-call', label: 'Jadwalkan ulang demo', delta: { focus: -2, risk: 2 }, delay: 2, text: 'Demo digeser ke Senin.' },
      { id: 'guard-squad', verb: 'protect', on: 'squad-core', label: 'Lindungi Tim Inti', delta: { focus: 6 }, text: 'Tim Inti dilindungi dari permintaan luar.' },
      { id: 'move-support', verb: 'move', on: 'support', move_to: 'delivery-lane', label: 'Tarik Dukungan ke Jalur Rilis', delta: { risk: -6, focus: 2 }, text: 'Tim Dukungan membantu triase bug.' },
      { id: 'audit-gw', verb: 'reveal', token: 'audit', on: 'cert', label: 'Audit gateway', delta: { focus: -2 }, reveals: ['cert', 'l-gw'], text: 'Audit menemukan sertifikat kedaluwarsa.' },
      { id: 'raise-cert', verb: 'escalate', on: 'cert', label: 'Minta vendor perpanjang', delta: { risk: -10, focus: -2 }, resolves: ['cert'], text: 'Vendor memperpanjang sertifikat.' },
      { id: 'take-export', verb: 'reinforce', on: 'early-win', label: 'Ikutkan ekspor CSV', delta: { focus: 8, risk: 6 }, resolves: ['early-win'], text: 'Ekspor CSV ikut rilis.' },
    ],
  },
  rules: {
    objectives: [
      { id: 'o-ask', kind: 'act_on', target: 'risk-ping', label: 'Jawab lonjakan bug', required: true },
      { id: 'o-risk', kind: 'pressure', pressure: 'risk', max: 40, label: 'Risiko ≤ 40' },
      { id: 'o-focus', kind: 'pressure', pressure: 'focus', min: 50, label: 'Fokus ≥ 50' },
    ],
  },
};
