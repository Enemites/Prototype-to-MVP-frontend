// CONTENT (example) · one day inside the chip of a phone.
// Real parts and real trade-offs: the image processor cleans what the camera
// sees, the graphics core turns raw data into a picture, the neural core cleans
// best but takes its time, running faster makes heat. A photo may wait but has
// to be clean; a video call may be grainy but must not lag.

export default {
  id: 'pipe-ponsel',
  module: 'pipe',
  label: 'Chip ponsel',
  title: 'Rancang chip untuk ponsel Dewi',
  prompt: 'Tarik garis dari kamera sampai ke layarnya.',
  owner: { name: 'Dewi', presents: 'f' },
  flows: { kamera: 'kamera', data: 'internet' },
  budget: 9,
  costs: { wire: 1 },
  nodes: [
    { id: 'kamera', role: 'source', name: 'Kamera', icon: 'camera', flow: 'kamera', rate: 5, purity: 0.55, hint: 'Memberi gambar mentah, masih berbintik.' },
    { id: 'modem', role: 'source', name: 'Internet', icon: 'antenna', flow: 'data', rate: 5, purity: 0.2, hint: 'Memberi data mentah, belum jadi gambar.' },
    { id: 'isp', role: 'block', name: 'ISP', art: 'strip', capacity: 3, clean: { kamera: 0.62, data: 0.2 }, delay: 1, hint: 'Membersihkan bintik dari kamera.' },
    { id: 'gpu', role: 'block', name: 'GPU', art: 'cores', capacity: 2, clean: { data: 0.86, kamera: 0.25 }, delay: 1, hint: 'Mengubah data jadi gambar.' },
    { id: 'foto', role: 'sink', name: 'Foto', view: 'photo', takes: 'kamera', open: true, need: { volume: 2, purity: 0.8, speed: 4.2 }, words: { purity: 'Fotonya masih berbintik.', volume: 'Fotonya belum terbuka penuh.', speed: 'Fotonya lama sekali terbuka.' } },
    { id: 'game', role: 'sink', name: 'Game', view: 'game', takes: 'data', need: { volume: 2, purity: 0.8, speed: 2.1 }, words: { purity: 'Gamenya cuma kotak-kotak.', volume: 'Separuh gamenya belum tergambar.', speed: 'Gamenya tersendat.' } },
    { id: 'telepon', role: 'sink', name: 'Video call', view: 'call', takes: 'kamera', need: { volume: 1, purity: 0.5, speed: 2.1 }, words: { purity: 'Wajahnya tidak kelihatan.', volume: 'Gambarnya putus-putus.', speed: 'Suara dan gambarnya terlambat.' } },
  ],
  shelf: [
    { id: 'npu', name: 'NPU', art: 'array', capacity: 3, clean: 0.75, delay: 1.5, cost: 2, hint: 'Menebak isi foto, lalu membersihkannya. Hasilnya paling bersih, tapi lama.' },
    { id: 'gpu2', name: 'GPU kedua', art: 'cores', capacity: 2, clean: { data: 0.86, kamera: 0.25 }, delay: 1, cost: 2, hint: 'Sama dengan GPU pertama. Berdua, bebannya terbagi.' },
    { id: 'dingin', name: 'Pendingin', art: 'cooler', cools: 1.2, cost: 1, hint: 'Semua blok jadi lebih lambat panas.', approval: { by: 'Pak Hendra', wait: 7, ok: true, say: 'Boleh. Casing-nya saya tebalkan sedikit.' } },
  ],
  moments: [
    { say: 'Dewi membuka kamera.', seconds: 34 },
    [
      { say: 'Hari sudah malam. Fotonya berbintik lagi.', night: true, set: [{ node: 'kamera', purity: 0.25 }] },
      { say: 'Dewi memotret dari jauh. Fotonya harus lebih besar.', set: [{ node: 'foto', need: { volume: 4 } }] },
    ],
    { say: 'Dewi bosan, lalu membuka game.', open: ['game'], close: ['foto'], set: [{ node: 'foto', need: { volume: 2 } }] },
    [
      { say: 'Musuhnya datang bersamaan. Gambarnya jadi berat.', set: [{ node: 'game', need: { volume: 3 } }] },
      { say: 'Lawannya jago. Terlambat sedikit saja, Dewi kalah.', set: [{ node: 'game', need: { speed: 1.6 } }] },
    ],
    { say: 'Ibunya menelepon. Sedikit buram tidak apa, asal tidak terlambat.', open: ['telepon'] },
    [
      { say: 'Ponselnya tertinggal di dekat jendela. Mataharinya terik.', sun: 1, open: ['foto'], close: ['telepon'] },
      { say: 'Satu blok mati. Kebetulan yang paling kamu andalkan.', set: [{ node: '@busiest', down: true }] },
    ],
  ],
  finish: 'Cetak chipnya',
  done: 'Seharian penuh. Chipnya siap dicetak.',
  after: [
    { id: 'mulus', if: { served: { min: 6 } }, tone: 'good', say: 'Dewi tidak pernah sadar ada chip di dalamnya.', why: 'Itu pujian terbaik untuk perancang chip: semuanya terasa langsung jadi.' },
    { id: 'cukup', if: { served: { min: 4 } }, tone: 'mixed', say: 'Dewi suka, tapi kadang mengomel.', why: 'Satu atau dua kali layarnya tersendat saat kebutuhannya berganti.' },
    { id: 'gagal', tone: 'bad', say: 'Dewi menukar ponselnya minggu itu juga.', why: 'Chipnya bagus untuk satu hal, lalu macet begitu kebutuhannya berganti.' },
  ],
};
