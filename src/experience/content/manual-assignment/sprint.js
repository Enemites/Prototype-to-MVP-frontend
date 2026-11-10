// CONTENT (example) · Team project / engineering — rebalance a sprint two days before a demo.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'manual-assignment-sprint',
  module: 'manual-assignment',
  label: 'Contoh · Sprint tim produk',
  kicker: 'Tim produk · H-2 demo',
  title: 'Raka memegang setengah sprint',
  prompt: 'Demo ke investor hari Jumat. Raka kewalahan dan me-review migrasinya sendiri, Rilis Jumat jatuh ke Dina yang cuti. Bagi ulang tiket sebelum stand-up selesai.',

  unit: 'poin',
  require_all: true,
  allow_overload: true,
  swap_rule: { after_commit: 'swap', max_swaps: 1, note: 'Stand-up besok boleh satu kali tukar tiket.' },

  actors: [
    { id: 'raka', name: 'Raka', role: 'Backend senior', kind: 'person', glyph: 'server', skills: ['backend', 'review'] },
    { id: 'dina', name: 'Dina', role: 'Frontend', kind: 'person', glyph: 'phone', skills: ['frontend'], note: 'Cuti Jumat' },
    { id: 'yoga', name: 'Yoga', role: 'Fullstack', kind: 'person', glyph: 'layers', skills: ['frontend', 'backend'], note: 'Baru 2 minggu' },
    { id: 'sari', name: 'Sari', role: 'QA', kind: 'person', glyph: 'scan', skills: ['qa', 'review'] },
    { id: 'ci', name: 'Bot CI', role: 'Otomasi', kind: 'bot', glyph: 'cpu', skills: ['otomasi'] },
  ],
  capacity: { raka: 8, dina: 8, yoga: 5, sari: 6, ci: 6 },
  assignables: [
    { id: 'api', label: 'Endpoint pembayaran', glyph: 'cash', load: 5, requires: ['backend'], hint: 'Inti demo; butuh orang backend.' },
    { id: 'migr', label: 'Migrasi skema', glyph: 'database', load: 3, requires: ['backend'] },
    { id: 'rev', label: 'Review migrasi', glyph: 'filecheck', load: 2, requires: ['review'] },
    { id: 'ui', label: 'Halaman checkout', glyph: 'bag', load: 5, requires: ['frontend'] },
    { id: 'regr', label: 'Uji regresi', glyph: 'workflow', load: 4, splittable: true, hint: 'Bisa dibagi: separuh manual, separuh skrip.' },
    { id: 'rilis', label: 'Rilis Jumat', glyph: 'rocket', load: 2 },
    { id: 'flaky', label: 'Perbaiki tes flaky', glyph: 'activity', load: 2, requires: ['otomasi'] },
    { id: 'demo', label: 'Siapkan demo', glyph: 'megaphone', load: 2 },
    { id: 'oncall', label: 'Jaga on-call', glyph: 'siren', load: 2, hint: 'Jadwal on-call sudah diumumkan.' },
  ],

  constraints: [
    { type: 'skill', hard: false },
    { type: 'conflict', ids: ['migr', 'rev'], hard: true, reason: 'Penulis migrasi tidak boleh me-review migrasinya sendiri' },
    { type: 'block', actor_id: 'dina', assignable_id: 'rilis', hard: true, reason: 'Dina cuti hari Jumat' },
    { type: 'together', ids: ['ui', 'demo'], reason: 'Yang membangun checkout sebaiknya yang mendemokannya' },
    { type: 'fairness', min: 0.8 },
  ],
  assignment_state: { raka: ['api', 'migr', 'rev', 'oncall'], dina: ['ui', 'rilis'], ci: ['flaky'] },
  locked_ids: ['oncall'],
};
