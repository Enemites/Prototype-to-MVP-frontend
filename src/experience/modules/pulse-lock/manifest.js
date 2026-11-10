// PLATFORM · manifest of the Pulse Lock module (read by the registry).
import platform from '../../content/pulse-lock/platform';
import demo from '../../content/pulse-lock/demo';
import konvoi from '../../content/pulse-lock/konvoi';

export default {
  id: 'pulse-lock',
  order: 31,
  kind: 'input',
  status: 'experimental',
  types: ['pulse_lock'],
  label: 'Pulse Lock',
  name: 'Konsol Denyut',
  summary: 'Selaraskan beberapa lajur yang berdenyut: kunci tiap denyut di jendelanya (atau semua serentak), skor sinkron dan akibat hilir tampil sebelum dikunci.',
  confluence: { title: 'Pulse Lock', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354506/Pulse+Lock' },
  doc: 'docs/product/modules/PULSE_LOCK.md',
  platform: [
    'Konsol instrumen hangat: alur kuningan per lajur, manik bercahaya berayun seperti bandul dengan tempo sendiri, jendela target menyala saat manik di dalamnya',
    'Gestur: amati → tekan pad lajur (atau 1–9) untuk mengunci → "Kunci semua" (L) membekukan semua lajur terbuka sekaligus → tahan untuk mengunci hasil',
    'Juri adil: toleransi latensi −60…+30 ms, Tepat / Bersih / Nyaris / Meleset, awal vs terlambat dibaca dari arah ayunan',
    'Lampu metronom, sumbu jendela misi (mulai saat kunci pertama; lajur terbuka saat habis = terlewat), meter "Sinkron sekarang"',
    'Aturan antar-lajur tampil sebelum berlaku: coupling (tempo/jendela lajur lain berubah) dan konflik (jeda wajib, cincin hitung mundur di pad)',
    'Kartu putusan: skor, sync_label, alasan gagal, teks akibat, akibat hilir; ulangi sesuai jatah percobaan',
    'Fallback aksesibilitas: mode Normal · Tenang (½ tempo, jendela lebih lebar) · Langkah (waktu maju hanya saat user melangkah), tercatat di keluaran',
    'Pad besar di zona jempol pada ponsel; aria-live untuk hasil kunci; prefers-reduced-motion mematikan ekor, percik, pegas',
  ],
  content: [
    'Kicker, judul, prompt (misi yang menuntut penyelarasan)',
    'tempo_bpm, mission_beats, max_attempts, allow_lock_all',
    'lanes: label, kicker, glyph, hint, ujung alur, period, phase, window (at, width, drift), weight',
    'couplings: mengunci lajur A mengubah tempo/jendela lajur B',
    'conflicts: pasangan lajur yang butuh jeda, penalti',
    'thresholds, stake (metrik hilir) dan outcomes per label (teks + delta)',
  ],
  packs: [platform, demo, konvoi],
  load: () => import('./Surface.jsx'),
};
