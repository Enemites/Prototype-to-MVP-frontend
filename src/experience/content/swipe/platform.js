// CONTENT (neutral) · the Swipe module with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Pure data — the platform draws every card, bin, meter and motion.

export default {
  id: 'swipe-platform',
  module: 'swipe',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Meja Sortir',
  prompt: 'Satu kartu, satu nasib. Lempar ke laci — akibatnya tampil sebelum kamu melepas.',

  // ── Parameters ───────────────────────────────────────────────────────
  // direction_map: stable meaning per direction (right/left/up/down → action id)
  direction_map: { right: 'simpan', left: 'buang', up: 'ganti', down: 'tunda' },
  reversibility: true, // undo allowed until the batch is committed
  queue_state: { visible: 3, processed: [] }, // cards visible in the stack · items already processed
  rules: { require_all: true },
  meters: [
    { id: 'a', label: 'Metrik A', start: 50, min: 0, max: 100, better: 'up' },
    { id: 'b', label: 'Metrik B', start: 30, min: 0, max: 100, better: 'down' },
    { id: 'c', label: 'Metrik C', start: 6, min: 0, max: 12, unit: 'u', better: 'up' },
  ],

  // ── Content ──────────────────────────────────────────────────────────
  actions: [
    { id: 'simpan', label: 'Simpan', verb: 'keep', hint: 'Tetap dipakai', capacity: 3 },
    { id: 'buang', label: 'Buang', verb: 'discard', hint: 'Dikeluarkan' },
    { id: 'ganti', label: 'Ganti', verb: 'replace', hint: 'Tukar dengan alternatif' },
    { id: 'tunda', label: 'Tunda', verb: 'defer', hint: 'Diputuskan nanti' },
  ],
  items: [
    {
      id: 'b1',
      label: 'Butir 1',
      meta: 'Kategori α',
      description: 'Deskripsi singkat butir. Satu kalimat yang cukup untuk menilai.',
      facts: [
        { label: 'Bobot', value: 'Tinggi' },
        { label: 'Usia', value: '3 siklus' },
      ],
      replacement: { label: 'Butir 1′', description: 'Alternatif lebih ringan.' },
    },
    {
      id: 'b2',
      label: 'Butir 2',
      meta: 'Kategori β',
      description: 'Butir dengan manfaat jelas tetapi biaya tersembunyi.',
      facts: [
        { label: 'Bobot', value: 'Sedang' },
        { label: 'Usia', value: '1 siklus' },
      ],
    },
    {
      id: 'b3',
      label: 'Butir 3',
      meta: 'Kategori α',
      description: 'Butir lama yang jarang dipakai, tetapi ada yang bergantung padanya.',
      facts: [
        { label: 'Bobot', value: 'Rendah' },
        { label: 'Usia', value: '9 siklus' },
      ],
      replacement: { label: 'Butir 3′', description: 'Versi baru, belum teruji.' },
    },
    {
      id: 'b4',
      label: 'Butir 4',
      meta: 'Kategori γ',
      description: 'Butir berisiko: bagus bila berhasil, mahal bila gagal.',
      facts: [
        { label: 'Bobot', value: 'Tinggi' },
        { label: 'Peluang', value: '50%' },
      ],
    },
    {
      id: 'b5',
      label: 'Butir 5',
      meta: 'Kategori β',
      description: 'Butir murah yang menambah sedikit di semua metrik.',
      facts: [
        { label: 'Bobot', value: 'Rendah' },
        { label: 'Usia', value: '2 siklus' },
      ],
    },
    {
      id: 'b6',
      label: 'Butir 6',
      meta: 'Kategori γ',
      description: 'Butir yang mendesak: menunda punya harga.',
      facts: [
        { label: 'Bobot', value: 'Sedang' },
        { label: 'Tenggat', value: 'Siklus ini' },
      ],
      replacement: { label: 'Butir 6′', description: 'Lebih lambat, lebih aman.' },
    },
  ],

  // ── Rules ────────────────────────────────────────────────────────────
  // consequence_map[item][action] = { effects: { meter: delta }, note }
  consequence_map: {
    b1: {
      simpan: { effects: { a: 10, b: 8 }, note: 'Kuat, tapi berat.' },
      buang: { effects: { a: -8, b: -6 }, note: 'Ringan, kehilangan nilai.' },
      ganti: { effects: { a: 4, b: -2, c: -1 }, note: 'Diganti Butir 1′.' },
      tunda: { effects: { b: 3 }, note: 'Beban menumpuk.' },
    },
    b2: {
      simpan: { effects: { a: 6, b: 4 }, note: 'Manfaat datang dengan biaya.' },
      buang: { effects: { a: -4 }, note: 'Manfaat hilang.' },
      ganti: { effects: { a: 2, c: -1 }, note: 'Tidak ada alternatif yang sepadan.' },
      tunda: { effects: { b: 2 }, note: 'Biaya tetap berjalan.' },
    },
    b3: {
      simpan: { effects: { b: 4 }, note: 'Ada yang bergantung — aman.' },
      buang: { effects: { a: -2, b: -5, c: -2 }, note: 'Ringan, tapi ada yang patah.' },
      ganti: { effects: { a: 3, b: -2, c: -1 }, note: 'Diganti Butir 3′ yang belum teruji.' },
      tunda: { effects: { b: 1 }, note: 'Tidak berubah.' },
    },
    b4: {
      simpan: { effects: { a: 14, b: 12 }, note: 'Taruhan besar.' },
      buang: { effects: { c: 1 }, note: 'Aman, kehilangan peluang.' },
      ganti: { effects: { a: 5, b: 4, c: -1 }, note: 'Separuh taruhan.' },
      tunda: { effects: { b: 4, c: -1 }, note: 'Peluang menyusut.' },
    },
    b5: {
      simpan: { effects: { a: 3, b: -1, c: 1 }, note: 'Kecil tapi bersih.' },
      buang: { effects: { a: -2 }, note: 'Hampir tidak terasa.' },
      ganti: { effects: { c: -1 }, note: 'Tidak perlu diganti.' },
      tunda: { effects: {}, note: 'Tidak ada akibat.' },
    },
    b6: {
      simpan: { effects: { a: 6, b: 6 }, note: 'Mendesak dan mahal.' },
      buang: { effects: { a: -10, c: -3 }, note: 'Yang mendesak tidak hilang sendiri.' },
      ganti: { effects: { a: 3, b: 1, c: -1 }, note: 'Diganti Butir 6′ yang lebih lambat.' },
      tunda: { effects: { b: 8, c: -2 }, note: 'Menunda punya harga.' },
    },
  },
};
