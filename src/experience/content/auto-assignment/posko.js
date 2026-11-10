// CONTENT (example) · Disaster response — the arena splits the roles of a
// flood-relief post across five players from their performance in earlier
// rounds and their remaining stamina. No `assignment` is given: the platform
// solver generates it (hard stamina cap, objective = fairness).

export default {
  id: 'auto-assignment-posko',
  module: 'auto-assignment',
  label: 'Contoh · Tanggap darurat',
  kicker: 'Tanggap darurat · ronde 3',
  title: 'Posko banjir Kampung Melayu',
  prompt: 'Sistem membagi delapan peran ke lima pemain menurut performa dua ronde lalu dan stamina tersisa. Periksa pembagiannya sebelum posko dibuka.',

  capacity_model: { unit: 'stamina', label: 'Stamina', risk_at: 0.8, hard: true },
  objective: { id: 'fairness', label: 'Adil & aman', note: 'Stamina tidak boleh habis sebelum malam', weights: { perf: 0.15 } },
  personalization_signal: { label: 'Performa ronde 1–2', fields: ['perf', 'skills', 'prefers'] },

  actors: [
    { id: 'p1', name: 'Nadia', role: 'Ronde lalu: koordinator', glyph: 'megaphone', capacity: 10, load: 3, skills: ['koordinasi', 'komunikasi'], prefers: ['koordinasi'], perf: 0.86 },
    { id: 'p2', name: 'Bayu', role: 'Bersertifikat perahu', glyph: 'anchor', capacity: 10, load: 2, skills: ['perahu', 'fisik', 'lapangan'], prefers: ['lapangan'], perf: 0.74 },
    { id: 'p3', name: 'Citra', role: 'Ronde lalu: pos medis', glyph: 'health', capacity: 8, load: 1, skills: ['medis', 'pendataan'], prefers: ['medis'], perf: 0.91 },
    { id: 'p4', name: 'Fajar', role: 'Ronde lalu: logistik', glyph: 'boxes', capacity: 9, load: 4, skills: ['logistik', 'fisik', 'dapur'], avoid: ['komunikasi'], perf: 0.62 },
    { id: 'p5', name: 'Gilang', role: 'Pemain baru', glyph: 'radio', capacity: 8, load: 0, skills: ['komunikasi', 'pendataan', 'radio'], prefers: ['radio'], perf: 0.7 },
  ],
  assignables: [
    { id: 'k1', label: 'Koordinator posko', kind: 'peran', glyph: 'flag', load: 4, tags: ['koordinasi'], needs: ['koordinasi'], priority: 3 },
    { id: 'k2', label: 'Evakuasi perahu', kind: 'peran', glyph: 'anchor', load: 5, tags: ['perahu', 'fisik', 'lapangan'], priority: 3 },
    { id: 'k3', label: 'Pos medis', kind: 'peran', glyph: 'health', load: 4, tags: ['medis'], needs: ['medis'], priority: 3 },
    { id: 'k4', label: 'Gudang logistik', kind: 'peran', glyph: 'boxes', load: 3, tags: ['logistik', 'fisik'], priority: 2 },
    { id: 'k5', label: 'Radio & info warga', kind: 'peran', glyph: 'radio', load: 2, tags: ['komunikasi', 'radio'], priority: 2 },
    { id: 'k6', label: 'Pendataan pengungsi', kind: 'peran', glyph: 'file', load: 3, tags: ['pendataan'], priority: 2 },
    { id: 'k7', label: 'Dapur umum', kind: 'peran', glyph: 'flame', load: 2, tags: ['dapur'], priority: 1 },
    { id: 'k8', label: 'Perahu regu 2', kind: 'peran', glyph: 'anchor', load: 5, tags: ['perahu', 'fisik'], priority: 2 },
  ],
  constraints: [
    { type: 'requires', items: ['k2', 'k8'], tag: 'perahu', label: 'Perahu hanya yang lulus pelatihan' },
    { type: 'conflict', items: ['k1', 'k2'], label: 'Koordinator tidak ikut perahu' },
    { type: 'location', label: 'Medis & pendataan di gedung sekolah' },
  ],
  explanation: {
    summary: 'Peran kritis (koordinator, perahu, medis) dikunci ke pemain dengan syarat dan performa terbaik; sisanya diratakan menurut stamina tersisa. Satu regu perahu tidak tertutup karena satu-satunya pemegang sertifikat sudah di batas stamina.',
    items: { k8: 'Bayu satu-satunya bersertifikat perahu; dua regu berarti 12 stamina, di atas batasnya 10.' },
  },
};
