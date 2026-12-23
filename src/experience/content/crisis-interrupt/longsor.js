// CONTENT (example) · Crisis Interrupt in logistics.
// A convoy is under way when the main road is cut by a landslide.

export default {
  id: 'crisis-interrupt-longsor',
  module: 'crisis-interrupt',
  label: 'Logistik',
  kicker: 'Konvoi vaksin · Jawa Timur',
  title: 'Longsor menutup jalan. Apa yang kamu lakukan?',

  // Parameters
  urgency: {
    level: 'medium',
    seconds: 25,
    escalations: [
      { after: 10, level: 'high', cue: 'Hujan makin deras.', bleed: { cold_chain: -4 } },
      { after: 18, level: 'critical', cue: 'Suhu vaksin naik 2 derajat.', bleed: { cold_chain: -6, fleet_risk: 6 } },
    ],
  },
  inject_after: 1.6,
  default_response_id: 'wait',

  // Content
  mission: {
    label: 'Konvoi berjalan',
    objective: 'Dua belas boks vaksin menuju Malang.',
    stations: ['Surabaya', 'Gempol', 'Pandaan', 'Malang', 'Desa'],
    at: 1,
  },
  vitals: [
    { id: 'on_time', label: 'Tepat waktu', unit: '%', value: 72, min: 0, max: 100, danger: { below: 40 } },
    { id: 'cold_chain', label: 'Tetap dingin', unit: '%', value: 84, min: 0, max: 100, danger: { below: 60 } },
    { id: 'fleet_risk', label: 'Bahaya truk', unit: '%', value: 30, min: 0, max: 100, danger: { above: 65 }, invert: true },
  ],
  interrupt_event: {
    id: 'route-blocked-landslide',
    kicker: 'Interupsi · jalan',
    tag: 'Longsor di Pandaan',
    title: 'Longsor menutup jalan ke Pandaan',
    body: 'Jalannya tertutup 4 km di depan. Belum ada yang tahu kapan dibuka.',
    at_station: 2,
    glyph: 'mountain',
  },
  response_options: [
    { id: 'reroute', kicker: 'Putar', label: 'Putar lewat pesisir', description: '60 km lebih jauh, dan rawan banjir.', glyph: 'pin' },
    { id: 'send-scout', kicker: 'Intai', label: 'Kirim motor dulu', description: 'Cari celah di depan. Truk menunggu sebentar.', glyph: 'radar' },
    { id: 'wait', kicker: 'Tunggu', label: 'Tunggu jalan dibuka', description: 'Parkir, pendingin tetap menyala.', glyph: 'tent' },
  ],

  // Rules
  immediate_effect: {
    reroute: { on_time: -10, cold_chain: -2 },
    'send-scout': { on_time: -6, fleet_risk: -8 },
    wait: { on_time: -18, cold_chain: -8 },
  },
  deferred_effect: {
    reroute: { id: 'coastal-flood', label: 'Banjir pesisir', text: 'Ruas pesisir bisa ditutup sebelum hub, 50:50.', at_station: 3, effect: { on_time: -6 } },
    'send-scout': { id: 'gap-found', label: 'Celah ditemukan', text: 'Pengintai melapor satu lajur bisa dilewati truk.', at_station: 2, effect: { on_time: 8 } },
    wait: { id: 'warm-cargo', label: 'Vaksin hangat', text: 'Dua boks harus diperiksa ulang di hub.', at_station: 3, effect: { cold_chain: -10 } },
  },
  outcome: {
    reroute: { tone: 'warn', text: 'Truk berbelok ke pesisir.' },
    'send-scout': { tone: 'good', text: 'Motor menemukan satu celah.' },
    wait: { tone: 'bad', text: 'Truk parkir di pinggir jalan.' },
  },
  disabled_state: {},
  after: [
    { id: 'celah', if: { selected_response_id: 'send-scout' }, tone: 'good', say: 'Motornya menemukan satu lajur yang bisa dilewati. Vaksinnya sampai sebelum malam, tetap dingin.', why: 'Sepuluh menit menunggu kabar lebih murah daripada tiga jam memutar.' },
    { id: 'pesisir', if: { selected_response_id: 'reroute' }, tone: 'mixed', say: 'Truk terakhir lewat tepat sebelum pesisir banjir. Sampai pukul 23, vaksinnya masih dingin.', why: 'Jalannya aman dari longsor, dan hampir kena banjir.' },
    { id: 'ragu', if: { timed_out: true }, tone: 'bad', say: 'Kamu belum memutuskan, jadi truknya menunggu. Dua boks vaksin hangat sebelum subuh.', why: 'Waktu yang habis juga memilih.' },
    { id: 'tunggu', tone: 'bad', say: 'Jalannya baru dibuka besok siang. Dua boks vaksin harus dibuang.', why: 'Pendingin truk tidak dibuat untuk menunggu semalaman.' },
  ],
};
