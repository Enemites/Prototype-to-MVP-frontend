// CONTENT (example) · Humanitarian logistics — a medicine convoy took the long coastal road.
// What if it had taken the mountain pass, or waited for the weather? Pure data only.

export default {
  id: 'alternate-timeline-konvoi',
  module: 'alternate-timeline',
  label: 'Konvoi logistik',
  kicker: 'Logistik · konvoi obat pascabanjir',
  title: 'Konvoi memutar lewat pesisir. Bagaimana kalau lewat gunung?',
  prompt: 'Enam desa menunggu obat dan vaksin. Kamu memilih pesisir, 140 km lebih jauh. Pilih satu jalan lain dan lihat perjalanan yang sama terjadi lagi.',

  reveal_mode: 'replay',
  require_full_replay: false,

  delta_metrics: [
    { id: 'fuel', label: 'Sisa BBM', unit: '%', min: 0, max: 100 },
    { id: 'hazard', label: 'Paparan bahaya', unit: 'idx', min: 0, max: 100, invert: true },
    { id: 'cargo', label: 'Muatan utuh', unit: '%', min: 60, max: 100 },
    { id: 'villages', label: 'Desa terlayani', unit: 'desa', min: 0, max: 6 },
  ],
  fork_label: 'Jam 0',
  timeline: [
    { id: 'h6', label: 'Jam 6' },
    { id: 'h12', label: 'Jam 12' },
    { id: 'h18', label: 'Jam 18' },
    { id: 'h24', label: 'Jam 24' },
    { id: 'h30', label: 'Jam 30' },
  ],
  baseline: { fuel: 100, hazard: 10, cargo: 100, villages: 0 },

  committed_choice: {
    id: 'coastal_route',
    kicker: 'Rute',
    label: 'Jalur pesisir',
    summary: 'Memutar 140 km lewat jalan nasional dan satu penyeberangan feri.',
    segments: [
      { title: 'Jalan pesisir mulus', text: 'Empat truk melaju di jalan nasional. Tidak ada kejadian.', metrics: { fuel: 86, hazard: 12, cargo: 100, villages: 0 } },
      { title: 'Antre di pelabuhan', text: 'Feri penuh; konvoi menunggu tiga jam di dermaga.', metrics: { fuel: 78, hazard: 14, cargo: 100, villages: 0 } },
      { title: 'Dua desa pertama', text: 'Obat diturunkan di Karangsari dan Lemahabang.', metrics: { fuel: 66, hazard: 14, cargo: 99, villages: 2 } },
      { title: 'Hujan di pesisir', text: 'Hujan deras memperlambat konvoi, tapi jalan tetap terbuka.', metrics: { fuel: 55, hazard: 18, cargo: 98, villages: 4 } },
      { title: 'Enam desa tercapai', text: 'Semua titik menerima obat, terlambat sembilan jam dari rencana awal.', metrics: { fuel: 44, hazard: 18, cargo: 97, villages: 6 } },
    ],
  },

  alternate_choices: [
    {
      id: 'mountain_pass',
      kicker: 'Rute',
      label: 'Celah gunung',
      summary: '140 km lebih pendek, tanjakan curam, tanah masih basah.',
      certainty_level: 'likely',
      segments: [
        { title: 'Tanjakan pertama', text: 'Konvoi memotong jarak dan menghemat BBM sejak awal.', metrics: { fuel: 90, hazard: 22, cargo: 100, villages: 0 }, divergence: 'Rute pendek memindahkan risiko dari waktu ke medan.' },
        { title: 'Desa pertama lebih cepat', text: 'Karangsari menerima obat enam jam lebih awal.', metrics: { fuel: 84, hazard: 30, cargo: 99, villages: 2 } },
        { title: 'Longsor kecil', text: 'Satu truk tergelincir di tikungan; dua peti vaksin pecah.', metrics: { fuel: 78, hazard: 52, cargo: 88, villages: 3 }, divergence: 'Hujan yang di pesisir hanya memperlambat, di gunung menjadi longsor.' },
        { title: 'Jalan ditutup', text: 'Truk terakhir menunggu alat berat membuka jalur.', metrics: { fuel: 72, hazard: 48, cargo: 88, villages: 4 } },
        { title: 'Lima dari enam desa', text: 'Satu desa harus dilayani ulang dari gudang kota.', metrics: { fuel: 66, hazard: 40, cargo: 87, villages: 5 } },
      ],
      lesson_markers: [
        { id: 'risk_moves', at: 'h6', text: 'Rute pendek menghemat BBM, tapi memindahkan risiko ke medan.' },
        { id: 'fragile_cargo', at: 'h18', text: 'Untuk muatan rapuh, terlambat lebih murah daripada rusak.' },
        { id: 'last_mile', at: 'h30', text: 'Satu desa yang gagal dilayani menghapus keuntungan waktu.' },
      ],
    },
    {
      id: 'wait_weather',
      kicker: 'Waktu',
      label: 'Tunda 12 jam',
      summary: 'Parkir di gudang sampai prakiraan cuaca jelas, lalu pilih rute.',
      certainty_level: 'speculative',
      segments: [
        { title: 'Konvoi parkir', text: 'Truk menunggu di gudang; desa-desa menunggu lebih lama.', metrics: { fuel: 98, hazard: 8, cargo: 100, villages: 0 }, divergence: 'Menunggu memberi kepastian cuaca, dan desa menunggu lebih lama.' },
        { title: 'Cuaca terbaca', text: 'Prakiraan: celah gunung kering mulai sore.', metrics: { fuel: 96, hazard: 8, cargo: 100, villages: 0 } },
        { title: 'Berangkat lewat gunung', text: 'Konvoi naik saat tanah sudah mengering.', metrics: { fuel: 88, hazard: 16, cargo: 100, villages: 1 } },
        { title: 'Celah kering', text: 'Tidak ada longsor. Tiga desa terlayani berturut-turut.', metrics: { fuel: 80, hazard: 18, cargo: 100, villages: 3 } },
        { title: 'Dua desa masih menunggu', text: 'Muatan utuh, tapi dua desa baru menerima obat besok pagi.', metrics: { fuel: 72, hazard: 16, cargo: 100, villages: 4 }, divergence: 'Muatan selamat, tapi dua desa menerima obat 12 jam lebih lambat.' },
      ],
      lesson_markers: [
        { id: 'info_value', at: 'h12', text: 'Menunggu informasi bisa lebih aman dari kedua rute.' },
        { id: 'invisible_time', at: 'h30', text: 'Waktu tidak terlihat di truk, tapi terasa di desa yang menunggu.' },
      ],
    },
  ],
  after: [
    { id: 'gunung', if: { next_choice_id: 'mountain_pass' }, tone: 'bad', say: 'Konvoi berikutnya lebih cepat enam jam, dengan dua peti vaksin pecah.', why: 'Rute pendek menukar waktu dengan risiko longsor.' },
    { id: 'tunda', if: { next_choice_id: 'wait_weather' }, tone: 'mixed', say: 'Muatan berikutnya utuh semua. Dua desa menunggu semalam lagi.', why: 'Menunggu memberi jalan yang kering, dan desalah yang menanggung waktunya.' },
    { id: 'pesisir', tone: 'good', say: 'Konvoi berikutnya memutar lagi, dan enam desa terlayani.', why: 'Sembilan jam lebih lama, tanpa satu truk pun tergelincir.' },
  ],
};
