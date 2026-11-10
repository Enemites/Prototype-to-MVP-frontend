---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Drag and Drop"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354390/Drag+and+Drop
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Drag and Drop — "Papan Gelar"

Modul input `drag_and_drop` (folder `drag-drop`, kind `input`, order 24, dock: ya). Nama desain: **Papan Gelar** (dari *gelar* = menggelar pasukan/sumber daya). Kode di `src/experience/modules/drag-drop/`, paket konten di `src/experience/content/drag-drop/`.

## 1. Peran & mekanisme (dari Confluence)

Drag and Drop adalah feature input untuk **koordinasi, alokasi, penempatan, pengelompokan, atau pembagian** elemen ke target. Gestur bukan yang mendefinisikannya. Mekanisme intinya adalah memindahkan *entity* ke zone, slot, actor, container, timeline, atau target untuk **mengubah state arena**.

Primitif modular: `items + targets -> place/move/group -> validate allocation`. Sistem menilai **kecocokan, konflik, kapasitas, dan konsekuensi** penempatan.

Field wajib: `items`, `targets`, `capacity`, `compatibility`, `conflicts`, `placement_effects`, `snap_rule` (wajib masuk slot atau bebas dalam area).

Aksi user: drag item to target, move between targets, remove from target, group items, split items, inspect target capacity, confirm placement.

Batas: Drag and Drop mengubah **lokasi/target/kategori**, sedangkan Flow mengubah **struktur hubungan**. Kalau yang berubah adalah *tanggung jawab* aktor terhadap tugas, itu Manual Assignment, meskipun UI-nya memakai drag.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kelebihan | Kekurangan |
| --- | --- | --- | --- |
| A. Papan kanban (legacy `CrewBoard.jsx`) | Kolom zona, chip orang diseret antar kolom | Sederhana, familiar | Terasa seperti formulir/papan tugas. Kapasitas hanya angka. Tidak ada kecocokan/konflik sebelum lepas. Akibat baru terlihat setelah resolve |
| B. Peta bebas (sandbox) | Pion diletakkan di mana saja pada peta, efek dihitung dari jarak | Paling "simulasi" | Butuh geometri dari konten (melanggar pemisahan platform/konten). Sulit di 390px. Sulit dibuat aksesibel |
| **C. Meja diorama dengan petak bersoket (dipilih)** | Tiap target = **petak 3/4 yang ditinggikan** dengan objek per `kind` di belakangnya dan **satu soket per unit kapasitas**. Tiap item = **koin krem** di baki cadangan (bertumpuk ×n bila `quantity` > 1) | Kapasitas jadi fisik (soket kosong). Kecocokan/konflik/penuh terbaca dari **lampu tiap petak saat koin di tangan**. Neraca menampilkan arsir bayangan sebelum lepas. Akibat muncul di kaki petak setelah lepas. Konten hanya memberi `kind` semantik, gambar milik platform. `snap_rule: free` tetap didukung (area bertitik di dalam petak) | Petak dengan kapasitas sangat besar (>12) butuh tampilan ringkas (lihat batasan) |

C dipilih karena menjawab tuntutan "konsekuensi dipratinjau dan terlihat di tempat" tanpa meminta konten mengirim geometri, warna, atau gambar, dan tetap bisa dipakai dengan jempol, keyboard, dan pembaca layar.

## 3. Desain

### Anatomi layar
1. **HUD (lengket di atas)**: panel instrumen berisi meter (isi = sekarang, arsir = bayangan satu unit yang sedang dipegang, garis = titik awal, hijau/merah dari `better`) dan **garis ramalan**: `Item → Target · CIP KECOCOKAN · ±delta per metrik · alasan`.
2. **Meja** (#2c2622): grid petak (desktop hingga 4 kolom, ponsel 2 kolom; petak ganjil terakhir melebar). Setiap petak berisi:
   - **objek diorama** sesuai `kind` yang mencuat di tepi atas (zone → tiang bendera, container → depo, actor → meja kerja + layar, lane → konveyor + palang, location → menara suar di petak heks, slot → rak, category → lemari laci), dengan lampu;
   - nama + petunjuk, nomor pintas (1–9), dan **n/kapasitas**;
   - **ranjang**: soket (slot) atau area bertitik (free);
   - **kaki**: akibat yang sedang dihasilkan petak ini (cip delta per metrik), bonus ambang (`n/min_units` → hijau saat aktif), atau peringatan bentrok;
   - gelembung **!** untuk target `urgent` yang masih kosong.
3. **Baki cadangan (lengket di bawah, zona jempol)**: koin per item, tumpukan ×n, label + meta, tombol Urungkan dan Kosongkan.
4. **Footer**: `CommitBar` (tahan untuk mengunci penempatan) dengan hint aturan dan catatan jumlah penempatan bentrok.

### Grammar gestur
- **Angkat** (seret >6px): koin terangkat (skala 1.14, bayangan panjang) dan mengikuti pointer dengan **pegas**, miring sesuai kecepatan. Di layar sentuh, koin diangkat 34px di atas jari supaya tetap terlihat. Di tempat asalnya tertinggal cincin putus-putus.
- **Selama di tangan**: setiap petak memasang cip & lampu `Cocok` / `Bisa` / `Kurang cocok` / `Tidak bisa` / `Penuh` / `Bentrok`. Petak yang dilewati terangkat, berpendar sesuai nadanya, dan **menarik koin 34% ke soket kosong berikutnya** (magnet). Soket itu berputar putus-putus.
- **Lepas di petak**: koin melenting masuk soket dari titik lepas. Angka akibat naik dari petak, dan kaki petak + meter diperbarui. Kecocokan kuat diberi bunyi tambahan.
- **Ditolak** (penuh, atau `blocked` saat `block_incompatible`): petak berguncang, stempel "PENUH/DITOLAK", koin terbang kembali ke asal.
- **Bentrok** (`conflicts`): diizinkan, tetapi kedua koin diberi cincin + ikon petir, lampu petak berkedip merah, kaki petak menulis alasannya, dan penempatan dicatat di `invalid_placements`.
- **Pindah** = angkat koin dari soket ke petak lain. **Keluarkan** = bawa ke baki cadangan. **Split** = ambil satu unit dari tumpukan ×n ke petak berbeda. **Group** = beberapa unit/item di petak yang sama (keluaran digabung per item × target).
- **Ketuk-ketuk**: ketuk koin (terangkat, berpendar biru), lalu ketuk petak tujuan atau baki. Hover mouse pada petak saat koin terangkat juga memunculkan pratinjau.
- **Gulir tepi**: menahan koin di dekat tepi atas (di bawah HUD) atau bawah akan menggulir papan, sehingga petak yang tersembunyi bisa dicapai di ponsel.
- **Urungkan** (riwayat 30 langkah) dan **Kosongkan**. Lalu **tahan** untuk mengunci (stempel "Terkunci").

### State
`idle` → `hand(drag|tap)` → `hover(target, fit)` → `placed` / `bounced` / `returned` → … → `locked`. State transien: `bump` (1 dtk), `pulse` (1,7 dtk), `landing` (≤0,5 dtk).

### Ponsel (390px)
Dua kolom petak, objek lebih kecil di atas judul, soket 38px, hint maksimal 2 baris. HUD lengket di atas dan baki cadangan lengket di bawah, sehingga meter bayangan dan sumber koin selalu terlihat saat petak digulir. Label meter boleh dua baris.

### Aksesibilitas
Koin adalah `button` dengan label "Nama, meta, n unit — di Target. Enter untuk mengangkat." Saat koin terangkat, petak menjadi `role=button` (Enter/Spasi), tombol **1–9** menaruh ke petak ke-n, **0/Hapus/Backspace** mengembalikan ke cadangan, **Esc** batal, **Z** urungkan. Label petak memuat isi/kapasitas dan kecocokan. Garis ramalan memakai `aria-live`. `prefers-reduced-motion`: tanpa miring, tanpa lenting, soket tidak berputar.

## 4. Kontrak paket konten (AI-side schema)

Paket adalah **data murni**. AI hanya mengisi nilai:

| Kategori | Field | Isi |
| --- | --- | --- |
| Parameters | `parameters.snap_rule` | `'slot'` (wajib masuk soket) atau `'free'` (di mana saja dalam petak, posisi relatif disimpan) |
| | `meters` | `[{ id, label, unit?, start, min, max, better: 'up'|'down', digits? }]` (nilai dijepit ke min/max) |
| Content | `kicker`, `title`, `prompt` | Teks layar |
| | `items` | `[{ id, label, meta?, initials?, quantity? (unit, default 1), tags?: [] }]` |
| | `targets` | `[{ id, label, hint?, kind: zone|slot|actor|category|lane|container|location, urgent? }]` (`kind` hanya semantik, gambarnya milik platform) |
| Rules | `capacity` | `{ [target_id]: n }` (atau `targets[].capacity`). Tanpa nilai = tak terbatas |
| | `compatibility` | `[{ item_id? | tag?, target_id, fit: strong|ok|weak|blocked, note }]`. Prioritas: item > tag > aturan seluruh target. Default `ok` |
| | `conflicts` | `[{ items: [id, id, …], target_id?, note }]`: semua item tersebut tidak boleh sepetak (opsional hanya di target tertentu) |
| | `placement_effects` | Per unit: `{ target_id, item_id? | tag?, effects: { [meter_id]: delta }, note? }`. Ambang: `{ target_id, min_units, effects, note }` (bonus sekali saat petak berisi ≥ n unit) |
| | `rules` | `{ require_all?: bool, min_placed?: n, block_incompatible?: bool (default true) }` |
| | `placements` / `default_assignments` | Penempatan awal (opsional) |

Kompatibel dengan payload arena (`sim/scenarios.js` → `crewDecision`): `{prompt, items[{id,label,role,initials,quantity}], zones[{id,label,hint,capacity,tone}], default_assignments[{item_id,zone_id,quantity}]}`. `normalize()` membaca `zones` sebagai `targets`, `role` sebagai meta + tag, dan `tone: 'bad'` sebagai `urgent`. Kalau `kind` tidak ada, nilainya ditebak dari id/label (fallback `zone`).

## 5. Keluaran (skema)

```json
{
  "module_type": "drag_and_drop",
  "feature_type": "drag_and_drop",
  "action_data": {
    "placements": [{ "item_id": "resource_1", "target_id": "zone_a", "quantity": 1 }],
    "invalid_placements": [{ "item_id": "u2", "target_id": "ta", "quantity": 1, "reason": "conflict" }],
    "moves_count": 7,
    "confirmed": true
  },
  "captured_at": "ISO timestamp"
}
```

- `placements` digabung per item × target (split = satu item muncul di beberapa target).
- `invalid_placements[].reason`: `conflict` | `incompatible` (hanya saat `block_incompatible: false`) | `over_capacity` (hanya dari penempatan awal yang melebihi kapasitas).
- `moves_count` = jumlah aksi taruh/pindah/keluarkan/kosongkan, termasuk yang kemudian diurungkan (mengukur keraguan).
- Mode `dock`: isi `action_data` juga disalin ke level atas, ditambah `assignments: [{item_id, zone_id, quantity}]` untuk resolver arena yang ada. `onChange` mengirim `partial: true` sampai aturan terpenuhi, dan `onPreview` mengirim keluaran hipotetis (`confirmed: false`) saat koin melayang di atas petak.

## 6. Contoh konten di repo

| Paket | Domain | Yang ditunjukkan |
| --- | --- | --- |
| `drag-drop-platform` | Tanpa konten (Unit 1…5, Wilayah α / Wadah β / Aktor γ / Jalur δ) | Empat `kind`, kecocokan via tag & item, `blocked`, konflik Unit 2 × Unit 5, bonus ambang "Formasi lengkap", item ber-quantity 2 |
| `drag-drop-logistik` | Logistik bencana banjir (beras, air, obat, tenda, solar → posko / truk / perahu / gudang) | 13 unit yang harus **dibagi** (split), kapasitas ketat, beras `blocked` di perahu, konflik solar × beras, bonus "Dapur umum berdiri" |
| `drag-drop-tim` | Operasi tim startup (6 orang → padamkan server / selamatkan deal / istirahat) | `snap_rule: free`, id sama dengan payload arena `b4_crew`, konflik khusus target (CEO × DevOps di ruang server), `require_all` |

## 7. Peta kode

| File | Isi |
| --- | --- |
| `modules/drag-drop/manifest.js` | Registrasi modul (tipe `drag_and_drop`, paket, `dock: true`) |
| `modules/drag-drop/Surface.jsx` | HUD, petak, soket/area bebas, koin, baki, seret pointer + magnet + gulir tepi, ketuk-ketuk, keyboard, urungkan, commit, mode lab/dock |
| `modules/drag-drop/model.js` | Paket Lab / payload arena → model. Fungsi murni: `fitOf`, `clashWith`, `metersFor`, `targetFx`, `placementsOf`, `invalidOf` |
| `modules/drag-drop/Props.jsx` | Objek diorama per `kind` + lampu |
| `modules/drag-drop/drag-drop.css` | Gaya modul (prefiks `dd-`) |
| `content/drag-drop/*.js` | Paket platform + dua contoh domain |

## 8. Batasan & pertanyaan terbuka

- Kapasitas besar (>12 unit) atau tak terbatas tetap memakai soket (bertambah otomatis). Untuk alokasi ratusan unit (anggaran), Adjustable Bar lebih cocok, atau modul ini perlu mode "takaran".
- `group` dan `split` dibentuk implisit lewat unit. Belum ada aksi eksplisit "gabungkan dua item menjadi satu entitas baru".
- Timeline (`targets` berurutan dalam waktu) belum punya `kind` sendiri. Bisa ditambah sebagai `kind: 'lane'` berurutan atau `kind: 'slot'` bernomor.
- Konflik antar-tag belum didukung (hanya antar-item).
- Efek per unit bersifat aditif + bonus ambang. Interaksi non-linear (misalnya "efek hanya bila A dan B bersama") belum bisa dinyatakan selain lewat `conflicts`.
- Petak `role=button` hanya aktif saat koin terangkat lewat ketuk/keyboard. Pembaca layar mengumumkan perubahan lewat garis ramalan.
- Perlu keputusan backend: apakah `invalid_placements` juga harus memuat `note` (alasan teks) atau cukup `reason` kode.
