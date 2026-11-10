// PLATFORM · manifest of the Technical Pipe Operation module (read by the registry).
import platform from '../../content/pipe/platform';
import grid from '../../content/pipe/grid';
import credit from '../../content/pipe/credit';
import chip from '../../content/pipe/chip';

export default {
  id: 'pipe',
  order: 11,
  kind: 'live',
  status: 'experimental',
  types: ['tech_pipe_operation', 'system_circuit_console'],
  label: 'Technical Pipe Operation',
  name: 'Pabrik Hidup',
  summary: 'Jaringan aliran yang hidup: bangun, ubah, dan jaga jalur agar kebutuhan terpenuhi.',
  confluence: { title: 'Technical Pipe Operation', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation' },
  doc: 'docs/product/modules/TECHNICAL_PIPE_OPERATION.md',
  platform: [
      'Diorama dari tata letak berlapis otomatis: halaman per kolom, jalan servis, air, siang–malam',
      'Pustaka skin mesin & distrik (pembangkit, gardu, tangki, server, kota…); konten hanya memilih kunci skin',
      'Distrik menyala sebanding pasokan; asap, rotor, level tangki mengikuti state; gelembung masalah',
      'Pipa tiga lapis: selubung = kapasitas, inti = volume, partikel = kecepatan; butir kotor = kemurnian',
      'Motif circuit + die: die silikon (grid, tuangan tembaga, via, silkscreen zona, rel VDD/VSS); pipa jadi jalur tembaga/bus — lebar = kapasitas, via di tikungan, pulsa sinyal, derau saat integritas turun, pendar termal',
      'Skin blok chip: SerDes/PHY, sensor, kontroler DRAM, PLL, SRAM, NoC, klaster CPU, NPU, PMIC, decap; workload layar, port jaringan, NVMe, benchmark',
      'Jendela kecepatan × kemurnian di setiap Tujuan (kotak = kebutuhan AI, titik = kenyataan)',
      'Gestur: tarik kabel dari port, sayat untuk memutus, tahan untuk overclock, jatuhkan token ke pipa',
      'Bypass bertingkat, katup pembagi, kalibrasi, guncangan, permintaan node (persetujuan)',
      'Cangkang live: jam matahari, jarum keseimbangan, misi, kartu krem, cakrawala, dok krisis',
      'Jam dunia, pengumuman perubahan kebutuhan sebelum terjadi, asisten jeda',
      'Keluaran sesuai skema tech_pipe_operation (actions + confirmed)',
    ],
  content: [
      'Nama node, jenis aliran (maks. 4) dan satuannya',
      'Peran & asal tiap node, kapasitas, kemurnian, cadangan',
      'Pipa awal, node yang bisa dibangun dan biayanya',
      'Node dunia nyata yang bisa diajukan + syarat persetujuan',
      'Skrip kebutuhan (kapan kotak bergeser, dengan waktu peringatan)',
      'Kosakata: nama kecepatan/kemurnian/layanan dalam domain itu',
      'Kunci skin tiap node, pemetaan jarum (mis. Hz, GHz), kalimat misi, krisis (aksi + efek)',
      'Opsional `die` (nama chip, proses, revisi) untuk motif circuit',
    ],
  packs: [platform, grid, credit, chip],
  load: () => import('./Plant').then((m) => ({ default: m.Plant })),
};
