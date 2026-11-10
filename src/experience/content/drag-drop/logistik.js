// CONTENT · Drag and Drop in a supply-chain / disaster-relief domain.
// Stock comes in units (quantity > 1) so the player splits one item over
// several targets. Pure data: no colours, shapes or code.

export default {
  id: 'drag-drop-logistik',
  module: 'drag-drop',
  label: 'Contoh · Logistik bencana',
  kicker: 'Banjir hari ke-2 · 13 muatan',
  title: 'Muat bantuan sebelum air naik lagi',
  prompt: 'Gudang, truk, perahu, posko — masing-masing punya batas. Bagi muatan supaya kebutuhan terpenuhi tanpa menghabiskan anggaran angkut.',

  // ── Parameters ───────────────────────────────────────────────────────
  parameters: { snap_rule: 'slot' },
  meters: [
    { id: 'kebutuhan', label: 'Kebutuhan terpenuhi', unit: '%', start: 18, min: 0, max: 100, better: 'up' },
    { id: 'biaya', label: 'Biaya angkut', unit: 'jt', start: 0, min: 0, max: 60, better: 'down' },
    { id: 'cadangan', label: 'Stok cadangan', unit: 'hari', start: 1, min: 0, max: 8, better: 'up', digits: 1 },
  ],

  // ── Content ──────────────────────────────────────────────────────────
  items: [
    { id: 'beras', label: 'Beras', meta: 'karung 50 kg', initials: 'BR', quantity: 4, tags: ['pangan', 'berat'] },
    { id: 'air', label: 'Air bersih', meta: 'palet galon', initials: 'AI', quantity: 3, tags: ['pangan'] },
    { id: 'obat', label: 'Obat & P3K', meta: 'kotak medis', initials: 'OB', quantity: 2, tags: ['medis', 'ringan'] },
    { id: 'tenda', label: 'Tenda', meta: 'paket 10 orang', initials: 'TD', quantity: 2, tags: ['hunian'] },
    { id: 'solar', label: 'Solar genset', meta: 'jeriken 20 L', initials: 'SL', quantity: 2, tags: ['bbm'] },
  ],
  targets: [
    { id: 'posko', label: 'Posko pengungsian', hint: '412 orang · dapur belum jalan', kind: 'location', urgent: true },
    { id: 'truk', label: 'Truk ke Desa Hulu', hint: 'Jalan setengah tergenang', kind: 'lane' },
    { id: 'perahu', label: 'Perahu karet', hint: 'Cepat, muatan ringan saja', kind: 'lane' },
    { id: 'gudang', label: 'Gudang kabupaten', hint: 'Aman, tapi jauh dari warga', kind: 'container' },
  ],
  capacity: { posko: 5, truk: 3, perahu: 2, gudang: 4 },

  // ── Rules ────────────────────────────────────────────────────────────
  compatibility: [
    { item_id: 'beras', target_id: 'perahu', fit: 'blocked', note: 'Karung 50 kg menenggelamkan perahu karet' },
    { item_id: 'obat', target_id: 'perahu', fit: 'strong', note: 'Ringan, cepat, desa terisolasi menunggu' },
    { item_id: 'air', target_id: 'perahu', fit: 'weak', note: 'Berat, hanya satu palet per jalan' },
    { item_id: 'tenda', target_id: 'posko', fit: 'strong', note: 'Pengungsi tidur di lantai masjid' },
    { item_id: 'beras', target_id: 'posko', fit: 'strong', note: 'Dapur umum bisa langsung jalan' },
    { item_id: 'solar', target_id: 'posko', fit: 'weak', note: 'BBM di tengah pengungsi berisiko' },
    { item_id: 'obat', target_id: 'gudang', fit: 'weak', note: 'Obat tertahan, tidak sampai ke pasien' },
    { tag: 'berat', target_id: 'truk', fit: 'strong', note: 'Truk paling efisien untuk muatan berat' },
  ],
  conflicts: [{ items: ['solar', 'beras'], note: 'Solar dan beras satu muatan: risiko kontaminasi' }],
  placement_effects: [
    { target_id: 'posko', effects: { kebutuhan: 6, biaya: 1 } },
    { item_id: 'tenda', target_id: 'posko', effects: { kebutuhan: 3 }, note: 'Anak-anak tidak tidur di lantai' },
    { target_id: 'truk', effects: { kebutuhan: 5, biaya: 4 }, note: 'Desa Hulu terjangkau lewat darat' },
    { item_id: 'obat', target_id: 'perahu', effects: { kebutuhan: 9, biaya: 6 }, note: 'Puskesmas Hulu kembali buka' },
    { item_id: 'air', target_id: 'perahu', effects: { kebutuhan: 6, biaya: 6 } },
    { item_id: 'tenda', target_id: 'perahu', effects: { kebutuhan: 4, biaya: 6 } },
    { item_id: 'solar', target_id: 'perahu', effects: { kebutuhan: 3, biaya: 6 } },
    { target_id: 'gudang', effects: { cadangan: 0.8, biaya: 0.5 }, note: 'Menambah hari cadangan' },
    { item_id: 'solar', target_id: 'truk', effects: { kebutuhan: 2 }, note: 'Genset puskesmas hulu menyala' },
    { target_id: 'posko', min_units: 4, effects: { kebutuhan: 8 }, note: 'Dapur umum berdiri' },
  ],
  rules: { require_all: false, min_placed: 6, block_incompatible: true },
};
