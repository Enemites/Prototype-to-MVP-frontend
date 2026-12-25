// PLATFORM · manifest of the Selection module (read by the registry).
import platform from '../../content/selection/platform';
import insiden from '../../content/selection/insiden';
import triase from '../../content/selection/triase';

export default {
  id: 'selection',
  order: 20,
  kind: 'input',
  status: 'defined',
  types: ['selection'],
  label: 'Selection',
  name: 'Meja Kartu',
  summary: 'Ambil beberapa kartu dari yang tersedia. Meterannya menunjukkan akibatnya sebelum kamu memakainya.',
  confluence: { title: 'Selection', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288837/Selection' },
  doc: 'docs/product/modules/SELECTION.md',
  platform: [
    'Meja kartu: kain hangat di bawah satu lampu, kartu krem, medali glyph dari set resmi',
    'Tiga mode dari satu tata bahasa: single (satu slot), multi (min–maks slot), ranked (slot bernomor, urutan belakang berbobot lebih kecil)',
    'Gestur: lihat (hover / fokus / kartu di tengah pada ponsel) → mainkan (ketuk atau seret ke meja) → ambil kembali → tahan untuk memutuskan',
    'Papan akibat: satu dial kuningan per vital; jarum = kenyataan, busur + jarum putus-putus biru = kartu di meja, cincin krem = kartu yang sedang dilihat (bandingkan)',
    'Kartu terkunci: arsir, pita "Terkunci", alasan tampil; ditolak dengan getar + bunyi',
    'Setelah diputuskan: cap "Dimainkan", jarum berayun ke nilai baru, chip akibat tetap tampil',
    'Pencatatan deliberasi (berganti pilihan sebelum konfirmasi) dan keluaran sesuai skema selection',
    'Mode dok arena: tangan kartu saja, onChange/onPreview tanpa tombol sendiri',
  ],
  content: [
    'Pertanyaan, kicker, judul',
    'options: kicker, label, deskripsi, akibat cepat (hint), tag, kunci glyph',
    'selection_mode, required, constraints (min, max, bobot urutan)',
    'effects: dampak tiap opsi per vital',
    'disabled_state: alasan opsi terkunci',
    'vitals yang dipengaruhi (di arena diberikan oleh arena sendiri)',
  ],
  packs: [platform, insiden, triase],
  load: () => import('./Surface.jsx'),
  loadNext: () => import('./Next.jsx'), // Lab only, until it is approved for the arena
  dock: true,
};
