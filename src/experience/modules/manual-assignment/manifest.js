// PLATFORM · manifest of the Manual Assignment module (read by the registry).
import platform from '../../content/manual-assignment/platform';
import sprint from '../../content/manual-assignment/sprint';
import armada from '../../content/manual-assignment/armada';

export default {
  id: 'manual-assignment',
  order: 27,
  kind: 'input',
  status: 'defined',
  types: ['manual_assignment'],
  label: 'Manual Assignment',
  name: 'Papan Regu',
  summary: 'Bagi tugas ke tiap orang. Beban mereka berubah sambil kamu membagi.',
  confluence: { title: 'Manual Assignment', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223340/Manual+Assignment' },
  doc: 'docs/product/modules/MANUAL_ASSIGNMENT.md',
  platform: [
    'Papan regu di meja hangat: satu stasiun per aktor (medali bentuk = jenis: orang bulat, bot persegi, unit segi enam), lampu status, tabung beban berisi balok, nampan token',
    'Token tugas kertas krem dengan glyph resmi dan label berat; rak "belum dibagi" di tepi dekat (ponsel: di zona jempol)',
    'Gestur: angkat (ketuk / mulai seret) → setiap stasiun menampilkan muat · pas · lebih · ditolak → taruh (ketuk / lepas) di aktor; lepas di atas token aktor lain = tukar; "Bagi dua" untuk beban yang bisa dibelah; ke rak = lepas tugas',
    'Pratinjau sebelum taruh: balok hantu biru di tabung tujuan, potongan putus-putus di tabung asal, batang hantu di skyline, angka keadilan sebelum → sesudah',
    'Validasi platform: kapasitas (luapan merah melewati garis batas), skill, blok (lokasi/waktu), bentrok, harus-bersama, target keadilan; aturan keras menolak dengan getar + alasan, aturan lunak ditandai kuning',
    'Bagian yang bertemu lagi di satu tempat menyatu otomatis; token terkunci tidak bisa diangkat',
    'Kunci = tahan; cap "Terkunci", tiap aktor bereaksi (siap · penuh · kewalahan · berisiko · menganggur), ringkasan keadilan/pindah/tukar',
    'Mode dok arena: papan tanpa tombol sendiri; onChange dengan partial: true selama belum lengkap, onPreview untuk pratinjau',
  ],
  content: [
    'Pertanyaan, kicker, judul, satuan beban (unit)',
    'actors: nama, peran, jenis (person · bot · unit), glyph, skills, catatan',
    'capacity: batas beban per aktor',
    'assignables: label, glyph, load, requires (skill), splittable, hint',
    'constraints: skill (keras/lunak), block, conflict, together, fairness (min)',
    'assignment_state awal, locked_ids, swap_rule (setelah komit: final / tukar n×), require_all, allow_overload',
  ],
  packs: [platform, sprint, armada],
  load: () => import('./Surface.jsx'),
  loadNext: () => import('./Next.jsx'), // Lab only, until it is approved for the arena
  dock: true,
};
