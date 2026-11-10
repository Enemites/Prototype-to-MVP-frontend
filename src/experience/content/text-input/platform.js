// CONTENT (neutral) · Text Input with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Field names follow the Confluence AI-side schema of "Text Input".

export default {
  id: 'text-input-platform',
  module: 'text-input',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Kawat untuk Penerima A',

  // ── Content: the context the user answers ─────────────────────────────
  prompt: 'Penerima A bertanya: mengapa Opsi A lebih tepat daripada Opsi B untuk Wilayah α?',
  placeholder: 'Opsi A lebih tepat karena…',
  recipient: { name: 'Penerima A', role: 'menunggu penjelasan', skin: 'office' },
  slip: { kind: 'Kawat', from: 'Aktor 1', number: '0001' },

  // ── Parameters ────────────────────────────────────────────────────────
  expected_response_type: 'explanation', // answer | question | explanation | hypothesis | reflection | clarification
  minimum_depth: 'reasoned', // brief | reasoned | deep  (or { level, min_words })

  // ── Rules ─────────────────────────────────────────────────────────────
  validation_rule: {
    required: true,
    min_chars: 30,
    max_chars: 500,
    relevance: { terms: ['opsi a', 'opsi b', 'wilayah', 'α'], mode: 'warn' },
  },
  interpretation_target: [
    { id: 'alasan', label: 'Alasan', hint: 'kenapa A, bukan B', detect: ['reason'], scaffold: 'karena ' },
    { id: 'ukuran', label: 'Ukuran', hint: 'angka atau besaran', detect: ['number'], scaffold: 'Selisihnya sekitar ' },
    { id: 'harga', label: 'Harga', hint: 'apa yang dikorbankan', detect: ['contrast'], scaffold: 'Yang dikorbankan: ' },
  ],
  follow_up_policy: { allowed: true, max_questions: 1 },

  // ── Content: optional scaffolds and how the recipient reacts ──────────
  scaffolds: ['Opsi A lebih tepat karena ', 'Risiko terbesarnya: '],
  reception: {
    strong: 'Penerima A membaca sampai habis, lalu menyalakan lampu: diterima.',
    partial: 'Penerima A menerima kawatmu, tapi menandai satu bagian yang kosong.',
    thin: 'Penerima A menerima kawatmu dengan dahi berkerut.',
  },
};
