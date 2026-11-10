// CONTENT · Swipe in a product domain: cutting a release down to what fits.
// Four actions, a hard capacity on "keep", undo allowed until commit.
// Pure data: the platform owns every visual.

export default {
  id: 'swipe-produk',
  module: 'swipe',
  label: 'Contoh · Potong rilis produk',
  kicker: 'Perencanaan rilis · 6 minggu',
  title: 'Rilis ini hanya muat tiga fitur.',
  prompt: 'Delapan fitur, satu tim. Pertahankan yang menggerakkan pengguna, buang yang tidak, tukar yang terlalu mahal dengan versi ringan.',

  direction_map: { right: 'tahan', left: 'buang', up: 'ringan', down: 'nanti' },
  reversibility: true,
  queue_state: { visible: 3, processed: [] },
  rules: { require_all: true },
  meters: [
    { id: 'value', label: 'Nilai pengguna', start: 40, min: 0, max: 100, better: 'up' },
    { id: 'effort', label: 'Beban tim', start: 0, min: 0, max: 30, unit: 'mg-org', better: 'down' },
    { id: 'risk', label: 'Risiko rilis', start: 20, min: 0, max: 100, unit: '%', better: 'down' },
  ],

  actions: [
    { id: 'tahan', label: 'Pertahankan', verb: 'keep', hint: 'Masuk rilis ini', capacity: 3 },
    { id: 'buang', label: 'Buang', verb: 'discard', hint: 'Keluar dari peta jalan' },
    { id: 'ringan', label: 'Versi ringan', verb: 'replace', hint: 'Tukar dengan lingkup kecil', capacity: 2 },
    { id: 'nanti', label: 'Rilis berikutnya', verb: 'defer', hint: 'Ditunda 6 minggu' },
  ],
  items: [
    {
      id: 'onboarding',
      label: 'Onboarding terpandu',
      meta: 'Aktivasi · diminta 41 pelanggan',
      description: '38% pengguna baru berhenti sebelum membuat proyek pertama.',
      facts: [
        { label: 'Usaha', value: '6 mg-org' },
        { label: 'Dampak', value: 'Aktivasi +9 poin' },
      ],
      replacement: { label: 'Checklist sederhana', description: '3 langkah statis, 2 mg-org.' },
    },
    {
      id: 'darkmode',
      label: 'Mode gelap',
      meta: 'Kenyamanan · paling banyak di-vote',
      description: 'Ramai di forum, jarang muncul di wawancara pengguna berbayar.',
      facts: [
        { label: 'Usaha', value: '4 mg-org' },
        { label: 'Vote', value: '1.240' },
      ],
    },
    {
      id: 'sso',
      label: 'SSO perusahaan',
      meta: 'Enterprise · syarat 2 kontrak',
      description: 'Dua calon klien besar tidak akan tanda tangan tanpa ini.',
      facts: [
        { label: 'Usaha', value: '8 mg-org' },
        { label: 'Nilai kontrak', value: 'Rp 2,4 M/thn' },
      ],
      replacement: { label: 'SSO satu penyedia', description: 'Hanya Google Workspace, 3 mg-org.' },
    },
    {
      id: 'ai',
      label: 'Ringkasan AI',
      meta: 'Eksperimen · ide CEO',
      description: 'Demo memukau di rapat dewan. Belum ada data bahwa pengguna membutuhkannya.',
      facts: [
        { label: 'Usaha', value: '7 mg-org' },
        { label: 'Biaya API', value: 'Belum diketahui' },
      ],
      replacement: { label: 'Uji coba tertutup', description: '10 akun, 2 mg-org.' },
    },
    {
      id: 'export',
      label: 'Ekspor CSV',
      meta: 'Retensi · keluhan support #2',
      description: 'Pelanggan menyalin tabel secara manual setiap akhir bulan.',
      facts: [
        { label: 'Usaha', value: '1 mg-org' },
        { label: 'Tiket/bln', value: '63' },
      ],
    },
    {
      id: 'perf',
      label: 'Percepat dasbor',
      meta: 'Kualitas · p95 6,2 detik',
      description: 'Dasbor lambat untuk akun besar. Bukan fitur baru, tapi semua merasakannya.',
      facts: [
        { label: 'Usaha', value: '5 mg-org' },
        { label: 'p95', value: '6,2 dtk' },
      ],
      replacement: { label: 'Cache halaman utama', description: '2 mg-org, akun besar saja.' },
    },
    {
      id: 'mobile',
      label: 'Aplikasi ponsel',
      meta: 'Jangkauan · janji tahun lalu',
      description: 'Dijanjikan di peta jalan publik. Butuh tim yang belum ada.',
      facts: [
        { label: 'Usaha', value: '20 mg-org' },
        { label: 'Janji publik', value: 'Ya' },
      ],
      replacement: { label: 'PWA dasar', description: 'Situs ramah ponsel, 4 mg-org.' },
    },
    {
      id: 'badge',
      label: 'Lencana gamifikasi',
      meta: 'Keterlibatan · usulan tim marketing',
      description: 'Lencana untuk pengguna aktif. Tidak ada pelanggan yang memintanya.',
      facts: [{ label: 'Usaha', value: '3 mg-org' }],
    },
  ],

  consequence_map: {
    onboarding: {
      tahan: { effects: { value: 14, effort: 6, risk: 3 }, note: 'Aktivasi naik — tim penuh.' },
      buang: { effects: { value: -6 }, note: 'Pengguna baru tetap tersesat.' },
      ringan: { effects: { value: 7, effort: 2 }, note: 'Checklist 3 langkah, separuh dampak.' },
      nanti: { effects: { value: -2 }, note: 'Kebocoran aktivasi berlanjut 6 minggu.' },
    },
    darkmode: {
      tahan: { effects: { value: 4, effort: 4, risk: 2 }, note: 'Forum senang, metrik nyaris diam.' },
      buang: { effects: { value: -1 }, note: 'Beberapa komentar kecewa.' },
      ringan: { effects: { value: 2, effort: 2, risk: 4 }, note: 'Setengah layar gelap, setengah tidak.' },
      nanti: { effects: {}, note: 'Tetap di daftar vote.' },
    },
    sso: {
      tahan: { effects: { value: 16, effort: 8, risk: 6 }, note: 'Dua kontrak bisa ditandatangani.' },
      buang: { effects: { value: -12 }, note: 'Dua kontrak besar lepas.' },
      ringan: { effects: { value: 9, effort: 3, risk: 2 }, note: 'Satu klien puas, satu menunggu.' },
      nanti: { effects: { value: -6, risk: 2 }, note: 'Klien diminta menunggu satu siklus.' },
    },
    ai: {
      tahan: { effects: { value: 5, effort: 7, risk: 14 }, note: 'Demo jadi produk tanpa bukti.' },
      buang: { effects: { value: -1 }, note: 'CEO perlu diyakinkan.' },
      ringan: { effects: { value: 3, effort: 2, risk: 2 }, note: 'Data nyata dari 10 akun.' },
      nanti: { effects: {}, note: 'Ide tetap hidup.' },
    },
    export: {
      tahan: { effects: { value: 8, effort: 1 }, note: 'Murah, langsung terasa.' },
      buang: { effects: { value: -4 }, note: '63 tiket per bulan tetap datang.' },
      ringan: { effects: { value: 4, effort: 1 }, note: 'Sudah sekecil itu.' },
      nanti: { effects: { value: -2 }, note: 'Satu bulan penyalinan manual lagi.' },
    },
    perf: {
      tahan: { effects: { value: 10, effort: 5, risk: -4 }, note: 'Semua pengguna merasakannya.' },
      buang: { effects: { value: -5, risk: 4 }, note: 'Akun besar mulai mengeluh.' },
      ringan: { effects: { value: 5, effort: 2, risk: -2 }, note: 'Halaman utama cepat, sisanya tidak.' },
      nanti: { effects: { value: -3, risk: 3 }, note: 'Akun terbesar tetap lambat.' },
    },
    mobile: {
      tahan: { effects: { value: 6, effort: 20, risk: 18 }, note: 'Rilis membengkak dua kali lipat.' },
      buang: { effects: { value: -6, risk: 4 }, note: 'Janji publik dilanggar.' },
      ringan: { effects: { value: 5, effort: 4, risk: 3 }, note: 'Janji ditepati setengah.' },
      nanti: { effects: { value: -2 }, note: 'Janji publik bergeser lagi.' },
    },
    badge: {
      tahan: { effects: { value: 1, effort: 3, risk: 1 }, note: 'Marketing senang, pengguna tidak peduli.' },
      buang: { effects: {}, note: 'Tidak ada yang kehilangan.' },
      ringan: { effects: { value: 1, effort: 1 }, note: 'Satu lencana saja.' },
      nanti: { effects: {}, note: 'Tetap di daftar ide.' },
    },
  },
};
