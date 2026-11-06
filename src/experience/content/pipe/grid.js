// CONTENT (example) · an evening power grid as a flow plant.
// Purity reads as power quality (stable voltage/frequency); velocity as how
// fast supply reaches load. Used inside the "Grid Senja" arena (18.00–21.00).

export default {
  id: 'pipe-grid',
  module: 'pipe',
  label: 'Contoh · Jaringan listrik senja',
  kicker: 'Energi & infrastruktur',
  title: 'Grid Senja: tiga jam beban puncak',
  brief:
    'Matahari terbenam, PLTS meredup, beban rumah tangga naik. Rumah sakit dan data center bank butuh daya yang bersih dan cepat; permukiman butuh banyak. Tiga jam sampai beban turun — jangan biarkan satu pun kelaparan.',
  seed: 9,
  motif: 'terrain',
  clock: { format: 'time', start: 1080, per: 1.5 },
  duration: 120,
  budget: 1000,
  vocab: { flow: 'Daya', volume: 'Daya', velocity: 'Respons', purity: 'Kualitas daya', unit: 'MW', budget: 'Anggaran', budgetUnit: 'jt', service: 'Terlayani', verbs: { bend: 'Bypass stabilizer', overclock: 'Paksa beban' } },
  flows: [{ id: 'listrik', label: 'Listrik', slot: 1 }],
  nodes: [
    { id: 'pltu', name: 'PLTU Teluk', role: 'source', origin: 'infrastructure', flow: 'listrik', rate: 30, purity: 0.7, glyph: 'factory' },
    { id: 'plta', name: 'PLTA Waduk', role: 'source', origin: 'natural', flow: 'listrik', rate: 18, purity: 0.9, reserve: 1500, glyph: 'waves' },
    { id: 'plts', name: 'PLTS Atap', role: 'source', origin: 'natural', flow: 'listrik', rate: 16, purity: 0.86, glyph: 'sun' },
    { id: 'gi1', name: 'Gardu Utara', role: 'relay', origin: 'infrastructure', capacity: 44, glyph: 'network' },
    { id: 'gi2', name: 'Gardu Selatan', role: 'relay', origin: 'infrastructure', capacity: 34, glyph: 'network' },
    { id: 'svc', name: 'Stabilizer SVC', role: 'transformer', origin: 'built', capacity: 26, gain: 0.6, hold: 1, glyph: 'activity' },
    { id: 'rs', name: 'RS Harapan', role: 'sink', origin: 'natural', vital: true, need: { rate: 6, purity: 0.88, speed: 0.95, flow: 'listrik' }, glyph: 'health' },
    { id: 'dc', name: 'Data Center Bank', role: 'sink', origin: 'natural', need: { rate: 8, purity: 0.9, speed: 1.05, flow: 'listrik' }, glyph: 'server' },
    { id: 'kota', name: 'Permukiman', role: 'sink', origin: 'natural', need: { rate: 20, purity: 0.62, speed: 0.8, flow: 'listrik' }, glyph: 'home' },
    { id: 'ind', name: 'Kawasan Industri', role: 'sink', origin: 'natural', need: { rate: 16, purity: 0.7, speed: 0.9, flow: 'listrik' }, glyph: 'factory' },
  ],
  pipes: [
    { from: 'pltu', to: 'gi1', capacity: 30, lag: 3 },
    { from: 'plta', to: 'gi1', capacity: 20, lag: 3 },
    { from: 'plts', to: 'gi2', capacity: 18, lag: 3 },
    { from: 'gi1', to: 'svc', capacity: 24, lag: 2 },
    { from: 'gi1', to: 'kota', capacity: 24, lag: 4 },
    { from: 'svc', to: 'rs', capacity: 12, lag: 3 },
    { from: 'svc', to: 'dc', capacity: 14, lag: 3 },
    { from: 'gi2', to: 'ind', capacity: 20, lag: 3 },
  ],
  build: [
    { kind: 'buffer', name: 'Baterai Grid', glyph: 'battery', cost: 140, calibration: 4, capacity: 22, storage: 90 },
    { kind: 'transformer', name: 'Filter Harmonik', glyph: 'filter', cost: 110, calibration: 6, capacity: 22, gain: 0.45, hold: 1 },
    { kind: 'relay', name: 'Gardu Bergerak', glyph: 'network', cost: 60, calibration: 2, capacity: 26 },
  ],
  requests: [
    { id: 'pltg', name: 'PLTG Peaker', role: 'source', flow: 'listrik', rate: 22, purity: 0.78, glyph: 'flame', odds: 0.9, wait: 6, note: 'Cepat, mahal, tidak sebersih PLTA.' },
    { id: 'inter', name: 'Interkoneksi Pulau', role: 'source', flow: 'listrik', rate: 20, purity: 0.86, glyph: 'zap', odds: 0.7, wait: 14, minService: 0.65, note: 'Operator seberang menyetujui bila jaringanmu stabil (layanan ≥ 65%).' },
  ],
  costs: { connect: 45, overclock: 2.5 },
  script: [
    { t: 22, lead: 10, kind: 'need', node: 'kota', need: { rate: 28 }, text: 'Pukul 18.48 beban permukiman akan naik ke 28 MW.', after: 'Beban puncak: permukiman kini menarik 28 MW.', tone: 'bad', warn: true },
    { t: 32, lead: 8, kind: 'rate', node: 'plts', value: 6, text: 'Matahari akan terbenam — PLTS turun drastis.', after: 'Matahari terbenam. PLTS tinggal 6 MW.', warn: true },
    { t: 48, kind: 'rate', node: 'plts', value: 0, after: 'PLTS padam total untuk malam ini.', tone: 'caution' },
    { t: 62, lead: 10, kind: 'need', node: 'dc', need: { speed: 1.15, purity: 0.92 }, text: 'Bank: puncak transaksi malam butuh respons lebih cepat dan daya lebih bersih.', after: 'Data center bank menaikkan standar: respons ≥ 1,15, kualitas ≥ 92%.', tone: 'caution', warn: true },
    { t: 80, lead: 6, kind: 'outage', node: 'gi2', duration: 14, text: 'Badai mendekat dari selatan — Gardu Selatan berisiko.', after: 'Petir menyambar Gardu Selatan. Padam 14 langkah.', warn: true, critical: true, sound: 'thud' },
    { t: 100, kind: 'need', node: 'kota', need: { rate: 20 }, after: 'Beban permukiman mulai turun.', tone: 'good' },
  ],
  objectives: [
    { id: 'o1', kind: 'service', value: 0.8, label: 'Terlayani ≥ 80%' },
    { id: 'o2', kind: 'vital', label: 'RS tak pernah kelaparan daya' },
    { id: 'o3', kind: 'budget', value: 0, label: 'Anggaran tidak minus' },
  ],
  variants: {
    peaker: { addNodes: [{ id: 'pltg0', name: 'PLTG Peaker', role: 'source', origin: 'infrastructure', flow: 'listrik', rate: 22, purity: 0.78, glyph: 'flame' }], addPipes: [{ from: 'pltg0', to: 'gi2', capacity: 22, lag: 3 }], budget: -200 },
    demand: { patch: { ind: { need: { rate: 9, purity: 0.7, speed: 0.9, flow: 'listrik' } } } },
    shed: { patch: { kota: { need: { rate: 14, purity: 0.62, speed: 0.8, flow: 'listrik' } } } },
  },
};
