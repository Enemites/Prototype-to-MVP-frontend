// CONTENT (neutral) · the Drag and Drop module with no domain at all.
// Placeholder names only: what remains is the interaction design itself.
// Pure data — the platform draws every pad, socket, token, lamp and motion.

export default {
  id: 'drag-drop-platform',
  module: 'drag-drop',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Papan Gelar',
  prompt: 'Angkat pion, bawa ke petak. Lampu petak memberi tahu cocok atau tidak — neraca menunjukkan akibatnya sebelum kamu melepas.',

  // ── Parameters ───────────────────────────────────────────────────────
  parameters: { snap_rule: 'slot' }, // 'slot' = must sit in a socket · 'free' = anywhere inside the target
  meters: [
    { id: 'a', label: 'Metrik A', start: 40, min: 0, max: 100, better: 'up' },
    { id: 'b', label: 'Metrik B', start: 20, min: 0, max: 60, better: 'down' },
    { id: 'c', label: 'Metrik C', start: 5, min: 0, max: 12, unit: 'u', better: 'up' },
  ],

  // ── Content ──────────────────────────────────────────────────────────
  items: [
    { id: 'u1', label: 'Unit 1', meta: 'Jenis α', tags: ['alfa'] },
    { id: 'u2', label: 'Unit 2', meta: 'Jenis α', tags: ['alfa'] },
    { id: 'u3', label: 'Unit 3', meta: 'Jenis β', tags: ['beta'] },
    { id: 'u4', label: 'Unit 4', meta: 'Jenis β', tags: ['beta'], quantity: 2 },
    { id: 'u5', label: 'Unit 5', meta: 'Jenis γ', tags: ['gamma'] },
  ],
  targets: [
    { id: 'ta', label: 'Wilayah α', hint: 'Zona terbuka', kind: 'zone', urgent: true },
    { id: 'tb', label: 'Wadah β', hint: 'Wadah tertutup', kind: 'container' },
    { id: 'tc', label: 'Aktor γ', hint: 'Penerima tugas', kind: 'actor' },
    { id: 'td', label: 'Jalur δ', hint: 'Antrean keluar', kind: 'lane' },
  ],
  capacity: { ta: 3, tb: 2, tc: 2, td: 2 },

  // ── Rules ────────────────────────────────────────────────────────────
  // fit: strong | ok | weak | blocked — by item_id or tag, per target
  compatibility: [
    { tag: 'alfa', target_id: 'ta', fit: 'strong', note: 'Jenis α unggul di zona terbuka' },
    { tag: 'beta', target_id: 'tb', fit: 'strong', note: 'Jenis β pas di wadah' },
    { item_id: 'u5', target_id: 'tc', fit: 'strong', note: 'Unit 5 dikenal Aktor γ' },
    { tag: 'gamma', target_id: 'ta', fit: 'weak', note: 'Jenis γ lambat di zona terbuka' },
    { tag: 'beta', target_id: 'td', fit: 'blocked', note: 'Jenis β tidak muat di jalur' },
  ],
  conflicts: [{ items: ['u2', 'u5'], note: 'Unit 2 dan Unit 5 saling menghambat bila sepetak' }],
  placement_effects: [
    { tag: 'alfa', target_id: 'ta', effects: { a: 8, b: -2 }, note: 'Zona α cepat aman' },
    { target_id: 'ta', effects: { a: 2 } },
    { target_id: 'tb', effects: { c: 1.5, b: 1 }, note: 'Cadangan bertambah' },
    { target_id: 'tc', effects: { a: 3, b: 2 } },
    { item_id: 'u5', target_id: 'tc', effects: { a: 4 }, note: 'Hubungan lama mempercepat' },
    { target_id: 'td', effects: { b: -5, c: -1 }, note: 'Tekanan keluar, cadangan turun' },
    { target_id: 'ta', min_units: 2, effects: { a: 6, b: -3 }, note: 'Formasi lengkap' },
  ],
  rules: { require_all: false, min_placed: 3, block_incompatible: true },
};
