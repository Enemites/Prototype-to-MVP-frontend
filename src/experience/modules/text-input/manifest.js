// PLATFORM · manifest of the Text Input module (read by the registry).
import platform from '../../content/text-input/platform';
import board from '../../content/text-input/board';
import igd from '../../content/text-input/igd';

export default {
  id: 'text-input',
  order: 28,
  kind: 'input',
  status: 'defined',
  types: ['text_input'],
  label: 'Text Input',
  name: 'Kawat',
  summary: 'Menulis sebagai kiriman ke seseorang di dunia: terbaca, dicap, terkirim, dan menyalakan penerima.',
  confluence: { title: 'Text Input', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223319/Text+Input' },
  doc: 'docs/product/modules/TEXT_INPUT.md',
  platform: [
    'Diorama 3/4: pos pengirim, kabel telegraf di tiang, gedung penerima (skin dipilih dengan kunci)',
    'Slip krem bergaris (memo, kawat, catatan jaga) dengan kepala Kepada/Dari dan cap fungsi',
    'Pembacaan langsung: tanda tiap sasaran tafsir digarisbawahi dengan tinta lampunya saat diketik',
    'Lampu sasaran (interpretation_target) yang menyala + pembuka kalimat satu ketukan',
    'Cap fungsi terbaca otomatis (jawaban, pertanyaan, penjelasan, hipotesis, refleksi, klarifikasi), bisa diganti',
    'Meter kedalaman Singkat · Beralasan · Mendalam; kirim terbuka di minimum_depth',
    'Validasi: kosong, terlalu pendek, terlalu dangkal, terlalu panjang, belum menyinggung konteks',
    'Ramalan sebelum kirim: jendela bayangan, gelembung “?” bila kemungkinan ditanya balik',
    'Tahan untuk mengirim: cap menghantam, slip terlipat, paket menyusuri kabel, gedung menyala, tembusan tinggal',
    'Hitung revisi sebelum kirim; keluaran sesuai skema text_input (+ ekstensi sinyal)',
    'Mode dok arena (onChange parsial / onPreview) dan payload lama (stance_chips, signals, min_length)',
  ],
  content: [
    'prompt (konteks yang dijawab) + judul dan kicker',
    'expected_response_type, minimum_depth (tingkat + min_words)',
    'validation_rule: wajib, min/maks karakter, kata relevansi (warn/block)',
    'interpretation_target: label, petunjuk, jenis tanda (angka, waktu, alasan, trade-off, uji) atau kata kunci, pembuka kalimat',
    'follow_up_policy: boleh bertanya balik, berapa kali',
    'Penerima (nama, peran, kunci skin), jenis slip, kalimat reaksi penerima per tingkat',
  ],
  packs: [platform, board, igd],
  load: () => import('./Surface.jsx'),
  dock: true,
};
