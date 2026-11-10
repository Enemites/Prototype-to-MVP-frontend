// CONTENT (example) · Crisis Interrupt in logistics.
// A convoy is under way when the main road is cut by a landslide.

export default {
  id: 'crisis-interrupt-longsor',
  module: 'crisis-interrupt',
  label: 'Contoh · Logistik',
  kicker: 'Konvoi vaksin · Jawa Timur',
  title: 'Jalur utama tertutup longsor',
  prompt: 'Konvoi berpendingin sedang menuju hub. Laporan masuk: jalan di depan tertutup longsor. Hujan belum berhenti — makin lama menunggu, makin sempit pilihanmu.',

  // Parameters
  urgency: {
    level: 'medium',
    seconds: 22,
    escalations: [
      { after: 7, level: 'high', cue: 'Hujan makin deras: jalur pesisir mulai tergenang.', bleed: { cold_chain: -4 } },
      { after: 15, level: 'critical', cue: 'Suhu kargo naik 2 °C — pendingin bekerja keras.', bleed: { cold_chain: -6, fleet_risk: 6 } },
    ],
  },
  inject_after: 2.6,
  default_response_id: 'wait',

  // Content
  mission: {
    label: 'Konvoi berjalan',
    objective: 'Antar 12 boks vaksin ke hub Malang sebelum malam, rantai dingin utuh.',
    stations: ['Gudang Surabaya', 'Tol Gempol', 'Pandaan', 'Hub Malang', 'Puskesmas'],
    at: 1,
  },
  vitals: [
    { id: 'on_time', label: 'Ketepatan jadwal', unit: '%', value: 72, min: 0, max: 100, danger: { below: 40 } },
    { id: 'cold_chain', label: 'Rantai dingin', unit: '%', value: 84, min: 0, max: 100, danger: { below: 60 } },
    { id: 'fleet_risk', label: 'Risiko armada', unit: 'idx', value: 30, min: 0, max: 100, danger: { above: 65 }, invert: true },
    { id: 'budget', label: 'Sisa anggaran', unit: 'jt', value: 46, min: 0, max: 80, danger: { below: 15 } },
  ],
  resources: [
    { id: 'fuel', label: 'Drum BBM cadangan', have: 3, glyph: 'fuel' },
    { id: 'scout', label: 'Motor pengintai', have: 1, glyph: 'radar' },
  ],
  interrupt_event: {
    id: 'route-blocked-landslide',
    kicker: 'Interupsi · jalan',
    tag: 'Longsor di Pandaan',
    title: 'Longsor menutup jalan ke Pandaan',
    body: 'Tanah menutup dua lajur 4 km di depan konvoi. Petugas belum bisa memastikan kapan jalan dibuka.',
    at_station: 2,
    glyph: 'mountain',
  },
  response_options: [
    { id: 'reroute', kicker: 'Putar', label: 'Putar lewat pesisir', description: 'Jalur memutar 60 km, aspal bagus, tapi rawan genangan.', hint: 'Jadwal mundur sedikit, rantai dingin aman.', glyph: 'pin' },
    { id: 'burn-fuel', kicker: 'Kebut', label: 'Tembus jalur gunung', description: 'Jalan sempit menanjak, paling cepat — BBM terkuras.', hint: 'Jadwal terkejar, risiko armada naik.', glyph: 'flame' },
    { id: 'send-scout', kicker: 'Intai', label: 'Kirim pengintai', description: 'Motor maju dulu memeriksa celah; konvoi menunggu sebentar.', hint: 'Lambat sekarang, keputusan berikut lebih pasti.', glyph: 'radar' },
    { id: 'wait', kicker: 'Tunggu', label: 'Tunggu jalan dibuka', description: 'Parkir di rest area, pendingin tetap menyala.', hint: 'Murah sekarang — kargo yang membayar.', glyph: 'tent' },
  ],

  // Rules
  response_cost: {
    reroute: { fuel: 1 },
    'burn-fuel': { fuel: 2 },
    'send-scout': { scout: 1 },
    wait: {},
  },
  immediate_effect: {
    reroute: { on_time: -10, cold_chain: -2, budget: -6 },
    'burn-fuel': { on_time: 6, fleet_risk: 22, budget: -9 },
    'send-scout': { on_time: -6, fleet_risk: -8, budget: -2 },
    wait: { on_time: -18, cold_chain: -8 },
  },
  deferred_effect: {
    reroute: { id: 'coastal-flood', label: 'Genangan pesisir', text: 'Ruas pesisir bisa ditutup sebelum hub — 50:50.', at_station: 3, effect: { on_time: -6 } },
    'burn-fuel': { id: 'fuel-empty', label: 'BBM habis di hub', text: 'Tak ada cadangan untuk rute puskesmas.', at_station: 4, effect: { on_time: -8, budget: -6 } },
    'send-scout': { id: 'gap-found', label: 'Celah ditemukan', text: 'Pengintai melapor satu lajur bisa dilewati truk.', at_station: 2, effect: { on_time: 8 } },
    wait: { id: 'warm-cargo', label: 'Kargo menghangat', text: 'Dua boks harus diperiksa ulang di hub.', at_station: 3, effect: { cold_chain: -10, budget: -4 } },
  },
  outcome: {
    reroute: { tone: 'warn', text: 'Konvoi berbelok ke pesisir — 60 km lebih panjang.' },
    'burn-fuel': { tone: 'warn', text: 'Konvoi menanjak; mesin panas, jadwal terkejar.' },
    'send-scout': { tone: 'good', text: 'Pengintai berangkat; konvoi menunggu kabar.' },
    wait: { tone: 'bad', text: 'Konvoi parkir. Pendingin bekerja sendirian.' },
  },
  disabled_state: {},
};
