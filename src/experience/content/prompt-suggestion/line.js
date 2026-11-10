// CONTENT (example · engineering / manufacturing) · the host is a Text Input:
// the user drafts one question to the shift lead and stalls. The assist offers
// a sharper framing; accepting only hands over an opener — the user still writes it.

export default {
  id: 'prompt-suggestion-line',
  module: 'prompt-suggestion',
  label: 'Contoh · Lini produksi',
  kicker: 'Lantai pabrik · shift malam',
  title: 'Lini 3 berhenti empat kali sejak pukul 22.00.',
  prompt: 'Kamu boleh mengajukan satu pertanyaan ke kepala shift sebelum memutuskan apakah lini dihentikan. Tulis pertanyaanmu.',

  // Host is a Text Input surface; its fields follow the Text Input schema.
  host: {
    kind: 'text',
    prompt: 'Satu pertanyaan untuk kepala shift tentang lini 3.',
    placeholder: 'Kenapa lini 3 terus berhenti?',
    expected_response_type: 'question',
    minimum_depth: { level: 'brief', min_words: 8 },
    validation_rule: { required: true, min_chars: 30, max_chars: 280, relevance: { terms: ['lini', 'mesin', 'sensor', 'berhenti', 'operator', 'shift', 'conveyor', 'menit'], mode: 'warn' } },
    interpretation_target: [
      { id: 'ukuran', label: 'Bisa diukur', hint: 'angka atau waktu', detect: ['number', 'time'] },
      { id: 'pemisah', label: 'Gejala vs penyebab', hint: 'bukan hanya "kenapa"', detect: ['contrast', 'reason'] },
    ],
    recipient: { name: 'Kepala Shift', role: 'lantai produksi', skin: 'lab' },
    slip: { kind: 'Pertanyaan', from: 'Insinyur jaga', number: '0322' },
    commit_label: 'Tahan untuk mengirim pertanyaan',
  },

  trigger_context: 'hesitation',
  trigger: { on: ['idle', 'rewrite'], idle_ms: 3500, rewrites: 2, delay_ms: 400 },
  target: { id: 'question-to-shift-lead', label: 'Pertanyaanmu' },

  suggestions: [
    {
      id: 'ask-measurable',
      suggestion: 'Ajukan pertanyaan yang bisa dijawab dengan angka',
      rationale: '"Kenapa macet?" biasanya dijawab dengan cerita; durasi dan jam bisa dibandingkan.',
      cost_or_tradeoff: 'Kamu bisa melewatkan cerita operator yang memuat petunjuk.',
      converted_action: 'ask_question',
      effect: { insert: 'Berapa menit lini 3 berhenti setiap kali, dan ' },
    },
    {
      id: 'split-symptom',
      suggestion: 'Pisahkan gejala dari dugaan penyebab',
      rationale: 'Sensor mati itu gejala; yang berubah sejak 22.00 bisa jadi penyebabnya.',
      cost_or_tradeoff: 'Pertanyaanmu lebih panjang; jawabannya lebih lama datang.',
      converted_action: 'reframe_problem',
      effect: { insert: 'Selain sensor yang mati, apa yang berubah sejak ' },
    },
    {
      id: 'add-check',
      suggestion: 'Minta satu cek validasi sebelum lini dihidupkan lagi',
      rationale: 'Menghidupkan ulang tanpa cek bisa memicu henti kelima.',
      cost_or_tradeoff: 'Lini tertahan sekitar 10 menit lebih lama.',
      converted_action: 'add_validation',
      effect: { insert: 'Sebelum dihidupkan lagi, bisakah kita cek ' },
    },
  ],

  rules: { max_suggestions: 3, repeat_after_reject: 'context_change', user_commits: true },
};
