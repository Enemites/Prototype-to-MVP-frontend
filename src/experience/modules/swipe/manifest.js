// PLATFORM · manifest of the Swipe module (read by the registry).
import platform from '../../content/swipe/platform';
import keamanan from '../../content/swipe/keamanan';
import produk from '../../content/swipe/produk';

export default {
  id: 'swipe',
  order: 23,
  kind: 'input',
  status: 'defined',
  types: ['swipe'],
  label: 'Swipe',
  name: 'Meja Sortir',
  summary: 'Triase satu kartu sekali lempar: setiap arah adalah laci dengan akibat yang terlihat.',
  confluence: { title: 'Swipe', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387138/Swipe' },
  doc: 'docs/product/modules/SWIPE.md',
  platform: [
    'Meja sortir diorama: satu kartu kertas di atas antrean, satu objek 3/4 per aksi di tepi arahnya',
    'Pustaka objek per kata kerja (simpan → peti, buang → penghancur, ganti → mesin tukar, tunda → rak, arahkan → tabung); konten hanya memilih kata kerja',
    'Arah stabil: kanan = simpan, kiri = buang, atas = ganti, bawah = tunda (direction_map boleh memetakan ulang)',
    'Gestur: seret kartu → laci menyala + busur pratinjau + bayangan di neraca → lewati garis → lempar; ketuk laci = lempar; ketuk kartu = balik (detail)',
    'Kartu yang mendarat tetap terlihat di dalam objeknya; kapasitas sebagai pip, laci penuh memantulkan kartu',
    'Neraca: satu tabung per metrik, isi = sesudah kartu mendarat, arsir = pratinjau, garis = titik awal; baik/buruk dihitung dari arah `better`',
    'Urungkan menarik kartu terakhir keluar dari lacinya; mode irreversibel menandai setiap lemparan final',
    'Tahan untuk mengunci batch; papan pintas ← → ↑ ↓ / I / Z; prefers-reduced-motion',
    'Keluaran sesuai skema swipe (processed_items, undo_count, confirmed)',
  ],
  content: [
    'Butir (items): label, meta, deskripsi, fakta singkat, alternatif pengganti',
    'Aksi (actions): label, kata kerja (keep/discard/replace/defer/route), petunjuk, kapasitas',
    'direction_map: arah → aksi',
    'consequence_map: akibat tiap aksi pada tiap butir (efek per metrik + kalimat)',
    'Metrik neraca: nama, satuan, awal, batas, arah yang lebih baik',
    'reversibility, queue_state (kartu terlihat, butir yang sudah diproses), rules.require_all',
  ],
  packs: [platform, keamanan, produk],
  load: () => import('./Surface.jsx'),
  dock: true,
};
