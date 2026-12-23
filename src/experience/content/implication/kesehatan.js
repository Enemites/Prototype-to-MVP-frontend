// CONTENT (example) · after closing a ward to staff the ER.
export default {
  id: 'implication-kesehatan',
  module: 'implication',
  label: 'Tutup bangsal',
  source_action: { id: 'shift_igd', label: 'Tarik perawat ke IGD' },
  headline: 'Antrean IGD turun separuh. Dua anak jatuh di bangsal.',
  causal_chain: ['Enam perawat pindah ke IGD', 'Pasien baru diperiksa lebih cepat', 'Bangsal anak dijaga dua orang', 'Dua anak jatuh saat bel tidak terjawab'],
  affected_variables: [
    { id: 'wait', label: 'Waktu tunggu IGD', value: 48, delta: -52, unit: 'mnt', min: 0, max: 240, good: 'down', why: 'Enam perawat tambahan membuka dua ruang periksa' },
    { id: 'safety', label: 'Keselamatan bangsal', value: 58, delta: -14, unit: '%', good: 'up', why: 'Dua perawat menjaga 22 pasien anak' },
    { id: 'fatigue', label: 'Kelelahan staf', value: 77, delta: 11, unit: '%', good: 'down', why: 'Perawat yang tersisa tidak sempat istirahat' },
  ],
  severity: 'critical',
  reversibility: 'irreversible',
  follow_up_pressure: 'Keluarga kedua anak meminta bertemu direksi hari ini.',
  why: 'Perawat yang membantu IGD diambil dari bangsal yang malam itu juga penuh.',
};
