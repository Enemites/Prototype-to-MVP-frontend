// CONTENT (example) · a payment platform on its biggest night: the 11.11 flash sale.
// Payment requests enter through three channels (mobile app, web checkout,
// QRIS merchants), pass the API gateway or the virtual waiting room, are
// authorised and screened by auth & anti-fraud, then fan out through the
// ledger service, the message bus and the read cache to partner banks, the
// ledger database and the merchant dashboard. Velocity reads as response
// speed, purity as legitimacy (bots, card testing, duplicates), volume as
// TPS, the budget as the night's cloud spend. Drawn on the platform's
// integration-board motif (`motif: 'board'`).

export default {
  id: 'pipe-integrasi',
  module: 'pipe',
  label: 'Contoh · Integrasi sistem',
  kicker: 'Integrasi sistem · arsitektur pembayaran',
  title: 'Flash sale 11.11: jalur pembayaran di puncak trafik',
  brief:
    'Tengah malam 11.11 trafik pembayaran berlipat. Permintaan masuk dari aplikasi mobile, web checkout, dan QRIS merchant; lewat API gateway atau ruang tunggu virtual, diperiksa auth & anti-fraud, lalu menyebar lewat ledger, message bus, dan cache ke bank mitra, database ledger, dan dashboard merchant. Tiap tujuan punya jendela kecepatan × keabsahan. Anggaran cloud terbatas — setiap autoscale membakar biaya.',
  seed: 31,
  motif: 'board',
  // silkscreen of the board; the platform draws the board itself
  board: { name: 'PAYGATE · PROD', process: 'ap-southeast-3', rev: 'v4.11', rails: ['SERVICE MESH · mTLS', 'OBSERVABILITAS'] },
  mission: 'Lewati puncak 11.11 tanpa transaksi hilang.',
  zones: { source: 'Kanal', middle: ['Gerbang', 'Auth', 'Ledger & bus'], sink: 'Tujuan' },
  // the hero needle speaks the domain: service → share of payments that succeed
  gauge: {
    label: 'Pembayaran sukses',
    from: 'service',
    base: 0,
    scale: 100,
    unit: '%',
    decimals: 0,
    lo: 40,
    hi: 100,
    left: 'GAGAL',
    right: 'SLA',
    bands: [
      [40, 70, '#ff5b1f'],
      [70, 85, '#ffc24b'],
      [85, 101, '#62ffb6'],
    ],
  },
  verdicts: { good: 'Flash sale lolos. Tak ada transaksi hilang.', mixed: 'Flash sale lolos, dengan antrean dan refund.', bad: 'Flash sale gagal: transaksi hilang di jalan.' },
  coach: [
    { k: 'Jarum sukses', v: 'Persentase pembayaran yang sampai tepat waktu dan sah. Hijau = 85% ke atas.' },
    { k: 'Tujuan & gelembung', v: 'Bank mitra, database ledger, dan dashboard menyala bila transaksinya tiba. Gelembung memberi tahu yang kurang: throughput, kecepatan, atau keabsahan.' },
    { k: 'Jalur integrasi', v: 'Lebar jalur = kapasitas koneksi, pulsa = transaksi yang lewat. Jalur bergerigi berarti banyak transaksi tak sah; pendar oranye berarti layanan kepanasan.' },
    { k: 'Tangan', v: 'Tarik koneksi dari port kanan sebuah blok, tahan untuk autoscale, sayat untuk memutus, seret kartu ke jalur untuk menyisipkan komponen.' },
  ],
  // 23.28 → 03.28, two minutes a step: the sale opens at t = 16
  clock: { format: 'time', start: 1408, per: 2 },
  duration: 120,
  budget: 1100,
  vocab: {
    flow: 'Transaksi',
    volume: 'Throughput',
    velocity: 'Kecepatan',
    purity: 'Keabsahan',
    unit: 'TPS',
    scale: 150,
    budget: 'Anggaran cloud',
    budgetUnit: 'jt',
    service: 'Sukses',
    verbs: { bend: 'Jalur pintas', overclock: 'Autoscale' },
    roles: { source: 'Kanal', relay: 'Gerbang', buffer: 'Antrean', transformer: 'Layanan', sink: 'Tujuan' },
  },
  flows: [
    { id: 'req', label: 'Permintaan bayar', slot: 0 },
    { id: 'trx', label: 'Transaksi sah', slot: 2 },
  ],
  nodes: [
    { id: 'app', name: 'Aplikasi mobile', role: 'source', origin: 'natural', flow: 'req', rate: 15, purity: 0.62, glyph: 'phone', skin: 'mobile' },
    { id: 'web', name: 'Web checkout', role: 'source', origin: 'natural', flow: 'req', rate: 9, purity: 0.74, glyph: 'bag', skin: 'serdes', tag: 'REQ/RES' },
    { id: 'qris', name: 'QRIS merchant', role: 'source', origin: 'infrastructure', flow: 'req', rate: 8, purity: 0.86, glyph: 'scan', skin: 'sensor' },
    { id: 'gw', name: 'API gateway', role: 'relay', origin: 'built', capacity: 30, glyph: 'network', skin: 'noc' },
    { id: 'wait', name: 'Ruang tunggu virtual', role: 'buffer', origin: 'built', capacity: 14, storage: 110, fill: 0.4, glyph: 'layers', skin: 'sram' },
    { id: 'auth', name: 'Auth & anti-fraud', role: 'transformer', origin: 'built', capacity: 32, gain: 0.42, hold: 1, converts: { from: 'req', to: 'trx' }, glyph: 'shieldcheck', skin: 'npu', tag: 'RISK ML' },
    { id: 'ledger', name: 'Layanan ledger', role: 'transformer', origin: 'built', capacity: 20, gain: 0.3, hold: 1, glyph: 'cpu', skin: 'cpu', tag: 'LEDGER · 4 POD' },
    { id: 'bus', name: 'Message bus', role: 'relay', origin: 'built', capacity: 22, glyph: 'workflow', skin: 'bus', tag: 'KAFKA' },
    { id: 'cache', name: 'Cache Redis', role: 'buffer', origin: 'built', capacity: 14, storage: 80, fill: 0.5, glyph: 'database', skin: 'dramctl', tag: 'REDIS' },
    { id: 'bnk1', name: 'Bank mitra A', role: 'sink', origin: 'natural', need: { rate: 8, purity: 0.9, speed: 0.85, flow: 'trx' }, glyph: 'landmark', skin: 'regulator' },
    { id: 'db', name: 'Database ledger', role: 'sink', origin: 'infrastructure', vital: true, need: { rate: 7, purity: 0.9, speed: 0.65, flow: 'trx' }, glyph: 'database', skin: 'storage' },
    { id: 'bnk2', name: 'Bank mitra B', role: 'sink', origin: 'natural', need: { rate: 7, purity: 0.86, speed: 0.8, flow: 'trx' }, glyph: 'landmark', skin: 'office' },
    { id: 'dash', name: 'Dashboard merchant', role: 'sink', origin: 'natural', need: { rate: 6, purity: 0.8, speed: 0.95, flow: 'trx' }, glyph: 'gauge', skin: 'display', tag: 'GMV · LIVE' },
  ],
  pipes: [
    { from: 'app', to: 'gw', capacity: 14, lag: 3 },
    { from: 'app', to: 'wait', capacity: 10, lag: 2 },
    { from: 'web', to: 'gw', capacity: 12, lag: 3 },
    { from: 'qris', to: 'gw', capacity: 10, lag: 3 },
    { from: 'gw', to: 'auth', capacity: 30, lag: 2 },
    { from: 'wait', to: 'auth', capacity: 14, lag: 2 },
    { from: 'auth', to: 'ledger', capacity: 22, lag: 2 },
    { from: 'auth', to: 'bus', capacity: 9, lag: 2 },
    { from: 'auth', to: 'cache', capacity: 7.5, lag: 2 },
    { from: 'ledger', to: 'bnk1', capacity: 12, lag: 3 },
    { from: 'ledger', to: 'db', capacity: 12, lag: 2 },
    { from: 'bus', to: 'bnk2', capacity: 12, lag: 3 },
    { from: 'cache', to: 'dash', capacity: 10, lag: 2 },
  ],
  build: [
    { kind: 'transformer', name: 'Rate limiter + captcha', glyph: 'shield', skin: 'pmic', tag: 'LIMIT', cost: 110, calibration: 4, capacity: 22, gain: 0.45, hold: 1 },
    { kind: 'buffer', name: 'Antrean tambahan', glyph: 'layers', skin: 'sram', cost: 80, calibration: 2, capacity: 22, storage: 90 },
    { kind: 'relay', name: 'Pod gateway tambahan', glyph: 'network', skin: 'noc', cost: 50, calibration: 1, capacity: 26 },
  ],
  requests: [
    { id: 'mkt', name: 'Marketplace mitra (API)', role: 'source', flow: 'req', rate: 10, purity: 0.8, glyph: 'store', skin: 'serdes', odds: 0.8, wait: 10, note: 'Tim integrasi mitra menjawab dalam 10 langkah.' },
    { id: 'paylater', name: 'Kanal PayLater', role: 'source', flow: 'req', rate: 12, purity: 0.88, glyph: 'coins', skin: 'mobile', odds: 0.6, wait: 14, minService: 0.7, note: 'Mitra PayLater hanya mau terhubung bila pembayaran sukses ≥ 70%.' },
  ],
  costs: { connect: 40, overclock: 3 },
  script: [
    { t: 16, lead: 8, mark: '00.00', kind: 'rate', node: 'app', value: 27, text: 'Pukul 00.00 flash sale dibuka: trafik aplikasi mobile akan berlipat.', after: 'Flash sale dibuka. Aplikasi mobile kini mengirim 4.050 TPS.', tone: 'caution', warn: true },
    { t: 26, lead: 8, mark: 'card testing', kind: 'purity', node: 'app', value: 0.32, text: 'Pola card-testing terdeteksi di kanal aplikasi.', after: 'Bot card-testing membanjiri aplikasi: keabsahan kanal turun ke 32%.', tone: 'caution', warn: true },
    // the world model stops the clock and asks one question
    {
      t: 46,
      kind: 'crisis',
      kicker: 'Insiden',
      title: 'Pool koneksi database ledger habis.',
      body: 'Retry dari bank mitra menumpuk. Layanan ledger memanas dan kapasitasnya anjlok ke separuh — padahal database ledger tak boleh kehilangan satu transaksi pun.',
      focus: 'ledger',
      effects: [
        { kind: 'heat', node: 'ledger', value: 60 },
        { kind: 'capacity', node: 'ledger', value: 10 },
      ],
      options: [
        {
          id: 'prioritas',
          kicker: 'Prioritas',
          label: 'Utamakan pencatatan',
          description: 'Settlement sinkron ke Bank mitra A diturunkan ke 30% agar database ledger tetap tercatat.',
          hint: 'Database aman dan ledger mendingin; Bank mitra A kekurangan transaksi sampai pool pulih.',
          actions: [{ type: 'valve', from: 'ledger', to: 'bnk1', weight: 0.3 }],
          after: 'Settlement Bank mitra A diturunkan ke 30%. Ledger mencatat lebih dulu.',
        },
        {
          id: 'async',
          kicker: 'Alihkan',
          label: 'Settlement lewat message bus',
          description: 'Koneksi baru message bus → Bank mitra A (−40 jt). Bank A ikut menerima event secara asinkron.',
          hint: 'Ledger lega; Bank mitra B berbagi bus dan bisa melambat.',
          actions: [{ type: 'connect', from: 'bus', to: 'bnk1' }],
          after: 'Koneksi message bus → Bank mitra A dipasang.',
        },
        {
          id: 'scale',
          kicker: 'Dorong',
          label: 'Autoscale ledger ×1',
          description: 'Pool koneksi dinaikkan dan ledger di-autoscale ×1. Biaya cloud dan panasnya terus naik.',
          hint: 'Semua tujuan terlayani — selama ledger tidak kepanasan. Lepas autoscale sebelum terlambat.',
          effects: [{ kind: 'capacity', node: 'ledger', value: 20 }],
          actions: [{ type: 'overclock', node: 'ledger', level: 1 }],
          after: 'Pool koneksi dinaikkan; layanan ledger di-autoscale ×1.',
        },
      ],
    },
    { t: 62, kind: 'capacity', node: 'ledger', value: 20, after: 'Pool koneksi database dipulihkan — ledger kembali normal.', tone: 'good' },
    { t: 70, lead: 10, mark: 'GMV live', kind: 'need', node: 'dash', need: { speed: 1.05 }, text: 'Merchant besar memantau GMV detik demi detik: dashboard akan menuntut kecepatan ≥ 1,05.', after: 'Dashboard merchant kini menuntut kecepatan ≥ 1,05.', tone: 'bad', warn: true },
    { t: 86, lead: 6, mark: 'QRIS', kind: 'outage', node: 'qris', duration: 10, text: 'Switching QRIS akan maintenance darurat.', after: 'QRIS merchant terputus 10 langkah.', warn: true, critical: true, sound: 'thud' },
    { t: 104, mark: 'reda', kind: 'rate', node: 'app', value: 15, after: 'Puncak flash sale lewat. Trafik aplikasi kembali normal.', tone: 'good' },
  ],
  objectives: [
    { id: 'o1', kind: 'service', value: 0.8, label: 'Sukses ≥ 80%' },
    { id: 'o2', kind: 'vital', label: 'Database ledger tak pernah kehilangan transaksi' },
    { id: 'o3', kind: 'budget', value: 0, label: 'Anggaran cloud tidak minus' },
  ],
};
