---
created: 2026-11-06
last_updated: 2026-11-10
version: 4
sources:
  - name: "Technical Pipe Operation"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation
    confluence_version: 2
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Pabrik Hidup — desain platform untuk Technical Pipe Operation

> Satu pabrik aliran untuk pipeline data, jaringan energi, aliran dana, talenta, atau rantai pasok. Ketegangan intinya selalu sama: **kecepatan × kualitas**, di bawah kebutuhan yang terus digeser dunia.

Nama sebelumnya: *Pabrik Skematik* (v1–v2). Logika, gestur, dan kontrak data tetap; yang berubah adalah wujudnya (§0).

## 0. Revisi 3 — dari skema ke diorama hidup

Masukan pengguna atas v2: *"masih terlalu kosong … hanya pipe dan node itu seperti Figma, kurang terasa simulasinya, kurang dinamis, kurang terasa game."* Pengguna juga lebih menyukai bingkai luar versi "Kota yang Menyala": kartu krem besar seperti "Lepas data center", jarum, jam matahari, dan cakrawala.

### 0.1 Hipotesis yang dibandingkan

| Kriteria | A. Skema + ikon lebih besar | B. Diorama hidup | C. Kota penuh (peta) |
| --- | --- | --- | --- |
| Terasa game + simulasi | 2 | 5 | 5 |
| Biaya interaksi rendah | 5 | 4 | 3 |
| Lintas konten | 5 | 4 | 2 |
| Tetap tanpa posisi fisik (spesifikasi) | 5 | 5 | 1 |
| Tidak monoton | 2 | 5 | 4 |
| **Total** | 19 | **23** | 15 |

**Keputusan: B, diorama hidup.**

- **Tata letak tetap milik platform.** Kolom berlapis kiri → kanan; node tetap tanpa koordinat dari konten.
- **Gambar di atasnya adalah dunia kecil**, gaya *model railway* 3/4: mesin, gudang, dan distrik yang bergerak sesuai simulasi.
- C ditolak karena mencampur modul ini dengan Spatial Interaction (masalah yang sudah dikoreksi di v2).

### 0.2 Apa yang membuatnya terasa hidup

Setiap animasi adalah **pembacaan state engine**, bukan dekorasi.

| Sinyal | Sumber engine | Wujud |
| --- | --- | --- |
| Kerja mesin | `made / rate` (sumber), aliran keluar / kapasitas (perantara) | Asap cerobong, rotor turbin, roda pompa, kilau panel surya, LED rak |
| Isi | stok / kapasitas simpan, cadangan / cadangan awal | Level tangki, baterai, data lake, waduk menyusut |
| Kebutuhan yang tiba | `got.vol / need.rate` | **Jendela distrik menyala** sebanding; gelap = kurang. Pendar hangat di malam hari. |
| Kotor | kemurnian tiba < kebutuhan | Jendela berkedip, LED rak jadi kuning |
| Masalah | keadaan node | **Gelembung isu** gaya SimCity di atas bangunan: kurang pasokan, terlalu lambat, kurang bersih, memanas, kepanasan, mati, menunggu, kalibrasi, cadangan menipis; bintang emas saat terkunci di target |
| Panas & beban lebih | panas, utilisasi pipa > 1 | Pendar panas, percikan di pipa, kilau merah |
| Waktu | jam paket | Siang → senja → malam: tanah, lampu jalan, lampu kendaraan, pendar kota |

Ditambah *juice* saat pemain bertindak:

- riak di titik perintah;
- angka melayang (biaya `−45 jt`, `×2`, `≈ 50%`, `katup 0%`);
- sorotan pada bangunan yang terkena krisis.

### 0.3 Cangkang live bersama (sama dengan Spatial Interaction)

```
[LIVE · misi + jam matahari] [ jarum ] [ misi ✓ ]
[ ─────────── dunia (diorama) ─────────────── ]
[ kartu krem: bangun · ajukan · petunjuk ] [ cakrawala ]
```

- **Jarum** = satu angka: "apakah kita menang?"
  - Default: layanan 0–100% dengan pita merah/kuning/hijau terhadap sasaran.
  - Konten boleh menerjemahkannya (`gauge`). Grid: layanan → frekuensi Hz, memakai rumus yang sama dengan vital arena.
- **Cakrawala** = butuh (garis putus krem) vs yang sampai (hijau) sampai akhir operasi.
  - Masa lalu: dari riwayat; masa depan: `project()` yang menjalankan skrip dunia.
  - **Arsir merah** = celah yang akan datang.
  - Garis biru = bayangan sebelum memutuskan: tahan overclock, token di atas pipa, ≈, opsi krisis.
- **Kartu krem:** token bangun diseret ke pipa; permintaan diketuk; satu kartu petunjuk gestur.
- **Krisis:** dunia berhenti, tiga kartu besar, tahan untuk memerintah, atau "Atur sendiri di peta".
- **Inspektur** muncul sebagai kartu di atas pabrik, bukan panel samping. Untuk tujuan, isinya jendela kecepatan × kemurnian.

## 1. Koreksi dari versi sebelumnya

Spesifikasi Confluence menyatakan Technical Pipe adalah graf berarah **tanpa konsep posisi fisik node**. Versi sebelumnya ("Kota yang Menyala") menaruh pipa di atas peta kota, sehingga tercampur dengan Spatial Interaction. Pabrik Skematik memperbaikinya:

- Node tidak punya posisi geografis. **Engine menata letaknya** dalam kolom berlapis, dari sumber di kiri ke tujuan di kanan.
- Pipa-pipa saja terasa monoton. Pabrik ini menambah sistem visual sekunder: tangki yang terisi, butir kotor yang tersaring, panas, tekanan balik, kalibrasi, dan jendela target di tiap tujuan.

## 2. Analisis paralel v1: tiga hipotesis kerangka

| Kriteria | A. P&ID hidup | B. Garis transit | C. Patch bay |
| --- | --- | --- | --- |
| Terasa game + simulasi | 5 | 3 | 3 |
| Biaya interaksi rendah | 2 | 5 | 3 |
| Kurva adiktif | 3 | 4 | 4 |
| Estetis | 3 | 5 | 4 |
| Playful tapi serius | 3 | 4 | 3 |
| Lintas konten | 2 | 5 | 4 |
| Tidak monoton | 5 | 2 | 4 |
| **Total** | 23 | 28 | 25 |

Ketiga hipotesis:

- **A. P&ID hidup:** gaya diagram pabrik proses, lengkap dengan tangki, pompa, dan katup.
- **B. Garis transit:** gaya peta transit Beck dengan disiplin yang sama dengan genre game penarik garis metro.
- **C. Patch bay:** gaya kabel modular synth.

**Keputusan: hibrida "Pabrik Skematik"** (skor target 33):

- **Kerangka dari B:** kolom berlapis, garis horizontal/45°, pipa dibundel di koridor.
- **Kehidupan dari A:** tangki, filter, panas, loop bypass.
- **Gestur kabel elastis dari C.**
- **Tambahan baru:** jendela kecepatan × kemurnian di setiap Tujuan.

Referensi yang dipakai:

- **ISA-101:** abu-abu saat normal, warna hanya untuk keadaan abnormal.
- **Konvensi P&ID:** loop bypass; garis padat untuk material.
- **Diagram stock-and-flow:** stok yang terisi.
- **Sankey berpartikel:** lebar menunjukkan besaran; kecepatan bukan saluran besaran, sehingga jarak antarpartikel dibuat tetap.
- **ELK layered:** layering, minimisasi persilangan, rute ortogonal.

## 3. Prinsip

1. **Tenang saat sehat, hidup saat bekerja.** Warna semantik hanya untuk jenis aliran dan masalah; selebihnya dunia itu sendiri yang bicara (asap, rotor, lampu). Kuning menandai tekanan dan peringatan, merah menandai panas, kelaparan, dan guncangan, biru putus-putus menandai ramalan, dan emas menandai target tercapai.
2. **Satu kata kerja, satu gestur.** Tidak ada menu untuk aksi inti.
3. **Baca dalam satu lirikan.** Volume, kecepatan, dan kemurnian masing-masing punya saluran visual sendiri yang tidak saling bertabrakan.
4. **Tata letak tidak bergolak.** Urutan lama dipertahankan, node baru diselipkan, dan layout dihitung ulang hanya bila topologi berubah, bukan setiap tick.

## 4. Pengodean visual

| Besaran | Saluran |
| --- | --- |
| Kapasitas pipa | Tebal selubung (3 tingkat) |
| Volume | Lebar inti fluida (utilisasi pipa) |
| Kecepatan | **Laju butir** (jarak antarbutir tetap 26 px) + jejak gerak saat overclock |
| Kemurnian | **Proporsi butir kotor** (abu, bersudut, bergetar) di antara butir bersih + tint fluida memudar |
| Jenis aliran | Slot palet + bentuk butir (lingkaran / segitiga / kotak / belah ketupat) |
| Tekanan balik | Pita kuning putus-putus bergerak mundur (hanya bila benar-benar macet) |

### 4.1 Pustaka skin (milik platform)

Konten hanya memilih kunci `skin`; ia tidak bisa mengirim gambar. Kunci yang tidak dikenal jatuh ke skin peran.

| Peran | Skin tersedia | Bawaan bila kosong |
| --- | --- | --- |
| Sumber | `coal` (PLTU, asap ∝ produksi), `gas` (turbin berputar), `hydro` (bendungan + waduk menyusut), `solar` (panel + kilau ∝ matahari), `wind`, `intake` (sumur/pompa), `antenna` (menara sinyal data), `bureau` (lembaga/biro) | `intake` |
| Relay | `substation` (gardu + cincin beban + pendar panas), `junction` (manifold katup), `router` (rak LED) | `junction` |
| Penyangga | `battery` (bar muatan), `tank` (silinder + level), `lake` (data lake bertingkat) | `tank` |
| Proses | `stabilizer` (kumparan), `filter` (drum + endapan), `scanner` (gerbang KYC dengan sinar), `model` (inti AI; warna masuk dan keluar berbeda bila mengonversi), `processor` (reaktor + pengaduk + jarum) | `processor` |
| Tujuan | `housing`, `industry`, `hospital` (salib berkedip bila kurang), `datacenter` (rak berkedip, kuning bila kotor), `app` (layar pengguna dengan centang), `regulator` (gedung pilar + bendera), `office`, `town` | `town` |

Pengodean yang tetap:

- **kopling kanan** (kuningan) = tarik untuk menyambung;
- **kopling kiri** = berpendar emas saat bisa disambung;
- **pelat nama** = nama + satu baris angka dalam satuan konten (`vocab.unit` × `vocab.scale`);
- **VITAL** di bawah tujuan vital.

Keadaan node:

| Keadaan | Tampilan |
| --- | --- |
| Kalibrasi | Cincin biru terisi + gelembung kunci pas |
| Panas / kepanasan | Gelembung termometer lalu api, pendar panas, kapasitas anjlok |
| Mati | Bangunan gelap, gelembung daya mati, hitung mundur di pelat |
| Habis | Pelat "habis", gelembung cadangan |
| Menunggu persetujuan | Bangunan pucat bergaris putus, gelembung jam pasir |
| Guncangan | Cincin riak |
| Tujuan kurang | Jendela gelap, cincin merah bernapas, gelembung di sisi kanan bangunan |

## 5. Jendela kecepatan × kemurnian (perbaikan utama atas spesifikasi)

Sejak v3 jendela ini tinggal di **kartu inspektur** saat sebuah tujuan diketuk. Di dunia, ringkasannya dibaca lewat lampu dan tiga gelembung: kurang pasokan, terlalu lambat, kurang bersih. Plot kecilnya:

- **sumbu X:** kecepatan yang tiba
- **sumbu Y:** kemurnian yang tiba
- **kotak:** kebutuhan yang ditentukan AI (`need.speed`, `need.purity`)
- **titik putih dan ekor:** kenyataan yang tiba
- **kotak putus-putus kuning:** kebutuhan berikutnya yang sudah diumumkan dan akan berlaku
- **lingkaran biru putus-putus:** ramalan bila aksi yang sedang dipertimbangkan dilakukan

Saat titik berada di dalam kotak, jendela berbingkai emas, bangunan mendapat gelembung bintang, dan streak dihitung. Bila streak bertahan 15 langkah, muncul stempel "TERKUNCI".

Dengan jendela ini, ketegangan inti modul terbaca dalam satu lirikan. Perubahan dari AI pun terlihat sebagai *kotak yang bergeser*, bukan hukuman yang datang tiba-tiba.

## 6. Grammar dan gestur

| Aksi Confluence | Gestur | Umpan balik |
| --- | --- | --- |
| `connect` | Tarik kabel elastis dari **kopling kanan** | Port tujuan yang valid berpendar emas. Yang tidak valid memerah dan menyebut alasannya (misalnya "Jenis aliran tidak cocok"). |
| `disconnect` | **Sayat**: seret garis memotong pipa | Pratinjau di titik potong: "guncangan · 12 tumpah" atau "lepas bersih" |
| (baru) katup | Slider katup atau pembagi aliran di inspektur | Menutup katup secara perlahan mengosongkan pipa **tanpa guncangan**. Kesabaran dihargai. |
| `bend` | Tombol **≈** di atas node perantara; ketukan berputar 0 → 50 → 100% | Loop bypass melengkung di atas node; hover menampilkan ramalan di jendela. Proses yang mengonversi jenis aliran tidak bisa dilewati. |
| `overclock` | **Tahan** pipa atau node. Dial berputar ×1 → ×3 dengan zona emas di ujung tiap tingkat. | Melepas tepat di zona emas memberi panas lebih rendah (pola *active reload*). Ramalan layanan muncul selama ditahan. |
| `build_node` | Seret **kartu krem** dari baki ke **atas pipa** | Pipa berpendar emas lalu node disisipkan di tengahnya. Kalibrasi menahan aliran: pemain bisa sengaja mem-bypass node selama kalibrasi berjalan. |
| `request_node` | Ketuk kartu krem permintaan | Bayangan dengan segel hitung mundur. Peluang persetujuan bisa bergantung pada layanan saat ini (misalnya "hanya bila SLA ≥ 70%"). |
| `inspect_node` / `inspect_pipe` | Klik | Angka hanya muncul di inspektur, beserta saran sebab–akibat ("Terlalu lambat: overclock pipa masuk atau bypass satu tahap") |
| (baru) jawaban krisis | Pilih kartu krisis, **tahan** untuk memerintah; atau "Atur sendiri di peta" | Bayangan biru di cakrawala per opsi; riak di bangunan yang disorot |
| `confirm` | Di akhir waktu: kartu vonis | Kalimat akhir dari konten (`verdicts`), angka, sasaran |

## 7. Fisika engine (ringkas)

- Setiap node menyimpan stok `{vol, pur, dist, time}`.
- **Aliran keluar** dibagi ke pipa terbuka menurut bobot katup (*water-filling*) dan dibatasi kapasitas masuk serta tekanan.
- **Transit pipa** memakan waktu `lag / velocity`, dihitung kontinu (sisa lompatan langkah diperhitungkan).
- **Kecepatan yang tiba** = jarak dasar yang ditempuh ÷ waktu nyata. Antrean di perantara dan *hold* proses menurunkannya, sedangkan overclock dan bypass menaikkannya.
- **Proses** menaikkan kemurnian: `pur + (1 − pur) · gain`. Gain turun bila node overclock atau kepanasan.
- **Bypass:** sebagian aliran langsung masuk ke hilir node yang dilewati. Kemurniannya −0,05, tanpa gain dari node itu, dan mendapat kredit jarak tambahan.
- **Overclock:** kecepatan dan kapasitas naik, kemurnian turun, panas naik dengan kuadrat level, dan anggaran terpakai per langkah. Pada panas ≥100 node atau pipa kepanasan sampai dingin.
- **Tujuan** tidak pernah menekan balik ke hulu; kelebihan aliran dibuang. Kepuasan = volume × min(kecepatan, kemurnian), dengan penalti kemurnian bersifat kubik.
- **Guncangan** = volume yang sedang transit saat pipa diputus paksa. Node hilir dalam radius dua lompatan kehilangan kemurnian.
- **Skrip dunia dengan `lead`:** kebutuhan bergeser, laju sumber berubah, node padam, kemurnian sumber berubah.
- **Krisis (`kind: 'crisis'`):** engine memarkirnya di `state.crisis`; runtime menjeda dunia. Jawaban datang sebagai `apply({type:'crisis', option})`. Efeknya:
  - `actions` memakai kata kerja modul sendiri (pipa boleh disebut dengan `from`/`to`);
  - `effects` memakai kosakata skrip yang sama: `need`, `rate`, `capacity`, `outage`, `restore`, `purity`, `heat`, `budget`, `pipeBetween`.
  - Proyeksi (`project()`) tidak pernah membuka krisis, jadi cakrawala meramal tanpa kejutan.
- **Riwayat** mencatat `need` dan `have` (butuh vs yang sampai, termasuk luapan) setiap langkah untuk cakrawala.
- **Momen Experience Layer:** CRITICAL bila layanan < 45%, COMEBACK bila layanan kembali > 82%, dan stempel TERKUNCI.

## 8. Kontrak paket konten

```js
{
  id, title, kicker, brief, seed, motif: 'blueprint' | 'circuit' | 'terrain',
  die?: { name, process?, rev? },                    // hanya motif circuit: silkscreen die (§12)
  mission?,                                          // satu kalimat di sebelah LIVE
  zones?: { source, middle: string | string[], sink }, // nama halaman kolom
  gauge?: { label, from: 'service', base, scale, unit, decimals, lo, hi, left, right,
            bands: [[from, to, color]] },          // terjemahan jarum; bawaan: layanan %
  verdicts?: { good, mixed, bad }, coach?: [{ k, v }], light?,
  clock: { format: 'step' | 'time', start?, per? }, duration, budget, warmup?,
  vocab: { flow, volume, velocity, purity, unit, scale?, budget, budgetUnit, service, verbs: { bend, overclock }, roles? },
  flows: [{ id, label, slot }],                     // maks. 4; slot palet, bukan warna
  nodes: [{ id, name, role: 'source' | 'relay' | 'buffer' | 'transformer' | 'sink',
            origin: 'natural' | 'built' | 'infrastructure', glyph, skin?,
            flow?, rate?, purity?, reserve?, regen?,                 // sumber
            capacity?, storage?, fill?, gain?, hold?, converts?,      // perantara
            need?: { rate, purity, speed, flow }, vital? }],          // tujuan
  pipes: [{ from, to, capacity, lag, weight? }],
  build: [{ kind, name, glyph, skin?, cost, calibration, capacity, gain?, storage?, hold? }],
  requests: [{ id, name, role, flow, rate, purity, glyph, skin?, odds, wait, minService?, note }],
  costs: { connect, overclock },
  script: [
    { t, lead?, mark?, kind: 'need' | 'rate' | 'capacity' | 'outage' | 'purity', node, need? | value? | duration?,
      text, after, warn?, critical?, tone? },
    { t, kind: 'crisis', kicker, title, body, focus?, seconds?, effects?: [scriptEntry],
      options: [{ id, kicker, label, description, hint, actions?: [moduleAction], effects?: [scriptEntry], after }] },
  ],
  objectives: [{ id, kind: 'service' | 'vital' | 'budget', value?, label }],
  variants: { [choiceId]: { patch?, addNodes?, addPipes?, budget? } },
}
```

- `mark` membuat entri skrip tampil di cakrawala sejak awal. Gangguan (`outage`) baru tampil setelah diumumkan, dan krisis baru tampil setelah terjadi.
- Contoh `moduleAction` di opsi krisis:
  - `{ type: 'valve', from: 'svc', to: 'dc', weight: 0 }`
  - `{ type: 'overclock', from: 'gi1', to: 'svc', level: 1 }`
  - `{ type: 'bend', from: 'gi1', to: 'svc', share: 0.5 }`
  - `{ type: 'overclock', node: 'clean', level: 1 }`

Yang **dihasilkan platform** dari data itu:

- kolom, urutan, dan koordinat node; halaman kolom, jalan servis, air, pepohonan, lalu lintas
- rute ortogonal ber-chamfer, penyangga pipa, rel balik untuk siklus, dan loop bypass
- semua gambar mesin dan distrik, animasi, butir, warna semantik, gelembung, dan jendela target
- siang/malam dari jam, jarum, cakrawala dan ramalannya, kartu krem, dok krisis

## 9. Keluaran (skema Confluence)

```json
{
  "module_type": "tech_pipe_operation",
  "feature_type": "flow",
  "action_data": {
    "actions": [
      { "action_type": "connect", "from_node_id": "pltu", "to_node_id": "gi2", "pipe_id": "p9", "resource_cost": 45, "t": 4 },
      { "action_type": "overclock", "target_id": "svc", "level": 1, "resource_cost": { "per_step": 2.5 } },
      { "action_type": "bend", "pipe_id": "p4", "bypass_node_id": "svc", "share": 0.5 },
      { "action_type": "build_node", "node_type": "transformer", "label": "Filter Harmonik", "on_pipe": "p5", "resource_cost": 110, "calibration_delay": 6 },
      { "action_type": "request_node", "node_type": "natural_world", "label": "PLTG Peaker", "approval_status": "pending" },
      { "action_type": "valve", "pipe_id": "p5", "weight": 0.4 }
    ],
    "confirmed": true
  },
  "summary": { "service": 0.86, "serviceAvg": 0.84, "purity": 0.83, "velocity": 0.92, "budget": 640, "spent": 360, "shocks": 0, "overheats": 1, "sinks": {} }
}
```

- `valve` dan `share` pada `bend` adalah tambahan. Keduanya mengusulkan jawaban untuk deferred item **Pipe capacity model** dan **multi-output**.
- `calibration_delay` dihitung dalam langkah, bukan milidetik.

## 10. Usulan pembaruan spesifikasi Confluence

1. **Jendela kecepatan × kemurnian per Sink** sebagai representasi resmi `sink_requirements`.
2. **Perubahan kebutuhan wajib diumumkan** dengan `lead` (waktu peringatan) dan digambar sebagai kotak masa depan.
3. **Katup dan pembagi aliran** untuk multi-output, ditambah aturan *tutup perlahan = tanpa guncangan*.
4. **Bend bertingkat (0/50/100%)**. Bypass atas proses yang mengonversi jenis aliran dilarang.
5. **Overclock dengan zona emas**, yaitu keahlian waktu yang mengurangi panas.
6. **Krisis sebagai entri skrip:** world model menjeda dunia dan memberi 2–3 opsi yang tersusun dari kata kerja modul + kosakata skrip. Jawaban tercatat di `action_data.actions` (`kind: 'crisis'`).
7. **Placeholder untuk deferred:**
   - drain siklus memakai rel balik;
   - persetujuan node memakai `odds` dan `minService`;
   - kapasitas pipa memakai tingkat tebal selubung.

## 11. Contoh konten di repo

| Paket | Domain | Catatan |
| --- | --- | --- |
| `pipe-platform` | — | Sumber A/B, Penyangga, Relay, Proses P, Tujuan 1–3, aliran α. Skin generik (sumur, tangki, manifold, reaktor, kota). Krisis: Sumber B tercemar — kecilkan katup atau bayar pembersihan (efek anggaran + kemurnian). |
| `pipe-grid` | Energi | Kemurnian dibaca sebagai kualitas daya, kecepatan sebagai respons. PLTS meredup saat senja, beban puncak, bank menaikkan standar, petir menyambar gardu. Varian mengikuti keputusan e1. Dipakai di arena Grid Senja (beat `e2`). Jarum = frekuensi (Hz), satuan ×25 MW. Krisis 19.45: genset RS gagal — lepas data center / dorong saluran ke penstabil / lewati penstabil. |
| `pipe-credit` | Data/fintech | Data mentah dikonversi menjadi skor oleh Model Skor (konversi jenis aliran). Kampanye 11.11 menuntut kecepatan, regulator memperketat akurasi, API mitra padam. Skin data: menara sinyal, biro, data lake, gerbang KYC, inti model, layar pengguna, gedung regulator. Krisis: bot membanjiri aplikasi. Memakai motif `circuit` **tanpa** `die`, jadi tampilannya tetap seperti sebelumnya. |
| `pipe-chip` | Desain chip | SoC NX-7 dalam emulasi terakhir sebelum tapeout 24.00 (16.00–24.00). Data → hasil komputasi (CPU & NPU mengonversi). MLPerf menaikkan beban, crosstalk menurunkan integritas SerDes, STA menuntut timing layar ≥ 1,10, DRAM retraining. Jarum = clock tercapai (GHz). Krisis 19.04: hotspot termal di klaster inti — utamakan layar / rutekan NPU ke layar / lewati governor + boost. Lihat §12. |

## 12. Varian circuit: desain chip

Pemilik produk menyatakan pabrik ini "100% benar". Varian ini **tidak mengubah mekanisme**; ia memberi motif `circuit` sebuah dunia sendiri untuk konten tentang mendesain chip atau sirkuit. Engine, gestur, cangkang live, dan keluaran tetap sama.

### 12.1 Konsep

Pabrik menjadi **die silikon di atas substrat paket**, tetap dalam register meja hangat-gelap:

- **Tanah = die + papan.** Kolom 0…n−2 menjadi *macro* floorplan di atas die (baris sel standar, grid die, dummy metal fill, pagar via di tepi macro). Kolom terakhir berada **di papan, di luar tepi die**, karena workload memang di luar chip. Di sekeliling die: seal ring, cincin bond pad emas dan kawat bond, solder mask bertekstur, tuangan tembaga berarsir.
- **Silkscreen** dari kolom tata letak otomatis: `U1 · I/O RING`, `U2 · CLOCK & MEMORI`, `U3 · NOC`, `U4 · CORE`, `J5 · WORKLOAD` (nama dari `zones`), tanda sudut courtyard, nomor part dari `die`, dan fiducial.
- **Jalan servis menjadi rel daya** VDD_CORE/VSS dengan paket arus yang bergerak dan via jahitan (menyala hangat di malam hari, seperti lampu jalan).
- **Siang–malam tetap:** warna substrat, silikon, dan tembaga mengikuti jam; pendar jalur muncul saat gelap.
- **Pipa menjadi jalur tembaga atau bus.** Konten tidak menggambar apa pun; pilihan ini aktif bila `motif: 'circuit'` dan paket menyertakan `die`.

Alasan memakai `die` sebagai saklar: `pipe-credit` sudah memakai motif `circuit` dan harus tetap tampil persis sama. Paket circuit tanpa `die` tetap mendapat tanah lama (jejak samar + halaman).

### 12.2 Jalur tembaga (pengganti pipa)

| Besaran | Pipa (motif lain) | Jalur tembaga (circuit + die) |
| --- | --- | --- |
| Kapasitas | Tebal selubung (3 tingkat) | **Lebar jalur** kontinu (`2,6 + 0,36 × kapasitas`, 4,5–14) + jumlah lajur bus: 1 (< 14), 2 (14–23), 3 (≥ 24) |
| Volume | Lebar inti fluida | Inti bus yang menyala, lebar ∝ utilisasi |
| Kecepatan | Laju butir | **Pulsa sinyal**: garis pendek + kepala terang; jarak antarpulsa tetap 26 px, panjang ekor ∝ kecepatan (+ overclock) |
| Kemurnian | Butir kotor | **Derau**: zigzag bergetar menempel di jalur, amplitudo ∝ penurunan integritas (kuning bila parah); pulsa kotor menjadi bintik statis yang berubah tiap frame |
| Panas | Kilau merah saat kepanasan | **Pendar termal** oranye yang tumbuh dengan panas, inti tembaga memijar; kilau merah saat kepanasan |
| Tikungan | Chamfer 45° | **Via** di tiap segmen 45° |
| Katup | Roda katup | **Clock gate** dengan persentase |
| Sedang dipasang | Selubung putus-putus | Tembaga putus-putus + garis hijau berjalan |
| Bypass | Loop gelap | Jumper tembaga |
| Kopling | Kuningan | Bond pad emas |

Tekanan balik, overclock, percikan, sayat, dan hit area sama dengan pipa.

### 12.3 Tambahan skin (milik platform)

| Peran | Kunci | Wujud dan sinyal |
| --- | --- | --- |
| Sumber | `serdes` | Blok PHY + bond pad + kawat; **diagram mata** terbuka ∝ kemurnian sumber (bergetar saat sempit); LED lajur ∝ produksi |
| Sumber | `sensor` | Sensor kamera dengan lensa (kilau kaca), inti lensa menyala ∝ produksi, flex MIPI |
| Sumber | `dramctl` | Dua chip DRAM + lajur DDR emas + kontroler "DDR5" dengan LED DQ |
| Proses | `pll` | Induktor spiral tembaga, gelombang VCO berkedip lebih cepat saat sibuk, kristal, LED LOCK |
| Proses | `pmic` | Regulator LDO: dua induktor daya, IC, kapasitor keluaran; riak mendatar saat bekerja |
| Proses | `cpu` | Klaster empat inti (jendela lampu ∝ kerja, satu sisi warna keluaran), bus L2; **mekar termal** ∝ panas, atap memerah saat panas |
| Proses | `npu` | Larik MAC 5×4; ubin menyala ∝ kerja dengan warna hasil, sapuan diagonal; mekar termal |
| Penyangga | `sram` | Empat bank SRAM terisi dari bawah ∝ isi |
| Relay | `noc` | Crossbar 4×4, titik silang menyala ∝ beban, bar beban (kuning/merah), mekar termal |
| Relay | `decap` | Petak kapasitor MLCC dengan kilau muatan |
| Tujuan | `display` | Monitor: piksel menyala ∝ pasokan, berkedip + garis glitch bila kotor, label 120 Hz |
| Tujuan | `netport` | Panel QSFP 100G: LED link hijau/kuning per port, serat optik |
| Tujuan | `storage` | Tiga NVMe M.2 dengan LED aktivitas + lampu baris |
| Tujuan | `bench` | Papan skor MLPerf: batang naik ∝ pasokan, skor berwarna |

Semua workload memakai pendar hangat, cincin merah bernapas saat kurang, dan **gelembung isu yang sama** (kurang pasokan, terlalu lambat, kurang bersih, bintang terkunci). Gelembung termometer/api di blok chip datang dari keadaan node seperti biasa. Kunci yang tidak dikenal tetap jatuh ke skin peran.

### 12.4 Pemetaan metrik (`pipe-chip`)

| Engine | Bahasa chip | Contoh |
| --- | --- | --- |
| Aliran | Data mentah → hasil komputasi (dua `flows`, dikonversi CPU & NPU) | slot 0 teal, slot 2 ungu |
| Volume | Bandwidth | `vocab.unit: 'GB/s'`, `scale: 8` (16 → 128 GB/s) |
| Kecepatan | **Timing** (slack): jarak ÷ waktu tempuh | Layar ≥ 0,95 lalu ≥ 1,10 setelah STA |
| Kemurnian | **Integritas sinyal** | Port jaringan ≥ 92%, NVMe ≥ 93% |
| Anggaran | Anggaran daya (mW) | 1.100 mW; bus baru 40 mW; boost 3 mW/langkah |
| Overclock | Boost clock (DVFS) | Panas naik kuadrat, kepanasan di 100 °C |
| Bend | Lewati tahap pipeline | +timing, −integritas |
| Proses | Blok olah (CDR/PLL +60%, LDO +45%) | `gain`, `hold` |
| Layanan | Workload terlayani | Jarum: **clock tercapai** `1,0 + 2,4 × layanan` GHz; hijau ≥ 2,92 GHz |
| Jam | 16.00 → 24.00 (tapeout) | `clock: { format: 'time', start: 960, per: 4 }` |

Cakrawala menandai MLPerf, crosstalk, STA, retraining, dan freeze. Kalibrasi (headless, 120 langkah): tanpa tindakan rata-rata layanan ≈ 0,77 ("dengan waiver"); "boost lalu lepas sebelum 100 °C" + katup NPU → NVMe + bypass NoC saat STA ≈ 0,81 (tutup timing); boost tanpa dilepas ≈ 0,66 (kepanasan).

### 12.5 Krisis: hotspot termal di klaster inti

Dibangun hanya dari kata kerja modul dan kosakata skrip, tanpa kode baru:

- **Efek saat krisis:** `heat` +60 pada `cpu`, `capacity` `cpu` → 10 (governor memotong clock).
- **Utamakan layar:** `valve cpu → net 0.3`. Layar aman, port jaringan menunggu sampai katup dibuka lagi.
- **Rutekan NPU ke layar:** `connect npu → disp` (−40 mW). Layar dapat jalur kedua, benchmark berbagi NPU.
- **Lewati governor, boost ×1:** efek `capacity cpu → 20` + `overclock cpu 1`. Semua terlayani selama panas < 100 °C; pemain harus melepas boost sendiri (pendar termal adalah jamnya).
- Pukul 20.08 skrip mengembalikan kapasitas (`capacity cpu → 20`): governor melepas clock.

### 12.6 Tambahan kontrak

- `die?: { name, process?, rev? }` — hanya data silkscreen. Bersama `motif: 'circuit'` mengaktifkan die, jalur tembaga, pulsa sinyal, dan bond pad. Tanpa `die`, motif `circuit` tetap tampil seperti sebelumnya.
- `zones` dipakai sebagai label silkscreen macro (`U1…`) dan papan (`J…`).
- `coach?` disarankan untuk menjelaskan kosakata jalur (lebar, pulsa, derau, pendar).
- `vocab.roles?` menamai peran di inspektur (mis. "Blok olah", "Workload").
- Kunci skin baru: `serdes`, `sensor`, `dramctl`, `pll`, `pmic`, `cpu`, `npu`, `sram`, `noc`, `decap`, `display`, `netport`, `storage`, `bench`.

## 13. Peta kode

| File | Isi |
| --- | --- |
| `modules/pipe/engine.js` | `setupPipe`, `tick`, `applyPipe` (termasuk `crisis`), `runEffect` (kosakata skrip), `seriesOf` (butuh vs sampai), `nightOfPipe`, `canConnect`, `canBend`, `shockOf`, `emits`, `objectivesOf`, `summarizePipe`, `outputOf` |
| `modules/pipe/layout.js` | `layoutPlant` (kolom berlapis stabil), `routePipes` (ortogonal, bundel, rel balik, bypass), uji tabrak dan sayat |
| `modules/pipe/Skins.jsx` | Pustaka skin diorama (mesin, gudang, distrik), primitif `Box`/`Cyl`, palet siang–malam; blok chip (`ChipSkin`, `ChipWorkload`, `Thermal`, `Leds`) |
| `modules/pipe/Ground.jsx` | `Ground` memilih: `YardGround` (halaman kolom, jalan servis + lampu + lalu lintas, air, pepohonan, motif) atau `DieGround` (circuit + `die`: die, seal ring, bond pad, macro, silkscreen, via, rel VDD/VSS) |
| `modules/pipe/Parts.jsx` | `NodeShape` (skin + kopling/bond pad + pelat + gelembung), `PipeShape` (penyangga, selubung, inti, percikan, katup), `TraceShape` (jalur tembaga: lebar, lajur, via, derau, pendar termal, clock gate), `NeedWindow` |
| `modules/pipe/Plant.jsx` | Komposisi dalam cangkang live (`kit/Shell.jsx`): jarum, misi, kanvas partikel (butir, atau pulsa sinyal `signal()` untuk die), gestur, juice, inspektur di atas pabrik, krisis, cakrawala via `project()` |
| `modules/pipe/plant.css` | Gerak khusus pabrik (sinar pemindai, riak, getar derau `pl-jitter`, pendar termal `pl-thermal`) |
| `content/pipe/chip.js` | Paket contoh `pipe-chip` (desain chip) |

## 14. Batasan

- EMF/EFR belum didesain di Confluence. Engine ini adalah simulasi peraga.
- Siklus diizinkan dan digambar di rel balik, tetapi formula *cycle degradation* belum diterapkan.
- Tata letak dirancang untuk sekitar 5 kolom × 4 baris. Graf yang lebih besar butuh node "manifold" yang bisa dibuka (belum ada).
- Di ponsel, pabrik digeser horizontal dan belum bisa di-zoom.
- Skin digambar SVG tangan dalam satu gaya. Menambah domain baru berarti menambah skin di platform, bukan di konten.
- Varian die: lebar jalur belum mengikuti aturan desain nyata, dan pin/bond pad tidak dipetakan ke jalur tertentu (dekoratif). Workload diletakkan di papan di luar die karena kolom terakhir selalu berisi tujuan.
- Ramalan cakrawala menjalankan ulang engine sampai akhir setiap langkah (±5–10 ms untuk 120 langkah). Untuk graf besar perlu sampling lebih jarang atau worker.
