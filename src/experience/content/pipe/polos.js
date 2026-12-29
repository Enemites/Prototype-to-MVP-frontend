// CONTENT (placeholder) · the bare interaction, for whoever writes content.

export default {
  id: 'pipe-polos-platform',
  module: 'pipe',
  label: 'Platform (tanpa konten)',
  title: 'Sampaikan sinyalnya',
  prompt: 'Tarik garis dari sumber ke keluaran.',
  owner: { name: 'Aktor 1' },
  flows: { a: 'sinyal A', b: 'sinyal B' },
  budget: 9,
  nodes: [
    { id: 's1', role: 'source', name: 'Sumber 1', icon: 'circle', flow: 'a', rate: 4, purity: 0.5 },
    { id: 's2', role: 'source', name: 'Sumber 2', icon: 'square', flow: 'b', rate: 4, purity: 0.5 },
    { id: 'n1', role: 'block', name: 'Blok 1', art: 'strip', capacity: 3, clean: 0.6, delay: 1, hint: 'Membersihkan.' },
    { id: 'n2', role: 'block', name: 'Blok 2', art: 'cores', capacity: 2, clean: 0.6, delay: 1, hint: 'Membersihkan.' },
    { id: 'k1', role: 'sink', name: 'Keluaran 1', takes: 'a', open: true, need: { volume: 2, purity: 0.75, speed: 4 } },
    { id: 'k2', role: 'sink', name: 'Keluaran 2', takes: 'b', need: { volume: 2, purity: 0.75, speed: 2.1 } },
  ],
  shelf: [{ id: 'n3', name: 'Blok 3', art: 'array', capacity: 3, clean: 0.75, delay: 1.5, cost: 2, hint: 'Membersihkan lebih baik, lebih lama.' }, { id: 'n4', name: 'Blok 4', art: 'cores', capacity: 2, clean: 0.6, delay: 1, cost: 2, hint: 'Sama dengan Blok 2.' }],
  moments: [
    { say: 'Keluaran 1 butuh sinyal.' },
    { say: 'Keluaran 2 terbuka.', open: ['k2'] },
    [{ say: 'Sumber 1 jadi kotor.', set: [{ node: 's1', purity: 0.2 }] }, { say: 'Keluaran 2 butuh lebih banyak.', set: [{ node: 'k2', need: { volume: 3 } }] }],
    { say: 'Blok yang paling dipakai mati.', set: [{ node: '@busiest', down: true }] },
  ],
};
