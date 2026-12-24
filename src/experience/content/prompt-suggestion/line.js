// CONTENT (example · engineering / manufacturing) · the host is a Text Input:
// the user drafts one question to the shift lead and stalls. The assist offers
// a sharper framing; accepting only hands over an opener — the user still writes it.

export default {
  id: 'prompt-suggestion-line',
  module: 'prompt-suggestion',
  label: 'Lini produksi',
  kicker: 'Lini produksi',
  title: 'Mesinnya mati empat kali malam ini. Nyalakan lagi?',
  prompt: 'Pesanan 4.000 kotak diambil jam enam pagi.',

  host: {
    kind: 'decision',
    origin: { label: 'Mesin 3', sub: 'mati sejak 01.40' },
    destination: { label: 'Truk jam enam', sub: '4.000 kotak' },
    metrics: [
      { id: 'risk', label: 'Mati lagi', unit: '%', better: 'low' },
      { id: 'out', label: 'Kotak jadi', unit: '', better: 'high' },
    ],
    options: [
      { id: 'stop', label: 'Tunggu teknisi pagi', sub: 'Pasti aman', values: { risk: 0, out: 900 }, evidence: 'ok' },
      { id: 'half', label: 'Jalan setengah cepat', sub: 'Lebih ringan', values: { risk: 35, out: 2400 }, evidence: 'partial' },
      { id: 'full', label: 'Nyalakan penuh', sub: 'Seperti biasa', values: { risk: 70, out: 4000 }, evidence: 'missing' },
    ],
  },

  doubts: {
    full: 'Matinya selalu di menit ke-40, dan belum ada yang tahu sebabnya. Mau dicari dulu?',
    half: 'Kalau mati lagi, siapa yang tahu lebih dulu?',
  },
  suggestions: [
    { id: 'check-sensor', for: 'full', suggestion: 'Cek kabel sensornya dulu', effect: { values: { risk: -60, out: -200 }, evidence: 'ok' } },
    { id: 'ask-operator', for: 'full', suggestion: 'Tanya operatornya dulu', effect: { values: { risk: -25, out: -50 }, evidence: 'partial' } },
    { id: 'watch', for: 'half', suggestion: 'Minta satu orang menjaga', effect: { values: { risk: -20, out: -200 }, evidence: 'ok' } },
  ],
  after: [
    { id: 'kabel', if: { suggestion_id: 'check-sensor' }, tone: 'good', say: 'Kabelnya longgar. Dikencangkan sepuluh menit, dan mesinnya jalan sampai pagi: 3.800 kotak.', why: 'Empat kali mati, satu sebab.' },
    { id: 'operator', if: { suggestion_id: 'ask-operator' }, tone: 'mixed', say: 'Operatornya ingat selalu ada bunyi klik sebelum mati. Kali ini mesinnya sempat dihentikan pelan: 3.300 kotak.', why: 'Yang paling tahu ternyata sudah berdiri di sebelahnya sejak tadi.' },
    { id: 'terbakar', if: { target_id: 'full' }, tone: 'bad', say: 'Mati lagi di menit ke-40, dan motornya ikut terbakar. Cuma 1.100 kotak yang jadi.', why: 'Lima kali menyalakan mesin yang sama tidak mengubah kabelnya.' },
    { id: 'jaga', if: { suggestion_id: 'watch' }, tone: 'mixed', say: 'Dua kali hampir mati, dua kali tertolong. 2.200 kotak siap, sisanya menyusul siang.', why: 'Sebabnya belum ketemu, tapi ada yang menjaga.' },
    { id: 'pelan', if: { target_id: 'half' }, tone: 'mixed', say: 'Jalan pelan sampai jam empat, lalu mati tanpa ada yang sadar. 1.600 kotak jadi.', why: 'Mesinnya lebih ringan, kabelnya tetap longgar.' },
    { id: 'pagi', tone: 'mixed', say: 'Paginya teknisi mengencangkan satu kabel, sepuluh menit. 3.100 kotak telat sehari.', why: 'Aman, dan jawabannya ternyata sependek itu.' },
  ],
};
