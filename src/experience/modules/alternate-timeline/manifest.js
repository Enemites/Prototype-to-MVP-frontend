// PLATFORM · manifest of the Alternate Timeline module (read by the registry).
import platform from '../../content/alternate-timeline/platform';
import rilis from '../../content/alternate-timeline/rilis';
import konvoi from '../../content/alternate-timeline/konvoi';

export default {
  id: 'alternate-timeline',
  order: 52,
  kind: 'overlay',
  status: 'experimental',
  types: ['alternate_timeline'],
  label: 'Alternate Timeline',
  name: 'Dua Dunia',
  summary: 'Setelah keputusan dikunci: putar jalan yang tak diambil di samping kenyataan, geser waktu, lihat di mana dua dunia berpisah, simpan satu pelajaran.',
  confluence: { title: 'Alternate Timeline', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813164/Alternate+Timeline' },
  doc: 'docs/product/modules/ALTERNATE_TIMELINE.md',
  platform: [
    'Meja survei hangat: pilihanmu = kartu krem berstempel "Dipilih"; jalan yang tak diambil = kartu cetak-biru biru putus-putus',
    'Rel kembar: satu jalur bersama (masa lalu), satu wesel (keputusan), dua rel — kenyataan (krem, jendela menyala) dan dunia lain (biru, garis berjalan)',
    'Jarak antar-rel = selisih dua dunia pada saat itu; berlian kuning = titik pisah bernomor; bendera = penanda pelajaran',
    'Kabut di sekitar rel biru melebar seiring waktu dan makin tebal bila kepastian rendah (certainty_level)',
    'Gestur: ketuk jalan lain → tuas wesel berpindah, dunia lain diputar otomatis dan berhenti di tiap titik pisah; seret rel / ← → Home End untuk menggeser waktu',
    'Papan selisih: per metrik jarum nyata (krem) vs jarum dunia lain (biru putus-putus) + pita ketidakpastian, delta hijau/oranye',
    'Penanda pelajaran terbuka saat jarum melewatinya; sematkan satu atau tulis sendiri, lalu tahan untuk menyimpan',
    'Keluaran alternate_timeline: committed_choice_id, viewed_alternate_id, observed_deltas, user_takeaway',
  ],
  content: [
    'Kicker, judul, prompt; reveal_mode (replay | forecast), require_full_replay, allow_custom_takeaway',
    'delta_metrics: id, label, unit, min, maks, invert',
    'timeline (sumbu waktu) + fork_label + baseline (nilai bersama di titik keputusan)',
    'committed_choice: id, label, ringkasan, segments (judul, teks, metrik per waktu)',
    'alternate_choices: id, label, ringkasan, certainty_level, segments (+ divergence = penjelasan titik pisah), lesson_markers (teks, at)',
  ],
  packs: [platform, rilis, konvoi],
  load: () => import('./Surface.jsx'),
};
