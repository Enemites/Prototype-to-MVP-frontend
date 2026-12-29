// PLATFORM · manifest of the Technical Pipe Operation module (read by the registry).
import platform from '../../content/pipe/platform';
import grid from '../../content/pipe/grid';
import credit from '../../content/pipe/credit';
import integrasi from '../../content/pipe/integrasi';
import chip from '../../content/pipe/chip';
import ponsel from '../../content/pipe/ponsel';
import mobil from '../../content/pipe/mobil';
import polos from '../../content/pipe/polos';

export default {
  id: 'pipe',
  order: 11,
  kind: 'live',
  status: 'experimental',
  types: ['tech_pipe_operation', 'system_circuit_console'],
  label: 'Technical Pipe Operation',
  name: 'Pabrik Hidup',
  summary: 'Jaringannya hidup dan terus berjalan. Jaga supaya semua yang butuh tetap kebagian.',
  confluence: { title: 'Technical Pipe Operation', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation' },
  doc: 'docs/product/modules/TECHNICAL_PIPE_OPERATION.md',
  platform: [
      'Diorama dari tata letak berlapis otomatis: halaman per kolom, jalan servis, air, siang–malam',
      'Pustaka skin mesin & distrik (pembangkit, gardu, tangki, server, kota…); konten hanya memilih kunci skin',
      'Distrik menyala sebanding pasokan; asap, rotor, level tangki mengikuti state; gelembung masalah',
      'Pipa tiga lapis: selubung = kapasitas, inti = volume, partikel = kecepatan; butir kotor = kemurnian',
      'Motif papan integrasi (`board`, alias lama `circuit` + `die`): blok-blok di papan, jalur tembaga/bus. Lebar = kapasitas, via di tikungan, pulsa, derau saat kemurnian turun, pendar termal; cocok untuk arsitektur sistem, rantai pasok, jaringan investor, perjalanan pelanggan',
      'Skin blok papan: SerDes, sensor, memori, PLL, SRAM, NoC, CPU, NPU, PMIC, decap, ponsel, message bus; titik akhir layar, port, penyimpanan, benchmark. Label blok bisa diganti lewat `tag`',
      'Motif skematik (`schematic`): kanvas layout IC (substrat, grid penempatan, baris sel standar, strap daya, spine clock, blok judul); simbol sirkuit berpin (gerbang AND/OR/XOR/NOT, DFF, register, MUX, ALU, komparator, makro SRAM, PLL, LDO, pad & pin I/O dengan probe gelombang)',
      'Net skematik: routing Manhattan, titik sambung, via persegi, garis miring bus /8 /32, warna per jenis aliran (data/clock/daya), pulsa gelombang kotak, label slack ps, lonjakan glitch saat integritas turun, pendar termal',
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
      'Opsional `board` (nama, proses, revisi, label rel) untuk motif papan; `design` (blok judul) dan `timing` (skala slack) untuk motif skematik; `kind` tiap aliran (data/clock/power)',
    ],
  packs: [platform, grid, credit, integrasi, chip],
  packsNext: [ponsel, mobil, polos],
  loadNext: () => import('./next/Next.jsx'), // Lab only, until it is approved for the arena
  load: () => import('./Plant').then((m) => ({ default: m.Plant })),
};
