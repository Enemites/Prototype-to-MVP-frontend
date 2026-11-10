---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Alternate Timeline"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813164/Alternate+Timeline
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Dua Dunia — desain platform untuk Alternate Timeline

Modul `alternate-timeline` (module_type `alternate_timeline`, kind `overlay`, status `experimental`, urutan 52). Nama desain: **Dua Dunia**. Tidak dipasang di dok keputusan; ia muncul **setelah** sebuah keputusan dikunci.

## 1. Peran & mekanisme (dari Confluence)

Alternate Timeline membiarkan user **meninjau jalan yang tak diambil**. Setelah komit, arena merekam jalur yang dipilih dan satu atau lebih cabang alternatif; user membandingkan keduanya lewat segmen waktu, selisih metrik, dan poin penjelasan singkat. Fungsinya replay, refleksi, dan perbandingan konsekuensi — bukan membocorkan semua jawaban sebelum memutuskan (kecuali dikonfigurasi sebagai modul ramalan).

Primitive: `committed_choice`, `alternate_choice`, `timeline_segment`, `delta_metric`, `lesson_marker`, `certainty_level`.

Siklus: komit → sistem menawarkan cabang → user memilih cabang untuk diputar → UI menampilkan segmen & delta → user mengambil pelajaran (lesson marker) atau menulis refleksi → arena dapat memakai refleksi itu untuk prompt/tingkat kesulitan berikutnya.

Beda dengan Fast Implication: itu petunjuk ringan *sebelum* komit; ini replay *setelah* komit.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Tabel perbandingan | Dua kolom "nyata vs alternatif" + daftar delta | Murah, jelas | Terasa laporan; tidak ada rasa waktu; titik pisah tidak terlihat; tidak ada gestur |
| B. Layar terbelah (split screen) dua diorama | Dua dunia digambar penuh berdampingan, diputar bersamaan | Sangat imersif | Mahal per domain (melanggar content-agnostic), berat di ponsel 390 px, mata harus bolak-balik dua gambar besar |
| **C. Rel kembar bercabang (dipilih)** | Satu jalur bersama → wesel (keputusan) → dua rel; jarak antar-rel = selisih dunia; jarum kuningan menggeser waktu | Satu gambar yang memuat waktu, divergensi, titik pisah, pelajaran, dan kepastian; content-agnostic; geser = gestur fisik yang langsung dipahami; muat di ponsel | Butuh panel pembaca untuk teks segmen (gambar rel tidak memuat narasi) |

C dipilih karena metafora **rel kereta dengan wesel** mengubah "bagaimana kalau" menjadi benda: kamu memindah tuas wesel, dunia lain berjalan di rel sebelah, dan *celah* di antara dua rel melebar tepat di momen keputusan mulai berbeda akibatnya. Pemutaran otomatis berhenti sejenak di setiap titik pisah (seperti kereta berhenti di stasiun), sehingga biaya kognitif rendah: ketuk, tonton, ambil pelajaran. Menggeser jarum bolak-balik memberi kontrol penuh untuk membandingkan.

## 3. Desain

### Anatomi layar
- **Persimpangan (bench)**: kartu krem *Pilihanmu* berstempel "Dipilih" + kartu cetak-biru (biru putus-putus) untuk tiap jalan yang tak diambil, masing-masing dengan meter **kepastian** (3 pip: Pasti · Mungkin · Spekulatif).
- **Rel kembar** (SVG, 1:1 piksel, menyesuaikan lebar): jalur bersama (masa lalu) → simpul wesel kuningan dengan tuas yang menunjuk dunia yang sedang diputar → rel *Kenyataan* (krem solid, jendela menyala kuning saat dilewati) dan rel *Dunia lain* (biru putus-putus, garis berjalan = sedang disimulasikan). Di antaranya pita divergensi. **Berlian kuning bernomor** = titik pisah (`divergence`), dengan garis jahitan antar-rel. **Bendera** di bawah rel biru = penanda pelajaran. **Kabut** biru di sekitar rel alternatif melebar seiring waktu dan menebal bila kepastian rendah. **Jarum kuningan** + pil label waktu = playhead; dua token (krem & biru) menunjukkan posisi tiap dunia.
- **Dua dunia · <waktu>**: kartu krem (kenyataan) berdampingan dengan kartu biru pucat berkabut (dunia lain) untuk segmen di bawah jarum; bila segmen itu titik pisah, muncul **callout kuning** dengan poin penjelasannya.
- **Papan selisih**: per metrik, jarum krem (nyata) vs jarum biru putus-putus (lain) + pita ketidakpastian; kurung berwarna menandai jarak; delta `dunia lain − kenyataan` hijau bila dunia lain lebih baik pada metrik itu (memperhitungkan `invert`), oranye bila lebih buruk.
- **Penanda pelajaran**: catatan krem yang terbuka ketika jarum melewati waktunya (sebelumnya terkunci: "Terbuka di Jam 18"). Satu bisa disematkan (pin merah). Opsi **Tulis pelajaranmu sendiri** membuka textarea.
- **Footer (zona jempol)**: kutipan pelajaran terpilih + tombol tahan "Tahan untuk menyimpan pelajaran" dengan petunjuk langkah berikutnya dan progres `diputar 3/5`.

### Gestur
- **Pilih cabang**: ketuk kartu jalan lain → tuas wesel berayun, rel biru muncul, pemutaran otomatis mulai (berhenti ±1 detik di tiap titik pisah). Ketuk kartu yang sama = putar ulang dari awal. Ganti cabang = dunia baru diputar; cabang yang sudah dilihat ditandai.
- **Geser waktu**: seret di mana pun pada rel (pointer capture; `touch-action: pan-y` agar halaman tetap bisa digulir), lepas → jarum melenting ke segmen terdekat. Keyboard: fokus rel (`role=slider`) lalu ← → / Home / End.
- **Putar / Jeda**: tombol di atas rel.
- **Ambil pelajaran**: ketuk satu penanda pelajaran yang terbuka (ketuk lagi untuk melepas) atau tulis sendiri.
- **Simpan**: tahan (HoldToCommit, juga tahan Enter/Spasi).

### State
Belum ada cabang (rel biru samar, "pilih jalan yang tak diambil…") → cabang diputar (jarum bergerak, titik pisah & pelajaran terbuka satu per satu) → diputar sampai akhir (siap bila pelajaran dipilih) → disimpan (stempel bunyi, animasi rel berhenti, chip delta akhir + pelajaran tampil di footer, tombol Ulangi).

`require_full_replay: true` (bawaan) mewajibkan jarum pernah mencapai segmen terakhir; `false` membolehkan menyimpan lebih awal (delta diambil di segmen terjauh yang dilihat).

### Umpan balik & juice
`tick` di tiap batas segmen, `spark` + haptic di titik pisah, `up` saat pelajaran terbuka, `whoosh` saat ganti dunia, `lift` saat memilih pelajaran, `stamp` saat disimpan. Pegas framer-motion untuk tuas wesel, bentuk rel (celah berubah saat ganti cabang), lentingan jarum, catatan pelajaran (wm-pop), bendera berkibar (wm-flag), garis berjalan rel biru (wm-march), cincin token biru berputar.

### Ponsel (390 px)
Persimpangan menjadi baris geser horizontal; rel 204 px tinggi dengan label waktu tetap terbaca (SVG 1:1 piksel, bukan diskalakan); papan selisih 2 kolom tepat di bawah rel; kartu dua dunia bertumpuk; pelajaran satu kolom; tombol tahan selalu di footer.

### Aksesibilitas
Rel = `role="slider"` dengan `aria-valuetext` berisi waktu + judul segmen kedua dunia; cabang & pelajaran = `radiogroup`/`radio` dengan `aria-checked`; pelajaran terkunci `aria-disabled`; batang metrik `role=img` dengan nilai nyata & lain; pengumuman `aria-live` untuk titik pisah, pilihan, penyimpanan. `prefers-reduced-motion`: pemutaran melompat per segmen tanpa tween, animasi kabut/garis berjalan/bendera/putaran dimatikan.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'alternate-timeline', label, kicker, title, prompt,
  // Parameters
  reveal_mode: 'replay' | 'forecast',     // forecast hanya mengganti salinan (Ramalan, Rencanamu)
  require_full_replay: true,
  allow_custom_takeaway: true,
  // Content
  delta_metrics: [{ id, label, unit, min, max, invert?, decimals? }],
  fork_label: 'Jam 0',                    // label titik keputusan
  timeline: [{ id, label }],              // sumbu waktu bersama, N segmen
  baseline: { <metric_id>: number },      // nilai bersama di titik keputusan
  committed_choice: {
    id, kicker?, label, summary?,
    segments: [{ title, text, metrics: { <metric_id>: number } }]   // timeline_segment × N
  },
  alternate_choices: [{
    id, kicker?, label, summary?,
    certainty_level: 'deterministic' | 'likely' | 'speculative' | 0..1,
    segments: [{ title, text, metrics, divergence?: 'poin penjelasan titik pisah' }],
    lesson_markers: [{ id, at: '<timeline id>' | index, text }]
  }]
}
```
Metrik yang tidak diisi di sebuah segmen membawa nilai sebelumnya. Platform menghitung sendiri celah antar-rel, kabut, dan delta.

## 5. Keluaran (skema)

```json
{
  "module_type": "alternate_timeline",
  "feature_type": "experimental_candidate",
  "action_data": {
    "committed_choice_id": "freeze_scope",
    "viewed_alternate_id": "split_team",
    "observed_deltas": [
      { "metric": "speed", "value": 18 },
      { "metric": "stability", "value": -24 },
      { "metric": "scope", "value": 18 },
      { "metric": "morale", "value": -12 }
    ],
    "user_takeaway": "Tim yang dipecah lebih cepat, tapi menaikkan risiko koordinasi.",
    "takeaway_source": "lesson_marker",
    "lesson_marker_id": "coordination_risk",
    "certainty_level": "likely",
    "replayed_to": "launch",
    "divergence_points_seen": 3,
    "alternates_viewed": ["split_team"]
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Empat field pertama persis Confluence; `observed_deltas.value` = dunia lain − kenyataan pada segmen terakhir yang dilihat. Field sesudahnya adalah tambahan platform (sumber pelajaran, kepastian, sejauh mana diputar, cabang yang sempat dilihat) untuk arena/world model menyesuaikan prompt berikutnya. `onChange` (opsional) mengirim objek yang sama dengan `partial: true` selama belum siap.

## 6. Contoh konten di repo
- `src/experience/content/alternate-timeline/platform.js` — placeholder (Opsi X vs Cabang A *likely* / Cabang B *speculative*, Metrik α–γ, T+1…T+5).
- `src/experience/content/alternate-timeline/rilis.js` — produk/tim: bekukan scope vs pecah tim (hasil akhir persis contoh Confluence: kecepatan +18, stabilitas −24) atau sewa kontraktor (spekulatif).
- `src/experience/content/alternate-timeline/konvoi.js` — logistik kemanusiaan: konvoi obat lewat pesisir vs celah gunung (BBM +22, bahaya +22, muatan −10) atau tunda 12 jam.

## 7. Peta kode
- `src/experience/modules/alternate-timeline/manifest.js` — manifest registry.
- `Surface.jsx` — state, waktu (tween, autoplay berhenti di titik pisah), pemilihan cabang & pelajaran, komit, footer.
- `Rails.jsx` — rel kembar SVG: celah divergensi, kabut kepastian, titik pisah, bendera, wesel, jarum, seret & keyboard.
- `Parts.jsx` — Persimpangan, pembaca dua dunia, papan selisih, penanda pelajaran.
- `model.js` — normalisasi pack, interpolasi metrik, sebaran/kabut, delta, skema keluaran.
- `alternate-timeline.css` — meja, kartu cetak-biru, kertas biru berkabut, callout, catatan pelajaran.

## 8. Batasan & pertanyaan terbuka
- Dunia lain adalah data dari world model; platform tidak mensimulasikan ulang. Kepastian hanya divisualkan (kabut), tidak mengubah angka.
- Semua cabang harus memakai sumbu waktu yang sama (`timeline`). Cabang dengan horizon berbeda perlu dinormalisasi oleh pengisi konten.
- Membandingkan dua cabang alternatif satu sama lain (bukan terhadap kenyataan) belum didukung; satu cabang diputar dalam satu waktu.
- `reveal_mode: 'forecast'` baru mengganti salinan; aturan "jangan bocorkan jawaban sebelum memutuskan" tetap tanggung jawab arena.
- Refleksi bebas belum divalidasi kualitasnya; arena bisa meminta Text Input bila butuh refleksi lebih panjang.
- Menyeret cepat ke ujung rel membuka semua pelajaran sekaligus; bila backend butuh bukti "menonton", gunakan `divergence_points_seen` dan `replayed_to`.
