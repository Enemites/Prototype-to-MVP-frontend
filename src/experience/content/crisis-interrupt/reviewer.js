// CONTENT (example) · Crisis Interrupt in a product / team setting.
// The Confluence page's own example: the reviewer demands proof right now.

export default {
  id: 'crisis-interrupt-reviewer',
  module: 'crisis-interrupt',
  label: 'Produk & tim',
  kicker: 'Sprint 4 · tim produk',
  title: 'Reviewer minta bukti hari ini. Apa jawabanmu?',

  // Parameters
  urgency: {
    level: 'high',
    seconds: 25,
    escalations: [{ after: 13, level: 'critical', cue: 'Pesan kedua masuk: "Ada kabar?"', bleed: { trust: -8 } }],
  },
  inject_after: 1.6,
  default_response_id: 'push-on',

  // Content
  mission: {
    label: 'Sprint berjalan',
    objective: 'Demo untuk reviewer dua hari lagi.',
    stations: ['Mulai', 'Prototipe', 'Demo', 'Uji coba', 'Rilis'],
    at: 1,
  },
  vitals: [
    { id: 'focus', label: 'Fokus tim', unit: '%', value: 58, min: 0, max: 100, danger: { below: 30 } },
    { id: 'speed', label: 'Kecepatan', unit: '%', value: 64, min: 0, max: 100, danger: { below: 35 } },
    { id: 'trust', label: 'Kepercayaan', unit: '%', value: 50, min: 0, max: 100, danger: { below: 30 } },
  ],
  interrupt_event: {
    id: 'reviewer-proof-now',
    kicker: 'Baru masuk',
    tag: 'Reviewer menuntut bukti',
    title: 'Reviewer minta bukti hari ini',
    body: 'Ia belum yakin prototipemu berguna, dan tidak mau menunggu demo.',
    at_station: 2,
    glyph: 'megaphone',
  },
  response_options: [
    { id: 'freeze-scope', kicker: 'Bekukan', label: 'Hentikan fitur baru', description: 'Semua orang menyiapkan satu bukti yang kuat.', glyph: 'shield' },
    { id: 'ask-constraint', kicker: 'Tanya', label: 'Telepon, tanya syaratnya', description: 'Bukti apa yang cukup buat dia, dan sampai kapan?', glyph: 'phone' },
    { id: 'push-on', kicker: 'Abaikan', label: 'Terus jalan', description: 'Kejar demonya sesuai rencana.', glyph: 'rocket' },
  ],

  // Rules
  immediate_effect: {
    'freeze-scope': { focus: 12, speed: -6 },
    'ask-constraint': { trust: 4, speed: -1, focus: 2 },
    'push-on': { speed: 4, trust: -10 },
  },
  deferred_effect: {
    'freeze-scope': { id: 'scope-backlog', label: 'Fitur menumpuk', text: 'Dua fitur yang dibekukan muncul lagi saat uji pengguna.', at_station: 3, effect: { speed: -5 } },
    'ask-constraint': { id: 'clear-bar', label: 'Syaratnya jelas', text: 'Reviewer menyebut satu ukuran, jadi demo bisa disiapkan untuk itu.', at_station: 2, effect: { trust: 6, focus: 4 } },
    'push-on': { id: 'surprise-review', label: 'Datang mendadak', text: 'Reviewer datang sendiri tanpa kabar di tahap uji.', at_station: 3, effect: { trust: -10 } },
  },
  outcome: {
    'freeze-scope': { tone: 'good', text: 'Satu bukti siap sore ini.' },
    'ask-constraint': { tone: 'good', text: 'Reviewer menyebut satu syarat, untuk lusa.' },
    'push-on': { tone: 'bad', text: 'Reviewer menilai sendiri.' },
  },
  disabled_state: {},
  after: [
    { id: 'syarat', if: { selected_response_id: 'ask-constraint' }, tone: 'good', say: 'Reviewer menyebut satu syarat. Demo lusa lulus di percobaan pertama.', why: 'Kamu jadi tahu persis apa yang harus dibuktikan.' },
    { id: 'beku', if: { selected_response_id: 'freeze-scope' }, tone: 'mixed', say: 'Buktinya siap sore ini, dan reviewer mau menunggu. Dua fitur yang dihentikan kembali menagih saat uji coba.', why: 'Kamu menebak bukti yang ia mau, dan kali ini tebakannya cukup dekat.' },
    { id: 'diam', if: { timed_out: true }, tone: 'bad', say: 'Kamu belum menjawab, jadi reviewer menilai sendiri. Nilainya rendah.', why: 'Tidak menjawab juga terbaca sebagai jawaban.' },
    { id: 'jalan', tone: 'bad', say: 'Reviewer datang tanpa kabar di hari uji coba, dan timnya tidak siap.', why: 'Pertanyaannya tidak hilang. Ia hanya datang lagi nanti.' },
  ],
};
