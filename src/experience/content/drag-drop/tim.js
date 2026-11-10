// CONTENT · Drag and Drop in a team-operations domain (startup crisis night).
// Same ids as the canonical arena payload (sim/scenarios.js crewDecision:
// items raka…you, zones outage/deal/rest) so the arena dock can host it.
// Uses the free snap rule: people stand anywhere inside a target.
// Pure data: no colours, shapes or code.

export default {
  id: 'drag-drop-tim',
  module: 'drag-drop',
  label: 'Contoh · Operasi tim',
  kicker: 'Jumat 22.40 · dua api sekaligus',
  title: 'Server mati, deal terbesar menggantung',
  prompt: 'Enam orang, tiga tempat. Siapa turun ke ruang server, siapa menemani klien, siapa tidur supaya Senin masih ada yang segar?',

  // ── Parameters ───────────────────────────────────────────────────────
  parameters: { snap_rule: 'free' },
  meters: [
    { id: 'pemulihan', label: 'Pemulihan server', unit: '%', start: 10, min: 0, max: 100, better: 'up' },
    { id: 'deal', label: 'Peluang deal', unit: '%', start: 30, min: 0, max: 100, better: 'up' },
    { id: 'moral', label: 'Moral tim', start: 58, min: 0, max: 100, better: 'up' },
  ],

  // ── Content ──────────────────────────────────────────────────────────
  items: [
    { id: 'raka', label: 'Raka', meta: 'Backend', initials: 'RK', tags: ['infra'] },
    { id: 'sinta', label: 'Sinta', meta: 'Frontend', initials: 'SN' },
    { id: 'dimas', label: 'Dimas', meta: 'DevOps', initials: 'DM', tags: ['infra'] },
    { id: 'laras', label: 'Laras', meta: 'Sales', initials: 'LR', tags: ['nego'] },
    { id: 'yoga', label: 'Yoga', meta: 'Support', initials: 'YG' },
    { id: 'you', label: 'Kamu', meta: 'CEO', initials: 'KM', tags: ['nego'] },
  ],
  targets: [
    { id: 'outage', label: 'Padamkan server', hint: 'Database utama tumbang', kind: 'location', urgent: true },
    { id: 'deal', label: 'Selamatkan deal', hint: 'Klien menunggu di Zoom', kind: 'actor' },
    { id: 'rest', label: 'Istirahat', hint: 'Simpan tenaga untuk Senin', kind: 'zone' },
  ],
  capacity: { outage: 4, deal: 3, rest: 6 },

  // ── Rules ────────────────────────────────────────────────────────────
  compatibility: [
    { tag: 'infra', target_id: 'outage', fit: 'strong', note: 'Paham database dan jaringan' },
    { tag: 'nego', target_id: 'deal', fit: 'strong', note: 'Sudah kenal klien ini' },
    { item_id: 'laras', target_id: 'outage', fit: 'weak', note: 'Sales di ruang server hanya menonton' },
    { item_id: 'dimas', target_id: 'deal', fit: 'weak', note: 'DevOps bukan negosiator' },
  ],
  conflicts: [{ items: ['you', 'dimas'], target_id: 'outage', note: 'CEO mengawasi DevOps: perbaikan melambat' }],
  placement_effects: [
    { tag: 'infra', target_id: 'outage', effects: { pemulihan: 26, moral: -3 }, note: 'Pemulihan bergerak cepat' },
    { target_id: 'outage', effects: { pemulihan: 8, moral: -4 } },
    { tag: 'nego', target_id: 'deal', effects: { deal: 24, moral: -2 }, note: 'Klien merasa diprioritaskan' },
    { target_id: 'deal', effects: { deal: 5, moral: -3 } },
    { target_id: 'rest', effects: { moral: 6 }, note: 'Satu orang segar untuk Senin' },
    { target_id: 'rest', min_units: 2, effects: { moral: 6 }, note: 'Shift pagi terisi' },
    { target_id: 'outage', min_units: 3, effects: { pemulihan: 12 }, note: 'Ada yang menjaga log sementara yang lain memperbaiki' },
  ],
  rules: { require_all: true, block_incompatible: true },
};
