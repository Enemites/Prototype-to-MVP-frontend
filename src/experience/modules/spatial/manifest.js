// PLATFORM · manifest of the Spatial Interaction module (read by the registry).
import platform from '../../content/spatial/platform';
import kirimin from '../../content/spatial/kirimin';
import drone from '../../content/spatial/drone';

export default {
  id: 'spatial',
  order: 10,
  kind: 'live',
  status: 'experimental',
  types: ['spatial_interaction', 'spatial_route_command'],
  label: 'Spatial Interaction',
  name: 'Papan Teater',
  summary: 'Operasi di ruang: unit, wilayah, jalur, dan lawan yang bergerak sendiri.',
  confluence: { title: 'Spatial Interaction', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354453/Spatial+Interaction' },
  doc: 'docs/product/modules/SPATIAL_INTERACTION.md',
  platform: [
      'Peta meja arsitektural Obsidian-Slate yang tenang: elevasi lembut, teras dataran tinggi, kanopi hutan organik, air teal gelap, dan jalan satin (tanpa tekstur ramai/trafik palsu)',
      'Wilayah sebagai sapuan halus (garis tipis putus saat bebas; sapuan tipis + tepi rapi saat dipegang; arsir lembut saat diperebutkan)',
      'Token situs obsidian-slate dengan emblem arsitektural, busur kekuatan radial, papan nama pil bersih + pip nilai SVG; counter unit satu-bagian dengan glyph peran dan cincin siaga — ikonografi Swiss/kartografi khusus (tanpa ikon stok klise)',
      'Grammar aksi universal 4 arketipe (Kuasai / Tekan / Jaga / Dukung) dari op.kind — konsisten lintas konten dinamis',
      'Tiga cara perintah intuitif: Target-First Smart Dispatch (ketuk tempat → pilih aksi 1-ketuk), Unit-Aiming / Deploy-Aiming (ketuk-ketuk), dan seret-lepas',
      'Anggaran perhatian (≤1 ancaman + ≤2 peluang diegetik di peta) & penanda tepi layar untuk ancaman di luar kamera',
      'Pembukaan tanpa dinding tutorial (waktu mulai otomatis saat aksi pertama) + jeda taktis otomatis saat memilih perintah',
      'Squad Dock (unit aktif + otomasi 1-klik + cadangan) & Cakrawala ramalan dengan bayangan perintah + selebrasi mikroriward',
      'Lima jenis relasi + aturan tampil (lensa, pilih = relasinya saja, hover = pratinjau)',
      'Keluaran sesuai skema spatial_interaction (instructions, plans, deployments, models)',
    ],
  content: [
      'Nama wilayah, titik, unit, pihak, dan satuan',
      'Posisi abstrak (pusat wilayah, titik) + arketipe medan + seed',
      'Jaringan jalur dan jenisnya (jalan, tol, laut, udara)',
      'Daftar operasi: label, ikon, arketipe engine, biaya, durasi, peluang',
      'Nama tiap jenis relasi + pertanyaan tiap lensa',
      'Perilaku lawan/NPC, skrip dunia (dengan waktu peringatan), sasaran, kalimat misi',
      'Krisis: pertanyaan + pilihan yang tersusun dari aksi modul dan efek skrip',
    ],
  packs: [platform, kirimin, drone],
  load: () => import('./Theatre').then((m) => ({ default: m.Theatre })),
};
