// CONTENT · Swipe in a security operations domain (SOC night shift).
// Irreversible: a block or an allow takes effect the moment the card lands.
// Pure data: the platform owns every visual.

export default {
  id: 'swipe-keamanan',
  module: 'swipe',
  label: 'Contoh · Triase keamanan',
  kicker: 'Pusat Operasi Keamanan · 03.12',
  title: 'Tujuh permintaan menunggu di gerbang.',
  prompt: 'Firewall menahan mereka. Kamu yang memutuskan — dan di gerbang ini, keputusan langsung berlaku.',

  direction_map: { right: 'izinkan', left: 'blokir', down: 'karantina' },
  reversibility: false,
  queue_state: { visible: 3, processed: [] },
  rules: { require_all: true },
  meters: [
    { id: 'risk', label: 'Risiko terbuka', start: 38, min: 0, max: 100, unit: '%', better: 'down' },
    { id: 'service', label: 'Layanan sah', start: 92, min: 0, max: 100, unit: '%', better: 'up' },
    { id: 'load', label: 'Beban analis', start: 2, min: 0, max: 8, unit: 'jam', better: 'down' },
  ],

  actions: [
    { id: 'izinkan', label: 'Izinkan', verb: 'keep', hint: 'Diteruskan ke sistem' },
    { id: 'blokir', label: 'Blokir', verb: 'discard', hint: 'Ditolak di gerbang' },
    { id: 'karantina', label: 'Karantina', verb: 'defer', hint: 'Sandbox · diperiksa analis', capacity: 2 },
  ],
  items: [
    {
      id: 'stuffing',
      label: 'POST /login ×340/menit',
      meta: 'Lalu lintas masuk · ASN hosting',
      description: 'Satu IP mencoba ratusan pasangan email–sandi. Polanya mirip daftar bocoran bulan lalu.',
      facts: [
        { label: 'Laju', value: '340/mnt' },
        { label: 'Asal', value: 'Pusat data, luar negeri' },
        { label: 'Berhasil', value: '3 akun' },
      ],
    },
    {
      id: 'webhook',
      label: 'Webhook mitra pembayaran',
      meta: 'API · tanda tangan valid',
      description: 'Notifikasi settlement dari mitra resmi — tapi datang jam tiga pagi, di luar jadwal biasanya.',
      facts: [
        { label: 'Tanda tangan', value: 'HMAC cocok' },
        { label: 'Nilai', value: 'Rp 1,2 M' },
        { label: 'Jadwal biasa', value: '22.00' },
      ],
    },
    {
      id: 'pdf',
      label: 'Unggahan PDF 14 MB',
      meta: 'Email masuk · tim HR',
      description: 'Lamaran kerja berisi makro tertanam. HR menunggu dokumen ini untuk wawancara pagi.',
      facts: [
        { label: 'Makro', value: 'Ada, tersamar' },
        { label: 'Pengirim', value: 'Domain baru, 2 hari' },
      ],
    },
    {
      id: 'export',
      label: 'Ekspor data pelanggan',
      meta: 'Akun layanan internal',
      description: 'Akun integrasi menarik 80 ribu baris data pelanggan. Tidak ada tiket perubahan yang terbuka.',
      facts: [
        { label: 'Volume', value: '80.112 baris' },
        { label: 'Tujuan', value: 'Bucket eksternal' },
        { label: 'Tiket', value: 'Tidak ada' },
      ],
    },
    {
      id: 'bot',
      label: '“Googlebot” dari IP rumahan',
      meta: 'Crawler · identitas diklaim',
      description: 'Mengaku mesin pencari, tetapi alamatnya tidak cocok dengan jaringan mesin pencari mana pun.',
      facts: [
        { label: 'DNS balik', value: 'Gagal' },
        { label: 'Halaman', value: 'Harga & stok' },
      ],
    },
    {
      id: 'ceo',
      label: 'Login direktur dari Changi',
      meta: 'SSO · perangkat baru',
      description: 'MFA lolos, perangkat belum pernah terlihat. Kalender menunjukkan ia memang sedang transit.',
      facts: [
        { label: 'MFA', value: 'Lolos' },
        { label: 'Perangkat', value: 'Baru' },
        { label: 'Kalender', value: 'Transit SIN' },
      ],
    },
    {
      id: 'reset',
      label: 'Reset sandi massal · 1.200 akun',
      meta: 'Alat support · operator malam',
      description: 'Operator support meminta reset massal setelah laporan phishing. Belum ada persetujuan atasan.',
      facts: [
        { label: 'Akun', value: '1.200' },
        { label: 'Persetujuan', value: 'Belum' },
      ],
    },
  ],

  consequence_map: {
    stuffing: {
      izinkan: { effects: { risk: 22, service: 1 }, note: 'Tiga akun yang bobol makin banyak.' },
      blokir: { effects: { risk: -12 }, note: 'Serangan berhenti di gerbang.' },
      karantina: { effects: { risk: -6, load: 1 }, note: 'Diperlambat, analis mengamati.' },
    },
    webhook: {
      izinkan: { effects: { service: 3, risk: 2 }, note: 'Settlement mitra diproses.' },
      blokir: { effects: { service: -9 }, note: 'Pembayaran mitra macet sampai pagi.' },
      karantina: { effects: { service: -3, load: 1 }, note: 'Ditahan untuk diverifikasi.' },
    },
    pdf: {
      izinkan: { effects: { risk: 14, service: 2 }, note: 'HR senang — makro ikut masuk.' },
      blokir: { effects: { service: -3, risk: -4 }, note: 'Kandidat harus kirim ulang.' },
      karantina: { effects: { risk: -5, load: 2 }, note: 'Dibuka di sandbox dulu.' },
    },
    export: {
      izinkan: { effects: { risk: 26 }, note: 'Data pelanggan keluar tanpa tiket.' },
      blokir: { effects: { risk: -10, service: -4 }, note: 'Integrasi mitra berhenti sementara.' },
      karantina: { effects: { risk: -8, load: 2, service: -1 }, note: 'Ditahan, pemilik akun dihubungi.' },
    },
    bot: {
      izinkan: { effects: { risk: 6 }, note: 'Pesaing mengambil data harga.' },
      blokir: { effects: { risk: -3 }, note: 'Scraper berhenti.' },
      karantina: { effects: { load: 1 }, note: 'Pemborosan sandbox.' },
    },
    ceo: {
      izinkan: { effects: { service: 2, risk: 3 }, note: 'Direktur bisa bekerja dari bandara.' },
      blokir: { effects: { service: -6 }, note: 'Telepon marah pukul 03.20.' },
      karantina: { effects: { service: -2, load: 1 }, note: 'Akses terbatas sampai diverifikasi.' },
    },
    reset: {
      izinkan: { effects: { risk: -4, service: -7, load: 1 }, note: '1.200 orang terkunci sebelum kerja.' },
      blokir: { effects: { risk: 8 }, note: 'Akun yang terkena phishing tetap terbuka.' },
      karantina: { effects: { risk: -2, load: 2 }, note: 'Menunggu persetujuan atasan.' },
    },
  },
};
