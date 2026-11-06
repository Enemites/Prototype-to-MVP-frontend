---
created: 2026-11-06
last_updated: 2026-11-06
version: 1
sources:
  - name: "Technical Pipe Operation"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation
    confluence_version: 2
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Pabrik Skematik — desain platform untuk Technical Pipe Operation

> Satu pabrik aliran untuk pipeline data, jaringan energi, aliran dana, talenta, atau rantai pasok. Ketegangan intinya selalu sama: **kecepatan × kualitas**, di bawah kebutuhan yang terus digeser dunia.

## 1. Koreksi dari versi sebelumnya

Spesifikasi Confluence menyatakan Technical Pipe adalah graf berarah **tanpa konsep posisi fisik node**. Versi sebelumnya ("Kota yang Menyala") menaruh pipa di atas peta kota, sehingga tercampur dengan Spatial Interaction. Pabrik Skematik memperbaikinya:

- Node tidak punya posisi geografis. **Engine menata letaknya** dalam kolom berlapis, dari sumber di kiri ke tujuan di kanan.
- Pipa-pipa saja terasa monoton. Pabrik ini menambah sistem visual sekunder: tangki yang terisi, butir kotor yang tersaring, panas, tekanan balik, kalibrasi, dan jendela target di tiap tujuan.

## 2. Analisis paralel: tiga hipotesis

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

1. **Tenang saat sehat.** Struktur berwarna abu, dan warna hanya muncul untuk jenis aliran dan masalah. Kuning menandai tekanan dan peringatan, merah menandai panas, kelaparan, dan guncangan, biru putus-putus menandai ramalan, dan emas menandai target tercapai.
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

Arketipe node. **Bentuk menunjukkan peran, garis tepi menunjukkan asal.**

| Peran | Bentuk |
| --- | --- |
| Sumber | Kepala sumur (membulat di kiri). Bila sumbernya bisa habis, ada level cadangan; bila tidak, ada impeler yang berputar sesuai produksi. |
| Penyangga (netral) | Tangki dengan level isi dan gelombang |
| Relay (netral) | Cincin simpul |
| Proses (non-netral) | Heksagon berjaring. Bila mengonversi aliran, kedua warna jenisnya ditampilkan. |
| Tujuan | Wadah penerima ditambah **jendela kecepatan × kemurnian** |

Garis tepi menurut asal:

- **dunia nyata:** garis rambut ganda
- **dibangun:** 2 px dengan paku keling
- **infrastruktur:** 3 px dengan pelat dasar

Keadaan node:

| Keadaan | Tampilan |
| --- | --- |
| Kalibrasi | Cincin biru terisi searah jarum jam, dengan hitung mundur |
| Panas | Garis tepi kuning lalu merah, kilau panas, dan bar panas |
| Kepanasan | Kapasitas anjlok sampai dingin |
| Mati | Hitung mundur pemulihan |
| Habis | Node berongga |
| Menunggu persetujuan | Bayangan putus-putus dengan segel hitung mundur |
| Guncangan | Cincin riak |
| Tujuan kelaparan | Jendela berdenyut merah |

## 5. Jendela kecepatan × kemurnian (perbaikan utama atas spesifikasi)

Setiap Tujuan memiliki plot kecil:

- **sumbu X:** kecepatan yang tiba
- **sumbu Y:** kemurnian yang tiba
- **kotak:** kebutuhan yang ditentukan AI (`need.speed`, `need.purity`)
- **titik putih dan ekor:** kenyataan yang tiba
- **kotak putus-putus kuning:** kebutuhan berikutnya yang sudah diumumkan dan akan berlaku
- **lingkaran biru putus-putus:** ramalan bila aksi yang sedang dipertimbangkan dilakukan
- **bar volume** di sebelah kanan

Saat titik berada di dalam kotak, jendela berbingkai emas dan menghitung *streak*. Bila streak bertahan 15 langkah, muncul stempel "TERKUNCI".

Dengan jendela ini, ketegangan inti modul terbaca dalam satu lirikan. Perubahan dari AI pun terlihat sebagai *kotak yang bergeser*, bukan hukuman yang datang tiba-tiba.

## 6. Grammar dan gestur

| Aksi Confluence | Gestur | Umpan balik |
| --- | --- | --- |
| `connect` | Tarik kabel elastis dari **port kanan** | Port tujuan yang valid berpendar emas. Yang tidak valid memerah dan menyebut alasannya (misalnya "Jenis aliran tidak cocok"). |
| `disconnect` | **Sayat**: seret garis memotong pipa | Pratinjau di titik potong: "guncangan · 12 tumpah" atau "lepas bersih" |
| (baru) katup | Slider katup atau pembagi aliran di inspektur | Menutup katup secara perlahan mengosongkan pipa **tanpa guncangan**. Kesabaran dihargai. |
| `bend` | Tombol **≈** di atas node perantara; ketukan berputar 0 → 50 → 100% | Loop bypass melengkung di atas node; hover menampilkan ramalan di jendela. Proses yang mengonversi jenis aliran tidak bisa dilewati. |
| `overclock` | **Tahan** pipa atau node. Dial berputar ×1 → ×3 dengan zona emas di ujung tiap tingkat. | Melepas tepat di zona emas memberi panas lebih rendah (pola *active reload*). Ramalan layanan muncul selama ditahan. |
| `build_node` | Seret token dari baki ke **atas pipa** | Pipa berpendar emas lalu node disisipkan di tengahnya. Kalibrasi menahan aliran: pemain bisa sengaja mem-bypass node selama kalibrasi berjalan. |
| `request_node` | Klik kartu "Ajukan" | Bayangan dengan segel hitung mundur. Peluang persetujuan bisa bergantung pada layanan saat ini (misalnya "hanya bila SLA ≥ 70%"). |
| `inspect_node` / `inspect_pipe` | Klik | Angka hanya muncul di inspektur, beserta saran sebab–akibat ("Terlalu lambat: overclock pipa masuk atau bypass satu tahap") |
| `confirm` | Di akhir waktu: tahan untuk mengirim hasil | Kartu akhir |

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
- **Momen Experience Layer:** CRITICAL bila layanan < 45%, COMEBACK bila layanan kembali > 82%, dan stempel TERKUNCI.

## 8. Kontrak paket konten

```js
{
  id, title, kicker, brief, seed, motif: 'blueprint' | 'circuit' | 'terrain',
  clock: { format: 'step' | 'time', start?, per? }, duration, budget, warmup?,
  vocab: { flow, volume, velocity, purity, unit, budget, budgetUnit, service, verbs: { bend, overclock }, roles? },
  flows: [{ id, label, slot }],                     // maks. 4; slot palet, bukan warna
  nodes: [{ id, name, role: 'source' | 'relay' | 'buffer' | 'transformer' | 'sink',
            origin: 'natural' | 'built' | 'infrastructure', glyph,
            flow?, rate?, purity?, reserve?, regen?,                 // sumber
            capacity?, storage?, fill?, gain?, hold?, converts?,      // perantara
            need?: { rate, purity, speed, flow }, vital? }],          // tujuan
  pipes: [{ from, to, capacity, lag, weight? }],
  build: [{ kind, name, glyph, cost, calibration, capacity, gain?, storage?, hold? }],
  requests: [{ id, name, role, flow, rate, purity, glyph, odds, wait, minService?, note }],
  costs: { connect, overclock },
  script: [{ t, lead?, kind: 'need' | 'rate' | 'capacity' | 'outage' | 'purity', node, need? | value? | duration?,
             text, after, warn?, critical?, tone? }],
  objectives: [{ id, kind: 'service' | 'vital' | 'budget', value?, label }],
  variants: { [choiceId]: { patch?, addNodes?, addPipes?, budget? } },
}
```

Yang **dihasilkan platform** dari data itu:

- kolom, urutan, dan koordinat node
- rute ortogonal ber-chamfer, rel balik untuk siklus, dan loop bypass
- semua bentuk, butir, warna semantik, dan jendela target
- ramalan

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
6. **Placeholder untuk deferred:**
   - drain siklus memakai rel balik;
   - persetujuan node memakai `odds` dan `minService`;
   - kapasitas pipa memakai tingkat tebal selubung.

## 11. Contoh konten di repo

| Paket | Domain | Catatan |
| --- | --- | --- |
| `pipe-platform` | — | Sumber A/B, Penyangga, Relay, Proses P, Tujuan 1–3, aliran α |
| `pipe-grid` | Energi | Kemurnian dibaca sebagai kualitas daya, kecepatan sebagai respons. PLTS meredup saat senja, beban puncak, bank menaikkan standar, petir menyambar gardu. Varian mengikuti keputusan e1. Dipakai di arena Grid Senja (beat `e2`). |
| `pipe-credit` | Data/fintech | Data mentah dikonversi menjadi skor oleh Model Skor (konversi jenis aliran). Kampanye 11.11 menuntut kecepatan, regulator memperketat akurasi, API mitra padam. |

## 12. Peta kode

| File | Isi |
| --- | --- |
| `modules/pipe/engine.js` | `setupPipe`, `tick`, `applyPipe`, `canConnect`, `canBend`, `shockOf`, `emits`, `objectivesOf`, `summarizePipe`, `outputOf` |
| `modules/pipe/layout.js` | `layoutPlant` (kolom berlapis stabil), `routePipes` (ortogonal, bundel, rel balik, bypass), uji tabrak dan sayat |
| `modules/pipe/Parts.jsx` | `NodeShape`, `PipeShape`, `SinkWindow`, definisi klip dan pola |
| `modules/pipe/Plant.jsx` | Komposisi; kanvas partikel (satu kanvas, cadangan untuk reduced motion); gestur kabel, tahan, sayat, token, dan bypass; ramalan via `project()`; inspektur |

## 13. Batasan

- EMF/EFR belum didesain di Confluence. Engine ini adalah simulasi peraga.
- Siklus diizinkan dan digambar di rel balik, tetapi formula *cycle degradation* belum diterapkan.
- Tata letak dirancang untuk sekitar 5 kolom × 4 baris. Graf yang lebih besar butuh node "manifold" yang bisa dibuka (belum ada).
- Di ponsel, pabrik digeser horizontal dan belum bisa di-zoom.
