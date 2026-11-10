// CONTENT (neutral) · the Flow module with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Fields follow the Confluence "Flow" AI-side schema:
// nodes, edges, node_types, edge_types, rules, constraints, evaluation
// (+ parameters and content, the common Function Flow pattern).

export default {
  id: 'flow-platform',
  module: 'flow',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Rakit mesinnya sampai setiap Tujuan menyala',
  prompt:
    'Struktur awal dari AI belum bekerja: ada node yang terlepas, cabang yang menabrak hambatan, dan satu proses yang kewalahan. Sambungkan, sisipkan, ganti, atau lepas node — lalu uji jalan.',
  parameters: {
    mode: 'input',
    editable: true,
    unit: 'u',
    default_edge: 'sequence',
  },
  content: {
    budget_unit: 'kredit',
    parts: [
      { id: 'part_proc', label: 'Proses baru', type: 'process', capacity: 8, cost: 40, glyph: 'cpu' },
      { id: 'part_dec', label: 'Cabang baru', type: 'decision', cost: 20, glyph: 'workflow' },
    ],
    messages: {
      pass: 'Mesin bekerja: setiap Tujuan menyala.',
      fail: 'Mesin belum bekerja — lihat gelembung di atas node.',
    },
  },
  node_types: [
    { key: 'source', label: 'Sumber' },
    { key: 'process', label: 'Proses' },
    { key: 'decision', label: 'Cabang' },
    { key: 'output', label: 'Tujuan' },
    { key: 'blocker', label: 'Hambatan' },
  ],
  edge_types: [
    { key: 'sequence', label: 'Alur' },
    { key: 'dependency', label: 'Bergantung' },
  ],
  nodes: [
    { id: 'a', label: 'Sumber A', type: 'source', rate: 24, locked: true, glyph: 'circle' },
    { id: 'p1', label: 'Proses P1', type: 'process', capacity: 24, glyph: 'square' },
    { id: 'c', label: 'Cabang C', type: 'decision', glyph: 'diamond' },
    { id: 'p2', label: 'Proses P2', type: 'process', capacity: 8, glyph: 'square' },
    { id: 'h', label: 'Hambatan H', type: 'blocker', glyph: 'octagon' },
    { id: 'v', label: 'Verifikasi V', type: 'process', capacity: 24, glyph: 'hexagon' },
    { id: 't1', label: 'Tujuan 1', type: 'output', need: 10, locked: true, glyph: 'target' },
    { id: 't2', label: 'Tujuan 2', type: 'output', need: 8, locked: true, glyph: 'target' },
  ],
  edges: [
    { id: 'e1', from: 'a', to: 'p1', type: 'sequence', locked: true },
    { id: 'e2', from: 'p1', to: 'c', type: 'sequence' },
    { id: 'e3', from: 'c', to: 'p2', type: 'sequence' },
    { id: 'e4', from: 'p2', to: 't1', type: 'sequence' },
    { id: 'e5', from: 'c', to: 'h', type: 'sequence' },
    { id: 'e6', from: 'h', to: 't2', type: 'sequence' },
  ],
  rules: [
    { id: 'r_orphan', kind: 'no_orphan', label: 'Tidak ada node yang terlepas' },
    { id: 'r_dead', kind: 'no_dead_end', label: 'Tidak ada jalan buntu' },
    { id: 'r_branch', kind: 'branches', label: 'Setiap cabang punya ≥ 2 jalur' },
    { id: 'r_loop', kind: 'acyclic', label: 'Tanpa putaran', hard: true },
    { id: 'r_forbid', kind: 'forbid', from: 'a', to: 't1', label: 'Sumber A tidak langsung ke Tujuan 1', hard: true },
  ],
  constraints: {
    budget: 100,
    max_nodes: 10,
    max_steps: 5,
    order: [{ before: 'v', after: 't1', label: 'Verifikasi V sebelum Tujuan 1' }],
  },
  evaluation: {
    feedback: 'run',
    pass: 0.8,
    goals: [
      { id: 'g_need', kind: 'need', label: 'Kebutuhan tiap Tujuan terpenuhi' },
      { id: 'g_jam', kind: 'no_bottleneck', label: 'Tidak ada yang macet' },
      { id: 'g_block', kind: 'no_blocked', label: 'Tidak ada aliran tertahan' },
    ],
  },
};
