// CONTENT (example) · Healthcare — emergency triage, rank who is treated first.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'selection-triase',
  module: 'selection',
  label: 'Triase IGD',
  kicker: 'Triase IGD',
  title: 'Siapa yang ditangani lebih dulu?',
  prompt: 'Dokternya satu, pasiennya lima. Urutkan tiga yang pertama.',

  selection_mode: 'ranked',
  required: true,
  constraints: { min: 3, max: 3, rank_weights: [1, 0.55, 0.3] },

  vitals: [
    { id: 'mortality', label: 'Bahaya', unit: '%', value: 64, min: 0, max: 100, danger: { above: 55 }, invert: true },
    { id: 'wait', label: 'Menunggu', unit: 'mnt', value: 38, min: 0, max: 90, danger: { above: 60 }, invert: true },
    { id: 'load', label: 'Beban perawat', unit: '%', value: 61, min: 0, max: 100, danger: { above: 85 }, invert: true },
    { id: 'trust', label: 'Keluarga tenang', unit: '%', value: 48, min: 0, max: 100, danger: { below: 25 } },
  ],
  options: [
    { id: 'bed3', kicker: '67 tahun', label: 'Pak Darmo', description: 'Nyeri dada sampai ke lengan kiri, keringat dingin 40 menit.', glyph: 'health' },
    { id: 'bed1', kicker: '34 tahun', label: 'Bu Rina', description: 'Lengannya robek 6 cm. Darahnya sudah berhenti.', glyph: 'shieldcheck' },
    { id: 'bed5', kicker: '6 tahun', label: 'Sinta', description: 'Demam 40 derajat, baru saja kejang, sekarang mengantuk.', glyph: 'activity' },
    { id: 'bed7', kicker: '22 tahun', label: 'Mas Joko', description: 'Jatuh dari motor. Sadar, tapi panggulnya sakit sekali.', glyph: 'siren' },
    { id: 'bed2', kicker: '81 tahun', label: 'Oma Lien', description: 'Sesak sejak sore. Sudah diberi oksigen, belum membaik.', glyph: 'wind' },
  ],
  effects: {
    bed3: { mortality: -22, wait: 6, load: 9, trust: 4 },
    bed5: { mortality: -12, wait: 4, load: 7, trust: 10 },
    bed2: { mortality: -16, wait: 5, load: 10, trust: 3 },
    bed7: { mortality: -9, wait: 4, load: 6, trust: 2 },
    bed1: { mortality: -2, wait: -9, load: 2, trust: 5 },
  },
  after: [
    { id: 'rina', if: { selected_option_ids: { has: 'bed1' } }, tone: 'bad', say: 'Bu Rina pulang dengan jahitan yang rapi. Di ranjang sebelah, satu pasien berhenti bernapas.', why: 'Lukanya paling terlihat, dan paling bisa menunggu.' },
    { id: 'selamat', if: { 'selected_option_ids.0': 'bed3', selected_option_ids: { all: ['bed2', 'bed5'] } }, tone: 'good', say: 'Jantung Pak Darmo tertolong. Jam tiga, giliran Mas Joko, dan perdarahannya masih sempat dihentikan.', why: 'Yang paling cepat memburuk ditangani paling dulu.' },
    { id: 'joko', if: { selected_option_ids: { has: 'bed7' } }, tone: 'mixed', say: 'Perdarahan di panggul Mas Joko ketahuan cepat. Satu pasien yang tidak masuk urutan harus dipindah ke ruang intensif.', why: 'Joko memang berbahaya. Yang tertinggal lebih berbahaya lagi.' },
    { id: 'semenit', tone: 'mixed', say: 'Semuanya selamat. Jantung Pak Darmo sempat berhenti satu menit sebelum gilirannya.', why: 'Orangnya sudah tepat. Urutannya yang hampir terlambat.' },
  ],
};
