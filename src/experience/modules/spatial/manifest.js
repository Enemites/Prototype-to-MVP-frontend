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
  name: 'Papan Wilayah',
  summary: 'Kirim tim ke tempat di peta. Lawanmu melakukan hal yang sama.',
  confluence: { title: 'Spatial Interaction', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354453/Spatial+Interaction' },
  doc: 'docs/product/modules/SPATIAL_INTERACTION.md',
  platform: [
      'Satu aturan: kirim tim ke sebuah tempat, tempat itu jadi milikmu. Jenis tugasnya mengikuti tempatnya',
      'Satu gerakan: tarik tim ke tempat, atau ketuk tempatnya. Cubit atau gulir untuk mendekat',
      'Hasil tiap pilihan tertulis di tempatnya sendiri, jadi mata tidak bolak-balik',
      'Peta diorama 3D yang dibangun dari paket konten: gunung jadi dinding, sungai dan jalan jadi jalur, warna pemilik menyebar saat sebuah tempat berpindah tangan',
      'Lab dan realm memakai komponen yang sama persis',
      'Dunia hanya berjalan saat semua tim bekerja, dan berhenti saat ada yang perlu diputuskan',
      'Di layar tegak, dunia yang sama diputar supaya seluruh papan terlihat',
      'Keluaran sesuai skema spatial_interaction (instructions, plans, deployments, models)',
    ],
  content: [
      'Nama wilayah, titik, unit, pihak, dan satuan',
      'Posisi abstrak (pusat wilayah, titik) + arketipe medan + seed',
      'Jaringan jalur dan jenisnya (jalan, tol, laut, udara)',
      'Daftar operasi: label, ikon, arketipe engine, biaya, durasi, peluang',
      'Perilaku lawan/NPC, skrip dunia (dengan waktu peringatan), sasaran, kalimat misi',
      'Krisis: pertanyaan + pilihan yang tersusun dari aksi modul dan efek skrip',
    ],
  packs: [platform, kirimin, drone],
  load: () => import('./Board').then((m) => ({ default: m.Board })),
};
