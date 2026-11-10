// CONTENT (example) · Crisis Interrupt in a product / team setting.
// The Confluence page's own example: the reviewer demands proof right now.

export default {
  id: 'crisis-interrupt-reviewer',
  module: 'crisis-interrupt',
  label: 'Contoh · Produk & tim',
  kicker: 'Sprint 4 · tim produk',
  title: 'Reviewer minta bukti sekarang',
  prompt: 'Tim sedang mengejar demo. Tiba-tiba reviewer menolak menunggu: ia ingin bukti hari ini. Pilih satu reaksi sebelum pesan berikutnya datang.',

  // Parameters
  urgency: {
    level: 'high',
    seconds: 20,
    escalations: [{ after: 10, level: 'critical', cue: 'Pesan kedua masuk: "Ada update?" — kepercayaan reviewer turun.', bleed: { trust: -8 } }],
  },
  inject_after: 2.6,
  default_response_id: 'push-on',

  // Content
  mission: {
    label: 'Sprint berjalan',
    objective: 'Bawa prototipe ke demo reviewer dengan fokus tim tetap tinggi.',
    stations: ['Kickoff', 'Prototipe', 'Demo reviewer', 'Uji pengguna', 'Rilis'],
    at: 1,
  },
  vitals: [
    { id: 'focus', label: 'Fokus tim', unit: '%', value: 58, min: 0, max: 100, danger: { below: 30 } },
    { id: 'speed', label: 'Kecepatan', unit: 'pts', value: 64, min: 0, max: 100, danger: { below: 35 } },
    { id: 'trust', label: 'Kepercayaan reviewer', unit: '%', value: 50, min: 0, max: 100, danger: { below: 30 } },
    { id: 'morale', label: 'Moral tim', unit: '%', value: 66, min: 0, max: 100, danger: { below: 35 } },
  ],
  resources: [
    { id: 'people', label: 'Anggota tim', have: 5, glyph: 'users' },
    { id: 'hours', label: 'Jam tersisa hari ini', have: 4, glyph: 'activity' },
  ],
  interrupt_event: {
    id: 'reviewer-proof-now',
    kicker: 'Interupsi',
    tag: 'Reviewer menuntut bukti',
    title: 'Reviewer minta bukti hari ini',
    body: 'Ia belum yakin prototipe menjawab masalah utama dan tidak mau menunggu demo. Kalau tidak ada jawaban, ia menilai sendiri.',
    at_station: 2,
    glyph: 'megaphone',
  },
  response_options: [
    { id: 'freeze-scope', kicker: 'Bekukan', label: 'Freeze scope', description: 'Hentikan fitur baru, semua orang menyiapkan satu bukti yang kuat.', hint: 'Fokus naik tajam, kecepatan fitur turun.', glyph: 'shield' },
    { id: 'split-team', kicker: 'Bagi', label: 'Pecah tim', description: 'Dua orang membuat bukti, sisanya terus membangun.', hint: 'Dua jalur jalan, tapi konteks terpecah.', glyph: 'workflow' },
    { id: 'ask-constraint', kicker: 'Tanya', label: 'Tanyakan batas lulus', description: 'Telepon reviewer: bukti apa yang cukup, sampai kapan?', hint: 'Murah, tapi bisa terlihat seperti mengulur.', glyph: 'phone' },
    { id: 'push-on', kicker: 'Abaikan', label: 'Terus jalan', description: 'Diam saja, kejar demo sesuai rencana.', hint: 'Kecepatan terjaga, kepercayaan dipertaruhkan.', glyph: 'rocket' },
  ],

  // Rules
  response_cost: {
    'freeze-scope': { hours: 2 },
    'split-team': { people: 2, hours: 3 },
    'ask-constraint': { hours: 1 },
    'push-on': {},
  },
  immediate_effect: {
    'freeze-scope': { focus: 12, speed: -6 },
    'split-team': { focus: -6, speed: -2, trust: 6, morale: -4 },
    'ask-constraint': { trust: 4, speed: -1, focus: 2 },
    'push-on': { speed: 4, trust: -10, morale: 2 },
  },
  deferred_effect: {
    'freeze-scope': { id: 'scope-backlog', label: 'Fitur tertunda menumpuk', text: 'Dua fitur yang dibekukan muncul lagi saat uji pengguna.', at_station: 3, effect: { speed: -5 } },
    'split-team': { id: 'context-switch', label: 'Konteks terpecah', text: 'Dua jalur harus disatukan lagi sebelum uji pengguna.', at_station: 3, effect: { focus: -6, morale: -3 } },
    'ask-constraint': { id: 'clear-bar', label: 'Batas lulus jelas', text: 'Reviewer menyebut satu metrik — demo bisa dibidik tepat.', at_station: 2, effect: { trust: 6, focus: 4 } },
    'push-on': { id: 'surprise-review', label: 'Review mendadak kedua', text: 'Reviewer datang sendiri tanpa kabar di tahap uji.', at_station: 3, effect: { trust: -10, morale: -6 } },
  },
  outcome: {
    'freeze-scope': { tone: 'good', text: 'Satu bukti siap sore ini. Reviewer menunggu demo.' },
    'split-team': { tone: 'warn', text: 'Bukti setengah jadi terkirim; tim berjalan di dua jalur.' },
    'ask-constraint': { tone: 'warn', text: 'Reviewer memberi batas: satu metrik, lusa.' },
    'push-on': { tone: 'bad', text: 'Reviewer menilai sendiri — tanpa konteks dari tim.' },
  },
  disabled_state: {},
};
