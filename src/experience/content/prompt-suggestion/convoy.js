// CONTENT (example · logistics under threat) · a convoy route with a gap in evidence.
// The assist appears when the user leans on the fast corridor nobody has scouted.

export default {
  id: 'prompt-suggestion-convoy',
  module: 'prompt-suggestion',
  label: 'Contoh · Konvoi logistik',
  kicker: 'Pos Komando · 04.40',
  title: 'Obat dan air harus sampai di Pos Timur sebelum gelap.',
  prompt: 'Tiga jalur tersedia. Koridor utara memangkas separuh waktu, tetapi laporan terakhirnya berumur dua hari. Pilih jalur konvoi.',

  host: {
    kind: 'decision',
    origin: { label: 'Gudang Barat', sub: '12 truk siap' },
    destination: { label: 'Pos Timur', sub: '1.400 pengungsi' },
    metrics: [
      { id: 'risk', label: 'Risiko hadang', unit: '%', better: 'low' },
      { id: 'time', label: 'Tiba', unit: 'jam', better: 'low' },
    ],
    options: [
      { id: 'jalur-pesisir', label: 'Jalan pesisir', sub: 'terbuka, memutar', values: { risk: 25, time: 9 }, evidence: 'ok' },
      { id: 'jalan-gunung', label: 'Jalan gunung', sub: 'sempit, longsor kecil', values: { risk: 35, time: 11 }, evidence: 'partial' },
      { id: 'koridor-utara', label: 'Koridor utara', sub: 'tercepat · laporan 2 hari', values: { risk: 55, time: 5 }, evidence: 'missing' },
    ],
    commit_label: 'Tahan untuk memberangkatkan konvoi',
  },

  trigger_context: 'missing_evidence',
  trigger: { on: ['select_target', 'idle'], idle_ms: 8000, delay_ms: 700 },
  target: { id: 'koridor-utara', label: 'Koridor utara' },

  suggestions: [
    {
      id: 'scout-corridor',
      suggestion: 'Kirim dua motor pengintai ke koridor utara dulu',
      rationale: 'Laporan terakhir berumur dua hari; jembatan di km 14 belum dicek.',
      cost_or_tradeoff: 'Konvoi berangkat 2 jam lebih lambat, dan pengintai terpapar.',
      converted_action: 'scout_route',
      effect: { values: { risk: -30, time: 2 }, evidence: 'ok' },
    },
    {
      id: 'split-convoy',
      suggestion: 'Pisahkan truk obat lewat jalan pesisir',
      rationale: 'Muatan paling penting tidak ikut menanggung risiko koridor.',
      cost_or_tradeoff: 'Pengawalan terbagi dua; masing-masing kelompok lebih tipis.',
      converted_action: 'split_force',
      effect: { values: { risk: -12, time: 1 } },
    },
    {
      id: 'delay-dawn',
      suggestion: 'Tunda keberangkatan sampai terang',
      rationale: 'Hadangan di koridor tercatat terjadi sebelum fajar.',
      cost_or_tradeoff: 'Tiba lewat dari batas gelap; satu malam tanpa air bersih.',
      converted_action: 'delay_move',
      effect: { values: { risk: -20, time: 3 } },
    },
  ],

  rules: { max_suggestions: 3, repeat_after_reject: 'context_change', user_commits: true },
};
