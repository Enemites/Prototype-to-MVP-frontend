// CONTENT (example) · the chip that drives a car.
// Three senses, one processor: the brake has to know in time, the map can wait,
// the film in the back seat is the first thing to give up.

export default {
  id: 'pipe-mobil',
  module: 'pipe',
  label: 'Chip mobil',
  title: 'Rancang chip yang mengerem sendiri',
  prompt: 'Remnya belum bisa melihat. Sambungkan ke kamera.',
  owner: { name: 'Pak Yusuf', presents: 'm' },
  flows: { kamera: 'kamera', radar: 'radar', data: 'internet' },
  budget: 10,
  costs: { wire: 1 },
  nodes: [
    { id: 'kamera', role: 'source', name: 'Kamera', icon: 'camera', flow: 'kamera', rate: 4, purity: 0.5, hint: 'Melihat jelas saat terang.' },
    { id: 'radar', role: 'source', name: 'Radar', icon: 'radar', flow: 'radar', rate: 3, purity: 0.45, hint: 'Tidak peduli hujan, tapi gambarnya kasar.' },
    { id: 'modem', role: 'source', name: 'Internet', icon: 'antenna', flow: 'data', rate: 4, purity: 0.7, hint: 'Membawa peta dan film.' },
    { id: 'dsp', role: 'block', name: 'DSP', art: 'strip', capacity: 2, clean: 0.55, delay: 0.8, hint: 'Menyaring sinyal dengan cepat.' },
    { id: 'npu', role: 'block', name: 'NPU', art: 'array', capacity: 3, clean: 0.8, delay: 1.6, hint: 'Mengenali mobil dan orang. Teliti, tapi lama.' },
    { id: 'rem', role: 'sink', name: 'Rem', view: 'road', takes: ['kamera', 'radar'], open: true, need: { volume: 2, purity: 0.75, speed: 3 }, words: { purity: 'Remnya salah lihat.', volume: 'Remnya cuma melihat separuh jalan.', speed: 'Remnya terlambat.' } },
    { id: 'peta', role: 'sink', name: 'Peta', view: 'map', takes: 'data', need: { volume: 1, purity: 0.6, speed: 5 }, words: { volume: 'Petanya belum terbuka penuh.', speed: 'Petanya ketinggalan.' } },
    { id: 'film', role: 'sink', name: 'Film', view: 'photo', takes: 'data', need: { volume: 3, purity: 0.65, speed: 6 }, words: { volume: 'Filmnya berhenti memuat.' } },
  ],
  shelf: [
    { id: 'dsp2', name: 'DSP kedua', art: 'strip', capacity: 2, clean: 0.55, delay: 0.8, cost: 2, hint: 'Sama dengan DSP pertama.' },
    { id: 'gabung', name: 'Penajam', art: 'cores', capacity: 2, clean: 0.7, delay: 0.6, cost: 3, hint: 'Cepat dan teliti, tapi mahal.', approval: { by: 'Bu Sari', wait: 6, ok: true, say: 'Untuk rem? Ambil saja.' } },
  ],
  moments: [
    { say: 'Mobilnya mulai jalan. Remnya harus bisa melihat.', seconds: 34 },
    { say: 'Pak Yusuf membuka peta.', open: ['peta'] },
    [
      { say: 'Masuk jalan tol. Sekarang rem harus lebih cepat tahu.', set: [{ node: 'rem', need: { speed: 1.7 } }] },
      { say: 'Hujan deras. Kameranya kabur.', set: [{ node: 'kamera', purity: 0.12 }] },
    ],
    { say: 'Anaknya di belakang minta film.', open: ['film'] },
    [
      { say: 'Lumpur menutup kamera. Mobilnya buta sebelah.', set: [{ node: 'kamera', down: true }] },
      { say: 'Satu blok mati. Kebetulan yang paling kamu andalkan.', set: [{ node: '@busiest', down: true }] },
    ],
    { say: 'Ada orang menyeberang. Remnya tidak boleh salah lihat.', set: [{ node: 'rem', need: { purity: 0.82, speed: 3 } }] },
  ],
  finish: 'Cetak chipnya',
  done: 'Sampai di rumah. Chipnya siap dicetak.',
  after: [
    { id: 'aman', if: { served: { min: 6 } }, tone: 'good', say: 'Pak Yusuf sampai rumah tanpa pernah kaget.', why: 'Rem selalu didahulukan, yang lain menyesuaikan.' },
    { id: 'nyaris', if: { served: { min: 4 } }, tone: 'mixed', say: 'Sampai, tapi sempat mengerem mendadak.', why: 'Ada saat remnya terlambat tahu karena jalurnya dipakai yang lain.' },
    { id: 'bengkel', tone: 'bad', say: 'Mobilnya berakhir di bengkel.', why: 'Remnya bergantung pada satu jalan, dan jalan itu putus.' },
  ],
};
