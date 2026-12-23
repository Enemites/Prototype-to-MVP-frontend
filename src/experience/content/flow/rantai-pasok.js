// CONTENT · Flow — supply chain. Pure data: names, numbers, rules.
// The AI's starting network is deliberately broken: the manual sorting line
// is the only way through, the Bandung route ends at a closed bridge, and the
// QC station and the Purwakarta transit are lying unconnected on the bench.

export default {
  id: 'flow-rantai-pasok',
  module: 'flow',
  label: 'Rantai pasok',
  kicker: 'Distribusi Lebaran · H-10',
  title: 'Kenapa barang tidak sampai ke Jakarta dan Bandung?',
  prompt: 'AI mengusulkan alur ini. Jalankan satu hari, lihat di mana macetnya, lalu perbaiki.',
  parameters: {
    mode: 'input',
    editable: true,
    unit: 'palet/hari',
    default_edge: 'route',
  },
  content: {
    budget_unit: 'jt',
    parts: [
      { id: 'part_sortir', label: 'Sortir otomatis', type: 'process', capacity: 70, cost: 90, glyph: 'boxes', note: 'Lini sortir sewaan 2 minggu' },
      { id: 'part_transit', label: 'Gudang transit', type: 'process', capacity: 60, cost: 50, glyph: 'warehouse' },
      { id: 'part_bagi', label: 'Titik bagi', type: 'decision', cost: 15, glyph: 'network' },
    ],
    messages: {
      pass: 'Kedua kota terisi sebelum arus mudik.',
      fail: 'Masih ada rak kosong menjelang Lebaran.',
    },
  },
  node_types: [
    { key: 'source', label: 'Pabrik' },
    { key: 'process', label: 'Fasilitas' },
    { key: 'decision', label: 'Titik bagi' },
    { key: 'output', label: 'Toko' },
    { key: 'blocker', label: 'Gangguan' },
  ],
  edge_types: [
    { key: 'route', label: 'Rute truk' },
    { key: 'dependency', label: 'Butuh lolos' },
  ],
  nodes: [
    { id: 'pabrik', label: 'Pabrik Cikarang', type: 'source', rate: 120, locked: true, glyph: 'factory' },
    { id: 'gudang', label: 'Gudang Pusat', type: 'process', capacity: 120, glyph: 'warehouse' },
    { id: 'sortir', label: 'Sortir Manual', type: 'process', capacity: 60, glyph: 'boxes' },
    { id: 'bagi', label: 'Hub Cikampek', type: 'decision', glyph: 'network' },
    { id: 'jembatan', label: 'Jembatan Cipularang', type: 'blocker', glyph: 'siren', note: 'Ditutup untuk perbaikan' },
    { id: 'qc', label: 'Quality Check', type: 'process', capacity: 140, glyph: 'badge' },
    { id: 'purwakarta', label: 'Transit Purwakarta', type: 'process', capacity: 60, glyph: 'truck' },
    { id: 'jkt', label: 'Toko Jakarta', type: 'output', need: 55, locked: true, glyph: 'store' },
    { id: 'bdg', label: 'Toko Bandung', type: 'output', need: 45, locked: true, glyph: 'store' },
  ],
  edges: [
    { id: 'r1', from: 'pabrik', to: 'gudang', type: 'route', locked: true },
    { id: 'r2', from: 'gudang', to: 'sortir', type: 'route' },
    { id: 'r3', from: 'sortir', to: 'bagi', type: 'route' },
    { id: 'r4', from: 'bagi', to: 'jkt', type: 'route' },
    { id: 'r5', from: 'bagi', to: 'jembatan', type: 'route' },
    { id: 'r6', from: 'jembatan', to: 'bdg', type: 'route' },
  ],
  rules: [
    { id: 'r_orphan', kind: 'no_orphan', label: 'Semua fasilitas terpakai' },
    { id: 'r_dead', kind: 'no_dead_end', label: 'Tidak ada truk yang berhenti di jalan' },
    { id: 'r_branch', kind: 'branches', label: 'Titik bagi melayani ≥ 2 arah' },
    { id: 'r_loop', kind: 'acyclic', label: 'Tanpa rute berputar', hard: true },
    { id: 'r_forbid', kind: 'forbid', from: 'pabrik', to: 'jkt', label: 'Pabrik tidak kirim langsung ke toko', hard: true },
  ],
  constraints: {
    budget: 120,
    max_nodes: 12,
    max_steps: 6,
    order: [
      { before: 'qc', after: 'jkt', label: 'QC sebelum Toko Jakarta' },
      { before: 'qc', after: 'bdg', label: 'QC sebelum Toko Bandung' },
    ],
  },
  evaluation: {
    feedback: 'run',
    pass: 0.8,
    goals: [
      { id: 'g_need', kind: 'need', label: 'Setiap toko terisi sesuai pesanan' },
      { id: 'g_jam', kind: 'no_bottleneck', label: 'Tidak ada antrean palet' },
      { id: 'g_block', kind: 'no_blocked', label: 'Tidak ada truk tertahan' },
    ],
  },
  after: [
    { id: 'jalan', if: { 'evaluation.pass': true }, tone: 'good', say: 'H-3 Lebaran: rak di Jakarta dan Bandung penuh.', why: 'Truk ke Bandung tidak lagi menunggu jembatan, dan sortir tidak lagi menahan barang.' },
    { id: 'apa-adanya', if: { operations: { max: 0 } }, tone: 'bad', say: 'H-3 Lebaran: Toko Bandung kosong, 60 palet menumpuk di sortir.', why: 'Usulan AI lewat jembatan yang ditutup, dan sortir manual hanya muat 60 palet.' },
    { id: 'cukup', if: { 'evaluation.delivered': { min: 70 } }, tone: 'mixed', say: 'H-3 Lebaran: sebagian besar rak terisi, sisanya menunggu truk berikutnya.', why: 'Masih ada satu titik yang menahan barang.' },
    { id: 'kurang', tone: 'bad', say: 'H-3 Lebaran: dua toko menelepon menanyakan barang.', why: 'Alurnya sudah berubah, tetapi sumbatan utamanya masih ada.' },
  ],
};
