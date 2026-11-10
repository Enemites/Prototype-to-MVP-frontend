// CONTENT (neutral) · Auto Assignment with no domain at all.
// Placeholder names only. No `assignment` is given, so the platform solver
// generates it from actors, assignables, capacity, objective and constraints.

export default {
  id: 'auto-assignment-platform',
  module: 'auto-assignment',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Mesin Bagi',
  prompt: 'Semua nama adalah placeholder. Sistem membagi delapan item ke empat aktor. Tonton pembagiannya, ketuk tiket untuk melihat alasannya, lalu terima atau pertanyakan.',

  // Parameters
  capacity_model: { unit: 'unit', label: 'Kapasitas', risk_at: 0.85, hard: false },
  objective: { id: 'load_balance', label: 'Seimbangkan beban', note: 'Tidak ada aktor di atas batas' },
  personalization_signal: { label: 'Skill & preferensi', fields: ['skills', 'prefers', 'avoid'] },

  // Content: who receives, what is dealt
  actors: [
    { id: 'a', name: 'Aktor A', role: 'Peran α', glyph: 'hexagon', capacity: 8, load: 2, skills: ['x', 'y'], prefers: ['x'] },
    { id: 'b', name: 'Aktor B', role: 'Peran β', glyph: 'diamond', capacity: 6, load: 1, skills: ['y'], avoid: ['z'] },
    { id: 'c', name: 'Aktor C', role: 'Peran γ', glyph: 'triangle', capacity: 10, load: 5, skills: ['x', 'z'] },
    { id: 'd', name: 'Aktor D', role: 'Peran δ', glyph: 'circle', capacity: 8, load: 1, skills: ['y', 'z'], prefers: ['z'] },
  ],
  assignables: [
    { id: 't1', label: 'Item 1', glyph: 'square', load: 4, tags: ['x'], needs: ['x'], priority: 3 },
    { id: 't2', label: 'Item 2', glyph: 'square', load: 3, tags: ['y'], priority: 3 },
    { id: 't3', label: 'Item 3', glyph: 'square', load: 3, tags: ['z'], priority: 2 },
    { id: 't4', label: 'Item 4', glyph: 'square', load: 2, tags: ['x'], priority: 2 },
    { id: 't5', label: 'Item 5', glyph: 'square', load: 2, tags: ['y'], priority: 2 },
    { id: 't6', label: 'Item 6', glyph: 'square', load: 3, tags: ['x', 'y'], priority: 1 },
    { id: 't7', label: 'Item 7', glyph: 'square', load: 1, tags: ['z'], priority: 1 },
    { id: 't8', label: 'Item 8', glyph: 'octagon', load: 2, tags: ['w'], needs: ['w'], priority: 2 },
  ],

  // Rules
  constraints: [
    { type: 'conflict', items: ['t3', 't4'], label: 'Item 3 & 4 tidak pada aktor yang sama' },
    { type: 'exclude', actor: 'd', items: ['t6'], label: 'Aktor D tidak boleh Item 6' },
    { type: 'requires', items: ['t8'], tag: 'w', label: 'Item 8 butuh syarat w' },
  ],
  explanation: {
    summary: 'Item prioritas tinggi dibagi dulu ke aktor yang paling cocok, lalu sisanya diratakan menurut ruang kapasitas. Satu item butuh syarat yang tidak dimiliki siapa pun.',
  },
};
