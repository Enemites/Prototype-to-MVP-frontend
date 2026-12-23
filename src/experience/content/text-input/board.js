// CONTENT (example · startup) · the board memo from the "Ronde Pendanaan" arena.
// Compatible with the payload the arena sends today (prompt, placeholder,
// min_length, max_length, stance_chips, signals); the Confluence fields are
// filled in as well so the platform does not have to guess.

export default {
  id: 'text-input-board',
  module: 'text-input',
  label: 'Dewan startup',
  kicker: 'Rapat dewan · 18.40',
  title: 'Apa prioritasmu 90 hari ke depan?',

  prompt: 'Uang cukup untuk 7 bulan. Dewan ingin tahu apa yang kamu dahulukan dan apa yang kamu hentikan.',
  placeholder: 'Mulai dari yang paling penting…',
  recipient: { name: 'Dewan Direksi', role: 'lima orang', skin: 'hall' },
  slip: { kind: 'Memo', from: 'CEO', number: '0090' },

  expected_response_type: 'answer',
  minimum_depth: 'brief',
  validation_rule: { required: true, min_chars: 1, max_chars: 600 },
  interpretation_target: [
    { id: 'dahulu', label: 'Didahulukan', ask: 'Apa yang kamu dahulukan?', cues: ['dulu', 'dahulu', 'fokus', 'prioritas', 'utama', 'kejar', 'bereskan', 'selesaikan', 'perbaiki', 'hemat'], ideas: ['Kita bereskan pesanan ganda dulu.', 'Kita kejar tiga klien besar dulu.', 'Kita hemat dulu supaya uangnya tahan lebih lama.'] },
    { id: 'henti', label: 'Dihentikan', ask: 'Apa yang kamu hentikan?', cues: ['henti', 'berhenti', 'stop', 'tunda', 'batal', 'tidak jadi'], ideas: ['Semua iklan kita hentikan.', 'Fitur baru kita tunda.', 'Perekrutan kita hentikan.'] },
    { id: 'kapan', label: 'Kapan', ask: 'Kapan dewan melihat hasilnya?', detect: ['time'], ideas: ['Hasilnya terlihat dalam 30 hari.', 'Saya lapor tiap Jumat.', 'Keputusan akhirnya di hari ke-90.'] },
  ],
  topics: [
    { id: 'bug', cues: ['ganda', 'bug', 'keluhan', 'kualitas', 'perbaiki'] },
    { id: 'klien', cues: ['klien', 'kontrak', 'penjualan', 'jual'] },
  ],
  follow_up_policy: { allowed: true, max_questions: 1 },

  // legacy payload fields (what scenarios.js sends) — kept for compatibility
  min_length: 40,
  max_length: 600,
  stance_chips: ['Prioritas saya adalah ', 'Yang saya hentikan: ', 'Dalam 30 hari kita akan ', 'Risiko terbesar: ', 'Ukurannya: '],
  signals: ['Angka konkret', 'Trade-off yang jujur', 'Garis waktu'],

  after: [
    { id: 'semua', if: { 'summary.parts': { not: { has: 'henti' } } }, tone: 'bad', say: 'Dewan bertanya apa yang berhenti, dan kamu diam. Rapatnya diulang pekan depan.', why: 'Kamu menulis yang didahulukan, tapi tidak ada yang dihentikan.' },
    { id: 'kapan', if: { 'summary.parts': { not: { has: 'kapan' } } }, tone: 'mixed', say: 'Dewan setuju. Dua bulan kemudian belum ada yang tahu apakah ini berhasil.', why: 'Kamu tidak menyebut kapan hasilnya bisa dilihat.' },
    { id: 'bug', if: { 'summary.topics': { has: 'bug' } }, tone: 'good', say: 'Dewan setuju dalam sepuluh menit. Sebulan kemudian keluhan pesanan ganda hilang, dan klien lama memperpanjang kontrak.', why: 'Kamu membereskan yang membuat pelanggan pergi.' },
    { id: 'klien', if: { 'summary.topics': { has: 'klien' } }, tone: 'mixed', say: 'Dua klien besar tanda tangan. Pesanan pertama mereka tercatat dua kali.', why: 'Klien baru datang sebelum masalah pesanannya beres.' },
    { id: 'hemat', tone: 'mixed', say: 'Uangnya cukup sampai tahun depan. Pesaingmu mengambil dua kota.', why: 'Dewan setuju, tapi tidak ada yang tumbuh.' },
  ],
};
