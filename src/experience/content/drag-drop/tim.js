// CONTENT · Drag and Drop in a team-operations domain (startup crisis night).
// Same ids as the canonical arena payload (sim/scenarios.js crewDecision:
// items raka…you, zones outage/deal/rest) so the arena dock can host it.
// Uses the free snap rule: people stand anywhere inside a target.
// Pure data: no colours, shapes or code.

export default {
  id: 'drag-drop-tim',
  module: 'drag-drop',
  label: 'Operasi tim',
  kicker: 'Jumat 22.40 · dua api sekaligus',
  title: 'Siapa mengerjakan apa malam ini?',
  prompt: 'Server mati, dan klien terbesar menunggu di Zoom. Yang tidur malam ini segar hari Senin.',

  // ── Parameters ───────────────────────────────────────────────────────
  parameters: { snap_rule: 'free' },
  meters: [
    { id: 'pemulihan', label: 'Server pulih', unit: '%', start: 10, min: 0, max: 100, better: 'up' },
    { id: 'deal', label: 'Peluang deal', unit: '%', start: 30, min: 0, max: 100, better: 'up' },
    { id: 'moral', label: 'Tenaga tim', start: 58, min: 0, max: 100, better: 'up' },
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
    { target_id: 'outage', min_units: 3, effects: { pemulihan: 12 }, note: 'Ada yang menjaga log' },
  ],
  rules: { require_all: true, block_incompatible: true },
  after: [
    { id: 'semua', if: { 'summary.pemulihan': { min: 78 }, 'summary.deal': { min: 80 } }, tone: 'mixed', say: 'Server hidup dan kontraknya ditandatangani. Hari Senin, tiga orang minta cuti.', why: 'Hampir semua orang bekerja sampai pagi.' },
    { id: 'cukup', if: { 'summary.pemulihan': { min: 78 }, 'summary.deal': { min: 50 } }, tone: 'good', say: 'Server hidup pukul 02.00, kliennya bertahan, dan hari Senin masih ada yang segar.', why: 'Yang paham database di server, yang kenal klien di Zoom, sisanya tidur.' },
    { id: 'server', if: { 'summary.pemulihan': { min: 60 } }, tone: 'mixed', say: 'Server hidup pukul 02.00. Kliennya sudah menutup Zoom.', why: 'Tidak ada yang cukup kuat menahan klien itu.' },
    { id: 'deal', if: { 'summary.deal': { min: 50 } }, tone: 'mixed', say: 'Kontraknya aman. Servernya baru hidup Sabtu siang.', why: 'Orang yang paham database tidak ada di ruang server.' },
    { id: 'jatuh', tone: 'bad', say: 'Servernya mati sampai Sabtu, dan kliennya pindah ke pesaing.', why: 'Orangnya terbagi rata, jadi tidak ada yang selesai.' },
  ],
};
