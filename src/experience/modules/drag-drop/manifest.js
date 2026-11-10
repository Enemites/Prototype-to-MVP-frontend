// PLATFORM · manifest of the Drag and Drop module (read by the registry).
import platform from '../../content/drag-drop/platform';
import logistik from '../../content/drag-drop/logistik';
import tim from '../../content/drag-drop/tim';

export default {
  id: 'drag-drop',
  order: 24,
  kind: 'input',
  status: 'defined',
  types: ['drag_and_drop'],
  label: 'Drag and Drop',
  name: 'Papan Gelar',
  summary: 'Angkat pion, bawa ke petak: lampu kecocokan, soket kapasitas dan neraca bayangan sebelum melepas.',
  confluence: { title: 'Drag and Drop', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354390/Drag+and+Drop' },
  doc: 'docs/product/modules/DRAG_AND_DROP.md',
  platform: [
    'Meja diorama: setiap target = petak 3/4 dengan objek per jenis (zone → tiang bendera, container → depo, actor → meja kerja, lane → konveyor, location → menara suar, slot → rak, category → lemari laci)',
    'Soket per unit kapasitas (snap_rule slot) atau area bebas berpola titik (snap_rule free); angka n/kapasitas selalu terlihat',
    'Pion koin krem dengan inisial; butir ber-quantity > 1 tampil bertumpuk ×n dan dibagi satu unit per angkatan (split/group)',
    'Gestur: angkat → pion mengikuti jari dengan pegas & miring sesuai kecepatan → petak yang dilalui menarik pion ke soket kosong berikutnya → lepas = masuk soket',
    'Selama pion di tangan: lampu & cip tiap petak = Cocok / Bisa / Kurang cocok / Tidak bisa / Penuh / Bentrok, neraca menampilkan arsir bayangan akibat satu unit itu',
    'Setelah lepas: angka akibat naik dari petak, kaki petak merangkum akibat petak itu, bonus ambang (min_units) menyala, bentrok menyetrum kedua pion',
    'Penolakan fisik: petak penuh / tidak cocok mengguncang dan pion terbang kembali ke asalnya',
    'Ketuk-ketuk, papan kunci 1–9 / Enter / Esc / Hapus / Z, aria-live; prefers-reduced-motion',
    'Urungkan, kosongkan, tahan untuk mengunci; keluaran sesuai skema drag_and_drop (placements, invalid_placements, moves_count, confirmed)',
  ],
  content: [
    'Butir (items): label, meta, inisial, quantity, tag',
    'Target (targets): label, petunjuk, kind semantik, urgent',
    'capacity: batas unit per target',
    'compatibility: item/tag × target → strong | ok | weak | blocked + alasan',
    'conflicts: pasangan butir yang tidak boleh sepetak (opsional per target)',
    'placement_effects: efek per unit per metrik, dan bonus ambang min_units',
    'parameters.snap_rule (slot | free), meters (nama, satuan, awal, batas, arah lebih baik), rules (require_all, min_placed, block_incompatible)',
  ],
  packs: [platform, logistik, tim],
  load: () => import('./Surface.jsx'),
  dock: true,
};
