// CONTENT (example) · after closing a ward to staff the ER.
export default {
  id: 'implication-kesehatan',
  module: 'implication',
  label: 'Contoh · Tutup bangsal',
  kicker: 'Rumah sakit · pagi berikutnya',
  source_action: { id: 'shift_igd', label: 'Tarik perawat ke IGD' },
  headline: 'Antrean IGD turun separuh; bangsal anak kewalahan.',
  causal_chain: ['6 perawat ke IGD', 'Triase lebih cepat', 'Bangsal anak tipis', 'Dua insiden jatuh'],
  affected_variables: [
    { id: 'wait', label: 'Waktu tunggu IGD', value: 48, delta: -52, unit: 'mnt', min: 0, max: 240, good: 'down' },
    { id: 'safety', label: 'Keselamatan bangsal', value: 58, delta: -14, good: 'up' },
    { id: 'fatigue', label: 'Kelelahan staf', value: 77, delta: 11, good: 'down' },
  ],
  severity: 'critical',
  reversibility: 'irreversible',
  follow_up_pressure: 'Keluarga pasien anak meminta rapat dengan direksi hari ini.',
  why: 'Kapasitas tidak hilang saat dipindahkan; ia meninggalkan lubang di tempat asalnya.',
};
