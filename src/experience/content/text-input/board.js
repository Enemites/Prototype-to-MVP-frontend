// CONTENT (example · startup) · the board memo from the "Ronde Pendanaan" arena.
// Compatible with the payload the arena sends today (prompt, placeholder,
// min_length, max_length, stance_chips, signals); the Confluence fields are
// filled in as well so the platform does not have to guess.

export default {
  id: 'text-input-board',
  module: 'text-input',
  label: 'Contoh · Dewan startup',
  kicker: 'Rapat dewan · 18.40',
  title: 'Dewan menunggu jawabanmu.',

  prompt: 'Runway tinggal 7 bulan. Dewan bertanya: apa prioritasmu untuk 90 hari ke depan, dan apa yang kamu korbankan?',
  placeholder: 'Mulai dari yang paling penting…',
  recipient: { name: 'Dewan Direksi', role: 'lima kursi · satu suara penentu', skin: 'hall' },
  slip: { kind: 'Memo', from: 'CEO', number: '0090' },

  expected_response_type: 'answer',
  minimum_depth: 'reasoned',
  validation_rule: { required: true, min_chars: 40, max_chars: 600 },
  interpretation_target: [
    { id: 'angka', label: 'Angka konkret', hint: 'burn, runway, target', detect: ['number'], scaffold: 'Targetnya: ' },
    { id: 'tradeoff', label: 'Trade-off jujur', hint: 'apa yang dihentikan', detect: ['contrast'], scaffold: 'Yang saya korbankan: ' },
    { id: 'waktu', label: 'Garis waktu', hint: 'kapan terukur', detect: ['time'], scaffold: 'Dalam 30 hari ' },
  ],
  follow_up_policy: { allowed: true, max_questions: 1 },

  // legacy payload fields (what scenarios.js sends) — kept for compatibility
  min_length: 40,
  max_length: 600,
  stance_chips: ['Prioritas saya adalah ', 'Yang saya korbankan: ', 'Dalam 30 hari kita akan ', 'Risiko terbesar: ', 'Ukurannya sederhana: '],
  signals: ['Angka konkret', 'Trade-off yang jujur', 'Garis waktu'],

  reception: {
    strong: 'Ruangan hening. Lalu ketua dewan mengangguk.',
    partial: 'Dewan mencatat. Satu kursi masih ragu.',
    thin: 'Dewan saling pandang.',
  },
};
