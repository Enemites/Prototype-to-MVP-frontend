// CONTENT · Swipe in a security operations domain (SOC night shift).
// Irreversible: a block or an allow takes effect the moment the card lands.
// Pure data: the platform owns every visual.

export default {
  id: 'swipe-keamanan',
  module: 'swipe',
  label: 'Triase keamanan',
  kicker: 'Pusat Operasi Keamanan · 03.12',
  title: 'Mana yang kamu izinkan masuk?',
  prompt: 'Enam permintaan tertahan di gerbang, dan jam kerja mulai tiga jam lagi.',

  direction_map: { right: 'izinkan', left: 'blokir', down: 'karantina' },
  reversibility: true,
  queue_state: { visible: 3, processed: [] },
  rules: { require_all: true },
  meters: [
    { id: 'risk', label: 'Risiko', start: 38, min: 0, max: 100, unit: '%', better: 'down' },
    { id: 'service', label: 'Layanan', start: 92, min: 0, max: 100, unit: '%', better: 'up' },
    { id: 'load', label: 'Kerja analis', start: 2, min: 0, max: 8, unit: 'jam', better: 'down' },
  ],

  actions: [
    { id: 'izinkan', label: 'Izinkan', verb: 'keep', hint: 'Diteruskan ke sistem' },
    { id: 'blokir', label: 'Blokir', verb: 'discard', hint: 'Ditolak di gerbang' },
    { id: 'karantina', label: 'Karantina', verb: 'defer', hint: 'Ditahan, diperiksa analis', capacity: 2 },
  ],
  items: [
    {
      id: 'stuffing',
      label: '340 percobaan masuk per menit',
      meta: 'Dari server sewaan',
      description: 'Satu alamat mencoba ratusan pasangan email dan sandi. Polanya mirip daftar bocoran bulan lalu.',
      facts: [
        { label: 'Laju', value: '340/mnt' },
        { label: 'Asal', value: 'Pusat data, luar negeri' },
        { label: 'Berhasil', value: '3 akun' },
      ],
    },
    {
      id: 'webhook',
      label: 'Notifikasi dari mitra pembayaran',
      meta: 'Tanda tangan digital sah',
      description: 'Pemberitahuan dana masuk dari mitra resmi, tapi datang jam tiga pagi, di luar jadwal biasanya.',
      facts: [
        { label: 'Tanda tangan', value: 'Cocok' },
        { label: 'Nilai', value: 'Rp 1,2 M' },
        { label: 'Jadwal biasa', value: '22.00' },
      ],
    },
    {
      id: 'pdf',
      label: 'Unggahan PDF 14 MB',
      meta: 'Email masuk · tim HR',
      description: 'Lamaran kerja berisi program tersembunyi. HR menunggu dokumen ini untuk wawancara pagi.',
      facts: [
        { label: 'Program', value: 'Ada, tersamar' },
        { label: 'Pengirim', value: 'Domain baru, 2 hari' },
      ],
    },
    {
      id: 'export',
      label: 'Ekspor data pelanggan',
      meta: 'Akun layanan internal',
      description: 'Akun integrasi menarik 80 ribu baris data pelanggan. Tidak ada izin tertulis.',
      facts: [
        { label: 'Volume', value: '80.112 baris' },
        { label: 'Tujuan', value: 'Penyimpanan luar' },
        { label: 'Izin tertulis', value: 'Tidak ada' },
      ],
    },
    {
      id: 'ceo',
      label: 'Login direktur dari Changi',
      meta: 'Perangkat baru',
      description: 'Kode verifikasi benar, perangkatnya belum pernah terlihat. Kalender menunjukkan ia memang sedang transit.',
      facts: [
        { label: 'Kode verifikasi', value: 'Benar' },
        { label: 'Perangkat', value: 'Baru' },
        { label: 'Kalender', value: 'Transit Singapura' },
      ],
    },
    {
      id: 'reset',
      label: 'Reset sandi massal · 1.200 akun',
      meta: 'Petugas bantuan, giliran malam',
      description: 'Petugas meminta reset massal setelah laporan phishing. Belum ada persetujuan atasan.',
      facts: [
        { label: 'Akun', value: '1.200' },
        { label: 'Persetujuan', value: 'Belum' },
      ],
    },
  ],

  consequence_map: {
    stuffing: {
      izinkan: { effects: { risk: 22, service: 1 }, note: 'Akun yang bobol bertambah tiap menit.' },
      blokir: { effects: { risk: -12 }, note: 'Serangan berhenti di gerbang.' },
      karantina: { effects: { risk: -6, load: 1 }, note: 'Melambat, dan analis mengamatinya.' },
    },
    webhook: {
      izinkan: { effects: { service: 3, risk: 2 }, note: 'Uang mitra masuk malam ini juga.' },
      blokir: { effects: { service: -9 }, note: 'Pembayaran mitra macet sampai pagi.' },
      karantina: { effects: { service: -3, load: 1 }, note: 'Uangnya menunggu dicek pagi nanti.' },
    },
    pdf: {
      izinkan: { effects: { risk: 14, service: 2 }, note: 'HR senang, dan program tersembunyinya ikut masuk.' },
      blokir: { effects: { service: -3, risk: -4 }, note: 'Pelamar harus kirim ulang.' },
      karantina: { effects: { risk: -5, load: 2 }, note: 'Dibuka di komputer terpisah dulu.' },
    },
    export: {
      izinkan: { effects: { risk: 26 }, note: '80 ribu data pelanggan keluar.' },
      blokir: { effects: { risk: -10, service: -4 }, note: 'Penarikannya berhenti. Satu mitra menunggu.' },
      karantina: { effects: { risk: -8, load: 2, service: -1 }, note: 'Ditahan, dan pemilik akunnya ditelepon.' },
    },
    ceo: {
      izinkan: { effects: { service: 2, risk: 3 }, note: 'Direktur bisa bekerja dari bandara.' },
      blokir: { effects: { service: -6 }, note: 'Telepon marah pukul 03.20.' },
      karantina: { effects: { service: -2, load: 1 }, note: 'Direktur menunggu telepon dari analis.' },
    },
    reset: {
      izinkan: { effects: { risk: -4, service: -7, load: 1 }, note: '1.200 orang tidak bisa masuk kerja.' },
      blokir: { effects: { risk: 8 }, note: 'Akun yang tertipu tetap terbuka.' },
      karantina: { effects: { risk: -2, load: 2 }, note: 'Menunggu atasannya bangun.' },
    },
  },
  after: [
    { id: 'bocor', if: { 'summary.at': { has: 'export>izinkan' } }, tone: 'bad', say: 'Pukul enam pagi, data 80 ribu pelanggan dijual di forum.', why: 'Penarikan data tanpa izin tertulis kamu loloskan.' },
    { id: 'masuk', if: { 'summary.at': { any: ['stuffing>izinkan', 'pdf>izinkan'] } }, tone: 'bad', say: 'Pagi ini semua komputer di kantor terkunci dan minta tebusan.', why: 'Salah satu yang kamu izinkan membawa penyusup.' },
    { id: 'aman', if: { 'summary.risk': { max: 32 }, 'summary.service': { min: 85 } }, tone: 'good', say: 'Jam kerja mulai seperti biasa. Tidak ada yang tahu semalam ada serangan.', why: 'Yang berbahaya tertahan, yang sah tetap lewat.' },
    { id: 'macet', if: { 'summary.service': { max: 80 } }, tone: 'mixed', say: 'Tidak ada yang bobol. Tapi pagi ini tidak ada yang bisa bekerja.', why: 'Terlalu banyak permintaan sah yang ikut diblokir.' },
    { id: 'sisa', tone: 'mixed', say: 'Malam lewat tanpa kebobolan. Besok masih ada akun yang harus diperiksa.', why: 'Satu pintu masih setengah terbuka.' },
  ],
};
