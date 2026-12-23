// CONTENT (example) · Supply chain — the dispatch system has already assigned
// ten dawn routes to four drivers. The assignment comes from the AI/world model
// (`assignment`); the platform only validates, measures and lets the user review.

export default {
  id: 'auto-assignment-armada',
  module: 'auto-assignment',
  label: 'Rantai pasok',
  kicker: 'Rantai pasok',
  title: 'Sistem sudah membagi rute subuh. Bantu tiga yang ia ragu.',

  capacity_model: { unit: 'jam', label: 'Jam kemudi', risk_at: 0.85, hard: false },
  objective: { id: 'risk_reduction', label: 'Kurangi risiko telat' },

  actors: [
    { id: 'd1', name: 'Rudi', role: 'Truk dingin', capacity: 8, load: 1, skills: ['dingin', 'tol'] },
    { id: 'd2', name: 'Sari', role: 'Truk dingin', capacity: 8, load: 0.5, skills: ['dingin', 'kota'] },
    { id: 'd3', name: 'Agus', role: 'Mobil box kecil', capacity: 9, load: 0, skills: ['kota', 'gang'], avoid: ['tol'] },
    { id: 'd4', name: 'Dewi', role: 'Truk besar', capacity: 10, load: 1.5, skills: ['tol', 'berat'] },
  ],
  assignables: [
    { id: 'r1', label: 'Beku, Bekasi', glyph: 'container', load: 2.5, tags: ['dingin', 'tol'], priority: 3 },
    { id: 'r2', label: 'Vaksin, RS', glyph: 'health', load: 1.5, tags: ['dingin', 'kota'], priority: 3 },
    { id: 'r3', label: 'Palet, Karawang', glyph: 'boxes', load: 3, tags: ['tol', 'berat'], priority: 2 },
    { id: 'r4', label: 'Warung, Tambun', glyph: 'store', load: 2.5, tags: ['gang', 'kota'], priority: 2 },
    { id: 'r5', label: 'Daging, Cikarang', glyph: 'container', load: 2, tags: ['dingin', 'kota'], priority: 2 },
    { id: 'r6', label: 'Retur, Cibitung', glyph: 'package', load: 2, tags: ['tol'], priority: 1 },
    { id: 'r8', label: 'Es krim, Subang', glyph: 'container', load: 3.5, tags: ['dingin', 'tol'], priority: 2 },
    { id: 'r9', label: 'Semen, Deltamas', glyph: 'building', load: 2.5, tags: ['berat', 'tol'], priority: 1 },
    { id: 'r10', label: 'Obat, bandara', glyph: 'plane', load: 3, tags: ['dingin'], needs: ['izin bandara'], priority: 3 },
  ],

  // The generated assignment, as the dispatch AI produced it (deal order).
  assignment: [
    { assignable_id: 'r10', actor_id: null, reason: 'no_skill' },
    { assignable_id: 'r1', actor_id: 'd1', reason: 'skill_match', confidence: 0.93 },
    { assignable_id: 'r2', actor_id: 'd2', reason: 'priority', confidence: 0.9 },
    { assignable_id: 'r3', actor_id: 'd4', reason: 'skill_match', confidence: 0.88 },
    { assignable_id: 'r4', actor_id: 'd3', reason: 'skill_match', confidence: 0.91 },
    { assignable_id: 'r5', actor_id: 'd2', reason: 'capacity_match', confidence: 0.84 },
    { assignable_id: 'r8', actor_id: 'd1', reason: 'history', confidence: 0.62 },
    { assignable_id: 'r9', actor_id: 'd4', reason: 'capacity_match', confidence: 0.8 },
    { assignable_id: 'r6', actor_id: 'd3', reason: 'load_balance', confidence: 0.55 },
  ],
  asks: [
    { item: 'r10', say: 'Belum ada yang pegang. Tidak ada sopir yang punya izin bandara.', options: [{ to: null, label: 'Sewa sopir berizin', note: 'Rp1,2 juta' }, { to: 'd3', note: 'Paling kosong, tanpa izin' }] },
    { item: 'r8', say: 'Es krim ke Subang bikin Rudi hampir penuh. Tetap di Rudi?', options: [{ to: 'd1', note: 'Seperti sekarang' }, { to: 'd2', note: 'Truknya juga dingin' }, { to: 'd4', note: 'Truknya tidak dingin' }] },
    { item: 'r6', say: 'Retur Cibitung lewat tol, dan Agus belum pernah masuk tol. Tetap di Agus?', options: [{ to: 'd3', note: 'Seperti sekarang' }, { to: 'd4', note: 'Biasa lewat tol' }] },
  ],
  after: [
    { id: 'gerbang', if: { 'summary.at': { has: 'r10>d3' } }, tone: 'bad', say: 'Agus ditolak di gerbang bandara. Obatnya baru terbang besok.', why: 'Dari sembilan rute, cuma ini yang butuh izin.' },
    { id: 'leleh', if: { 'summary.at': { has: 'r8>d4' } }, tone: 'bad', say: 'Es krimnya sampai di Subang sebagai susu cokelat.', why: 'Truk Dewi memang paling besar, tapi tidak dingin.' },
    { id: 'mulus', if: { 'summary.at': { all: ['r8>d1', 'r6>d4'] } }, tone: 'good', say: 'Semua sampai sebelum jam sembilan. Rudi pulang paling akhir, tujuh jam di jalan.', why: 'Rudi dan Dewi hampir penuh, tapi masing-masing di jalan yang mereka kenal.' },
    { id: 'sari', if: { 'summary.at': { has: 'r8>d2' } }, tone: 'mixed', say: 'Es krimnya aman. Daging untuk Cikarang telat satu jam karena Sari baru balik dari Subang.', why: 'Sari jadi menyetir tujuh setengah jam, dan ia biasanya di dalam kota.' },
    { id: 'nyasar', tone: 'mixed', say: 'Tiga pengantaran beres. Agus salah keluar tol dan returnya baru sampai sore.', why: 'Mobilnya kosong, tapi jalannya asing buat dia.' },
  ],
};
