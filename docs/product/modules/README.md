---
created: 2026-11-06
last_updated: 2026-11-06
version: 2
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

Folder ini mendokumentasikan dua modul interaksi panjang dan dinamis:

| Modul (Confluence) | Nama desain | Dokumen |
| --- | --- | --- |
| Spatial Interaction | **Papan Teater** | [SPATIAL_INTERACTION.md](./SPATIAL_INTERACTION.md) |
| Technical Pipe Operation | **Pabrik Hidup** (sebelumnya Pabrik Skematik) | [TECHNICAL_PIPE_OPERATION.md](./TECHNICAL_PIPE_OPERATION.md) |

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

`/lab` memuat setiap modul dengan tiga paket konten:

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
  kit/useRuntime.js      jam dunia, jeda, asisten, project()
  kit/Hud.jsx            Clock, Notice, Briefing, EndCard, StampToast
  kit/Shell.jsx          cangkang live: SunClock, Gauge, Missions, Horizon, Toolbox, Crisis, Coach, Verdict
  kit/crisis.js          openCrisis, resolveCrisis (krisis = data)
  kit/glyphs.js          set glyph resmi (konten hanya memilih kunci)
  LiveModule.jsx         sambungan arena ↔ modul (payload, peta live)
  modules.css            token visual kedua modul
  spatial/               engine.js · terrain.js · paint.js · hex.js · Theatre.jsx · MapLayers.jsx · Entities.jsx · Panels.jsx
  pipe/                  engine.js · layout.js · Plant.jsx · Parts.jsx · Skins.jsx · Ground.jsx · plant.css
src/experience/content/  paket konten mock (spatial/*, pipe/*) + resolvePack()
src/pages/Lab.jsx        /lab
```
