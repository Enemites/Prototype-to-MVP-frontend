// PLATFORM · manifest of the Auto Assignment module (read by the registry).
import platform from '../../content/auto-assignment/platform';
import armada from '../../content/auto-assignment/armada';
import posko from '../../content/auto-assignment/posko';

export default {
  id: 'auto-assignment',
  order: 41,
  kind: 'output',
  status: 'defined',
  types: ['auto_assignment'],
  label: 'Auto Assignment',
  name: 'Mesin Bagi',
  summary: 'Sistem membagi tugas, peran, atau beban ke aktor: tonton tiket dibagikan ke kursi, baca alasannya, lalu terima atau pertanyakan.',
  confluence: { title: 'Auto Assignment', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223382/Auto+Assignment' },
  doc: 'docs/product/modules/AUTO_ASSIGNMENT.md',
  platform: [
    'Mesin bagi di kepala meja: layar struk menulis alasan tiap pembagian, rel tiket menunggu, tombol Lewati / Putar ulang',
    'Tiket terbang dari rel ke kursi aktor (pegas), bunyi jatuh; melewati pita risiko memberi bunyi turun + gelembung "Berisiko"',
    'Kursi aktor: papan nama krem, lampu status, bar beban dengan garis kapasitas, pita risiko, beban awal berarsir',
    'Meter: cakupan, aktor berisiko, keyakinan sistem, timbangan keadilan (selisih beban + indeks Jain)',
    'Solver platform deterministik (prioritas → beban terberat) bila konten tidak membawa assignment; bila membawa, platform hanya memvalidasi dan mengukur',
    'Inspektur: alasan, sinyal (syarat, skill, kapasitas, preferensi, performa, aturan), keyakinan, kandidat ke-2; Setuju → tiket berikutnya',
    'Pertanyakan = tiket terangkat dengan "?", alasan satu ketuk; bayangan biru di bar & meter meramal akibatnya sebelum diputuskan',
    'Tahan untuk menerima; yang dipertanyakan diserahkan ke Manual Assignment (tidak dibagi ulang di sini)',
    'Keyboard: S lewati, ←/→ telusuri tiket, P pertanyakan, Esc tutup; aria-live; prefers-reduced-motion = pembagian instan',
  ],
  content: [
    'Kicker, judul, prompt',
    'actors: nama, peran, glyph, kapasitas, beban awal, skills, prefers, avoid, perf, catatan',
    'assignables: label, glyph, beban, tags, needs, not, prioritas',
    'capacity_model (unit, risk_at, hard), objective (id, label, catatan, bobot), personalization_signal',
    'constraints: requires · exclude · conflict (divalidasi) · timing/location/lainnya (ditampilkan)',
    'explanation: ringkasan, label/teks per alasan, catatan per item',
    'assignment (opsional): hasil AI per item: actor_id | null, reason, confidence, note',
  ],
  packs: [platform, armada, posko],
  load: () => import('./Surface.jsx'),
};
