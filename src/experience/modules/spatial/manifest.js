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
      'Peta diorama (register Pabrik Hidup) dilukis dari geografi abstrak: relief, pesisir, sungai, hutan, gunung, jalan A* + jembatan',
      'Wilayah sebagai halaman (garis putus saat bebas; sapuan + pendar batas saat dipegang; arsir saat diperebutkan)',
      'Bangunan 3/4 dengan jendela menyala sebanding kekuatan, panji pihak, gelembung masalah; kendaraan & drone; bentuk = pihak',
      'Jalan seperti jalan servis pabrik: lampu dan lalu lintas yang bergerak',
      'Cangkang live: jam matahari, jarum tarik-tambang, misi, kartu krem, cakrawala dengan bayangan perintah, dok krisis',
      'Lima jenis relasi + aturan tampil (lensa, pilih = relasinya saja, hover = pratinjau)',
      'Gestur: seret unit → rute menempel jalan + ETA + ruas berbahaya → lepas → ≤4 operasi',
      'Rencana berlapis, cadangan (deploy), doktrin KETIKA/LAKUKAN/PADA',
      'Jam dunia, jeda aktif, asisten (melambat/menjeda), niat lawan, kabut sensor',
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
