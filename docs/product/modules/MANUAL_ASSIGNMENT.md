---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Manual Assignment"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223340/Manual+Assignment
    confluence_version: 5
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Papan Regu — desain platform untuk Manual Assignment

Modul `manual-assignment` (module_type `manual_assignment`, kind `input`, status `defined`, urutan 27). Nama desain: **Papan Regu**. Bisa dipasang di dok keputusan arena (`dock: true`).

## 1. Peran & mekanisme (dari Confluence)

Manual Assignment dipakai ketika user **membagi, mengalihkan, atau menukar peran, tugas, beban, resource, atau tanggung jawab** antar beberapa aktor (user, teammate, bot, unit, department, worker, service, resource node). Primitive-nya:

```
actors + tasks/resources -> assign/reassign/swap -> validate workload and constraints
```

Field logika: `actors`, `assignables`, `capacity`, `constraints` (skill, lokasi, waktu, dependency, fairness, conflict), `assignment_state` (mapping aktor ↔ assignable), `swap_rule` (boleh ditukar setelah komit?). Aksi user: assign, reassign, swap, split, lock assignment, inspect capacity.

Batas: bukan Drag and Drop (intinya perubahan tanggung jawab antar aktor, bukan gestur seret) dan bukan Auto Assignment (di sini user yang membagi; Auto Assignment dihasilkan sistem lalu ditinjau). Keduanya satu keluarga visual (papan aktor, tabung beban, token peran), tetapi modul ini berdiri sendiri.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Matriks aktor × tugas | Tabel centang, satu sel = satu penugasan | Padat, presisi | Terasa seperti spreadsheet; beban dan keadilan harus dihitung di kepala; buruk di 390 px |
| B. Kolom kanban per aktor | Kartu tugas diseret antar kolom | Familiar | Tidak memperlihatkan kapasitas/overload; tukar dan belah tidak punya bentuk; mirip Drag and Drop |
| **C. Papan regu (dipilih)** | Tiap aktor = stasiun dengan medali, lampu, dan **tabung beban** berisi balok; tugas = token kertas berlabel berat; rak "belum dibagi" di tepi dekat | Beban terlihat fisik (balok menumpuk, luapan merah melewati garis batas); setiap stasiun langsung menjawab "muat / pas / lebih / ditolak" saat token diangkat; tukar dan belah adalah gestur nyata; keadilan tim terlihat sebagai skyline + level | Lebih banyak elemen per layar; perlu tata letak ponsel tersendiri |

C dipilih karena mengubah "siapa memegang apa" menjadi **konsekuensi yang terlihat sebelum komit**: mengangkat token menyalakan jawaban di semua stasiun, mengarahkan ke satu stasiun menampilkan balok hantu di tabung tujuan, potongan putus-putus di tabung asal, batang hantu di skyline, dan angka keadilan `47% → 66%`. Mekanisme dan nama field keluaran Confluence dipertahankan; tambahan (belah, menyatu otomatis, target keadilan) memperkaya tanpa mengubah skema.

## 3. Desain

### Anatomi layar
- **HUD**: skyline (satu batang per aktor, garis putus-putus = 100% kapasitas, warna = status), **Keadilan beban** (indeks Jain atas utilisasi, 0–100%) dengan level gradasi, garis target bila ada aturan `fairness`, dan penghitung *Belum dibagi · Kelebihan · Pelanggaran · Tukar*.
- **Ticker**: satu kalimat serif yang menceritakan langkah terakhir (`Migrasi skema → Yoga (dari Raka) · 5/5 poin · keadilan 88→98%`), peringatan lunak (⚠) atau penolakan (merah).
- **Stasiun aktor**: medali (bentuk = jenis, milik platform: orang bulat, bot persegi, unit segi enam; glyph = konten), lampu (redup · hijau · kuning ≥ 90% · merah berkedip saat lebih), peran + nama, angka `beban/kapasitas`, **tabung beban** (balok per token, garis batas, luapan berarsir merah), chip skill, catatan, nampan token. Gelembung isu "kewalahan +2" muncul saat lebih beban.
- **Token**: kertas krem, glyph resmi, label, tag berat mono; "bagian" untuk potongan; gembok untuk token terkunci; strip kiri kuning/merah bila melanggar aturan lunak/keras; ikon ⇄ pada token stasiun lain saat sedang mengangkat (tanda bisa ditukar).
- **Rak** (belum dibagi): baris token di tepi dekat meja; saat mengangkat berubah jadi bilah aksi: *[token · berat] [Bagi dua] [Ke rak] [×]*.

### Tata bahasa / gestur
- **Angkat**: ketuk token, atau mulai menyeret (mouse/pen; sentuh: seret ke atas dari rak). Semua stasiun memasang label di tepi atas: `muat 5/6`, `pas 6/6`, `lebih +2`, `⚠` (aturan lunak), `ditolak` (aturan keras, stasiun berarsir + alasan).
- **Taruh (assign/reassign)**: ketuk stasiun atau lepas di atasnya.
- **Tukar (swap)**: angkat token milik aktor A, lalu ketuk/lepas di atas token milik aktor B — keduanya bertukar dengan animasi pegas. Dari rak, mengetuk token aktor = menugaskan ke aktor itu.
- **Belah (split)**: token `splittable` → *Bagi dua*; satu bagian tetap, bagian lain langsung terangkat. Bagian dari tugas yang sama yang bertemu lagi di satu tempat **menyatu otomatis**.
- **Lepas tugas**: *Ke rak*, tombol 0/Backspace, atau lepas di rak.
- **Inspect capacity**: ketuk stasiun tanpa mengangkat → ticker membacakan beban, skill, catatan, dan pelanggaran.
- **Kunci (lock assignment)**: tahan tombol (HoldToCommit). Keyboard: 1–9 = taruh di stasiun ke-n, 0 = ke rak, S = bagi dua, Esc = batal angkat.

### State
Awal (dari `assignment_state`, bisa sudah timpang atau melanggar aturan keras) → mengangkat (label muat/ditolak di semua stasiun; hover = pratinjau) → siap (semua terbagi bila `require_all`, tanpa pelanggaran keras, tanpa lebih bila `allow_overload: false`) → **terkunci** (cap "Terkunci", tiap stasiun bereaksi: *siap · penuh, aman · kewalahan · berisiko · menganggur*, ringkasan keadilan/pindah/tukar di footer). Bila siap tetapi ada lebih beban/risiko lunak, tombol tetap aktif dengan catatan kuning "— tetap bisa dikunci".

### Umpan balik & juice
Balok tabung tumbuh dengan pegas, luapan merah bercahaya, lampu berkedip saat lebih, medali stasiun yang muat bergoyang pelan saat token diangkat, guncang + `thud` + getar saat ditolak, `lift/drop/swipe/spark/up/alarm/stamp` untuk angkat/taruh/tukar/belah/menyatu/kelebihan baru/kunci, haptic pendek.

### Ponsel (390 px)
Stasiun bertumpuk satu kolom (ringkas: medali 34 px, token membungkus dua per baris), HUD dua baris. **Rak + bilah aksi + tombol tahan di footer** (zona jempol): ketuk tugas di rak → gulir → ketuk orang. Rak bergeser horizontal; seret vertikal dari rak juga bisa. Token di nampan hanya ketuk (agar halaman tetap bisa digulir).

### Aksesibilitas
Stasiun = `role=group`, kepala stasiun = tombol dengan label lengkap (beban, kapasitas, dan hasil "taruh di sini": muat/akan kelebihan/ditolak + alasan/risiko). Token = tombol dengan `aria-pressed` (terangkat), label berisi berat, satuan, pemegang, skill yang dibutuhkan, status kunci. Tabung = `role=img` dengan nilai dan pratinjau. Ticker `aria-live=polite`. Shortcut angka/0/S/Esc. `prefers-reduced-motion` mematikan animasi tata letak, guncang, dan kedip.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'manual-assignment', label, kicker, title, prompt, hint?,
  // Parameters
  unit: 'poin' | 'jam' | 'ton' | …,           // satuan beban
  require_all: true,                            // semua assignable harus punya pemegang sebelum kunci
  allow_overload: true,                         // false → tidak bisa dikunci selama ada yang lebih
  swap_rule: { after_commit: 'locked' | 'swap', max_swaps?: n, note? },
  // Content
  actors: [{ id, name, role?, kind?: 'person' | 'bot' | 'unit', glyph?: '<kunci set resmi>', skills?: [], note? }],
  capacity: { <actor_id>: number },             // (fallback: actors[].capacity)
  assignables: [{ id, label, kicker?, glyph?, load, requires?: [skill], splittable?: true | maxParts, hint? }],
  // Rules
  constraints: [
    { type: 'skill', hard?: bool },                                   // requires ⊆ skills
    { type: 'block', actor_id, assignable_id | assignable_ids, hard?, reason },   // lokasi/waktu/ketersediaan
    { type: 'conflict', ids: [a, b], hard?, reason },                 // tidak boleh di satu aktor
    { type: 'together', ids: [a, b], reason },                        // sebaiknya satu aktor (lunak)
    { type: 'fairness', min: 0.8 },                                   // target indeks keadilan
  ],
  assignment_state?: { <actor_id>: [assignable_id…] } | { <assignable_id>: actor_id } | [{ actor_id, assignable_id, load }],
  locked_ids?: [assignable_id…],                // penugasan yang tidak boleh dipindah
}
```
Aturan `hard: true` menolak penempatan (dan, bila sudah ada di state awal, memblokir kunci sampai diperbaiki); aturan lunak hanya ditandai dan dilaporkan. Kapasitas selalu lunak kecuali `allow_overload: false`.

## 5. Keluaran (skema)

```json
{
  "module_type": "manual_assignment",
  "feature_type": "manual_assignment",
  "action_data": {
    "assignments": [
      { "actor_id": "raka", "assignable_id": "api", "load": 5 },
      { "actor_id": "sari", "assignable_id": "regr", "load": 2 },
      { "actor_id": "ci", "assignable_id": "regr", "load": 2 }
    ],
    "over_capacity_actor_ids": [],
    "swap_count": 0,
    "confirmed": true,
    "reassign_count": 3,
    "unassigned_ids": [],
    "split_ids": ["regr"],
    "violations": [],
    "fairness_index": 0.98
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Empat field pertama persis dari Confluence. Tambahan: `reassign_count` (pindah antar aktor), `unassigned_ids`, `split_ids` (assignable yang dibelah; satu entri `assignments` per bagian), `violations` (`{ rule, actor_id, assignable_ids, hard }`, aturan lunak yang diterima user), `fairness_index` (Jain atas utilisasi aktor berkapasitas > 0). Mode dok: `onChange` mengirim objek yang sama dengan `partial: true` selama belum siap; `onPreview` mengirim hasil pratinjau langkah yang sedang diarahkan (`confirmed: false`).

## 6. Contoh konten di repo
- `src/experience/content/manual-assignment/platform.js` — placeholder (Aktor A–D: orang, orang, bot, unit; Tugas 1–7), Aktor A kelebihan, satu token terkunci, satu bisa dibelah, contoh semua jenis aturan, tukar 1× setelah komit.
- `src/experience/content/manual-assignment/sprint.js` — tim produk: H-2 demo, Raka kewalahan dan me-review migrasinya sendiri (bentrok keras), Rilis Jumat di Dina yang cuti (blok keras), uji regresi bisa dibelah, satuan poin.
- `src/experience/content/manual-assignment/armada.js` — rantai pasok: truk berpendingin mogok (kapasitas 0, muatan meluap), rantai dingin = skill keras, tronton dilarang masuk kota, vaksin tak boleh sebak dengan semen, satuan ton.

## 7. Peta kode
- `src/experience/modules/manual-assignment/manifest.js` — manifest registry.
- `Surface.jsx` — tata bahasa angkat/taruh/tukar/belah, seret, keyboard, pratinjau hover, label muat per stasiun, mode lab/dok, komit.
- `model.js` — normalisasi pack (`capacity` peta atau per aktor, tiga bentuk `assignment_state`), turunan beban/status/pelanggaran/keadilan, `tryMove`, `trySplit`, penyatuan bagian, skema keluaran.
- `Parts.jsx` — token, medali, tabung beban, label muat, HUD (skyline, level keadilan, penghitung).
- `manual-assignment.css` — meja, stasiun, tabung, token, rak, gelembung, cap.

## 8. Batasan & pertanyaan terbuka
- `swap_rule.after_commit` saat ini hanya ditampilkan (chip header dan ringkasan). Fase "setelah komit, hanya tukar n×" perlu arena membuka ulang modul dengan state terkunci; belum diimplementasikan.
- Kapasitas satu dimensi (satu satuan beban). Aktor dengan beberapa jenis kapasitas (jam + kendaraan) butuh beberapa tabung atau modul lain.
- Belah selalu menjadi dua bagian sama besar (minimal 0,5); pembagian proporsional bebas belum ada.
- Keadilan memakai utilisasi relatif kapasitas; aktor berkapasitas 0 (mis. truk mogok) dikecualikan. Konten yang menganggap keadilan berbeda (mis. jumlah tugas, bukan beban) harus mengirim `load` yang sesuai.
- Di ponsel dengan banyak aktor, stasiun di atas bisa tergulir keluar saat memilih dari rak; perlu uji apakah gulir otomatis ke stasiun yang "muat" membantu.
