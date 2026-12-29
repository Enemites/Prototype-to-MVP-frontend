---
created: 2026-11-06
last_updated: 2026-12-29
version: 5
sources:
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
  - name: "Spatial Interaction"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354453/Spatial+Interaction
    confluence_version: 6
  - name: "Technical Pipe Operation"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation
    confluence_version: 2
---

# Modul Interaksi Langsung — Platform dipisah dari Konten

Folder ini mendokumentasikan **semua modul interaksi Function Flow di Confluence** (21 modul ditambah dua modul live). Setiap modul dipisah antara desain platform dan konten, dan masing-masing bisa dicoba di Lab (`/lab`).

## Aturan yang berlaku di semua modul (Desember 2026)

Bila dokumen per modul berbeda dengan daftar ini, daftar ini yang benar.

- **Nama di layar = nama di Confluence.** Lab menampilkan `label` dari manifest (Selection, Technical Pipe Operation, Spatial Interaction, dan seterusnya). Nama desain hanya dipakai di dokumen.
- **Sekali ketuk memutuskan.** Tidak ada lagi menahan tombol, dan hasilnya tampil dalam seperempat detik.
- **Tiap ketukan dijawab di benda yang diketuk**: benda itu bergerak, angkanya melompat, dan bunyinya naik atau turun sesuai arah.
- **Satu hal dibaca dalam satu waktu.** Alasan muncul setelah akibatnya terlihat, dan satu alasan saja. Sisanya didapat dengan mengetuk bendanya.
- **Imbalan tidak menunggu akhir.** Realm asli tidak diketahui kapan selesai, jadi tidak ada hitungan babak dan tidak ada nilai yang baru keluar di ujung.
- **Mengetuk benda selalu memajukan pekerjaan.** Contoh: mengetuk orang di Manual Assignment langsung mengangkat tugas yang bermasalah.
- **Peta wilayah (Spatial)**: tarik tim ke tempat, atau ketuk tempatnya. Petanya diorama 3D (three.js). Kodenya di `src/experience/modules/spatial/`: `Board.jsx`, `Overlay.jsx`, `moves.js`, dan `world/`.

## Versi baru yang sedang dicoba di Lab

Tujuh modul punya versi baru yang **hanya ada di Lab**. Tombol **Baru | Lama** di kanan atas menggantinya, dan alamatnya bisa dibagikan (`/lab?m=selection&v=lama`). Realm tetap memakai versi lama.

| Modul | Versi baru | Rujukan |
| --- | --- | --- |
| Selection | Kartu di tangan, didorong ke tempatnya | Balatro, Slay the Spire |
| Crisis Interrupt | Tuas ditarik ke salah satu jawaban; terangnya menyempit ke yang akan terjadi sendiri, melambat selama disentuh | Reigns, roda senjata di game aksi |
| Stake Wager | Berjalan di papan loncat di atas kolam, sejauh keyakinanmu | Hockney, *A Bigger Splash* |
| Bot Council | Berdiri di samping orang yang kamu setujui, atau di antara dua orang untuk jalan tengah | Reigns, memilih kubu dengan berpindah tempat |
| Manual Assignment | Orang memikul balok di atas kepala; papan di belakangnya setinggi kapasitasnya | Tetris, tumpukan barang |
| Data | Gambar dulu dugaanmu dengan pensil, baru garis aslinya muncul | "You Draw It" (The New York Times) |
| Technical Pipe Operation | Merancang chip: tarik jalur dari sumber lewat blok ke layar, sementara kebutuhan pemakainya berganti | Mini Metro, SHENZHEN I/O, KLayout |

Aturan bersamanya:

- **Rupanya dua dimensi dan mengikuti [BRAND.md](../BRAND.md)** ("Dua Sisi"): tiap benda separuh terang separuh teduh, satu ruang satu warna, dan kuning hanya untuk yang bisa disentuh.
- **Keadaan ditunjukkan lewat benda.** Metrik dihitung dengan manik: merah berarti di bawah batas aman, dan yang akan bertambah (hijau) atau hilang (merah) sudah terlihat sebelum kamu memutuskan.
- **Satu kalimat dalam satu waktu, di satu tempat.** Teks sepanjang apa pun dipotong otomatis, jadi panjang isi dari backend tidak mengubah tata letak. Ketuk kalimatnya untuk lanjut, ketuk judulnya untuk mengulang latar.
- **Sentuh untuk melihat akibatnya, sentuh lagi atau dorong untuk melakukannya.**
- **Keluarannya sama dengan versi lama.** Enam modul pertama memakai `model.js` yang sama; Data menambah satu bidang opsional, `action_data.guess`. Technical Pipe Operation punya model baru, tetapi keluarannya tetap `tech_pipe_operation`.

Kodenya: `modules/<id>/Next.jsx` + `next.css` (untuk Technical Pipe Operation di `modules/pipe/next/`). Bagian bersamanya di `modules/native/`: `World.jsx` (bingkai layar), `Face.jsx` (orang), `Stamp.jsx` + `stamps.js` (ikon), `Rods.jsx` (manik metrik), `kit.js` (gestur dan ukuran). Semuanya SVG dan CSS, tanpa three.js.

Bahan dari luar: bentuk ikon di `native/stamps.js` dari Phosphor Icons (MIT), dan huruf Anybody dari Google Fonts (OFL).

Manifest mendaftarkannya lewat `loadNext`. Kalau versi barunya butuh isi yang berbeda, daftarkan di `packsNext`; Lab memakainya selama tombolnya di **Baru**. Untuk memakai versi baru di realm, arahkan `load` ke `Next.jsx` (dan `packs` ke isi `packsNext` kalau ada), lalu hapus `loadNext` dan `packsNext`.

| Modul (Confluence) | Status | Jenis | Nama desain | Dokumen |
| --- | --- | --- | --- | --- |
| Spatial Interaction | eksperimental | live | **Peta wilayah** | [SPATIAL_INTERACTION.md](./SPATIAL_INTERACTION.md) |
| Technical Pipe Operation | eksperimental | live | **Pabrik Hidup** | [TECHNICAL_PIPE_OPERATION.md](./TECHNICAL_PIPE_OPERATION.md) |
| Selection | defined | input | **Meja Kartu** | [SELECTION.md](./SELECTION.md) |
| Voting | defined | input | **Ruang Sidang** | [VOTING.md](./VOTING.md) |
| Stake Wager | eksperimental | input | **Meja Taruhan** | [STAKE_WAGER.md](./STAKE_WAGER.md) |
| Swipe | defined | input | **Meja Sortir** | [SWIPE.md](./SWIPE.md) |
| Drag and Drop | defined | input | **Papan Gelar** | [DRAG_AND_DROP.md](./DRAG_AND_DROP.md) |
| Adjustable Bar | defined | input | **Meja Pembagian** (adaptor) | [ADJUSTABLE_BAR.md](./ADJUSTABLE_BAR.md) |
| Constraint Switchboard | eksperimental | input | **Panel Sekring** | [CONSTRAINT_SWITCHBOARD.md](./CONSTRAINT_SWITCHBOARD.md) |
| Manual Assignment | defined | input | **Papan Regu** | [MANUAL_ASSIGNMENT.md](./MANUAL_ASSIGNMENT.md) |
| Text Input | defined | input | **Kawat** | [TEXT_INPUT.md](./TEXT_INPUT.md) |
| Flow | defined | input + output | **Bengkel Mesin** | [FLOW.md](./FLOW.md) |
| Consequence Domino | eksperimental | input | **Rantai Domino** | [CONSEQUENCE_DOMINO.md](./CONSEQUENCE_DOMINO.md) |
| Pulse Lock | eksperimental | input | **Konsol Denyut** | [PULSE_LOCK.md](./PULSE_LOCK.md) |
| Bot Council | eksperimental | input | **Meja Dewan** | [BOT_COUNCIL.md](./BOT_COUNCIL.md) |
| Data | defined | output | **Instrumen Meja** (adaptor) | [DATA.md](./DATA.md) |
| Auto Assignment | defined | output | **Mesin Bagi** | [AUTO_ASSIGNMENT.md](./AUTO_ASSIGNMENT.md) |
| Implication | defined | output | **Riak Akibat** (adaptor) | [IMPLICATION.md](./IMPLICATION.md) |
| Fast Implication | defined | output | **Bisikan** (adaptor) | [FAST_IMPLICATION.md](./FAST_IMPLICATION.md) |
| Prompt Suggestion Popup | eksperimental | overlay | **Bisikan Tepi** | [PROMPT_SUGGESTION_POPUP.md](./PROMPT_SUGGESTION_POPUP.md) |
| Crisis Interrupt | eksperimental | overlay | **Sirene** | [CRISIS_INTERRUPT.md](./CRISIS_INTERRUPT.md) |
| Alternate Timeline | eksperimental | overlay | **Dua Dunia** | [ALTERNATE_TIMELINE.md](./ALTERNATE_TIMELINE.md) |
| Visual Mission Board | eksperimental | overlay | **Meja Situasi** | [VISUAL_MISSION_BOARD.md](./VISUAL_MISSION_BOARD.md) |

"Adaptor" berarti komponen arena yang sudah ada dibungkus agar menerima skema Confluence dan menghasilkan keluaran Confluence. Komponennya tidak dibangun ulang.

**Versi lama** semua modul memakai register visual yang sama dengan Pabrik Hidup: meja gelap hangat, kartu krem, judul serif, angka mono, benda bergambar yang hidup, satu gestur komit (sekali ketuk), dan pratinjau akibat sebelum komit.

## 1. Prinsip utama: tiga lapisan yang tidak boleh tercampur

```
┌──────────────────────────────────────────────────────────────┐
│ KONTEN  (ditulis world model / AI, berubah tiap arena)        │
│   nama, angka, skrip dunia, kosakata, perilaku lawan          │
│   → hanya DATA (JSON). Tidak ada gambar, warna, atau kode.    │
├──────────────────────────────────────────────────────────────┤
│ PLATFORM — desain interaksi (sama untuk semua konten)         │
│   engine simulasi, gestur, simbologi, aturan tampil,          │
│   jam dunia, asisten, ramalan, keluaran sesuai skema          │
├──────────────────────────────────────────────────────────────┤
│ ARENA — tempat modul dipasang                                 │
│   payload modul + peta "live" → vitals arena + resolve()      │
└──────────────────────────────────────────────────────────────┘
```

- **Platform memiliki**: bentuk, warna semantik, gestur, jenis relasi, arketipe operasi/node, fisika, tata letak, aturan kapan sesuatu terlihat.
- **Konten memiliki**: apa yang ada di dunia dan apa namanya. Konten **tidak bisa** menambah warna, bentuk bingkai, jenis relasi, atau gestur. Dengan begitu pemain tidak perlu belajar ulang tiap skenario, dan AI tidak bisa "merusak" bahasa visual.

## 2. Bukti pemisahan: Lab Modul (`/lab`)

`/lab` membaca registri modul (`modules/registry.js`). Setiap folder modul membawa `manifest.js`: jenis, status, tautan Confluence, daftar milik platform dan milik konten, paket konten, dan komponen lazy. Lab langsung menemukannya lewat galeri modul. Setiap modul punya satu paket platform netral dan dua contoh konten dari domain berbeda. Untuk dua modul live:

| Modul | Platform (tanpa konten) | Contoh 1 | Contoh 2 |
| --- | --- | --- | --- |
| Papan Teater | Lembah netral: Wilayah A–F, Sungai α, Gunung β | Perang wilayah pasar di lembah sungai (ekspansi cabang) | Front drone di lembah perbatasan saat fajar |
| Pabrik Hidup | Sumber A, Proses P, Tujuan 1–3, aliran α | Jaringan listrik senja | Pipeline data skor kredit |

- Paket "Platform" adalah desain interaksi murni: semua nama placeholder.
- Tombol **Platform vs konten** membuka daftar apa milik platform dan apa milik konten, plus isi JSON paket yang sedang dimuat.
- Setelah operasi selesai, Lab menampilkan **keluaran modul** dalam skema Confluence (`spatial_interaction` / `tech_pipe_operation`), yang identik untuk semua paket.

## 3. Kontrak pemasangan di arena

Modul dipasang lewat `module_type` di layar arena. Payload:

```json
{
  "module_type": "tech_pipe_operation",
  "payload": {
    "pack": { "...paket konten inline dari world model..." },
    "live": {
      "freq": { "from": "service", "base": 49.45, "scale": 0.6 },
      "cost": { "from": "spent", "ref": 0, "scale": 0.0025, "rel": true }
    }
  }
}
```

- `pack` boleh objek inline (yang akan dikirim world model) atau id paket mock (`"pipe-grid"`).
- `live` adalah peta deklaratif dari metrik generik modul ke vitals skenario selama modul berjalan. Bentuknya linear: absolut (`base + x·scale`) atau relatif terhadap nilai vital saat modul dibuka (`rel: true`). Modul tidak pernah tahu skenario mana yang memakainya.
- `variants` di dalam paket memilih kondisi awal berdasarkan keputusan naratif sebelumnya (`choiceId`). Contoh: memilih "peaker" di Grid Senja membuat PLTG sudah ada di pabrik.
- Keluaran modul dikirim ke `resolve()` beat. Live phase bersifat `exact`: dunia sudah disimulasikan, jadi tidak ada lagi noise.

Metrik generik yang dilaporkan:

| Modul | Metrik `onLive` |
| --- | --- |
| Papan Teater | `share`, `enemyShare`, `resource`, `clock` |
| Pabrik Hidup | `service`, `purity`, `velocity`, `budget`, `spent`, `clock` |

## 4. Cangkang live bersama (revisi 3)

Kedua modul memakai satu cangkang. Rupanya diambil dari versi "Kota yang Menyala" yang dinilai paling intuitif.

| Posisi | Isi | Modul spasial | Modul pipa |
| --- | --- | --- | --- |
| Atas kiri | `LIVE` · misi · jam matahari dengan jeda dan 1/2/4× | sama | sama |
| Atas tengah | **Jarum** satu angka | tarik-tambang: kamu vs lawan | keseimbangan pasokan vs kebutuhan (mis. Hz) |
| Atas kanan | **Misi** bertitik | sasaran paket | sasaran paket |
| Lapangan | Dunia modul | peta game + papan heks | diorama pabrik |
| Dok | **Krisis**: tiga kartu krem besar, penghitung waktu, tahan untuk memerintahkan | sama | sama |
| Bawah kiri | **Kartu krem**: benda yang dibawa ke dunia | cadangan unit | token bangunan, permintaan |
| Bawah kanan | **Cakrawala**: masa lalu, ramalan, arsir celah, bayangan biru dari perintah yang sedang ditimbang | pangsa kamu vs lawan | kebutuhan vs yang tersampaikan |

Di arena, rail **Orang-orang** dan **Kabar** tetap tampil di samping modul. Pemangku kepentingan bereaksi pada apa yang terjadi di dunia live.

**Krisis.** Krisis adalah entri skrip `kind: 'crisis'`. Saat terjadi, engine menaruhnya di `state.crisis`, runtime menjeda dunia, dan cangkang menampilkan dok. Jawaban pemain masuk sebagai `apply({type: 'crisis', option})`.

Pilihan dibangun dari **aksi modul** (`actions`) dan **entri skrip** (`effects`). Jadi world model bisa menulis krisis apa pun sebagai data, tanpa kode baru.

## 5. Runtime bersama

Setiap modul adalah dua fungsi murni di atas state yang bisa diserialisasi:

```
tick(state)            → state berikutnya (+ state.events[])
apply(state, action)   → state setelah instruksi pemain
```

`useRuntime` menangani waktu nyata untuk semua modul:

- **Jeda aktif:** Spasi untuk jeda, 1/2/3 untuk kecepatan 1×/2×/4×.
- **Asisten:** event `warn` menurunkan jam ke 1×, event `critical` menjedanya.
- **Krisis:** saat `state.crisis` muncul, dunia dijeda. `rt.interrupt` berisi krisis itu dan `rt.choose(id | null)` menjawabnya. Spasi tidak berlaku selama dok krisis terbuka.
- **`project(n)`:** dipakai untuk ramalan bayangan (ghost) sebelum pemain memutuskan.

Di produk live, `useRuntime` adalah sambungan tempat socket world model dipasang: snapshot server menggantikan `tick()`, dan instruksi dikirim alih-alih menjalankan `apply()`. Permukaan modul tidak berubah.

## 6. Kode

```
src/experience/modules/
  registry.js            menemukan setiap <modul>/manifest.js (glob) → Lab, resolvePack, LiveModule
  <modul>/manifest.js    id, jenis, status, Confluence, platform/konten, paket, load()
  <modul>/Surface.jsx    komponen modul (mode lab | arena | dock)
  kit/Frame.jsx          ModuleStage, CommitBar, Stat untuk modul non-live
  kit/useRuntime.js      jam dunia, jeda, asisten, project()
  kit/Hud.jsx            Clock, Notice, Briefing, EndCard, StampToast
  kit/Shell.jsx          cangkang live: SunClock, Gauge, Missions, Horizon, Toolbox, Crisis, Coach, Verdict
  kit/crisis.js          openCrisis, resolveCrisis (krisis = data)
  kit/glyphs.js          set glyph resmi (konten hanya memilih kunci)
  LiveModule.jsx         sambungan arena ↔ modul (payload, peta live)
  modules.css            token visual kedua modul
  spatial/               engine.js · terrain.js · moves.js · Board.jsx · Overlay.jsx · world/ (field · ground · props · models · world)
  pipe/                  engine.js · layout.js · Plant.jsx · Parts.jsx · Skins.jsx · Ground.jsx · plant.css
src/experience/content/  paket konten mock (spatial/*, pipe/*) + resolvePack()
src/pages/Lab.jsx        /lab
```
