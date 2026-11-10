// CONTENT (neutral) · Manual Assignment with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'manual-assignment-platform',
  module: 'manual-assignment',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Papan Regu',
  prompt: 'Semua nama adalah placeholder. Aktor A memikul terlalu banyak. Angkat tugas, taruh pada aktor lain, tukar, atau bagi dua — tabung beban dan keadilan bereaksi sebelum kamu mengunci.',

  // Parameters
  unit: 'unit',
  require_all: true, // every assignable needs an owner before the lock
  allow_overload: true, // overload can be locked, but is reported
  swap_rule: { after_commit: 'swap', max_swaps: 1, note: 'Contoh: satu tukar masih boleh setelah komit.' },

  // Content
  actors: [
    { id: 'a', name: 'Aktor A', role: 'Peran 1', kind: 'person', glyph: 'users', skills: ['skill X', 'skill Y'] },
    { id: 'b', name: 'Aktor B', role: 'Peran 2', kind: 'person', glyph: 'briefcase', skills: ['skill X'], note: 'Catatan konten singkat' },
    { id: 'c', name: 'Aktor C', role: 'Bot', kind: 'bot', glyph: 'cpu', skills: ['skill Z'] },
    { id: 'd', name: 'Aktor D', role: 'Unit', kind: 'unit', glyph: 'flag', skills: ['skill Y'] },
  ],
  capacity: { a: 6, b: 6, c: 8, d: 4 },
  assignables: [
    { id: 't1', label: 'Tugas 1', glyph: 'diamond', load: 3, requires: ['skill X'], hint: 'Butuh skill X.' },
    { id: 't2', label: 'Tugas 2', glyph: 'circle', load: 2 },
    { id: 't3', label: 'Tugas 3', glyph: 'triangle', load: 2, requires: ['skill Y'] },
    { id: 't4', label: 'Tugas 4', glyph: 'layers', load: 4, splittable: true, hint: 'Bisa dibagi dua.' },
    { id: 't5', label: 'Tugas 5', glyph: 'square', load: 1 },
    { id: 't6', label: 'Tugas 6', glyph: 'hexagon', load: 2, requires: ['skill Z'] },
    { id: 't7', label: 'Tugas 7', glyph: 'octagon', load: 1, hint: 'Terkunci oleh konten.' },
  ],

  // Rules
  constraints: [
    { type: 'skill', hard: false },
    { type: 'conflict', ids: ['t2', 't5'], hard: true, reason: 'Tugas 2 dan Tugas 5 tak boleh di aktor yang sama' },
    { type: 'block', actor_id: 'd', assignable_id: 't4', hard: true, reason: 'Aktor D tidak tersedia untuk Tugas 4' },
    { type: 'together', ids: ['t3', 't5'], reason: 'Tugas 3 dan 5 sebaiknya satu pemegang' },
    { type: 'fairness', min: 0.8 },
  ],
  assignment_state: { a: ['t1', 't2', 't4', 't7'], c: ['t6'] },
  locked_ids: ['t7'],
};
