// CONTENT (neutral) · Visual Mission Board with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Pure data — the platform owns every shape, colour, gesture and rule.

export default {
  id: 'mission-board-platform',
  module: 'mission-board',
  label: 'Platform (tanpa konten)',
  module_type: 'visual_mission_board',
  kicker: 'Desain interaksi murni',
  title: 'Meja Misi',
  prompt: 'Baca papan, sentuh satu benda, lalu jawab yang diminta. Tiap langkah memajukan waktu satu ketukan — sinyal yang menunggu akan mendarat.',
  parameters: {
    max_moves: 2,
    min_moves: 1,
    ground: 'terrain',
  },
  content: {
    mission: 'Turunkan Tekanan P di bawah batas sebelum giliran berakhir.',
    ask: {
      title: 'Sinyal A menekan Zona α.',
      body: 'Jawab sekarang: tempatkan token, lindungi, atau naikkan. Dua langkah untuk giliran ini.',
      focus_id: 'sig-a',
    },
    pressure: [
      { id: 'risk', label: 'Tekanan P', short: 'tekanan', value: 66, max: 100, better: 'low', limit: 40 },
      { id: 'focus', label: 'Kapasitas Q', short: 'kapasitas', value: 44, max: 100, better: 'high', limit: 50 },
    ],
    zones: [
      { id: 'z-alpha', label: 'Zona α', ground: 'road', hint: 'Jalur utama' },
      { id: 'z-beta', label: 'Zona β', ground: 'yard', hint: 'Pangkalan' },
      { id: 'z-gamma', label: 'Zona γ', ground: 'field', hint: 'Wilayah luar' },
    ],
    actors: [
      { id: 'a1', label: 'Aktor 1', role: 'kawan', zone_id: 'z-alpha', skin: 'team', side: 'own' },
      { id: 'a2', label: 'Aktor 2', role: 'sistem', zone_id: 'z-beta', skin: 'server', side: 'own' },
      { id: 'a5', label: 'Aktor 5', role: 'cadangan', zone_id: 'z-beta', skin: 'vehicle', side: 'own' },
      { id: 'a3', label: 'Aktor 3', role: 'pemangku', zone_id: 'z-gamma', skin: 'hq', side: 'neutral' },
      { id: 'a4', label: 'Aktor 4', role: 'lawan', zone_id: 'z-gamma', skin: 'rival', side: 'rival' },
    ],
    signals: [
      { id: 'sig-a', label: 'Sinyal A', kind: 'warning', zone_id: 'z-alpha', severity: 3, detail: 'Tekanan menumpuk di jalur utama. Inilah yang diminta sekarang.' },
      {
        id: 'sig-b',
        label: 'Sinyal B',
        kind: 'pending',
        actor_id: 'a3',
        severity: 2,
        eta: 2,
        detail: 'Peristiwa yang sedang datang. Mendarat di akhir giliran bila dibiarkan.',
        on_land: { delta: { risk: 14, focus: -6 }, down: 'a3', text: 'Sinyal B mendarat: Aktor 3 lumpuh, Tekanan P naik.' },
      },
      { id: 'sig-c', label: 'Sinyal C', kind: 'dependency', zone_id: 'z-beta', severity: 2, hidden: true, detail: 'Ketergantungan yang belum terbaca: Aktor 2 bergantung pada Aktor 3.' },
      { id: 'sig-d', label: 'Peluang D', kind: 'opportunity', actor_id: 'a5', severity: 1, eta: 1, detail: 'Peluang singkat. Lewat setelah satu ketukan.' },
    ],
    tokens: [
      { id: 'tok-x', label: 'Token X', glyph: 'shield', count: 1, hint: 'Penangkal' },
      { id: 'tok-y', label: 'Token Y', glyph: 'eye', count: 1, hint: 'Pembaca' },
    ],
    links: [
      { id: 'l-12', from: 'a1', to: 'a2', label: 'bergantung' },
      { id: 'l-23', from: 'a2', to: 'a3', label: 'dependensi C', hidden: true },
    ],
    actions: [
      { id: 'x-on-a', verb: 'assign_token', token: 'tok-x', on: 'sig-a', label: 'Tempatkan Token X', delta: { risk: -18, focus: 4 }, resolves: ['sig-a'], text: 'Token X menahan Sinyal A.' },
      { id: 'raise-a', verb: 'escalate', on: 'sig-a', label: 'Naikkan ke Aktor 3', delta: { risk: -10, focus: -10 }, resolves: ['sig-a'], text: 'Sinyal A dinaikkan; Aktor 3 ikut menanggung.' },
      { id: 'guard-a1', verb: 'protect', on: 'a1', label: 'Lindungi Aktor 1', delta: { risk: -8, focus: -4 }, text: 'Aktor 1 dilindungi.' },
      { id: 'move-a1', verb: 'move', on: 'a1', move_to: 'z-gamma', label: 'Kirim Aktor 1 ke Zona γ', delta: { focus: 6, risk: 4 }, text: 'Aktor 1 bergerak ke Zona γ.' },
      { id: 'hold-b', verb: 'hold', on: 'sig-b', label: 'Tahan Sinyal B', delta: { focus: -4 }, delay: 2, text: 'Sinyal B tertahan dua ketukan.' },
      { id: 'guard-a3', verb: 'protect', on: 'a3', label: 'Lindungi Aktor 3', delta: { focus: -6 }, text: 'Aktor 3 dilindungi: dampak Sinyal B dibagi dua.' },
      { id: 'read-c', verb: 'reveal', token: 'tok-y', on: 'sig-c', label: 'Baca Sinyal C', delta: { focus: -2 }, reveals: ['sig-c', 'l-23'], text: 'Sinyal C terbaca: ada ketergantungan tersembunyi.' },
      { id: 'cut-c', verb: 'cut', on: 'sig-c', label: 'Putus ketergantungan C', delta: { risk: -12, focus: -6 }, resolves: ['sig-c'], text: 'Ketergantungan C diputus.' },
      { id: 'take-d', verb: 'reinforce', on: 'sig-d', label: 'Ambil Peluang D', delta: { focus: 12, risk: 4 }, resolves: ['sig-d'], text: 'Peluang D diambil.' },
    ],
  },
  rules: {
    objectives: [
      { id: 'o-ask', kind: 'act_on', target: 'sig-a', label: 'Jawab Sinyal A', required: true },
      { id: 'o-risk', kind: 'pressure', pressure: 'risk', max: 40, label: 'Tekanan P ≤ 40' },
      { id: 'o-keep', kind: 'keep', target: 'a3', label: 'Aktor 3 tetap berdiri' },
    ],
  },
};
