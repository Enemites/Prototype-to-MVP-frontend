// CONTENT (example · startup) · the board memo from the "Ronde Pendanaan" arena.
// Compatible with the payload the arena sends today (prompt, placeholder,
// min_length, max_length, stance_chips, signals); the Confluence fields are
// filled in as well so the platform does not have to guess.

export default {
  id: 'text-input-board',
  module: 'text-input',
  label: 'Dewan startup',
  kicker: 'Rapat dewan · 18.40',
  title: 'Apa prioritasmu 90 hari ke depan?',

  prompt: 'Uang cukup untuk 7 bulan. Dewan ingin tahu apa yang kamu dahulukan dan apa yang kamu hentikan.',
  placeholder: 'Mulai dari yang paling penting…',
  recipient: { name: 'Dewan Direksi', role: 'lima orang', skin: 'hall' },
  slip: { kind: 'Memo', from: 'CEO', number: '0090' },

  expected_response_type: 'answer',
  minimum_depth: 'reasoned',
  validation_rule: { required: true, min_chars: 40, max_chars: 600 },
  interpretation_target: [
    { id: 'angka', label: 'Angka konkret', hint: 'uang, waktu, atau target', detect: ['number'], scaffold: 'Targetnya: ' },
    { id: 'tradeoff', label: 'Yang dihentikan', hint: 'apa yang tidak jadi dikerjakan', detect: ['contrast'], scaffold: 'Yang saya hentikan: ' },
    { id: 'waktu', label: 'Kapan', hint: 'tanggal atau jumlah hari', detect: ['time'], scaffold: 'Dalam 30 hari ' },
  ],
  follow_up_policy: { allowed: true, max_questions: 1 },

  // legacy payload fields (what scenarios.js sends) — kept for compatibility
  min_length: 40,
  max_length: 600,
  stance_chips: ['Prioritas saya adalah ', 'Yang saya hentikan: ', 'Dalam 30 hari kita akan ', 'Risiko terbesar: ', 'Ukurannya: '],
  signals: ['Angka konkret', 'Trade-off yang jujur', 'Garis waktu'],

  reception: {
    strong: 'Ketua dewan mengangguk. Rapat lanjut ke pelaksanaan.',
    partial: 'Dewan mencatat. Satu orang masih ragu dan akan bertanya.',
    thin: 'Dewan belum tahu apa yang akan kamu kerjakan.',
  },
};
