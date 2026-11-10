// CONTENT (neutral) · Alternate Timeline with no domain at all.
// Placeholder names only: what remains is the interaction design itself.

export default {
  id: 'alternate-timeline-platform',
  module: 'alternate-timeline',
  label: 'Platform (tanpa konten)',
  kicker: 'Desain interaksi murni',
  title: 'Dua Dunia',
  prompt: 'Semua nama adalah placeholder. Keputusan sudah diambil. Ketuk satu jalan yang tak diambil untuk memindah wesel, geser waktu, dan lihat di mana dua dunia berpisah.',

  // Parameters
  reveal_mode: 'replay', // 'replay' = setelah komit (bawaan) · 'forecast' = ramalan sebelum memutuskan
  require_full_replay: true,
  allow_custom_takeaway: true,

  // Content: what is compared, along which time axis
  delta_metrics: [
    { id: 'm1', label: 'Metrik α', unit: 'idx', min: 0, max: 100 },
    { id: 'm2', label: 'Metrik β', unit: 'idx', min: 0, max: 100 },
    { id: 'm3', label: 'Metrik γ', unit: 'idx', min: 0, max: 100, invert: true },
  ],
  fork_label: 'Keputusan',
  timeline: [
    { id: 't1', label: 'T+1' },
    { id: 't2', label: 'T+2' },
    { id: 't3', label: 'T+3' },
    { id: 't4', label: 'T+4' },
    { id: 't5', label: 'T+5' },
  ],
  baseline: { m1: 50, m2: 55, m3: 40 },

  committed_choice: {
    id: 'choice_x',
    kicker: 'Opsi X',
    label: 'Opsi X',
    summary: 'Keputusan yang benar-benar diambil. Jalurnya tercatat.',
    segments: [
      { title: 'Peristiwa X1', text: 'Akibat pertama dari opsi X. Teks pendek dari world model.', metrics: { m1: 52, m2: 57, m3: 38 } },
      { title: 'Peristiwa X2', text: 'Dunia bergerak pelan; metrik β naik sedikit.', metrics: { m1: 54, m2: 60, m3: 37 } },
      { title: 'Peristiwa X3', text: 'Ujian pertama terlewati tanpa kejutan.', metrics: { m1: 55, m2: 63, m3: 36 } },
      { title: 'Peristiwa X4', text: 'Biaya opsi X mulai terlihat di metrik α.', metrics: { m1: 53, m2: 65, m3: 35 } },
      { title: 'Peristiwa X5', text: 'Akhir jendela waktu. Ini kenyataan yang kamu jalani.', metrics: { m1: 54, m2: 67, m3: 34 } },
    ],
  },

  alternate_choices: [
    {
      id: 'branch_a',
      kicker: 'Cabang A',
      label: 'Opsi A',
      summary: 'Jalan yang masuk akal tapi tidak diambil.',
      certainty_level: 'likely',
      segments: [
        { title: 'Peristiwa A1', text: 'Opsi A langsung menaikkan metrik α.', metrics: { m1: 60, m2: 55, m3: 42 }, divergence: 'Titik pisah: opsi A menukar β dengan α sejak langkah pertama.' },
        { title: 'Peristiwa A2', text: 'Laju tinggi, tapi γ ikut naik.', metrics: { m1: 66, m2: 52, m3: 48 } },
        { title: 'Peristiwa A3', text: 'Risiko γ menumpuk tanpa terlihat di α.', metrics: { m1: 70, m2: 47, m3: 58 }, divergence: 'Titik pisah: γ melewati batas aman — dunia A mulai membayar.' },
        { title: 'Peristiwa A4', text: 'Koreksi darurat memakan sebagian α.', metrics: { m1: 66, m2: 45, m3: 62 } },
        { title: 'Peristiwa A5', text: 'Akhir jendela waktu di dunia A.', metrics: { m1: 68, m2: 46, m3: 60 } },
      ],
      lesson_markers: [
        { id: 'a_trade', at: 't1', text: 'Opsi A menukar β dengan α sejak awal.' },
        { id: 'a_hidden', at: 't3', text: 'Kenaikan α di dunia A menyembunyikan γ yang menumpuk.' },
        { id: 'a_net', at: 't5', text: 'Pada akhirnya selisih α tidak menutup harga β dan γ.' },
      ],
    },
    {
      id: 'branch_b',
      kicker: 'Cabang B',
      label: 'Opsi B',
      summary: 'Jalan yang lebih jauh dari kenyataan; dunianya kabur.',
      certainty_level: 'speculative',
      segments: [
        { title: 'Peristiwa B1', text: 'Opsi B menahan semua metrik di tempat.', metrics: { m1: 49, m2: 56, m3: 39 } },
        { title: 'Peristiwa B2', text: 'Menunggu memberi informasi baru.', metrics: { m1: 48, m2: 58, m3: 36 } },
        { title: 'Peristiwa B3', text: 'Informasi itu membuka jalan pintas.', metrics: { m1: 56, m2: 64, m3: 32 }, divergence: 'Titik pisah: informasi yang ditunggu mengubah arah dunia B.' },
        { title: 'Peristiwa B4', text: 'Jalan pintas berhasil — menurut model.', metrics: { m1: 60, m2: 68, m3: 30 } },
        { title: 'Peristiwa B5', text: 'Akhir jendela waktu di dunia B.', metrics: { m1: 61, m2: 70, m3: 29 } },
      ],
      lesson_markers: [
        { id: 'b_info', at: 't3', text: 'Menunggu bisa membeli informasi yang mengubah arah.' },
        { id: 'b_fog', at: 't5', text: 'Dunia B tampak lebih baik, tapi kepastiannya rendah.' },
      ],
    },
  ],
};
