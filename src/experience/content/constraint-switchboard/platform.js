// CONTENT (neutral) · Constraint Switchboard with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Every toggle_state is shown once: enabled, disabled, forced, locked, unavailable.

export default {
  id: 'constraint-switchboard-platform',
  module: 'constraint-switchboard',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Panel Sekring',
  prompt: 'Semua nama adalah placeholder. Balik sakelar batasan — meteran, lampu opsi, dan konflik berubah seketika. Kunci konfigurasi saat kamu siap.',

  // Parameters
  conflict_policy: 'block', // 'block': a declared conflict trips the panel · 'record': commit allowed, conflict recorded
  max_enabled: 4, // panel capacity (forced constraints count too); optional

  // Content
  objective: {
    label: 'Target placeholder: α tinggi, γ rendah',
    description: 'Konten menjelaskan target misi di sini. Platform hanya menyalakan lampu target saat semua ambang terpenuhi.',
    targets: [
      { metric: 'm1', min: 55 },
      { metric: 'm3', max: 35 },
    ],
  },
  metrics: [
    { id: 'm1', label: 'Metrik α', short: 'α', unit: 'idx', base: 48, min: 0, max: 100, good: 'up' },
    { id: 'm2', label: 'Metrik β', short: 'β', unit: 'idx', base: 60, min: 0, max: 100, good: 'up', danger: { below: 35 } },
    { id: 'm3', label: 'Metrik γ', short: 'γ', unit: 'idx', base: 40, min: 0, max: 100, good: 'down', danger: { above: 70 } },
  ],
  constraints: [
    { id: 'c_a', kicker: 'Batas 1', label: 'Batasan A', on_text: 'Akibat menyalakan A ditulis konten di sini.', off_text: 'Akibat mematikan A ditulis konten di sini.' },
    { id: 'c_b', kicker: 'Batas 2', label: 'Batasan B', on_text: 'Akibat menyalakan B ditulis konten di sini.' },
    { id: 'c_c', kicker: 'Batas 3', label: 'Batasan C', on_text: 'Akibat menyalakan C ditulis konten di sini.' },
    { id: 'c_d', kicker: 'Batas 4', label: 'Batasan D', on_text: 'Akibat menyalakan D ditulis konten di sini.' },
    { id: 'c_e', kicker: 'Batas 5', label: 'Batasan E' },
    { id: 'c_f', kicker: 'Batas 6', label: 'Batasan F' },
    { id: 'c_g', kicker: 'Batas 7', label: 'Batasan G' },
  ],
  options: [
    { id: 'o1', label: 'Opsi 1', detail: 'Menyala selama A mati.' },
    { id: 'o2', label: 'Opsi 2', detail: 'Hanya ada jika B menyala.' },
    { id: 'o3', label: 'Opsi 3', detail: 'Menyala selama C mati.' },
    { id: 'o4', label: 'Opsi 4', detail: 'Menyala selama D mati.' },
    { id: 'o5', label: 'Opsi 5', detail: 'Dipadamkan oleh batasan wajib.' },
    { id: 'o6', label: 'Opsi 6', detail: 'Butuh batasan yang terkunci.' },
  ],

  // Rules
  toggle_state: {
    c_a: { state: 'enabled' },
    c_e: { state: 'forced', reason: 'Aturan tetap: batasan ini tidak bisa dimatikan.' },
    c_f: { state: 'locked', reason: 'Butuh syarat X terpenuhi lebih dulu.' },
    c_g: { state: 'unavailable', reason: 'Tidak berlaku di misi ini.' },
  },
  effects: {
    c_a: { m1: 12, m2: -8, m3: 6 },
    c_b: { m1: -6, m2: 14, m3: -4 },
    c_c: { m1: 8, m3: -10 },
    c_d: { m2: -6, m3: -12 },
    c_e: { m1: -4, m2: 4 },
    c_f: { m2: 10 },
    c_g: { m1: 5 },
  },
  conflicts: [{ id: 'b_vs_c', constraints: ['c_b', 'c_c'], reason: 'Placeholder: B dan C tidak bisa dipenuhi bersamaan.' }],
  feasibility: {
    o1: { blocked_by: ['c_a'] },
    o2: { needs: ['c_b'] },
    o3: { blocked_by: ['c_c'] },
    o4: { blocked_by: ['c_d'] },
    o5: { blocked_by: ['c_e'] },
    o6: { needs: ['c_f'] },
  },
  empty_space_reason: 'Placeholder: kombinasi ini mematikan semua opsi.',
};
