// CONTENT (example) · Supply chain — the dispatch system has already assigned
// ten dawn routes to four drivers. The assignment comes from the AI/world model
// (`assignment`); the platform only validates, measures and lets the user review.

export default {
  id: 'auto-assignment-armada',
  module: 'auto-assignment',
  label: 'Contoh · Rantai pasok',
  kicker: 'Rantai pasok · dispatch 04.30',
  title: 'Armada subuh, Gudang Cikarang',
  prompt: 'Sistem dispatch membagi sepuluh rute ke empat sopir. Tonton pembagiannya, baca alasannya, lalu terima atau pertanyakan rute yang menurutmu salah tempat.',

  capacity_model: { unit: 'jam', label: 'Jam kemudi', risk_at: 0.85, hard: false },
  objective: { id: 'risk_reduction', label: 'Kurangi risiko telat', note: 'Rute dingin & prioritas tinggi dibagi lebih dulu' },
  personalization_signal: { label: 'Ketepatan waktu 90 hari', fields: ['perf', 'prefers', 'avoid'] },

  actors: [
    { id: 'd1', name: 'Rudi', role: 'Truk dingin · B 9412', glyph: 'truck', capacity: 8, load: 1, skills: ['rantai dingin', 'tol', 'SIM B2'], prefers: ['tol'], perf: 0.88, note: 'Tiga bulan tanpa telat' },
    { id: 'd2', name: 'Sari', role: 'Truk dingin · B 9520', glyph: 'truck', capacity: 8, load: 0.5, skills: ['rantai dingin', 'kota', 'SIM B2'], prefers: ['kota'], perf: 0.79 },
    { id: 'd3', name: 'Agus', role: 'Engkel box · B 9077', glyph: 'truck', capacity: 9, load: 0, skills: ['kota', 'gang sempit', 'SIM B1'], avoid: ['tol'], perf: 0.71, note: 'Baru dua minggu di rute timur' },
    { id: 'd4', name: 'Dewi', role: 'Tronton · B 9133', glyph: 'truck', capacity: 10, load: 1.5, skills: ['tol', 'SIM B2', 'muatan berat'], prefers: ['tol'], perf: 0.83 },
  ],
  assignables: [
    { id: 'r1', label: 'Hypermart Bekasi · frozen', kind: 'rute', glyph: 'container', load: 2.5, tags: ['rantai dingin', 'tol'], priority: 3 },
    { id: 'r2', label: 'RS Mitra · vaksin', kind: 'rute', glyph: 'health', load: 1.5, tags: ['rantai dingin', 'kota'], priority: 3 },
    { id: 'r3', label: 'DC Karawang · palet', kind: 'rute', glyph: 'boxes', load: 3, tags: ['tol', 'muatan berat'], needs: ['SIM B2'], priority: 2 },
    { id: 'r4', label: 'Kelontong Tambun ×6', kind: 'rute', glyph: 'store', load: 2.5, tags: ['gang sempit', 'kota'], priority: 2 },
    { id: 'r5', label: 'Resto Cikarang · daging', kind: 'rute', glyph: 'container', load: 2, tags: ['rantai dingin', 'kota'], priority: 2 },
    { id: 'r6', label: 'Gudang Cibitung · retur', kind: 'rute', glyph: 'package', load: 2, tags: ['tol'], priority: 1 },
    { id: 'r7', label: 'Minimarket Jababeka ×4', kind: 'rute', glyph: 'bag', load: 2, tags: ['kota'], priority: 2 },
    { id: 'r8', label: 'Es krim · Purwakarta', kind: 'rute', glyph: 'container', load: 3.5, tags: ['rantai dingin', 'tol'], priority: 2 },
    { id: 'r9', label: 'Proyek Deltamas · semen', kind: 'rute', glyph: 'building', load: 2.5, tags: ['muatan berat', 'tol'], needs: ['SIM B2'], priority: 1 },
    { id: 'r10', label: 'Kargo bandara · farmasi', kind: 'rute', glyph: 'plane', load: 3, tags: ['rantai dingin'], needs: ['izin bandara'], priority: 3 },
  ],
  constraints: [
    { type: 'requires', items: ['r1', 'r2', 'r5', 'r8', 'r10'], tag: 'rantai dingin', label: 'Muatan beku hanya truk berpendingin' },
    { type: 'requires', items: ['r10'], tag: 'izin bandara', label: 'Area kargo butuh izin bandara' },
    { type: 'exclude', actor: 'd3', items: ['r3', 'r9'], label: 'Engkel tidak boleh muatan > 4 ton' },
    { type: 'timing', label: 'Vaksin & frozen tiba sebelum 07.00' },
  ],

  // The generated assignment, as the dispatch AI produced it (deal order).
  assignment: [
    { assignable_id: 'r10', actor_id: null, reason: 'no_skill', note: 'Tidak ada sopir dengan izin area kargo bandara. Perlu vendor pihak ketiga.' },
    { assignable_id: 'r1', actor_id: 'd1', reason: 'skill_match', confidence: 0.93, note: 'Satu-satunya truk dingin yang biasa lewat tol pagi. Bekasi frozen harus sampai sebelum 07.00.' },
    { assignable_id: 'r2', actor_id: 'd2', reason: 'priority', confidence: 0.9, note: 'Vaksin butuh truk dingin di dalam kota; Sari paling dekat ke RS Mitra.' },
    { assignable_id: 'r3', actor_id: 'd4', reason: 'skill_match', confidence: 0.88, note: 'Palet berat lewat tol: tronton Dewi paling efisien.' },
    { assignable_id: 'r4', actor_id: 'd3', reason: 'skill_match', confidence: 0.91, note: 'Gang sempit Tambun hanya muat engkel.' },
    { assignable_id: 'r5', actor_id: 'd2', reason: 'capacity_match', confidence: 0.84, note: 'Satu jalur dalam kota dengan RS Mitra, masih ada ruang di truk Sari.' },
    { assignable_id: 'r7', actor_id: 'd3', reason: 'load_balance', confidence: 0.76 },
    { assignable_id: 'r8', actor_id: 'd1', reason: 'history', confidence: 0.62, note: 'Purwakarta jauh dan dingin; rekam jejak Rudi terbaik. Bebannya mepet batas jam kemudi.' },
    { assignable_id: 'r9', actor_id: 'd4', reason: 'capacity_match', confidence: 0.8 },
    { assignable_id: 'r6', actor_id: 'd3', reason: 'load_balance', confidence: 0.55, note: 'Retur ringan, dipindah ke Agus agar tronton Dewi tidak dekat batas.' },
  ],
  explanation: {
    summary: 'Rute dingin dan prioritas tinggi dibagi dulu ke dua truk berpendingin; sisanya diratakan agar tidak ada sopir lewat batas jam kemudi. Rute kargo bandara tidak bisa ditutup armada sendiri.',
    reasons: { priority: { label: 'Prioritas tinggi' } },
  },
};
