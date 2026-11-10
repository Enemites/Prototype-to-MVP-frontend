// CONTENT (example) · Product team — which limits hold for the v2 release.
// Pure data: the platform draws the panel, the meters and the lamp board.

export default {
  id: 'constraint-switchboard-rilis',
  module: 'constraint-switchboard',
  label: 'Contoh · Rilis produk',
  kicker: 'Tim produk · 12 hari kerja sebelum demo investor',
  title: 'Batasan apa yang kamu pegang untuk rilis v2?',
  prompt: 'Lima engineer, satu demo investor, dan daftar fitur yang terlalu panjang. Nyalakan batasan yang wajib dihormati — lihat apa yang masih bisa dikirim, lalu kunci rencana sprint.',

  // Parameters
  conflict_policy: 'block',

  // Content
  objective: {
    label: 'Demo stabil hari Jumat, ritme tim terjaga',
    description: 'Investor melihat produk berjalan tanpa crash, dan tim masih punya tenaga untuk sprint berikutnya.',
    targets: [
      { metric: 'quality', min: 60 },
      { metric: 'speed', min: 55 },
    ],
  },
  metrics: [
    { id: 'speed', label: 'Kecepatan', short: 'Kec', unit: 'idx', base: 52, good: 'up', danger: { below: 30 } },
    { id: 'quality', label: 'Kualitas', short: 'Kual', unit: 'idx', base: 44, good: 'up', danger: { below: 35 } },
    { id: 'scope', label: 'Cakupan fitur', short: 'Cak', unit: 'fitur', base: 12, min: 0, max: 16, good: 'up' },
    { id: 'load', label: 'Beban tim', short: 'Beban', unit: 'idx', base: 50, good: 'down', danger: { above: 75 } },
  ],
  constraints: [
    { id: 'time_box', kicker: 'Waktu', label: 'Time box 10 hari', on_text: 'Sprint dikunci 10 hari kerja. Tiga fitur kecil keluar dari rencana demo.', off_text: 'Tanpa batas waktu: semua fitur masuk, tapi tanggal demo bisa bergeser.' },
    { id: 'quality_gate', kicker: 'Kualitas', label: 'QA gate wajib', on_text: 'Tiap build harus lolos 140 tes regresi sebelum masuk cabang rilis.', off_text: 'Build langsung masuk cabang rilis — lebih cepat, lebih rapuh.' },
    { id: 'stakeholder_review', kicker: 'Tata kelola', label: 'Review pemangku', on_text: 'Kepala penjualan dan legal meninjau tiap layar demo — antrean dua hari.', off_text: 'Tim memutuskan sendiri isi demo.' },
    { id: 'no_overtime', kicker: 'Kapasitas', label: 'Tanpa lembur', on_text: 'Lima orang, 40 jam per minggu. Tidak ada kerja akhir pekan.', off_text: 'Lembur akhir pekan kembali jadi pilihan.' },
    { id: 'security_audit', kicker: 'Kepatuhan', label: 'Audit keamanan' },
    { id: 'canary', kicker: 'Infrastruktur', label: 'Rilis canary 5%' },
  ],
  options: [
    { id: 'full_scope', label: 'Kirim 12 fitur penuh', detail: 'Semua janji roadmap ditepati.' },
    { id: 'friday_demo', label: 'Demo Jumat tepat waktu', detail: 'Tanggal investor dipegang.' },
    { id: 'hotfix_prod', label: 'Hotfix langsung ke produksi', detail: 'Perbaikan malam itu juga.' },
    { id: 'enterprise_claim', label: 'Klaim "siap enterprise"', detail: 'Boleh ditulis di deck investor.' },
    { id: 'legal_signoff', label: 'Materi kampanye disetujui legal', detail: 'Pemasaran bisa langsung jalan.' },
    { id: 'weekend_push', label: 'Dorongan akhir pekan', detail: 'Dua hari ekstra sebelum demo.' },
    { id: 'canary_rollout', label: 'Uji ke 5% pengguna dulu', detail: 'Masalah ketahuan sebelum semua kena.' },
  ],

  // Rules
  toggle_state: {
    security_audit: { state: 'forced', reason: 'Kebijakan perusahaan: setiap rilis publik wajib diaudit keamanan.' },
    canary: { state: 'locked', reason: 'Infrastruktur canary belum siap — tiket OPS-212 masih terbuka.' },
  },
  effects: {
    time_box: { speed: 16, scope: -3, load: 10 },
    quality_gate: { speed: -6, quality: 16, load: 6 },
    stakeholder_review: { speed: -10, quality: 4, scope: 1, load: 4 },
    no_overtime: { speed: -8, scope: -2, load: -18 },
    security_audit: { speed: -6, quality: 6 },
    canary: { speed: -2, quality: 8 },
  },
  conflicts: [
    { id: 'review_vs_timebox', constraints: ['time_box', 'stakeholder_review'], reason: 'Antrean review dua hari plus revisi tidak muat dalam 10 hari bersama pengembangan.' },
    { id: 'regression_capacity', constraints: ['time_box', 'quality_gate', 'no_overtime'], reason: 'Regresi penuh butuh 3 hari; 10 hari tanpa lembur tidak cukup untuk membangun sekaligus menguji.' },
  ],
  feasibility: {
    full_scope: { blocked_by: ['time_box'] },
    friday_demo: { needs: ['time_box'] },
    hotfix_prod: { blocked_by: ['quality_gate', 'security_audit'] },
    enterprise_claim: { needs: ['quality_gate', 'security_audit'] },
    legal_signoff: { needs: ['stakeholder_review'] },
    weekend_push: { blocked_by: ['no_overtime'] },
    canary_rollout: { needs: ['canary'] },
  },
};
