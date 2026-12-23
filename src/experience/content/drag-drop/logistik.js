// CONTENT · Drag and Drop in a supply-chain / disaster-relief domain.
// Stock comes in units (quantity > 1) so the player splits one item over
// several targets. Pure data: no colours, shapes or code.

export default {
  id: 'drag-drop-logistik',
  module: 'drag-drop',
  label: 'Logistik bencana',
  kicker: 'Banjir hari ke-2 · 8 muatan',
  title: 'Ke mana 8 muatan bantuan ini?',
  prompt: 'Air naik lagi malam ini, dan tidak semuanya muat di tempat yang butuh.',

  // ── Parameters ───────────────────────────────────────────────────────
  parameters: { snap_rule: 'slot' },
  meters: [
    { id: 'kebutuhan', label: 'Terpenuhi', unit: '%', start: 18, min: 0, max: 100, better: 'up' },
    { id: 'biaya', label: 'Biaya', unit: 'jt', start: 0, min: 0, max: 30, better: 'down' },
    { id: 'cadangan', label: 'Cadangan', unit: 'hari', start: 1, min: 0, max: 5, better: 'up' },
  ],

  // ── Content ──────────────────────────────────────────────────────────
  items: [
    { id: 'beras', label: 'Beras', meta: 'karung 50 kg', initials: 'BR', glyph: 'wheat', quantity: 3, tags: ['pangan', 'berat'] },
    { id: 'air', label: 'Air bersih', meta: 'palet galon', initials: 'AI', glyph: 'droplet', quantity: 2, tags: ['pangan'] },
    { id: 'obat', label: 'Obat & P3K', meta: 'kotak medis', initials: 'OB', glyph: 'pill', quantity: 1, tags: ['medis', 'ringan'] },
    { id: 'tenda', label: 'Tenda', meta: 'paket 10 orang', initials: 'TD', glyph: 'tent', quantity: 1, tags: ['hunian'] },
    { id: 'solar', label: 'Solar genset', meta: 'jeriken 20 L', initials: 'SL', glyph: 'fuel', quantity: 1, tags: ['bbm'] },
  ],
  targets: [
    { id: 'posko', label: 'Posko pengungsian', hint: '412 orang, dapurnya belum jalan', kind: 'location', urgent: true },
    { id: 'truk', label: 'Truk ke Desa Hulu', hint: 'Jalan setengah tergenang', kind: 'lane' },
    { id: 'perahu', label: 'Perahu karet', hint: 'Cepat, muatan ringan saja', kind: 'lane' },
    { id: 'gudang', label: 'Gudang kabupaten', hint: 'Aman, tapi jauh dari warga', kind: 'container' },
  ],
  capacity: { posko: 4, truk: 2, perahu: 1, gudang: 4 },

  // ── Rules ────────────────────────────────────────────────────────────
  compatibility: [
    { item_id: 'beras', target_id: 'perahu', fit: 'blocked', note: 'Karung 50 kg menenggelamkan perahu karet' },
    { item_id: 'obat', target_id: 'perahu', fit: 'strong', note: 'Ringan, cepat, desa terisolasi menunggu' },
    { item_id: 'air', target_id: 'perahu', fit: 'weak', note: 'Berat, hanya satu palet per jalan' },
    { item_id: 'tenda', target_id: 'posko', fit: 'strong', note: 'Pengungsi tidur di lantai masjid' },
    { item_id: 'beras', target_id: 'posko', fit: 'strong', note: 'Dapur umum bisa langsung jalan' },
    { item_id: 'solar', target_id: 'posko', fit: 'weak', note: 'BBM di tengah pengungsi berisiko' },
    { item_id: 'obat', target_id: 'gudang', fit: 'weak', note: 'Obat tertahan, tidak sampai ke pasien' },
    { tag: 'berat', target_id: 'truk', fit: 'strong', note: 'Truk kuat membawa yang berat' },
  ],
  conflicts: [{ items: ['solar', 'beras'], note: 'Beras akan berbau solar' }],
  placement_effects: [
    { target_id: 'posko', effects: { kebutuhan: 8, biaya: 1 } },
    { item_id: 'tenda', target_id: 'posko', effects: { kebutuhan: 4 }, note: 'Anak-anak tidak tidur di lantai' },
    { target_id: 'truk', effects: { kebutuhan: 8, biaya: 5 }, note: 'Desa Hulu terjangkau lewat darat' },
    { item_id: 'obat', target_id: 'perahu', effects: { kebutuhan: 16, biaya: 8 }, note: 'Puskesmas Hulu kembali buka' },
    { item_id: 'air', target_id: 'perahu', effects: { kebutuhan: 8, biaya: 8 } },
    { item_id: 'tenda', target_id: 'perahu', effects: { kebutuhan: 6, biaya: 8 } },
    { item_id: 'solar', target_id: 'perahu', effects: { kebutuhan: 4, biaya: 8 } },
    { target_id: 'gudang', effects: { cadangan: 1 }, note: 'Menambah hari cadangan' },
    { item_id: 'solar', target_id: 'truk', effects: { kebutuhan: 3 }, note: 'Genset puskesmas hulu menyala' },
    { target_id: 'posko', min_units: 3, effects: { kebutuhan: 10 }, note: 'Dapur umum berdiri' },
  ],
  commit: 'Berangkatkan',
  rules: { require_all: true, block_incompatible: true },
  after: [
    { id: 'solar', if: { 'summary.clash': { min: 1 } }, tone: 'bad', say: 'Beras di posko berbau solar. Empat ratus orang makan mi instan malam ini.', why: 'Solar dan beras kamu taruh di tempat yang sama.' },
    { id: 'hulu', if: { 'summary.at': { has: 'obat>perahu' }, 'summary.kebutuhan': { min: 80 } }, tone: 'good', say: 'Posko makan hangat, dan puskesmas Desa Hulu buka lagi sebelum tengah malam.', why: 'Obatnya naik perahu, jalan tercepat ke desa yang terputus.' },
    { id: 'posko', if: { 'summary.kebutuhan': { min: 62 } }, tone: 'mixed', say: 'Posko makan hangat malam ini. Desa Hulu menunggu sampai lusa.', why: 'Muatan untuk desa lewat jalan yang setengah tergenang.' },
    { id: 'gudang', tone: 'bad', say: 'Airnya naik, dan sebagian besar muatan masih di gudang.', why: 'Gudang aman, tapi jauh dari orang yang membutuhkannya.' },
  ],
};
