// CONTENT · Swipe in a product domain: cutting a release down to what fits.
// Four actions, a hard capacity on "keep", undo allowed until commit.
// Pure data: the platform owns every visual.

export default {
  id: 'swipe-produk',
  module: 'swipe',
  label: 'Potong rilis produk',
  kicker: 'Perencanaan rilis · 6 minggu',
  title: 'Fitur mana yang ikut rilis ini?',
  prompt: 'Enam fitur, dan timnya hanya sanggup tiga dalam enam pekan.',

  direction_map: { right: 'tahan', left: 'buang', up: 'ringan', down: 'nanti' },
  reversibility: true,
  queue_state: { visible: 3, processed: [] },
  rules: { require_all: true },
  meters: [
    { id: 'value', label: 'Nilai', start: 40, min: 0, max: 100, better: 'up' },
    { id: 'effort', label: 'Beban tim', start: 0, min: 0, max: 30, unit: 'pekan', better: 'down' },
    { id: 'risk', label: 'Risiko', start: 20, min: 0, max: 100, unit: '%', better: 'down' },
  ],

  actions: [
    { id: 'tahan', label: 'Ikutkan', verb: 'keep', hint: 'Masuk rilis ini', capacity: 3 },
    { id: 'buang', label: 'Buang', verb: 'discard', hint: 'Keluar dari peta jalan' },
    { id: 'ringan', label: 'Versi ringan', verb: 'replace', hint: 'Tukar dengan lingkup kecil', capacity: 2 },
    { id: 'nanti', label: 'Rilis berikutnya', verb: 'defer', hint: 'Ditunda 6 minggu' },
  ],
  items: [
    {
      id: 'onboarding',
      label: 'Panduan pengguna baru',
      meta: 'Diminta 41 pelanggan',
      description: '38% pengguna baru berhenti sebelum membuat proyek pertama.',
      facts: [
        { label: 'Usaha', value: '6 pekan' },
        { label: 'Dampak', value: '9% lebih betah' },
      ],
      replacement: { label: 'daftar tiga langkah' },
    },
    {
      id: 'darkmode',
      label: 'Mode gelap',
      meta: 'Paling banyak dipilih di forum',
      description: 'Ramai di forum, tapi pelanggan yang membayar tidak pernah menyebutnya.',
      facts: [
        { label: 'Usaha', value: '4 pekan' },
        { label: 'Suara', value: '1.240' },
      ],
    },
    {
      id: 'sso',
      label: 'Login perusahaan',
      meta: 'Syarat dua kontrak besar',
      description: 'Dua calon klien besar tidak akan tanda tangan tanpa ini.',
      facts: [
        { label: 'Usaha', value: '8 pekan' },
        { label: 'Nilai kontrak', value: 'Rp 2,4 M/thn' },
      ],
      replacement: { label: 'khusus akun Google' },
    },
    {
      id: 'ai',
      label: 'Ringkasan AI',
      meta: 'Ide CEO',
      description: 'Memukau di rapat dewan. Belum ada pengguna yang memintanya.',
      facts: [
        { label: 'Usaha', value: '7 pekan' },
        { label: 'Biaya API', value: 'Belum diketahui' },
      ],
      replacement: { label: 'uji coba sepuluh akun' },
    },
    {
      id: 'export',
      label: 'Unduh tabel ke Excel',
      meta: 'Keluhan nomor dua',
      description: 'Pelanggan menyalin tabel secara manual setiap akhir bulan.',
      facts: [
        { label: 'Usaha', value: '1 pekan' },
        { label: 'Keluhan', value: '63 per bulan' },
      ],
    },
    {
      id: 'perf',
      label: 'Percepat dasbor',
      meta: 'Terbuka dalam 6,2 detik',
      description: 'Dasbornya lambat untuk akun besar, dan semua orang merasakannya.',
      facts: [
        { label: 'Usaha', value: '5 pekan' },
      ],
      replacement: { label: 'halaman utama saja' },
    },
  ],

  consequence_map: {
    onboarding: {
      tahan: { effects: { value: 14, effort: 6, risk: 3 }, note: 'Pengguna baru bertahan. Tim langsung sibuk.' },
      buang: { effects: { value: -6 }, note: 'Pengguna baru tetap tersesat.' },
      ringan: { effects: { value: 7, effort: 2 }, note: 'Tiga langkah, separuh dampaknya.' },
      nanti: { effects: { value: -2 }, note: 'Enam pekan lagi pengguna baru tersesat.' },
    },
    darkmode: {
      tahan: { effects: { value: 4, effort: 4, risk: 2 }, note: 'Forum senang, angka langganan tidak bergerak.' },
      buang: { effects: { value: -1 }, note: 'Beberapa komentar kecewa.' },
      ringan: { effects: { value: 2, effort: 2, risk: 4 }, note: 'Setengah layar gelap, setengah tidak.' },
      nanti: { effects: {}, note: 'Forum menunggu.' },
    },
    sso: {
      tahan: { effects: { value: 16, effort: 8, risk: 6 }, note: 'Dua kontrak bisa ditandatangani.' },
      buang: { effects: { value: -12 }, note: 'Dua kontrak besar lepas.' },
      ringan: { effects: { value: 9, effort: 3, risk: 2 }, note: 'Satu klien puas, satu menunggu.' },
      nanti: { effects: { value: -6, risk: 2 }, note: 'Dua klien diminta menunggu enam pekan.' },
    },
    ai: {
      tahan: { effects: { value: 5, effort: 7, risk: 14 }, note: 'Tim membangun sesuatu yang belum diminta siapa pun.' },
      buang: { effects: { value: -1 }, note: 'CEO perlu diyakinkan.' },
      ringan: { effects: { value: 3, effort: 2, risk: 2 }, note: 'Sepuluh akun mulai mencobanya.' },
      nanti: { effects: {}, note: 'CEO akan menanyakannya lagi.' },
    },
    export: {
      tahan: { effects: { value: 8, effort: 1 }, note: 'Murah, langsung terasa.' },
      buang: { effects: { value: -4 }, note: '63 keluhan per bulan tetap datang.' },
      ringan: { effects: { value: 4, effort: 1 }, note: 'Sudah sekecil itu.' },
      nanti: { effects: { value: -2 }, note: 'Pelanggan menyalin tabel dengan tangan lagi.' },
    },
    perf: {
      tahan: { effects: { value: 10, effort: 5, risk: -4 }, note: 'Semua pengguna merasakannya.' },
      buang: { effects: { value: -5, risk: 4 }, note: 'Akun besar mulai mengeluh.' },
      ringan: { effects: { value: 5, effort: 2, risk: -2 }, note: 'Halaman utama cepat, sisanya tidak.' },
      nanti: { effects: { value: -3, risk: 3 }, note: 'Akun terbesar tetap lambat.' },
    },
  },
  after: [
    { id: 'lepas', if: { 'summary.at': { has: 'sso>buang' } }, tone: 'bad', say: 'Dua klien terbesar menandatangani kontrak dengan pesaing.', why: 'Satu syarat mereka kamu buang.' },
    { id: 'telat', if: { 'summary.effort': { min: 21 } }, tone: 'mixed', say: 'Semua fiturnya jadi, tiga pekan terlambat.', why: 'Pekerjaannya lebih banyak dari enam pekan yang ada.' },
    { id: 'ai', if: { 'summary.at': { has: 'ai>tahan' } }, tone: 'mixed', say: 'Ringkasan AI dapat tepuk tangan di rapat dewan. Sebulan kemudian hampir tidak ada yang memakainya.', why: 'Tempat untuk fitur yang diminta pelanggan sudah terpakai.' },
    { id: 'tepat', if: { 'summary.value': { min: 74 }, 'summary.at': { any: ['sso>tahan', 'sso>ringan'] } }, tone: 'good', say: 'Rilis tepat waktu, dan dua klien besar tanda tangan pekan itu juga.', why: 'Kamu memilih yang diminta orang yang membayar.' },
    { id: 'sepi', tone: 'mixed', say: 'Rilisnya tepat waktu. Hampir tidak ada yang menyadarinya.', why: 'Yang paling dibutuhkan pelanggan masih di daftar tunggu.' },
  ],
};
