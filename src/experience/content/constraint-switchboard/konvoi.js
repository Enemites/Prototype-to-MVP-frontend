// CONTENT (example) · Humanitarian logistics — a water convoy under hard limits.
// Pure data. Uses conflict_policy 'record': a known conflict may be committed
// and travels on as arena context (the next situation inherits it).

export default {
  id: 'constraint-switchboard-konvoi',
  module: 'constraint-switchboard',
  label: 'Logistik bantuan',
  kicker: 'Posko banjir · 36 jam sebelum air naik lagi',
  title: 'Batasan mana yang kamu pegang untuk konvoi air?',
  prompt: 'Enam truk, satu jembatan retak, BBM menipis. Tiap batasan membuka sebagian rute dan menutup yang lain.',

  // Parameters
  conflict_policy: 'record',

  // Content
  objective: {
    label: 'Muatan tiba, awak pulang selamat',
    description: 'Minimal 14 ton air bersih tiba, risiko awak di bawah ambang posko, dan konvoi tidak terlambat sehari.',
    targets: [
      { metric: 'cargo', min: 14 },
      { metric: 'crew_risk', max: 45 },
      { metric: 'on_time', min: 45 },
    ],
  },
  metrics: [
    { id: 'on_time', label: 'Ketepatan waktu', short: 'Waktu', unit: '', base: 58, good: 'up', danger: { below: 30 } },
    { id: 'cargo', label: 'Muatan tiba', short: 'Muatan', unit: 'ton', base: 20, min: 0, max: 24, good: 'up' },
    { id: 'crew_risk', label: 'Risiko awak', short: 'Risiko', unit: '', base: 62, good: 'down', danger: { above: 60 } },
  ],
  constraints: [
    { id: 'fuel_limit', kicker: 'Bahan bakar', label: 'Batas BBM 4 kL', on_text: 'Hanya 4 kiloliter di depo. Tidak ada ruang untuk jalan memutar jauh.', off_text: 'Cadangan BBM rumah sakit diambil. Posko lain kekurangan.' },
    { id: 'deadline', kicker: 'Tenggat', label: 'Tiba sebelum 18.00', on_text: 'Berangkat 04.00 dan menyetir menembus hujan deras untuk mengejar terang.', off_text: 'Tidak dikejar jam: konvoi boleh berhenti kalau cuaca memburuk.' },
    { id: 'hazard_avoid', kicker: 'Bahaya', label: 'Hindari jembatan retak', on_text: 'Memutar 40 km lewat bukit. Lebih aman, jauh lebih lama.', off_text: 'Jembatan retak kembali masuk rute. Tercepat, paling berisiko.' },
    { id: 'cargo_cap', kicker: 'Kapasitas', label: 'Muat maksimal 80%', on_text: 'Truk tidak diisi penuh agar stabil di jalan berlumpur. Empat ton tertinggal di gudang.', off_text: 'Truk diisi penuh. Berat di tikungan berlumpur.' },
    { id: 'night_ban', kicker: 'Keselamatan', label: 'Larangan jalan malam' },
    { id: 'escort', kicker: 'Keamanan', label: 'Kawal aparat' },
  ],
  options: [
    { id: 'bridge_route', label: 'Lewat jembatan retak', detail: '3 jam · rute tercepat' },
    { id: 'hill_route', label: 'Memutar lewat bukit', detail: '6 jam · butuh 5,2 kL BBM' },
    { id: 'full_load', label: 'Enam truk penuh', detail: '24 ton sekali jalan' },
    { id: 'two_waves', label: 'Dua gelombang', detail: 'Separuh hari ini, separuh besok' },
    { id: 'night_run', label: 'Jalan malam', detail: 'Tiba saat subuh' },
    { id: 'escorted', label: 'Konvoi berkawal', detail: 'Aman dari penjarahan' },
  ],

  // Rules
  toggle_state: {
    night_ban: { state: 'forced', reason: 'Protokol keselamatan lembaga: konvoi tidak bergerak setelah gelap.' },
    escort: { state: 'locked', reason: 'Permintaan pengawalan belum disetujui. Menunggu 24 jam.' },
  },
  effects: {
    fuel_limit: { on_time: -10, cargo: -3, crew_risk: -2 },
    deadline: { on_time: 20, cargo: -2, crew_risk: 12 },
    hazard_avoid: { on_time: -14, crew_risk: -22 },
    cargo_cap: { on_time: 4, cargo: -4, crew_risk: -8 },
    night_ban: { on_time: -6, crew_risk: -10 },
    escort: { on_time: -4, crew_risk: -10 },
  },
  conflicts: [
    { id: 'detour_vs_deadline', constraints: ['deadline', 'hazard_avoid'], reason: 'Rute bukit menambah 3 jam. Mustahil tiba sebelum 18.00.' },
    { id: 'detour_vs_fuel', constraints: ['fuel_limit', 'hazard_avoid'], reason: 'Rute bukit butuh 5,2 kL; depo hanya punya 4 kL.' },
  ],
  feasibility: {
    bridge_route: { blocked_by: ['hazard_avoid'] },
    hill_route: { blocked_by: ['fuel_limit', 'deadline'] },
    full_load: { blocked_by: ['cargo_cap'] },
    two_waves: { blocked_by: ['deadline'] },
    night_run: { blocked_by: ['night_ban'] },
    escorted: { needs: ['escort'] },
  },
  empty_space_reason: 'Tidak ada rute dan cara muat yang tersisa. Konvoi tidak bisa berangkat dengan batasan ini.',
  after: [
    { id: 'stuck', if: { enabled_constraints: { all: ['fuel_limit', 'hazard_avoid'] } }, tone: 'bad', say: 'Dua truk kehabisan BBM di bukit.', why: 'Jalur memutar butuh 5,2 kL, depo hanya memberi 4 kL.' },
    { id: 'safe', if: { objective_met: true }, tone: 'good', say: 'Air tiba di ketiga desa, dan semua awak pulang.', why: 'Risiko awak turun di bawah batas tanpa kehilangan terlalu banyak muatan.' },
    { id: 'bridge', if: { enabled_constraints: { not: { has: 'hazard_avoid' } } }, tone: 'bad', say: 'Jembatan bergeser saat truk keempat lewat.', why: 'Jalan tercepat melewati jembatan yang sudah retak.' },
    { id: 'slow', tone: 'mixed', say: 'Semua awak selamat, tetapi satu desa menunggu sampai besok.', why: 'Batasan yang aman memakan waktu dan muatan.' },
  ],
};
