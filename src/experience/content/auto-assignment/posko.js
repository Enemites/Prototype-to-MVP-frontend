// CONTENT (example) · Disaster response — the arena splits the roles of a
// flood-relief post across five players from their performance in earlier
// rounds and their remaining stamina. No `assignment` is given: the platform
// solver generates it (hard stamina cap, objective = fairness).

export default {
  id: 'auto-assignment-posko',
  module: 'auto-assignment',
  label: 'Tanggap darurat',
  kicker: 'Tanggap darurat',
  title: 'Sistem sudah membagi tugas posko banjir. Bantu tiga yang ia ragu.',

  capacity_model: { unit: 'tenaga', label: 'Tenaga', risk_at: 0.9, hard: true },
  objective: { id: 'fairness', label: 'Adil dan aman' },

  actors: [
    { id: 'p1', name: 'Nadia', role: 'Koordinator', capacity: 10, load: 3, skills: ['koordinasi'] },
    { id: 'p2', name: 'Bayu', role: 'Bisa bawa perahu', capacity: 10, load: 2, skills: ['perahu'] },
    { id: 'p3', name: 'Citra', role: 'Perawat', capacity: 8, load: 1, skills: ['medis', 'pendataan'] },
    { id: 'p4', name: 'Fajar', role: 'Kemarin di gudang', capacity: 9, load: 4, skills: ['logistik', 'dapur'] },
    { id: 'p5', name: 'Gilang', role: 'Baru datang', capacity: 8, load: 0, skills: ['komunikasi', 'pendataan'] },
  ],
  assignables: [
    { id: 'k1', label: 'Memimpin posko', glyph: 'flag', load: 4, tags: ['koordinasi'], priority: 3 },
    { id: 'k2', label: 'Perahu satu', glyph: 'anchor', load: 5, tags: ['perahu'], priority: 3 },
    { id: 'k3', label: 'Pos medis', glyph: 'health', load: 4, tags: ['medis'], priority: 3 },
    { id: 'k4', label: 'Gudang', glyph: 'boxes', load: 3, tags: ['logistik'], priority: 2 },
    { id: 'k5', label: 'Radio', glyph: 'radio', load: 2, tags: ['komunikasi'], priority: 2 },
    { id: 'k6', label: 'Data pengungsi', glyph: 'file', load: 3, tags: ['pendataan'], priority: 2 },
    { id: 'k7', label: 'Dapur umum', glyph: 'flame', load: 2, tags: ['dapur'], priority: 1 },
    { id: 'k8', label: 'Perahu dua', glyph: 'anchor', load: 5, tags: ['perahu'], needs: ['perahu'], priority: 2 },
  ],
  assignment: [
    { assignable_id: 'k1', actor_id: 'p1', reason: 'skill_match', confidence: 0.94 },
    { assignable_id: 'k2', actor_id: 'p2', reason: 'only_option', confidence: 0.9 },
    { assignable_id: 'k3', actor_id: 'p3', reason: 'skill_match', confidence: 0.95 },
    { assignable_id: 'k4', actor_id: 'p4', reason: 'history', confidence: 0.86 },
    { assignable_id: 'k5', actor_id: 'p5', reason: 'skill_match', confidence: 0.82 },
    { assignable_id: 'k6', actor_id: 'p3', reason: 'skill_match', confidence: 0.58 },
    { assignable_id: 'k7', actor_id: 'p4', reason: 'skill_match', confidence: 0.55 },
    { assignable_id: 'k8', actor_id: null, reason: 'no_capacity' },
  ],
  asks: [
    { item: 'k8', say: 'Belum ada yang pegang. Cuma Bayu yang bisa, dan ia sudah di perahu satu.', options: [{ to: null, label: 'Satu perahu saja', note: 'Bolak-balik sampai malam' }, { to: 'p2', note: 'Pegang dua perahu' }, { to: 'p5', note: 'Dilatih sejam dulu' }] },
    { item: 'k6', say: 'Citra pegang pos medis dan data pengungsi sekaligus. Tetap?', options: [{ to: 'p3', note: 'Seperti sekarang' }, { to: 'p5', note: 'Pernah mendata' }] },
    { item: 'k7', say: 'Dengan dapur, tenaga Fajar habis. Tetap?', options: [{ to: 'p4', note: 'Seperti sekarang' }, { to: 'p1', note: 'Sambil memimpin' }, { to: 'p5', note: 'Belum pernah masak' }] },
  ],
  after: [
    { id: 'bayu', if: { 'summary.over': { has: 'p2' } }, tone: 'bad', say: 'Jam sebelas malam Bayu ambruk di dermaga. Dua perahu berhenti sekaligus.', why: 'Satu orang di dua perahu berarti satu orang yang tidak boleh lelah.' },
    { id: 'gilang', if: { 'summary.over': { has: 'p5' } }, tone: 'bad', say: 'Gilang memegang semuanya. Radionya mati dua jam tanpa ada yang sadar.', why: 'Yang paling kosong di awal jadi yang paling penuh.' },
    { id: 'kuat', if: { 'summary.at': { has: 'k6>p5' }, 'summary.full': { max: 1 } }, tone: 'good', say: 'Lewat tengah malam semua warga sudah di darat, dan timnya masih sanggup buat besok.', why: 'Tidak ada yang memegang dua hal penting sekaligus.' },
    { id: 'nama', if: { 'summary.at': { has: 'k6>p3' } }, tone: 'mixed', say: 'Citra bolak-balik antara luka dan daftar nama. Dua keluarga tidak tercatat.', why: 'Dua tugas itu selalu ramai di jam yang sama.' },
    { id: 'dapur', tone: 'mixed', say: 'Warga selamat, tapi makan malam baru siap jam sebelas.', why: 'Tenaga Fajar sudah habis dari kemarin.' },
  ],
};
