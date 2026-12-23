// CONTENT · Flow — healthcare. Pure data.
// Flow arrives as OUTPUT first (the AI shows how the emergency department
// runs tonight); after the test run the user may take over and edit it, so
// the same structure becomes INPUT.

export default {
  id: 'flow-igd',
  module: 'flow',
  label: 'Alur pasien IGD',
  kicker: 'IGD RS Harapan · malam Minggu',
  title: 'Di mana pasien menumpuk malam ini?',
  prompt:
    'AI mengusulkan alur ini untuk 30 pasien per jam. Jalankan, lihat di mana macetnya, lalu perbaiki.',
  parameters: {
    mode: 'output',
    editable: true,
    unit: 'pasien/jam',
    default_edge: 'sequence',
  },
  content: {
    budget_unit: 'perawat',
    parts: [
      { id: 'part_fast', label: 'Jalur cepat', type: 'process', capacity: 15, cost: 1, glyph: 'activity', note: 'Pasien ringan langsung ditangani' },
      { id: 'part_tele', label: 'Konsul jarak jauh', type: 'process', capacity: 10, cost: 1, glyph: 'phone' },
      { id: 'part_pilah', label: 'Pos pilah', type: 'decision', cost: 1, glyph: 'scale' },
    ],
    messages: {
      pass: 'Tidak ada pasien yang tertahan malam ini.',
      fail: 'Pasien masih menumpuk di IGD.',
    },
  },
  node_types: [
    { key: 'source', label: 'Kedatangan' },
    { key: 'process', label: 'Layanan' },
    { key: 'decision', label: 'Pemilahan' },
    { key: 'output', label: 'Keluar IGD' },
    { key: 'blocker', label: 'Hambatan' },
  ],
  edge_types: [
    { key: 'sequence', label: 'Alur pasien' },
    { key: 'dependency', label: 'Menunggu hasil' },
  ],
  nodes: [
    { id: 'datang', label: 'Pasien datang', type: 'source', rate: 30, locked: true, glyph: 'users' },
    { id: 'triase', label: 'Triase', type: 'decision', capacity: 18, glyph: 'health' },
    { id: 'tindakan', label: 'Ruang tindakan', type: 'process', capacity: 14, glyph: 'usercheck' },
    { id: 'lab', label: 'Laboratorium', type: 'process', capacity: 30, glyph: 'scan' },
    { id: 'spesialis', label: 'Antre spesialis', type: 'blocker', glyph: 'octagon', note: 'Dokter spesialis baru datang pagi' },
    { id: 'inap', label: 'Rawat inap', type: 'output', need: 6, locked: true, glyph: 'building' },
    { id: 'pulang', label: 'Pulang', type: 'output', need: 14, locked: true, glyph: 'home' },
  ],
  edges: [
    { id: 'p1', from: 'datang', to: 'triase', type: 'sequence', locked: true },
    { id: 'p2', from: 'triase', to: 'tindakan', type: 'sequence', weight: 2 },
    { id: 'p3', from: 'triase', to: 'pulang', type: 'sequence', weight: 1 },
    { id: 'p4', from: 'tindakan', to: 'spesialis', type: 'sequence' },
    { id: 'p5', from: 'spesialis', to: 'inap', type: 'sequence' },
    { id: 'd1', from: 'lab', to: 'tindakan', type: 'dependency' },
  ],
  rules: [
    { id: 'r_orphan', kind: 'no_orphan', label: 'Setiap layanan terhubung' },
    { id: 'r_dead', kind: 'no_dead_end', label: 'Tidak ada pasien tanpa jalan keluar' },
    { id: 'r_loop', kind: 'acyclic', label: 'Pasien tidak berputar-putar', hard: true },
  ],
  constraints: {
    budget: 2,
    max_nodes: 10,
    max_steps: 5,
    order: [{ before: 'triase', after: 'tindakan', label: 'Triase sebelum ruang tindakan' }],
  },
  evaluation: {
    feedback: 'run',
    pass: 0.8,
    goals: [
      { id: 'g_need', kind: 'need', label: 'Pasien sampai ke tujuan akhirnya' },
      { id: 'g_jam', kind: 'no_bottleneck', label: 'Tidak ada antrean di layanan' },
      { id: 'g_wait', kind: 'no_waiting', label: 'Tidak ada yang menunggu hasil' },
      { id: 'g_block', kind: 'no_blocked', label: 'Tidak ada pasien tertahan' },
    ],
  },
  after: [
    { id: 'jalan', if: { 'evaluation.pass': true }, tone: 'good', say: 'Pukul 02.00: ruang tunggu kosong.', why: 'Pasien ringan tidak lagi antre di pintu yang sama dengan pasien berat.' },
    { id: 'apa-adanya', if: { operations: { max: 0 } }, tone: 'bad', say: 'Pukul 02.00: dua belas pasien masih duduk di depan triase.', why: 'Triase hanya muat 18 pasien per jam, padahal yang datang 30.' },
    { id: 'cukup', if: { 'evaluation.delivered': { min: 14 } }, tone: 'mixed', say: 'Pukul 02.00: antrean berkurang separuh.', why: 'Satu titik masih lebih lambat daripada pasien yang datang.' },
    { id: 'kurang', tone: 'bad', say: 'Pukul 02.00: antreannya pindah ke ruang sebelah.', why: 'Sumbatan pertama hilang, dan yang berikutnya langsung terlihat.' },
  ],
};
