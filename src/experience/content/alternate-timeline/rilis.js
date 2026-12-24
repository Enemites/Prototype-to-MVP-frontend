// CONTENT (example) · Product team — the scope was frozen two weeks before launch.
// What if the team had been split instead? Pure data: the platform draws everything.

export default {
  id: 'alternate-timeline-rilis',
  module: 'alternate-timeline',
  label: 'Tim produk',
  kicker: 'Produk · dua minggu sebelum rilis',
  title: 'Kamu membekukan daftar fitur. Apa jadinya kalau tidak?',
  prompt: 'Rilisnya tepat waktu. Pilih satu jalan lain dan lihat dua minggu yang sama terjadi lagi.',

  reveal_mode: 'replay',
  require_full_replay: false,

  delta_metrics: [
    { id: 'speed', label: 'Kecepatan', unit: 'poin', min: 30, max: 100 },
    { id: 'stability', label: 'Stabilitas QA', unit: '%', min: 40, max: 100 },
    { id: 'scope', label: 'Cakupan fitur', unit: '%', min: 30, max: 100 },
    { id: 'morale', label: 'Moral tim', unit: '', min: 30, max: 100 },
  ],
  fork_label: 'Hari 0',
  timeline: [
    { id: 'd2', label: 'Hari 2' },
    { id: 'd4', label: 'Hari 4' },
    { id: 'd7', label: 'Hari 7' },
    { id: 'd10', label: 'Hari 10' },
    { id: 'launch', label: 'Rilis' },
  ],
  baseline: { speed: 52, stability: 78, scope: 60, morale: 64 },

  committed_choice: {
    id: 'freeze_scope',
    kicker: '',
    label: 'Bekukan daftar fitur',
    summary: 'Tujuh pekerjaan dipindah ke versi berikutnya. Satu tim, satu papan.',
    segments: [
      { title: 'Daftar fitur dikunci', text: 'Tujuh pekerjaan pindah ke versi 2.1. Desainer protes, tapi daftar uji QA jadi pendek.', metrics: { speed: 54, stability: 80, scope: 52, morale: 60 } },
      { title: 'Satu papan kerja', text: 'Semua orang di satu papan, stand-up 15 menit. Tidak ada yang menunggu review.', metrics: { speed: 56, stability: 82, scope: 52, morale: 62 } },
      { title: 'Bug pembayaran tertangkap', text: 'QA menemukan bug di alur pembayaran pada hari ke-7; diperbaiki dalam sehari.', metrics: { speed: 55, stability: 86, scope: 52, morale: 66 } },
      { title: 'Uji ulang bersih', text: 'Semua fitur lama diuji ulang dan lulus dua kali.', metrics: { speed: 57, stability: 88, scope: 52, morale: 68 } },
      { title: 'Rilis tanpa ditarik kembali', text: 'Rilis jalan tepat waktu. Dua fitur yang dijanjikan ke sales ditunda.', metrics: { speed: 58, stability: 90, scope: 52, morale: 70 } },
    ],
  },

  alternate_choices: [
    {
      id: 'split_team',
      kicker: 'Tim',
      label: 'Pecah tim jadi dua',
      summary: 'Tim A mengejar fitur, tim B menjaga inti produk.',
      certainty_level: 'likely',
      segments: [
        { title: 'Dua tim, dua papan', text: 'Tim A langsung mengambil tiga fitur tertunda. Kecepatan melonjak.', metrics: { speed: 62, stability: 78, scope: 60, morale: 66 }, divergence: 'Dua tim bekerja bersamaan, tetapi hasilnya harus digabung lagi nanti.' },
        { title: 'Fitur menumpuk', text: 'Tiga fitur tambahan masuk; tim B tertinggal me-review.', metrics: { speed: 68, stability: 74, scope: 64, morale: 64 } },
        { title: 'Bug lolos integrasi', text: 'Bug pembayaran yang sama muncul, tapi baru terlihat saat dua cabang digabung.', metrics: { speed: 70, stability: 66, scope: 66, morale: 60 }, divergence: 'Tanpa satu papan, bug di batas dua tim lolos dua hari lebih lama.' },
        { title: 'Dua malam lembur', text: 'Penggabungan diselesaikan dengan lembur. Satu orang izin sakit.', metrics: { speed: 73, stability: 64, scope: 68, morale: 55 } },
        { title: 'Rilis disusul perbaikan', text: 'Rilis membawa lebih banyak fitur, lalu dua perbaikan darurat dalam 48 jam.', metrics: { speed: 76, stability: 66, scope: 70, morale: 58 }, divergence: 'Fiturnya lebih banyak, dan tim memperbaiki masalah setelah pengguna menemukannya.' },
      ],
      lesson_markers: [
        { id: 'coordination_risk', at: 'd7', text: 'Tim yang dipecah lebih cepat, tapi menaikkan risiko koordinasi.' },
        { id: 'integration_cost', at: 'd10', text: 'Setiap tim tambahan berarti satu penggabungan lagi yang harus diuji.' },
        { id: 'freeze_buys_quiet', at: 'launch', text: 'Membekukan daftar fitur membuat rilis tenang. Harganya dua fitur tertunda.' },
      ],
    },
    {
      id: 'add_contractors',
      kicker: 'Orang',
      label: 'Sewa dua kontraktor',
      summary: 'Tambah dua developer kontrak untuk mengejar semua tiket.',
      certainty_level: 'speculative',
      segments: [
        { title: 'Mengenalkan proyek', text: 'Dua senior menghabiskan dua hari menjelaskan basis kode.', metrics: { speed: 46, stability: 78, scope: 60, morale: 60 }, divergence: 'Orang baru memperlambat dulu: waktu senior habis untuk menjelaskan.' },
        { title: 'Akses dan pemeriksaan', text: 'Kontraktor mulai mengirim pekerjaan; antrean pemeriksaan memanjang.', metrics: { speed: 52, stability: 76, scope: 62, morale: 60 } },
        { title: 'Kecepatan pulih', text: 'Kontraktor mulai menutup tiket kecil sendiri.', metrics: { speed: 60, stability: 76, scope: 64, morale: 62 } },
        { title: 'Pengetahuan bocor', text: 'Satu modul pembayaran ditulis ulang tanpa konteks lama.', metrics: { speed: 63, stability: 72, scope: 66, morale: 61 }, divergence: 'Kode ditulis tanpa catatan lama, jadi bug yang pernah diperbaiki muncul lagi.' },
        { title: 'Rilis mundur sehari', text: 'Rilis mundur satu hari untuk menambal modul pembayaran.', metrics: { speed: 64, stability: 80, scope: 68, morale: 62 } },
      ],
      lesson_markers: [
        { id: 'brooks', at: 'd2', text: 'Menambah orang di akhir proyek memperlambat sebelum mempercepat.' },
        { id: 'context_debt', at: 'd10', text: 'Orang baru secepat penjelasan yang sempat mereka terima.' },
      ],
    },
  ],
  after: [
    { id: 'pecah', if: { next_choice_id: 'split_team' }, tone: 'mixed', say: 'Rilis berikutnya membawa lebih banyak fitur, dan dua malam lembur.', why: 'Dua tim bekerja cepat, lalu menghabiskan waktunya untuk menggabungkan hasil.' },
    { id: 'kontraktor', if: { next_choice_id: 'add_contractors' }, tone: 'bad', say: 'Rilis berikutnya mundur sehari.', why: 'Dua senior habis waktunya untuk mengenalkan proyek ke orang baru.' },
    { id: 'beku', tone: 'good', say: 'Rilis berikutnya tenang lagi. Tim sales menunggu dua fitur.', why: 'Daftar yang dikunci membuat ujinya pendek, dan fitur yang tertunda tetap harus dijelaskan ke klien.' },
  ],
};
