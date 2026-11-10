// CONTENT (neutral) · Crisis Interrupt with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'crisis-interrupt-platform',
  module: 'crisis-interrupt',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Sirene',
  prompt: 'Semua nama adalah placeholder. Misi sedang berjalan — lalu sesuatu berubah. Pilih satu respons sebelum waktunya habis; arena di atas menunjukkan apa yang akan bergeser.',

  // Parameters
  urgency: {
    level: 'high', // low | medium | high | critical — tingkat saat interupsi masuk
    seconds: 20, // jendela respons
    escalations: [{ after: 9, level: 'critical', cue: 'Tekanan naik: peristiwa X meluas.', bleed: { m2: -6 } }],
  },
  inject_after: 2.6, // detik misi berjalan tenang sebelum interupsi (adegan Lab)
  default_response_id: 'resp_d', // dipakai bila jendela tertutup tanpa pilihan

  // Content: the mission in progress (host scene) and the interrupt itself
  mission: {
    label: 'Misi berjalan',
    objective: 'Bawa misi dari titik 1 ke titik 5 tanpa metrik jatuh ke zona bahaya.',
    stations: ['Titik 1', 'Titik 2', 'Titik 3', 'Titik 4', 'Titik 5'],
    at: 1,
  },
  vitals: [
    { id: 'm1', label: 'Metrik α', unit: 'idx', value: 54, min: 0, max: 100, danger: { below: 25 } },
    { id: 'm2', label: 'Metrik β', unit: 'idx', value: 62, min: 0, max: 100, danger: { below: 30 } },
    { id: 'm3', label: 'Metrik γ', unit: 'idx', value: 38, min: 0, max: 100, danger: { above: 75 }, invert: true },
    { id: 'm4', label: 'Metrik δ', unit: 'idx', value: 47, min: 0, max: 100, danger: { below: 20 } },
  ],
  resources: [
    { id: 'r1', label: 'Sumber X', have: 4, glyph: 'boxes' },
    { id: 'r2', label: 'Sumber Y', have: 2, glyph: 'zap' },
  ],
  interrupt_event: {
    id: 'evt-x',
    kicker: 'Interupsi',
    tag: 'Peristiwa X',
    title: 'Peristiwa X terjadi tiba-tiba',
    body: 'Satu kalimat konteks: apa yang berubah, di mana, dan mengapa ini tidak bisa menunggu.',
    at_station: 2,
    glyph: 'siren',
  },
  response_options: [
    { id: 'resp_a', kicker: 'Respons A', label: 'Respons A', description: 'Langkah tegas: menahan peristiwa sekarang.', hint: 'Akibat cepat A: α naik, β turun.', glyph: 'shield' },
    { id: 'resp_b', kicker: 'Respons B', label: 'Respons B', description: 'Langkah lunak: membagi beban.', hint: 'Akibat cepat B: seimbang, ada harga nanti.', glyph: 'workflow' },
    { id: 'resp_c', kicker: 'Respons C', label: 'Respons C', description: 'Langkah mahal: butuh sumber yang tidak cukup.', hint: 'Akibat cepat C: semuanya naik.', glyph: 'rocket' },
    { id: 'resp_d', kicker: 'Respons D', label: 'Respons D', description: 'Tidak bereaksi — juga sebuah pilihan.', hint: 'Akibat cepat D: murah sekarang, mahal nanti.', glyph: 'circle' },
  ],

  // Rules: cost, immediate and deferred consequence of each response
  response_cost: {
    resp_a: { r1: 2 },
    resp_b: { r1: 1, r2: 1 },
    resp_c: { r2: 3 },
    resp_d: {},
  },
  immediate_effect: {
    resp_a: { m1: 14, m2: -8, m3: -10 },
    resp_b: { m1: 6, m2: 4, m3: -4 },
    resp_c: { m1: 16, m2: 10, m3: -16, m4: 8 },
    resp_d: { m2: 3, m3: 14, m4: -6 },
  },
  deferred_effect: {
    resp_a: { id: 'def-a', label: 'Akibat tertunda A', text: 'Muncul lagi di titik 4: δ turun.', at_station: 4, effect: { m4: -6 } },
    resp_b: { id: 'def-b', label: 'Akibat tertunda B', text: 'Beban terbagi kembali di titik 3.', at_station: 3, effect: { m1: -4 } },
    resp_d: { id: 'def-d', label: 'Akibat tertunda D', text: 'Peristiwa X kembali lebih besar di titik 4.', at_station: 4, effect: { m3: 12, m1: -8 } },
  },
  outcome: {
    resp_a: { tone: 'good', text: 'Peristiwa X ditahan. Misi lanjut.' },
    resp_b: { tone: 'warn', text: 'Peristiwa X melambat, belum hilang.' },
    resp_c: { tone: 'good', text: 'Peristiwa X padam.' },
    resp_d: { tone: 'bad', text: 'Peristiwa X dibiarkan dan membesar.' },
  },
  disabled_state: {},
};
