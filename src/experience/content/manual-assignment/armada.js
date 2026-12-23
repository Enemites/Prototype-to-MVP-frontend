// CONTENT (example) · Supply chain — a refrigerated truck breaks down; reassign the morning routes.
// Pure data: names, numbers, rules. The platform draws everything.

export default {
  id: 'manual-assignment-armada',
  module: 'manual-assignment',
  label: 'Armada pengiriman',
  kicker: 'Rantai pasok · 04.40 pagi',
  title: 'Truk pendingin mogok. Siapa membawa muatannya?',
  prompt: 'Vaksin dan daging beku tertahan di KM 34. Armada berangkat 05.30. Muatan dingin harus tetap dingin, dan truk besar dilarang masuk kota.',

  unit: 'ton',
  require_all: true,
  allow_overload: true,
  swap_rule: { after_commit: 'locked', note: 'Setelah manifes dicetak, truk berangkat.' },

  actors: [
    { id: 'b9055', name: 'B 9055', role: 'Berpendingin · mogok', kind: 'unit', glyph: 'truck', skills: ['pendingin'], note: 'Mogok KM 34' },
    { id: 'b9123', name: 'B 9123', role: 'Fuso berpendingin', kind: 'unit', glyph: 'truck', skills: ['pendingin', 'tol'] },
    { id: 'b7781', name: 'B 7781', role: 'Tronton', kind: 'unit', glyph: 'container', skills: ['tol'], note: 'Dilarang masuk kota 06–10' },
    { id: 'b4410', name: 'B 4410', role: 'Engkel', kind: 'unit', glyph: 'truck', skills: ['kota'] },
    { id: 'mitra', name: 'Kurir mitra', role: 'Pihak ketiga', kind: 'person', glyph: 'package', skills: ['kota'], note: 'Biaya 2× per ton' },
  ],
  capacity: { b9055: 0, b9123: 8, b7781: 12, b4410: 4, mitra: 3 },
  assignables: [
    { id: 'vaksin', label: 'Vaksin · Puskesmas Bekasi', glyph: 'health', load: 2, requires: ['pendingin'], hint: 'Rantai dingin 2–8 °C.' },
    { id: 'daging', label: 'Daging beku · Cikarang', glyph: 'boxes', load: 3, requires: ['pendingin'] },
    { id: 'sayur', label: 'Sayur · Pasar Cikarang', glyph: 'store', load: 2 },
    { id: 'part', label: 'Suku cadang · Cikarang', glyph: 'factory', load: 3 },
    { id: 'semen', label: 'Semen · proyek Karawang', glyph: 'mountain', load: 9, splittable: true, hint: 'Palet bisa dibagi ke dua truk.' },
    { id: 'galon', label: 'Galon · ruko Kemang', glyph: 'droplets', load: 3, requires: ['kota'] },
    { id: 'dok', label: 'Dokumen bank · Sudirman', glyph: 'file', load: 0.5, requires: ['kota'] },
  ],

  constraints: [
    { type: 'skill', hard: true },
    { type: 'block', actor_id: 'b7781', assignable_ids: ['galon', 'dok'], hard: true, reason: 'Tronton dilarang masuk pusat kota 06–10' },
    { type: 'conflict', ids: ['vaksin', 'semen'], hard: true, reason: 'Vaksin tidak boleh sebak dengan semen (debu)' },
    { type: 'together', ids: ['daging', 'sayur'], reason: 'Dua drop Cikarang: satu truk, sekali bongkar' },
  ],
  assignment_state: { b9055: ['vaksin', 'daging'], b9123: ['sayur', 'part'], b7781: ['semen'], b4410: ['galon'] },
  after: [
    { id: 'timbang', if: { over_capacity_actor_ids: { min: 1 } }, tone: 'bad', say: 'Satu truk ditahan di jembatan timbang.', why: 'Muatannya melebihi batas, jadi sebagian diturunkan di pinggir jalan.' },
    { id: 'dua-kali', if: { violations: { min: 1 } }, tone: 'mixed', say: 'Dua truk ke Cikarang, dua kali bongkar.', why: 'Semua sampai. Satu sopir pulang dua jam lebih lambat.' },
    { id: 'semen', if: { split_ids: { has: 'semen' } }, tone: 'good', say: 'Semennya tiba dalam dua truk, berselisih sepuluh menit.', why: 'Membagi palet memberi ruang untuk muatan yang harus tetap dingin.' },
    { id: 'dingin', tone: 'good', say: 'Vaksin tiba di suhu 5 derajat, jam 07.20.', why: 'Truk dinginnya hanya membawa yang memang harus dingin.' },
  ],
};
