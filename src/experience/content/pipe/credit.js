// CONTENT (example) · a credit-scoring data pipeline.
// Data → cleaning / KYC → scoring model (converts data into decisions) →
// instant approvals, the regulator report and the risk desk.

export default {
  id: 'pipe-credit',
  module: 'pipe',
  label: 'Contoh · Pipeline data skor kredit',
  kicker: 'Data engineering & fintech',
  title: 'Skor Kredit: kampanye 11.11',
  brief:
    'Hari kampanye belanja. Aplikasi pinjaman harus menyetujui dalam hitungan detik, tapi regulator sedang mengaudit akurasi skor. Data mentahmu kotor. Seimbangkan kecepatan persetujuan dengan akurasi laporan — keduanya diawasi.',
  seed: 31,
  motif: 'circuit',
  clock: { format: 'time', start: 540, per: 5 },
  duration: 120,
  budget: 950,
  vocab: { flow: 'Data', volume: 'Volume', velocity: 'Kecepatan', purity: 'Akurasi', unit: 'rb rec', budget: 'Anggaran', budgetUnit: 'jt', service: 'SLA', verbs: { bend: 'Lewati validasi', overclock: 'Skala paksa' } },
  flows: [
    { id: 'data', label: 'Data mentah', slot: 2 },
    { id: 'skor', label: 'Skor', slot: 3 },
  ],
  nodes: [
    { id: 'app', name: 'Data Aplikasi', role: 'source', origin: 'natural', flow: 'data', rate: 20, purity: 0.55, glyph: 'phone' },
    { id: 'telco', name: 'Mitra Telco', role: 'source', origin: 'natural', flow: 'data', rate: 12, purity: 0.65, glyph: 'antenna' },
    { id: 'biro', name: 'Biro Kredit', role: 'source', origin: 'infrastructure', flow: 'data', rate: 10, purity: 0.86, glyph: 'landmark' },
    { id: 'lake', name: 'Data Lake', role: 'buffer', origin: 'infrastructure', capacity: 34, storage: 130, fill: 0.35, glyph: 'database' },
    { id: 'clean', name: 'Pembersihan', role: 'transformer', origin: 'built', capacity: 28, gain: 0.45, hold: 1, glyph: 'filter' },
    { id: 'kyc', name: 'Validasi KYC', role: 'transformer', origin: 'built', capacity: 18, gain: 0.55, hold: 2, glyph: 'usercheck' },
    { id: 'model', name: 'Model Skor', role: 'transformer', origin: 'built', capacity: 30, gain: 0.3, hold: 1, converts: { from: 'data', to: 'skor' }, glyph: 'brain' },
    { id: 'approve', name: 'Persetujuan Instan', role: 'sink', origin: 'natural', need: { rate: 14, purity: 0.72, speed: 0.7, flow: 'skor' }, glyph: 'badge' },
    { id: 'reg', name: 'Laporan Regulator', role: 'sink', origin: 'natural', vital: true, need: { rate: 5, purity: 0.88, speed: 0.45, flow: 'skor' }, glyph: 'scale' },
    { id: 'risk', name: 'Meja Risiko', role: 'sink', origin: 'natural', need: { rate: 7, purity: 0.82, speed: 0.55, flow: 'skor' }, glyph: 'shieldcheck' },
  ],
  pipes: [
    { from: 'app', to: 'lake', capacity: 24, lag: 3 },
    { from: 'telco', to: 'lake', capacity: 16, lag: 3 },
    { from: 'biro', to: 'kyc', capacity: 14, lag: 3 },
    { from: 'lake', to: 'clean', capacity: 26, lag: 2 },
    { from: 'clean', to: 'model', capacity: 26, lag: 2 },
    { from: 'kyc', to: 'model', capacity: 16, lag: 2 },
    { from: 'model', to: 'approve', capacity: 18, lag: 2 },
    { from: 'model', to: 'reg', capacity: 10, lag: 3, weight: 0.6 },
    { from: 'model', to: 'risk', capacity: 12, lag: 3, weight: 0.7 },
  ],
  build: [
    { kind: 'transformer', name: 'Validator Tambahan', glyph: 'filecheck', cost: 120, calibration: 6, capacity: 20, gain: 0.4, hold: 1 },
    { kind: 'buffer', name: 'Cache', glyph: 'layers', cost: 70, calibration: 2, capacity: 26, storage: 80 },
    { kind: 'relay', name: 'Antrean Pesan', glyph: 'workflow', cost: 50, calibration: 1, capacity: 26 },
  ],
  requests: [
    { id: 'ecom', name: 'Data E-commerce', role: 'source', flow: 'data', rate: 16, purity: 0.62, glyph: 'bag', odds: 0.8, wait: 10, note: 'Volume besar, akurasi sedang.' },
    { id: 'bankx', name: 'Bank Mitra (API)', role: 'source', flow: 'data', rate: 10, purity: 0.9, glyph: 'cash', odds: 0.6, wait: 16, minService: 0.7, note: 'Hanya mau bermitra bila SLA ≥ 70%.' },
  ],
  costs: { connect: 35, overclock: 2 },
  script: [
    { t: 26, lead: 10, kind: 'need', node: 'approve', need: { speed: 0.95, rate: 18 }, text: 'Pukul 11.10 kampanye 11.11 dimulai: persetujuan harus lebih cepat.', after: 'Kampanye dimulai. Persetujuan instan kini menuntut kecepatan ≥ 0,95 dan 18 rb rec.', tone: 'caution', warn: true },
    { t: 52, lead: 6, kind: 'outage', node: 'telco', duration: 16, text: 'Mitra Telco mengumumkan pemeliharaan API.', after: 'API Mitra Telco mati 16 langkah.', warn: true },
    { t: 70, lead: 10, kind: 'need', node: 'reg', need: { purity: 0.93 }, text: 'Regulator akan memperketat audit akurasi skor.', after: 'Audit diperketat: laporan regulator kini menuntut akurasi ≥ 93%.', tone: 'bad', warn: true },
    { t: 96, kind: 'need', node: 'approve', need: { speed: 0.7, rate: 14 }, after: 'Puncak kampanye lewat. Tekanan persetujuan turun.', tone: 'good' },
  ],
  objectives: [
    { id: 'o1', kind: 'service', value: 0.78, label: 'SLA ≥ 78%' },
    { id: 'o2', kind: 'vital', label: 'Laporan regulator tak pernah kosong' },
    { id: 'o3', kind: 'budget', value: 0, label: 'Anggaran tidak minus' },
  ],
};
