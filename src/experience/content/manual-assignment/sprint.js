// CONTENT (example) · Team project / engineering — rebalance a sprint two days before a demo.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'manual-assignment-sprint',
  module: 'manual-assignment',
  label: 'Sprint tim produk',
  kicker: 'Tim produk · H-2 demo',
  title: 'Raka memegang setengah pekerjaan. Siapa yang mengambil alih?',
  prompt: 'Demo investor hari Jumat. Raka memeriksa kerjanya sendiri, dan rilis Jumat dipegang Dina yang sedang cuti.',

  unit: 'poin',
  require_all: true,
  allow_overload: true,
  swap_rule: { after_commit: 'swap', max_swaps: 1, note: 'Besok pagi boleh satu kali tukar.' },

  actors: [
    { id: 'raka', name: 'Raka', role: 'Backend senior', kind: 'person', glyph: 'server', skills: ['backend', 'review'] },
    { id: 'dina', name: 'Dina', role: 'Frontend', kind: 'person', glyph: 'phone', skills: ['frontend'], note: 'Cuti Jumat' },
    { id: 'yoga', name: 'Yoga', role: 'Fullstack', kind: 'person', glyph: 'layers', skills: ['frontend', 'backend'], note: 'Baru 2 minggu' },
    { id: 'sari', name: 'Sari', role: 'QA', kind: 'person', glyph: 'scan', skills: ['qa', 'review'] },
    { id: 'ci', name: 'Penguji Otomatis', role: 'Otomasi', kind: 'bot', glyph: 'cpu', skills: ['otomasi'] },
  ],
  capacity: { raka: 8, dina: 8, yoga: 5, sari: 6, ci: 6 },
  assignables: [
    { id: 'api', label: 'Layanan pembayaran', glyph: 'cash', load: 5, requires: ['backend'], hint: 'Inti demo; butuh orang backend.' },
    { id: 'migr', label: 'Ubah database', glyph: 'database', load: 3, requires: ['backend'] },
    { id: 'rev', label: 'Periksa perubahan database', glyph: 'filecheck', load: 2, requires: ['review'] },
    { id: 'ui', label: 'Halaman bayar', glyph: 'bag', load: 5, requires: ['frontend'] },
    { id: 'regr', label: 'Uji ulang semua fitur', glyph: 'workflow', load: 4, splittable: true, hint: 'Bisa dibagi: separuh manual, separuh skrip.' },
    { id: 'rilis', label: 'Rilis Jumat', glyph: 'rocket', load: 2 },
    { id: 'flaky', label: 'Perbaiki uji otomatis', glyph: 'activity', load: 2, requires: ['otomasi'] },
    { id: 'demo', label: 'Siapkan demo', glyph: 'megaphone', load: 2 },
    { id: 'oncall', label: 'Jaga malam', glyph: 'siren', load: 2, hint: 'Jadwal jaga sudah diumumkan.' },
  ],

  constraints: [
    { type: 'skill', hard: false },
    { type: 'conflict', ids: ['migr', 'rev'], hard: true, reason: 'Yang mengubah database tidak boleh memeriksanya sendiri' },
    { type: 'block', actor_id: 'dina', assignable_id: 'rilis', hard: true, reason: 'Dina cuti hari Jumat' },
    { type: 'together', ids: ['ui', 'demo'], reason: 'Yang membangun halaman bayar sebaiknya yang mendemokannya' },
    { type: 'fairness', min: 0.8 },
  ],
  assignment_state: { raka: ['api', 'migr', 'rev', 'oncall'], dina: ['ui', 'rilis'], ci: ['flaky'] },
  locked_ids: ['oncall'],
  after: [
    { id: 'raka', if: { over_capacity_actor_ids: { has: 'raka' } }, tone: 'bad', say: 'Raka sakit hari Kamis.', why: 'Bebannya masih di atas batas, dan layanan pembayaran berhenti bersamanya.' },
    { id: 'lembur', if: { over_capacity_actor_ids: { min: 1 } }, tone: 'mixed', say: 'Demo jalan. Satu orang tidak tidur malam sebelumnya.', why: 'Bebannya hanya berpindah tempat.' },
    { id: 'tanya', if: { violations: { min: 1 } }, tone: 'mixed', say: 'Demo jalan, dengan dua kali "sebentar, saya tanya dulu".', why: 'Ada tugas yang dipegang orang yang belum mengenalnya.' },
    { id: 'ringan', if: { fairness_index: { min: 0.8 } }, tone: 'good', say: 'Demo selesai jam tiga, dan Raka sempat menonton.', why: 'Tidak ada yang kelebihan beban, dan perubahan databasenya diperiksa orang lain.' },
    { id: 'timpang', tone: 'mixed', say: 'Demo jalan. Sebagian tim baru tahu tugasnya hari Kamis.', why: 'Semua tugas ada yang pegang, tetapi sebagian orang hampir tidak kebagian.' },
  ],
};
