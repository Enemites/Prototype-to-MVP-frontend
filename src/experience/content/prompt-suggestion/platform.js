// CONTENT (neutral) · Prompt Suggestion Popup with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Field names follow the Confluence AI-side primitives of "Prompt Suggestion Popup":
// trigger_context · target · suggestion · rationale · cost_or_tradeoff · (user_response is captured).

export default {
  id: 'prompt-suggestion-platform',
  module: 'prompt-suggestion',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Pilih cabang menuju Wilayah α',
  prompt: 'Tiga cabang menuju Wilayah α. Opsi C paling cepat, tetapi belum ada yang memeriksanya. Pilih satu, lalu tahan untuk memutuskan.',

  // ── Host: the decision surface the suggestion is attached to ──────────
  host: {
    kind: 'decision', // decision | text
    origin: { label: 'Posisi sekarang', sub: 'Aktor 1' },
    destination: { label: 'Wilayah α', sub: 'tujuan' },
    metrics: [
      { id: 'risk', label: 'Risiko', unit: '%', better: 'low' },
      { id: 'time', label: 'Waktu', unit: 'putaran', better: 'low' },
    ],
    options: [
      { id: 'decision-branch-1', label: 'Opsi A', sub: 'aman, paling lambat', values: { risk: 20, time: 5 }, evidence: 'ok' },
      { id: 'decision-branch-2', label: 'Opsi B', sub: 'sedang', values: { risk: 35, time: 4 }, evidence: 'partial' },
      { id: 'decision-branch-3', label: 'Opsi C', sub: 'tercepat, belum diperiksa', values: { risk: 60, time: 2 }, evidence: 'missing' },
    ],
    commit_label: 'Tahan untuk memutuskan',
  },

  // ── Parameters: why and where the assist may appear ───────────────────
  trigger_context: 'missing_evidence', // hesitation | contradiction | missing_evidence | repeated_failure | unresolved_branch
  trigger: { on: ['select_target', 'idle'], idle_ms: 7000, delay_ms: 650 },
  target: { id: 'decision-branch-3', label: 'Opsi C' },

  // ── Content: 1–3 possible next moves (never the answer itself) ────────
  suggestions: [
    {
      id: 'check-region',
      suggestion: 'Periksa Wilayah α dulu sebelum mengambil Opsi C',
      rationale: 'Opsi C tercepat, tetapi belum ada bukti jalurnya terbuka.',
      cost_or_tradeoff: 'Tambah 1 putaran; keunggulan waktu Opsi C menyusut.',
      converted_action: 'gather_evidence',
      effect: { values: { risk: -35, time: 1 }, evidence: 'ok' },
    },
    {
      id: 'ask-actor',
      suggestion: 'Tanyakan Aktor 2 apa yang ia lihat di Opsi C',
      rationale: 'Aktor 2 baru saja melewati wilayah yang sama.',
      cost_or_tradeoff: 'Aktor 2 bisa keliru; risikonya hanya turun sedikit.',
      converted_action: 'ask_question',
      effect: { values: { risk: -15 }, evidence: 'partial' },
    },
  ],

  // ── Rules: guardrails the platform enforces, tuned by content ─────────
  rules: { max_suggestions: 3, repeat_after_reject: 'context_change', user_commits: true },
};
