// CONTENT (example) · Product team — which limits hold for the v2 release.
// Pure data: the platform draws the panel, the meters and the lamp board.

export default {
  id: 'constraint-switchboard-rilis',
  module: 'constraint-switchboard',
  label: 'Rilis produk',
  kicker: 'Tim produk · 12 hari kerja sebelum demo investor',
  title: 'Batasan mana yang kamu pasang untuk rilis v2?',
  prompt: 'Demo investor hari Jumat. Capai kualitas 60 dan kecepatan 55. Tiap batasan membuka sebagian rencana dan menutup yang lain.',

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
    { id: 'speed', label: 'Kecepatan', short: 'Kec', unit: '', base: 52, good: 'up', danger: { below: 30 } },
    { id: 'quality', label: 'Kualitas', short: 'Kual', unit: '', base: 44, good: 'up', danger: { below: 35 } },
    { id: 'scope', label: 'Cakupan fitur', short: 'Cak', unit: 'fitur', base: 12, min: 0, max: 16, good: 'up' },
    { id: 'load', label: 'Beban tim', short: 'Beban', unit: '', base: 50, good: 'down', danger: { above: 75 } },
  ],
  constraints: [
    { id: 'time_box', kicker: 'Waktu', label: 'Selesai dalam 10 hari', on_text: 'Sprint dikunci 10 hari kerja. Tiga fitur kecil keluar dari rencana demo.', off_text: 'Tanpa batas waktu: semua fitur masuk, tapi tanggal demo bisa bergeser.' },
    { id: 'quality_gate', kicker: 'Kualitas', label: 'Wajib lolos uji', on_text: 'Tiap build harus lolos 140 tes sebelum boleh dirilis.', off_text: 'Langsung dirilis tanpa tes. Lebih cepat, lebih rapuh.' },
    { id: 'stakeholder_review', kicker: 'Tata kelola', label: 'Ditinjau direksi', on_text: 'Kepala penjualan dan legal meninjau tiap layar demo. Antrean dua hari.', off_text: 'Tim memutuskan sendiri isi demo.' },
    { id: 'no_overtime', kicker: 'Kapasitas', label: 'Tanpa lembur', on_text: 'Lima orang, 40 jam per minggu. Tidak ada kerja akhir pekan.', off_text: 'Lembur akhir pekan kembali jadi pilihan.' },
    { id: 'security_audit', kicker: 'Kepatuhan', label: 'Audit keamanan' },
    { id: 'canary', kicker: 'Infrastruktur', label: 'Uji ke 5% pengguna' },
  ],
  options: [
    { id: 'full_scope', label: 'Kirim 12 fitur penuh', detail: 'Semua yang dijanjikan ada.' },
    { id: 'friday_demo', label: 'Demo Jumat tepat waktu', detail: 'Tanggal investor dipegang.' },
    { id: 'hotfix_prod', label: 'Perbaikan langsung malam itu', detail: 'Tanpa menunggu tes.' },
    { id: 'enterprise_claim', label: 'Klaim "siap enterprise"', detail: 'Boleh ditulis di presentasi.' },
    { id: 'legal_signoff', label: 'Materi iklan disetujui hukum', detail: 'Pemasaran bisa langsung jalan.' },
    { id: 'weekend_push', label: 'Dorongan akhir pekan', detail: 'Dua hari ekstra sebelum demo.' },
    { id: 'canary_rollout', label: 'Uji ke 5% pengguna dulu', detail: 'Masalah ketahuan sebelum semua kena.' },
  ],

  // Rules
  toggle_state: {
    security_audit: { state: 'forced', reason: 'Kebijakan perusahaan: setiap rilis publik wajib diaudit keamanan.' },
    canary: { state: 'locked', reason: 'Sistem untuk rilis sebagian belum siap.' },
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
    { id: 'review_vs_timebox', constraints: ['time_box', 'stakeholder_review'], reason: 'Menunggu direksi dua hari, lalu merevisi, tidak muat dalam 10 hari.' },
    { id: 'regression_capacity', constraints: ['time_box', 'quality_gate', 'no_overtime'], reason: 'Tes lengkap butuh 3 hari. Sepuluh hari tanpa lembur tidak cukup untuk membuat sekaligus menguji.' },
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
  after: [
    { id: 'burnout', if: { objective_met: true, enabled_constraints: { not: { has: 'no_overtime' } } }, tone: 'mixed', say: 'Demo berjalan mulus. Hari Senin, dua orang tidak masuk.', why: 'Batas 10 hari terkejar karena tim bekerja dua akhir pekan.' },
    { id: 'good', if: { objective_met: true }, tone: 'good', say: 'Demo berjalan mulus dan investor minta bertemu lagi.', why: 'Kualitas dan kecepatannya sama-sama sampai.' },
    { id: 'late', if: { 'tradeoff_delta.quality': { min: 16 } }, tone: 'mixed', say: 'Produknya rapi, tetapi demonya mundur sepekan.', why: 'Tiap pemeriksaan memakan hari yang tidak kamu punya.' },
    { id: 'crash', tone: 'bad', say: 'Aplikasinya macet di menit keempat demo.', why: 'Kualitas belum sampai 60, jadi bug pembayaran lolos.' },
  ],
};
