// CONTENT (neutral) · the pipe module with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'pipe-platform',
  module: 'pipe',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Pabrik Skematik',
  brief:
    'Semua nama di sini adalah placeholder. Aliran α bergerak dari kiri ke kanan; setiap Tujuan punya kotak target kecepatan × kemurnian yang digeser oleh dunia. Tugasmu: masukkan titik ke kotak, dan jaga tetap di sana.',
  seed: 5,
  motif: 'blueprint',
  clock: { format: 'step', label: 'Langkah' },
  duration: 120,
  budget: 900,
  vocab: { flow: 'Aliran', volume: 'Volume', velocity: 'Kecepatan', purity: 'Kemurnian', unit: 'u', budget: 'Anggaran', service: 'Layanan', verbs: { bend: 'Bypass', overclock: 'Overclock' } },
  flows: [{ id: 'alpha', label: 'α', slot: 0 }],
  nodes: [
    { id: 'sa', name: 'Sumber A', role: 'source', origin: 'natural', flow: 'alpha', rate: 22, purity: 0.58, reserve: 2200, glyph: 'droplets' },
    { id: 'sb', name: 'Sumber B', role: 'source', origin: 'infrastructure', flow: 'alpha', rate: 14, purity: 0.8, glyph: 'factory' },
    { id: 'buf', name: 'Penyangga', role: 'buffer', origin: 'infrastructure', capacity: 30, storage: 110, fill: 0.4, glyph: 'database' },
    { id: 'rel', name: 'Relay', role: 'relay', origin: 'infrastructure', capacity: 26, glyph: 'network' },
    { id: 'proc', name: 'Proses P', role: 'transformer', origin: 'built', capacity: 24, gain: 0.55, hold: 1, glyph: 'filter' },
    { id: 't1', name: 'Tujuan 1', role: 'sink', origin: 'natural', vital: true, need: { rate: 9, purity: 0.82, speed: 0.9, flow: 'alpha' }, glyph: 'target' },
    { id: 't2', name: 'Tujuan 2', role: 'sink', origin: 'natural', need: { rate: 12, purity: 0.62, speed: 1.0, flow: 'alpha' }, glyph: 'target' },
    { id: 't3', name: 'Tujuan 3', role: 'sink', origin: 'natural', need: { rate: 8, purity: 0.7, speed: 1.15, flow: 'alpha' }, glyph: 'target' },
  ],
  pipes: [
    { from: 'sa', to: 'buf', capacity: 24, lag: 3 },
    { from: 'sb', to: 'rel', capacity: 18, lag: 3 },
    { from: 'buf', to: 'proc', capacity: 22, lag: 3 },
    { from: 'buf', to: 't2', capacity: 16, lag: 4, weight: 0.5 },
    { from: 'proc', to: 't1', capacity: 16, lag: 3 },
    { from: 'rel', to: 't3', capacity: 16, lag: 4 },
  ],
  build: [
    { kind: 'transformer', name: 'Proses baru', glyph: 'filter', cost: 120, calibration: 6, capacity: 20, gain: 0.45, hold: 1 },
    { kind: 'buffer', name: 'Penyangga baru', glyph: 'database', cost: 80, calibration: 2, capacity: 24, storage: 90 },
    { kind: 'relay', name: 'Relay baru', glyph: 'network', cost: 50, calibration: 1, capacity: 24 },
  ],
  requests: [
    { id: 'sc', name: 'Sumber C', role: 'source', flow: 'alpha', rate: 16, purity: 0.75, glyph: 'droplets', odds: 0.75, wait: 10, minService: 0.6, note: 'Disetujui bila layanan ≥ 60%.' },
  ],
  costs: { connect: 40, overclock: 2 },
  script: [
    { t: 30, lead: 10, kind: 'need', node: 't2', need: { purity: 0.8 }, text: 'Tujuan 2 akan menuntut kemurnian ≥ 80%.', after: 'Tujuan 2 kini menuntut kemurnian ≥ 80%.', tone: 'caution', warn: true },
    { t: 60, lead: 8, kind: 'need', node: 't3', need: { speed: 1.45 }, text: 'Tujuan 3 akan menuntut aliran lebih cepat.', after: 'Tujuan 3 kini menuntut kecepatan ≥ 1,45.', tone: 'caution', warn: true },
    { t: 85, lead: 8, kind: 'outage', node: 'rel', duration: 12, text: 'Relay akan dimatikan untuk perawatan.', after: 'Relay mati 12 langkah.', warn: true },
  ],
  objectives: [
    { id: 'o1', kind: 'service', value: 0.8, label: 'Layanan ≥ 80%' },
    { id: 'o2', kind: 'vital', label: 'Tujuan vital tak pernah kelaparan' },
    { id: 'o3', kind: 'budget', value: 0, label: 'Anggaran tidak minus' },
  ],
};
