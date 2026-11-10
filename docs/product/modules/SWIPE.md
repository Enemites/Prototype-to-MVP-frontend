---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Swipe"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387138/Swipe
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Swipe — "Meja Sortir"

Modul input `swipe` (kind `input`, order 23, dock: ya). Nama desain: **Meja Sortir**. Kode di `src/experience/modules/swipe/`, paket konten di `src/experience/content/swipe/`.

## 1. Peran & mekanisme (dari Confluence)

Swipe adalah feature input untuk **keputusan eliminasi, penggantian, atau triage cepat**. User tidak memilih dari daftar, tetapi memutuskan *nasib* satu item: dibuang, dipertahankan, diganti, ditunda, atau diarahkan ke kategori.

Primitif modular: `item appears -> user classifies/removes/replaces -> next item appears`. Swipe bukan animasi kartu. Mekanisme intinya adalah **elimination decision**.

Field wajib menurut Confluence: `items`, `actions`, `direction_map` (arah punya arti stabil), `consequence_map` (akibat tiap aksi pada tiap item), `reversibility` (bisa dikembalikan sebelum commit?) dan `queue_state` (berikutnya / tersisa / sudah diproses).

Aksi user: inspect item, swipe/remove, swipe/keep, swipe/replace, undo before confirm, commit processed items. Kalau keputusan irreversibel, UI harus membedakan swipe sementara dari commit final.

Batas: tidak cocok untuk analisis panjang atau elemen yang saling bergantung kuat (pakai Flow atau Drag and Drop). Berbeda dari Selection, karena Swipe memproses **antrean**, sedangkan Selection memilih dari opsi yang stabil.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| A. Tumpukan kartu ala Tinder (legacy `SwipeDeck.jsx`) | Kartu digeser kiri/kanan, label arah di tepi | Familiar dan cepat | Hanya 2 arah yang terasa. Tujuan kartu tak terlihat dan hilang begitu dilempar. Akibat baru muncul sesudah keputusan, dan rasanya seperti "menjawab soal" |
| B. Ban berjalan (conveyor) | Item lewat di ban, user menarik tuas ke jalur | Terasa seperti simulasi pabrik, ada tekanan waktu | Tekanan waktu bukan bagian kontrak. Sulit dibaca di 390px dan sulit diakses keyboard |
| **C. Meja sortir diorama (dipilih)** | Satu kartu kertas di tengah meja. Tiap aksi = **objek 3/4 di tepi arahnya** (peti, penghancur, mesin tukar, rak tunda, tabung kirim). Kartu yang dilempar mendarat dan **tetap terlihat di dalam objek** | Arah = tempat fisik, jadi `direction_map` terasa stabil. Akibat tampil *sebelum* lepas (lampu objek, busur pratinjau, arsir di neraca). Hasil triase terbaca setelah commit (isi tiap laci). Kapasitas laci terlihat sebagai pip | Lebih banyak aset SVG yang harus dirawat platform |

C dipilih karena memenuhi tiga tuntutan sekaligus: **konsekuensi dipratinjau** (ghost sebelum lepas), **konsekuensi terlihat di tempat** (kartu menumpuk di laci, neraca bergeser), dan **content-agnostic**. Konten hanya memilih *kata kerja* (`keep/discard/replace/defer/route`), sedangkan objeknya digambar platform.

## 3. Desain

### Anatomi layar
1. **Neraca** (atas): satu tabung per metrik. Isi = nilai sesudah kartu mendarat, arsir = pratinjau lemparan yang sedang dicondongkan, garis tipis = titik awal. Hijau/merah dihitung dari `better` (up/down), bukan dari konten.
2. **Meja sortir** (`sw-desk`, papan hangat #2c2622): grid 3×3. Objek aksi ada di atas/kiri/kanan/bawah sesuai arah, dan kartu teratas di tengah. Di bawahnya tumpukan antrean yang menampilkan sekilas butir berikutnya.
3. **Garis pratinjau** di bawah kartu: arah + nama aksi + kalimat akibat + cip delta per metrik.
4. **Rel**: tombol Urungkan (atau gembok "Final"), struk progres (satu pil per butir, diwarnai sesuai aksinya), petunjuk tombol.
5. **Footer**: `CommitBar` (tahan untuk mengunci batch).

### Grammar gestur
- **Seret kartu**: kartu miring sesuai jarak. Setelah melewati ambang 26px, laci di arah itu menyala, busur putus-putus menunjukkan lintasan, stempel aksi muncul di tengah kartu, dan neraca menampilkan arsir.
- **Lepas melewati garis** (jarak atau kecepatan): kartu terlempar melengkung ke mulut objek, mendarat, dan objek menghitung (×n / pip). Kartu berikutnya naik dari tumpukan.
- **Ketuk objek** = lempar ke sana (alternatif tanpa seret). **Ketuk kartu** = balik ke sisi detail (fakta + alternatif pengganti).
- **Laci penuh** (`capacity`): kartu memantul kembali, stempel "PENUH".
- **Urungkan**: kartu terakhir terbang *keluar* dari lacinya kembali ke tumpukan (`undo_count` bertambah).
- **Tahan untuk mengunci**: batch dikirim. Kalau `reversibility: false`, setiap lemparan langsung final (stempel bertanda "FINAL", tombol urungkan menjadi gembok, dengan catatan di footer).

### State
`idle` → `lean(arah, armed?)` → `inflight` (animasi lempar) → `landed` → … → `empty` (semua diproses) → `locked`. Selain itu ada `flipped` (detail) dan `bounce` (laci penuh).

### Umpan balik & juice
Kemiringan pegas, lampu objek per kata kerja, busur pratinjau, stempel ala cap karet, lemparan melengkung dengan sudut akhir acak, kertas menumpuk di dalam peti/rak, angka delta naik dari objek. Suara: `sfx.lift` (angkat), `tick` (ambang), `swipe/drop` (lempar), `down` (pantul), `commit`. Ditambah `haptic` pada setiap langkah.

### Ponsel (390px)
Grid meja menyempit (kolom samping 58px, objek mengecil). Kartu tetap di zona jempol. Ketuk laci sebagai alternatif lempar. Di layar lebar (≥640px), laci atas/bawah tampil mendatar (gambar di samping label) supaya seluruh meja muat dalam satu layar 1440×900.

### Aksesibilitas
Kartu `role=button` dengan `aria-roledescription`. Tombol panah ← → ↑ ↓ melempar, `I`/Enter membalik, `Z` mengurungkan. Objek laci adalah tombol dengan label aksi + arah + jumlah. Garis pratinjau memakai `aria-live`. `prefers-reduced-motion`: tanpa miring, tanpa busur, lemparan dipersingkat.

## 4. Kontrak paket konten (AI-side schema)

Paket konten adalah **data murni** (tanpa warna, bentuk, atau kode). AI hanya mengisi nilai:

| Kategori | Field | Isi |
| --- | --- | --- |
| Parameters | `direction_map` | `{ right|left|up|down: action_id }`. Tanpa ini, arah diambil dari kata kerja (keep → kanan, discard → kiri, replace/route → atas, defer → bawah) |
| | `reversibility` | `true` = undo boleh sampai commit; `false` = setiap lemparan final |
| | `queue_state` | `{ visible: n kartu terlihat di tumpukan, processed: [{item_id, action}] yang sudah diproses sebelumnya }` |
| | `meters` | `[{ id, label, unit?, start, min, max, better: 'up'|'down' }]` |
| Content | `kicker`, `title`, `prompt` | Teks layar |
| | `actions` | `[{ id, label, verb: keep|discard|replace|defer|route, hint?, capacity? }]` |
| | `items` | `[{ id, label, meta?, description, facts?: [{label, value}], replacement?: {label, description} }]` |
| Rules | `consequence_map` | `{ [item_id]: { [action_id]: { effects: { [meter_id]: delta }, note } } }` |
| | `rules` | `{ require_all: bool }` (semua butir harus diproses sebelum commit) |

Kompatibel dengan payload arena (`sim/scenarios.js` → `swipeDecision`): `{prompt, actions[{id,label,dir,tone}], items[{…, forecast}], reversibility}`. Fungsi `normalize()` memetakan `dir` → `direction_map`, `tone` → kata kerja, dan `items[].forecast[action].vitals` → `consequence_map`. Kalau `meters` tidak ada, metrik disimpulkan dari kunci efek dan nilai awal diambil dari `vitals` arena.

## 5. Keluaran (skema)

```json
{
  "module_type": "swipe",
  "feature_type": "swipe",
  "action_data": {
    "processed_items": [{ "item_id": "x", "action": "<action_id>" }],
    "undo_count": 0,
    "confirmed": true
  },
  "captured_at": "ISO timestamp"
}
```

`action` berisi id aksi dari paket. Kata kerja kanoniknya (`keep|discard|replace|defer|route`) dideklarasikan di `actions[].verb`. Di mode `dock`, isi `action_data` juga disalin ke level atas (resolver arena membacanya di sana). `onChange` mengirim `partial: true` selama `require_all` belum terpenuhi, dan `onPreview` mengirim keluaran hipotetis saat kartu dicondongkan.

## 6. Contoh konten di repo

| Paket | Domain | Yang ditunjukkan |
| --- | --- | --- |
| `swipe-platform` | Tanpa konten (Butir 1…6, Metrik A/B/C) | 4 arah, kapasitas laci simpan 3, alternatif pengganti, undo |
| `swipe-keamanan` | Pusat operasi keamanan (izinkan/blokir/karantina permintaan) | 3 arah (tanpa atas), `reversibility: false` → setiap lemparan final, kapasitas karantina 2 |
| `swipe-produk` | Potong rilis produk (tahan/buang/versi ringan/nanti) | 4 arah dengan label domain, efek pada beban tim / nilai / risiko rilis |

## 7. Peta kode

| File | Isi |
| --- | --- |
| `modules/swipe/manifest.js` | Registrasi modul (id, tipe `swipe`, paket, `dock: true`) |
| `modules/swipe/Surface.jsx` | Meja, kartu teratas (seret/balik), kartu terbang, neraca, rel, commit, mode lab/dock |
| `modules/swipe/Bins.jsx` | Objek diorama per kata kerja (peti, penghancur, mesin tukar, rak tunda, tabung kirim) + titik mulut lemparan |
| `modules/swipe/Ledger.jsx` | Neraca metrik dengan arsir pratinjau |
| `modules/swipe/normalize.js` | Paket Lab / payload arena → satu model. Pemetaan kata kerja → arah & visual |
| `modules/swipe/swipe.css` | Gaya modul (prefiks `sw-`) |
| `content/swipe/*.js` | Paket platform + dua contoh domain |

## 8. Batasan & pertanyaan terbuka

- Kata kerja `route` hanya menyediakan **satu** tabung kirim. Untuk "arahkan ke salah satu dari banyak kategori", Drag and Drop lebih tepat. Perlu keputusan apakah Swipe boleh punya lebih dari 4 arah (diagonal).
- `replace` saat ini mencatat aksi saja. Butir pengganti (`replacement`) tidak masuk antrean sebagai item baru. Perlu dipastikan apakah backend mengharapkan `replacement_id` di keluaran.
- `undo_count` dihitung per sesi modul. Pada mode irreversibel nilainya selalu 0.
- Di ponsel, header Lab + banner mode platform mendorong meja ke bawah lipatan. Di arena (mode dock) tidak ada header.
- Bug yang sudah diperbaiki (dicatat untuk regresi): framer `onTap` terpicu setelah `onDragEnd` pada pointer-up yang sama, sehingga kartu berikutnya ikut terbalik. Sekarang ketukan dalam 250 ms setelah seret/lempar diabaikan.
