---
created: 2026-11-06
last_updated: 2026-12-24
version: 7
sources:
  - name: "Spatial Interaction"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354453/Spatial+Interaction
    confluence_version: 6
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
  - name: "AI Node"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55345216/AI+Node
    confluence_version: 5
---

# Papan Teater — desain platform untuk Spatial Interaction

> **Desember 2026:** interaksi dan petanya sudah dirancang ulang. Yang berlaku sekarang adalah bagian "Versi sekarang" tepat di bawah ini. Bagian 1 dan seterusnya tentang antarmuka adalah catatan desain lama. Mesin aturannya (`engine.js`) masih sama.

## Versi sekarang: diorama 3D

**Satu gerakan.** Tarik tim ke sebuah tempat, atau ketuk tempatnya. Tambahan pangsa tertulis di atas tiap tempat. Dunia hanya berjalan saat semua tim sibuk.

**Lab dan realm memakai komponen yang sama** (`Board.jsx`). Lab memuatnya lewat registry, realm lewat `LiveModule.jsx`. Perubahan di satu berkas langsung berlaku di keduanya.

| Bagian | Isi |
| --- | --- |
| `world/field.js` | Mengubah paket konten menjadi medan: pantai, sungai, jalan, batas wilayah, tinggi tanah, letak pohon, gunung, dan jembatan |
| `world/ground.js` | Pulau, laut, dan warna wilayah yang menyebar saat tempat berpindah tangan |
| `world/props.js`, `world/models.js` | Pohon, gunung, jembatan, bangunan, bidak tim |
| `world/world.js` | Kamera, cahaya, cuaca, animasi, dan satu-satunya pintu untuk `Board.jsx` |
| `Overlay.jsx` | Label, lencana, panah tarik, dan tangan petunjuk. Semuanya HTML/SVG biasa yang menempel di titik peta |
| `Board.jsx` | Giliran, perintah, krisis, skor, dan bar pasukan |

- Rujukan genre: Rise of Kingdoms (warna dan batas wilayah, barisan pasukan di jalan) dan Clash of Clans (miniatur bangunan, bar pasukan di bawah). Bentuk, palet, dan modelnya dibuat sendiri.
- Paket baru tidak perlu gambar. Medan dan bangunannya dibentuk dari `terrain`, `regions`, dan `sites`.
- Resolusi turun sendiri bila perangkat tidak sanggup menjaga kelancaran.
- Tanpa WebGL, tempat dan tawarannya tampil sebagai daftar yang tetap bisa dimainkan.

> Satu papan operasi untuk strategi regional, perang, kompetisi pasar, pembukaan cabang, akuisisi, perang drone, logistik, dan respons krisis. Kontennya berganti, cara memainkannya tetap.

## 1. Kritik yang dijawab

| Masalah di versi sebelumnya | Jawaban di Papan Teater |
| --- | --- |
| Peta kekurangan daerah dan jalan; tampak seperti benua tanpa jalur | Geografi prosedural dengan wilayah bertepi jelas, jalan bertingkat (tol, jalan, laut, udara), dan jejak kota. Unit **hanya bergerak di jalur** kecuali yang berjenis udara. |
| Semua garis ke semua node muncul sekaligus, maknanya tidak jelas | Saat diam, **tidak ada garis relasi**. Relasi muncul hanya lewat **lensa** (satu jenis per lensa) atau saat sebuah titik **dipilih** (hanya relasi miliknya, berlabel). Legenda hanya menjelaskan apa yang sedang tergambar, dalam satu kalimat. |
| Kurang estetis dan kurang terasa simulasi | Bahasa visual "gambaran operasi bersama" ala sistem C2 seperti Maven Smart System: basemap gelap, warna hanya untuk data, bingkai militer generik, kurung pilihan, cincin jangkauan. Dunia bergerak sendiri: lawan punya niat yang terlihat, kabut sensor, dan skrip dunia diumumkan sebelum terjadi. |

## 1b. Revisi 2 — medan lokal yang hidup

Masukan setelah versi pertama:

- area atau kontinen berbentuk gumpalan terasa buruk;
- jalan sudah benar;
- selain jalan, rasa ilustratif versi "Kota yang Menyala" lebih hidup;
- contoh sebaiknya *masuk ke satu kawasan*, dengan sungai, gunung, dan lembah terlihat.

Jawabannya adalah **peta lokal yang detail, dan medannya ikut bermain**:

| Lapisan | Apa yang dihasilkan platform dari data abstrak konten |
| --- | --- |
| Relief | Heightfield berseed (fbm + ridged noise) dari `mountains` dan `ridges`. Hillshade dan warna hipsometrik hangat, kontur setiap 7% dengan garis indeks lebih tebal, puncak bernama beserta ketinggian. |
| Air | `rivers` dibuat berkelok (*meander*), mengukir lembahnya sendiri, dan melebar ke hilir dengan aliran bergerak. Ada juga `lakes` dan pesisir `sea` dengan beting. |
| Tutupan lahan | Hutan di lereng (mahkota pohon bertekstur) dan sawah berpetak di sekitar permukiman. |
| Jalan | **A\*** di atas medan: jalan mencari lembah, mendaki lewat celah, bergabung menjadi jalur utama, dan menyeberangi sungai lewat **jembatan**. Rasio tanjakan menjadi faktor kecepatan. |
| Area | Wilayah **ditumbuhkan di atas medan** (Dijkstra geodesik dengan biaya lereng dan sungai), sehingga batasnya jatuh di punggung bukit dan sungai. Label area ditaruh di ruang kosong. |
| Permukiman | Skin ilustratif milik platform: `city`, `town`, `village`, `market`, `depot`, `port`, `base`, `radar`, `tower`, `slot`. Ada jejak bangunan berpola jalan, dan jendela menyala saat malam. |

Medan **mengubah simulasi**, bukan hanya tampilan:

- **Tanjakan memperlambat.** Kecepatan di jalan dikalikan `1 / (1 + kemiringan·1,6)`.
- **Punggung bukit menghalangi pandangan.** Sensor memakai *viewshed*: sinar berhenti di punggung yang lebih tinggi dari pengamat. Area yang terlihat digambar sebagai lubang di kabut yang bentuknya mengikuti medan.
- **Hutan menyamarkan.** Unit darat di hutan baru terlihat dari separuh jarak sensor.
- **Malam dan cuaca.** Pada format jam, terang dan gelap mengikuti waktu: malam memangkas jarak sensor 30% dan menyalakan kota. Front cuaca bergerak (`script kind: 'weather'`) memperlambat unit dan mempersempit sensor di bawahnya.

Register visual kembali ke **meja situasi yang hangat**:

- panel grafit dan tinta tulang;
- lembar peta bercetak dengan bingkai, tick koordinat, skala, dan arah utara;
- warna pihak disetel ulang agar tidak tenggelam di medan.

Kendali wilayah tidak lagi berupa lempengan warna rata. Kendali digambar sebagai **batas berwarna yang berpendar ke dalam**, seperti peta strategi.

Pemain dibuka sedikit "di dalam" kawasan, condong ke markasnya. Tombol ⤢ menampilkan seluruh lembar.

## 1c. Revisi 3 — peta bergaya game, cangkang "Kota yang Menyala"

Masukan setelah revisi 2:

1. Peta tidak perlu semi-realistis. Cukup seperti game (rujukan: Albion, Rise of Kingdoms). Realisme mahal, dan kalau tanggung justru gagal di dua arah: tidak realistis, tidak juga sintetis.
2. Di luar peta, versi "Kota yang Menyala" lebih estetis dan intuitif. Ia punya tombol besar yang terasa dinamis (kartu krisis seperti "Lepas data center"), jarum, dan cakrawala. Yang kurang darinya hanya tiga: jalur, peta, dan rantai relasi yang terlalu ramai tanpa maksud.

Jawabannya ada dua lapis.

**Peta game yang dilukis** (`paint.js`). Geografi yang sama dengan yang dimainkan engine dilukis ulang dengan gaya game:

| Unsur | Gaya |
| --- | --- |
| Lahan | Bioma datar berpita (padang, rumput, bukit, dataran tinggi, batu, salju), cahaya *toon* dua tingkat, garis teras di setiap pergantian pita |
| Air | Laut tiga kedalaman dengan beting, garis buih di pantai dan danau, sungai pita dengan inti terang, ombak dan arus bergerak |
| Sprite | Hutan dari pohon bulat dan cemara, bukit, gunung dua sisi dengan puncak bersalju, rumpun rumput, petak sawah |
| Malam dan senja | Warna lukisan itu sendiri yang diwarnai, sehingga semua yang di atasnya tetap tajam |

Lukisan dibuat sekali per paket ke kanvas di belakang SVG, lalu digeser dengan transform CSS yang sama dengan `viewBox`. Pan dan zoom tidak pernah melukis ulang.

**Wilayah sebagai papan heksagon** (`hex.js`). Konvensi genre strategi: wilayah adalah petak yang bisa dihitung, bukan gumpalan.

- Setiap heks daratan milik satu wilayah. Wilayah tetap ditumbuhkan di atas medan, sehingga batasnya jatuh di punggung bukit dan sungai.
- Heks berwarna pemegang wilayah. Heks di sekitar titik yang dipegang ikut berwarna pemegang titik itu, sehingga **setiap perebutan langsung mewarnai peta**.
- Batas antarwilayah berupa garis putus tipis. Batas antarpemegang berupa garis tebal yang berpendar (gaya teritori aliansi).
- Saat heks berpindah tangan, ada **gelombang kilat** yang merambat dari titik yang direbut.

**Bangunan dan unit bergaya game.**

- Permukiman tampak 3/4 di atas alas. Pemiliknya ditandai dengan bendera berkibar (warna pihak, bentuk pihak dalam putih), papan nama dengan ikon jenis, bar kekuatan, dan bar perebutan.
- Unit berupa token pejal warna pihak dengan ikon putih, bar kekuatan, dan panah gerak. Wahana udara melayang dengan bayangan.
- Unit pemain yang sedang bergerak menarik *garis mars* putus-putus yang bergerak.
- Saat titik direbut atau lepas, teks "Direbut!" atau "Lepas!" naik dari titik itu.

**Cangkang live bersama** (`kit/Shell.jsx`). Cangkang ini dipakai ulang oleh kedua modul. Isinya diambil dari versi "Kota yang Menyala":

| Posisi | Isi |
| --- | --- |
| Atas | `LIVE` dengan misi satu kalimat, jam matahari (matahari bergerak, jeda, 1/2/4×), **jarum tarik-tambang** (kiri lawan, kanan kamu), daftar misi bertitik |
| Lapangan | Peta. Bilah lensa di pojok kiri atas, kartu pilihan melayang di samping objek yang disentuh, dok krisis di bawah |
| Bawah | Kas, **kartu krem** untuk cadangan (seret ke titik milikmu), dan **cakrawala**: pangsamu vs pangsa lawan dari awal sampai akhir |
| Cakrawala | Masa lalu nyata, ramalan 40 langkah ke depan, arsir merah di tempat lawan akan menyalip, dan **bayangan biru** yang menunjukkan akibat perintah yang sedang ditimbang (saat menyeret, atau saat memilih kartu krisis) |
| Arena | Rail Orang-orang dan Kabar kembali tampil di samping modul |

**Krisis.** World model bisa menghentikan jam dan menanyakan satu hal:

- dok bawah dengan tiga kartu krem besar dan penghitung waktu;
- kamera menyorot tempat kejadian;
- tahan untuk memerintahkan, atau "Atur sendiri di peta".

Setiap pilihan hanyalah gabungan **perintah platform** (`actions`) dan **efek skrip** (`effects`). Jadi krisis baru cukup ditulis sebagai konten, tanpa kode baru (lihat §10).

## 1d. Revisi 4 — satu dunia dengan Pabrik Hidup

Masukan setelah revisi 3: peta terlalu mirip Rise of Kingdoms. "Seperti RoK" maksudnya analogi *kartunisasi*, bukan meniru RoK. Warna dan desainnya justru tidak tepat. Modul pipa, sebaliknya, dinilai 100% tepat.

Jawabannya adalah memakai register yang sama dengan Pabrik Hidup, sehingga kedua modul live terbaca sebagai satu dunia.

| Unsur | Revisi 3 (ditinggalkan) | Revisi 4 |
| --- | --- | --- |
| Tanah | Bioma hijau terang | Tanah diorama gelap hangat (seperti halaman pabrik). Pita relief tipis, hutan hijau redup, air slate, salju kusam |
| Wilayah | Papan heksagon berwarna | **Halaman** seperti zona pabrik: garis putus krem saat bebas; saat dipegang, sapuan warna tipis dan pendar lembut di dalam batas. Diperebutkan = arsir |
| Nama wilayah | Huruf kapital tebal ala game | Mono kapital berjarak, seperti nama zona pabrik, dengan pemegang dan nilai di bawahnya |
| Permukiman | Rumah terang beratap merah, papan nama gelap | Bangunan 3/4 dari palet pabrik, **jendela menyala sebanding kekuatan**, cincin dan panji pihak, nama krem dan baris stat mono, **gelembung masalah** yang sama dengan pabrik (direbut, terancam, lemah) |
| Jalan | Jalan krem bergaya game | Pita aspal seperti jalan servis pabrik: garis tengah putus, lampu di jalan utama, **lalu lintas yang bergerak** |
| Unit | Token pejal | Kendaraan: van atau truk berwarna pihak dengan lampu sorot saat malam, drone dengan rotor berputar. Lencana bentuk pihak dan glyph tetap di atasnya |

**Permukaan lahan** (masukan berikutnya: lahan terasa kosong):
- Setiap pita ketinggian kini menjadi **lempeng bertingkat**, dengan bayangan jatuh di bawah tepinya dan bibir terang di atasnya, seperti diorama berlapis.
- Dataran dipecah menjadi **tambalan padang dan tanah kering**, ditambah butiran halus pada permukaan.
- Tepi sungai dan danau menjadi **lahan basah** dengan alang-alang dan genangan.
- Lereng terjal diberi **bebatuan**, lereng tengah diberi **semak**.
- Di sekitar permukiman ada **kebun berbaris** dan petak sawah dengan ukuran bervariasi.

Semua ini dihasilkan dari geografi yang sama, tanpa tambahan data konten.

**Relief: lembah dan ketinggian yang terbaca** (masukan berikutnya: "permukaan" bukan awan atau tekstur, melainkan garis minimalis yang menunjukkan lembah dan ketinggian; tanpanya hutan tampak seperti ikon pohon yang ditempel):
- **Garis kontur** di atas seluruh daratan, seperti peta survei: garis tipis tiap langkah ketinggian dan garis indeks yang lebih tebal tiap langkah kelima. Keduanya krem dengan bayangan gelap tipis, sehingga terbaca di tanah gelap. Garis ini melintas di bawah dan di antara hutan, sawah, serta permukiman, jadi semuanya duduk di lereng yang sama. Bentuknya vektor (tajam di semua zoom) dan digabung menjadi dua path supaya geser peta tetap ringan.
- **Relief tampilan**: tinggi model ditambah gelombang lembut (punggungan kecil dan cekungan) di dataran. Gelombang ini mendatar ke arah sungai (dasar lembah) dan di pegunungan (sudah punya relief sendiri). Ini murni presentasi. Model dunia tetap memakai `land.h`, jadi gerak unit, pandangan, dan aturan tidak berubah.
- **Hillshade kontinu** dari relief itu (cahaya dari barat laut), ditambah tint ketinggian: lembah lebih gelap, punggungan lebih terang.
- **Pohon mengikuti lereng**: tajuk di sisi yang membelakangi cahaya ikut gelap, tajuk yang menghadap cahaya sedikit lebih terang. Sawah dibuat semi-transparan agar bayangan lereng tembus. Hutan dan sawah jadi terbaca sebagai tutupan di atas tanah, bukan stiker.
- Lempeng bertingkat kini hanya dipakai di dataran tinggi (≥ pita bukit). Dataran rendah dibawa oleh kontur, sehingga tidak ada dua bahasa relief yang bertabrakan. Tambalan sawah dan rumput dikurangi supaya garis terbaca.

Papan heksagon (`hex.js`) dihapus. Kendali wilayah tetap papan skor. Perubahannya terlihat dari pendar halaman, cincin titik, dan teks naik "Direbut!" atau "Lepas!".

## 1e. Revisi 5 — Nol-Beban Kognitif & Kompatibilitas Dunia Dinamis

Masukan setelah revisi 4 & pengetesan langsung: meskipun panduan kompas dan label sederhana sudah ditambahkan, antarmuka masih terasa *overwhelming* dan tidak intuitif secara mekanisme maupun visual lintas konten apa pun.

Akar masalahnya bukan pada gambar peta, melainkan pada **model mental interaksi dan beban memori kerja**:

1. **Inverted Agent-First RTS Micro.** Pemain dipaksa mengingat matriks kemampuan unit tersembunyi, mencari kendaraan kecil, menyeret melintasi peta, lalu membaca popup empat baris. Mengklik titik justru membuka `Inspector` baca-saja tanpa tombol aksi.
2. **Working-Memory Overflow.** Terlalu banyak sinyal visual bersaing sekaligus: modal tutorial penuh `FieldPrimer`, kartu saran 440px menutupi peta, mobil trafik dekoratif yang menyerupai unit asli, label status dua baris di semua titik, serta header analog `Gauge` yang tebal.
3. **Model Kredit (bukan Tunai).** Biaya belajar dibayar di depan sebelum pemain merasakan satu pun keputusan berdampak dan respons dunia.

Solusi 100% milik platform (`tactics.js`, `Guide.jsx`, `Panels.jsx`, `Theatre.jsx`) agar tetap kompatibel dengan paket konten dinamis/adaptif dari world model backend:

| Prinsip | Implementasi Platform | Kenapa tahan konten dinamis |
| --- | --- | --- |
| **Grammar 4 arketipe universal** | `archetypeOf(op.kind)` memetakan semua operasi ke 4 warna/ikon tetap: **Kuasai** (`capture`/`partner`/`build`), **Tekan** (`attack`), **Jaga** (`defend`/`repair`), **Dukung** (`collect`/`scout`). | AI boleh memberi nama operasi apa pun; warna dan intuisi tombol tetap sama. |
| **Target-First Smart Dispatch** | Ketuk titik/lawan → sistem memilihkan unit terbaik (prioritas siaga, ETA tercepat, kekuatan tertinggi), menyalakan jalur + bayangan Cakrawala, lalu menampilkan ≤3 tombol aksi 1-ketuk (dengan opsi `ganti unit` dan `Detail & relasi ▸` terlipat). | Menurunkan usaha dari *N unit × M titik* menjadi 1 ketuk pada tujuan (*10% user, 90% sistem*). |
| **Unit-Aiming & Deploy-Aiming (+ seret-lepas)** | Ketuk kartu unit di **Squad Dock** bawah → titik tak relevan meredup, target valid menyala dengan lencana aksi (`+16%`, `Tekan`, `Jaga`) untuk eksekusi 1-ketuk. Ketuk kartu cadangan krem → markas sendiri menyala emas. Seret-lepas tetap berfungsi penuh. | Bekerja untuk unit darat maupun udara tanpa menghafal aturan jalan atau matriks izin. |
| **Anggaran Perhatian (≤3 suar)** | `triageHotspots` membatasi sorotan otomatis ke **≤1 ancaman** (`Diincar!`/`Kritis!`) + **≤2 peluang** diegetik langsung di atas titik. Ancaman di luar kamera muncul sebagai panah tepi layar (*tap to pan*). | Peta dengan 12 atau 40 titik tetap tenang. |
| **Anti-kebisingan** | Mobil trafik dekoratif dihilangkan dari `Theatre` (hanya unit permainan nyata yang bergerak); label status baris ke-2 hanya muncul saat dipilih/di-hover/terancam; label kartografi dan nama wilayah diredupkan. | Sinyal = data; dekorasi tidak pernah menyamar sebagai entitas aktif. |
| **Zero-Wall Opening & Jeda Taktis** | Modal tutorial penuh diganti pita undangan tipis `OpeningInvite` di atas peta + 1 busur panduan ke peluang terbaik. Aksi pertama langsung menyalakan waktu. Saat memilih target/membidik, `useRuntime({ hold })` menjeda waktu otomatis agar pemain tidak panik. | Rasio reward-ke-usaha langsung terbayar di detik pertama. |
| **Micro-Reward Model Tunai** | Bilah tarik-tambang horizontal dengan kilat `+Δ%`, riak komando instan, ledakan konfeti CSS saat perebutan/pembangunan, lencana naik `DIREBUT!`, dan dengung sukses saat sasaran terpenuhi. | Setiap keputusan kecil memberi umpan balik visual dan audio langsung. |

Otomasi (*Doctrine*) disederhanakan menjadi **preset 1-klik** (`doctrinePresets`) yang diturunkan secara dinamis dari `unit.ops` dan kamus `pack.doctrine`, dengan pembangun aturan `KETIKA/LAKUKAN/PADA` tersimpan di bagian terlipat `Aturan khusus ▸`.

**Arah visual peta — *Obsidian-Slate Architectural Tabletop*.** Meski beban kontrol sudah turun, tekstur peta cokelat yang penuh noise (petak sawah miring, titik kebun, kerikil, gunung segitiga kartun, dan pita batas wilayah 24 px) masih membuat mata lelah. Permukaan peta (`paint.js`, `MapLayers.jsx`, `Entities.jsx`, `.th-warm`) dibangun ulang menjadi meja arsitektural matte gelap yang tenang: elevasi obsidian-slate halus tanpa grain piksel, teras dataran tinggi tipis dengan chevron puncak minimalis, hutan sebagai dua lapis poligon kanopi organik mulus, air teal gelap yang mundur, garis kontur berbisik, serta batas wilayah hairline tanpa neon tebal. Warna pihak memakai aksen semantik bersih (cobalt `#5aa8ff`, coral `#ff5e4d`, periwinkle `#b79eff`, chalk `#c6d0dc`) dan pencahayaan malam yang tetap terbaca.

**Ikonografi Swiss / Kartografi khusus (`icons.jsx`) & token machined.** Seluruh ikon generik bawaan (`Sparkles`, `Coins`, `Swords`, `Settings`, `Zap`), karakter Unicode (`★`, `◆`, `●`, `○`, `▸`, `ƒ`), rumah kotak prosedural, kendaraan mainan, bendera tongkat, dan gelembung bicara kartun di dalam `src/experience/modules/spatial/` diganti satu pustaka vektor duotone 24×24 khusus: ikon aksi mengikuti `op.kind` (`Claim`, `Accord`, `Construct`, `Strike`, `SignalDisrupt`, `Fortify`, `Restore`, `Recon` optik tanpa *sparkles*, `Extract`), instrumen HUD konsisten (`ReserveIcon` lintas domain, `AutoLoopIcon`, `ReticleIcon`, `WaypointIcon`, `DeployIcon`, `SwapIcon`, `ObjectiveMark`), situs tampil sebagai medali obsidian-slate dengan emblem arsitektural dan busur kekuatan radial, serta unit menjadi *counter* taktis satu-bagian dengan glyph peran kontras tinggi.

## 2. Analisis paralel: tiga hipotesis

Tiga hipotesis dinilai 1–5 terhadap kriteria produk:

| Kriteria | H1 Peta Operasi Berlensa (dekat Maven) | H2 Papan Teritori | H3 Jaringan Rute |
| --- | --- | --- | --- |
| Terasa game + simulasi | 3 | 5 | 4 |
| Biaya interaksi rendah | 3 | 5 | 3 |
| Kurva adiktif | 2 | 4 | 4 |
| Estetis | 5 | 3 | 4 |
| Playful tapi serius | 3 | 4 | 4 |
| Lintas konten | 5 | 3 | 3 |
| **Total** | 21 | 24 | 22 |

Masing-masing hipotesis punya kelemahan:

- **H1** paling indah dan paling netral konten, tetapi tidak punya *loop skor*. Rasanya seperti dasbor analis.
- **H2** paling jelas sebagai permainan, tetapi lemah untuk wilayah udara dan relasi non-teritori.
- **H3** memberi rasa optimasi, tetapi pengaruh dan akuisisi terasa ditempel.

**Keputusan: hibrida "Papan Teater dengan Lensa".**

- **Dari H2:** wilayah adalah papan skor.
- **Dari H3:** jalan adalah satu-satunya garis yang selalu tampil, dan di situlah unit bergerak.
- **Dari H1:** gaya visual, plus relasi yang disaring lewat lensa dan lewat pilihan.

Referensi yang dipakai:

- **Basemap:** CARTO Dark Matter (warna basemap).
- **Panel:** Palantir Blueprint (palet panel), dengan inspektur di kanan dan waktu di bawah.
- **Simbol:** MIL-STD-2525/APP-6 (bingkai = pihak).
- **Jangkauan lawan:** Command: Modern Operations (cincin lawan putus-putus dan hanya muncul bila terdeteksi).
- **Niat lawan:** Into the Breach (niat lawan terlihat).
- **Label:** prinsip deklaterasi label dari Kongsberg.

## 3. Prinsip

1. **Peta bersih sampai pemain bertanya.** Relasi adalah jawaban atas pertanyaan, bukan dekorasi.
2. **Pola garis membawa makna, bukan hanya warna.** Pemain buta warna tetap bisa membaca.
3. **Satu gestur utama: seret.** Semua instruksi Confluence (nav, operation, plan, deploy) dimulai dari menyeret.
4. **Konsekuensi terlihat di tempat kejadian.** Cincin progres, warna wilayah yang merembes, riak, dan niat lawan, bukan hanya teks log.
5. **Lawan bernapas.** Lawan diberi jeda di antara langkahnya, sehingga ada jendela yang bisa dibaca dan dimanfaatkan pemain.

## 4. Anatomi layar (revisi 3)

```
┌ LIVE · misi ─ jam matahari (jeda, 1/2/4×) │ JARUM tarik-tambang │ misi ● ● ● ┐
├──────────────────────────────── PETA ─────────────────────────────────────────┤
│ [lensa: Peta · Pangsa · Rantai pasok · …]                      (Lab: Laporan) │
│        kartu pilihan melayang · tooltip seret · notice · lencana jeda         │
│ ┌ dok krisis: judul · 3 kartu krem · tahan untuk memerintahkan ┐  [+][−][⤢]   │
├─ Kas │ kartu krem cadangan (seret) │ petunjuk ─┬─ CAKRAWALA (kamu vs lawan) ──┤
└──────────────────────────────────────────────┴──────────────────────────────┘
```

Urutan lapisan peta dari bawah ke atas:

1. Lukisan lahan (kanvas, diwarnai senja atau malam)
2. Ombak dan arus sungai
3. Halaman wilayah: garis putus saat bebas; saat dipegang, sapuan dan pendar batas
5. Jalan dan jembatan
6. Nama sungai, danau, laut, dan puncak
7. Nama wilayah dan pemegangnya
8. Kabut pandangan (*viewshed*)
9. Cuaca
10. Relasi
11. Niat lawan
12. Garis mars dan rencana
13. Pratinjau seret
14. Permukiman bergambar
15. Kontak hilang
16. Unit
17. Riak dan teks naik
18. Sorotan krisis
19. Vignette

Di ponsel:

- jarum dilipat menjadi bar tarik-tambang di samping jam;
- bilah lensa bisa digulir;
- kartu pilihan menjadi lembar bawah di dalam peta;
- modul bisa digulir, sehingga peta tetap besar dan cakrawala ada di bawahnya.

## 5. Grammar dan gestur

| Aksi Confluence | Gestur | Umpan balik sebelum komit |
| --- | --- | --- |
| `inspect_node` | Klik titik atau unit; hover 150 ms untuk pratinjau | Hanya relasi miliknya yang tampil dan diberi label; sisanya diredupkan ke 30% |
| `nav_node` | Seret unit ke sebuah titik | Rute menempel ke jalan dan menyala emas; ruas di dalam jangkauan lawan berwarna oranye; chip berisi ETA dalam langkah |
| `execute_operation` | Lepas di atas titik atau unit lawan | Kartu berisi ≤4 operasi valid. Operasi default sudah disorot, jadi lepas lalu satu ketukan sudah cukup. Tiap operasi menampilkan durasi, biaya, peluang, dan **ramalan perubahan papan skor (+18%)** |
| `build_plan` / `execute_plan` | Seret dari chip bernomor di ujung rute | Langkah ditambahkan (append); rute lanjutan digambar putus-putus dengan nomor |
| `deploy_node` | Seret kartu Cadangan ke peta | Titik milik sendiri berbingkai emas sebagai sasaran valid |
| `assign_model` | Kartu Doktrin di inspektur: **KETIKA … LAKUKAN … PADA …** | Unit menjalankan aturan itu sendiri setiap langkah. Lencana ƒ menyala saat aturan menembak, dan perintah langsung tetap didahulukan |
| `confirm` | Di akhir waktu: tahan untuk mengirim hasil | Kartu akhir berisi kendali, titik dimiliki, sumber daya, dan sasaran |

Kata kerja Doktrin adalah id engine (`idle/threat/weak/site_hit`, `capture/attack/defend/retreat/collect`, `nearest/weakest/richest/home`). Label kata-katanya berasal dari konten. Ini adalah **Model** dalam spesifikasi Confluence: pemain memadatkan keadaan arena menjadi formula yang dijalankan sendiri.

## 6. Relasi dan lensa

| Jenis (engine) | Pola | Warna | Arti (kalimat legenda) | Sumber |
| --- | --- | --- | --- | --- |
| `supply` | Mengikuti jalan, titik bergerak, tebal = volume | tulang `#DCE0E5` | mengalir dari pemasok ke unit, mengikuti jalan | Diturunkan engine: pemasok terdekat milik pemain → unit |
| `influence` | Lengkung meruncing, titik di wilayah | ungu `#BD6BBD` (merah bila milik lawan) | titik ini menyumbang kendali ke wilayahnya | Diturunkan engine: titik dimiliki → wilayah |
| `threat` | Lurus putus-putus + panah | oranye `#EC9A3C` | siapa bisa menekan siapa | Diturunkan engine: jangkauan lawan yang **terdeteksi**, termasuk niat |
| `alliance` | Garis ganda, titik di pemilik | toska `#13C9BA` | terikat; titik = pemilik | Konten + hasil kemitraan/akuisisi |
| `intel` | Bertitik dengan denyut | lime `#B6D94C` | sensor yang sedang melihat kontak | Diturunkan engine: sensor → kontak |

Aturan tampil:

- **Diam:** tanpa relasi, kecuali rencana sendiri dan ≤3 niat lawan yang mengarah ke milikmu.
- **Lensa:** satu jenis relasi untuk seluruh peta. Lensa Kendali juga menebalkan warna wilayah. Lensa berganti lewat tombol, atau tombol **L** untuk berputar.
- **Pilih:** hanya relasi milik entitas itu, semua jenis, dengan label jenis di tengah garis. Hover sebuah kelompok di inspektur mengisolasi satu jenis.
- **Hover tanpa pilihan:** pratinjau relasi pada 50% opasitas.
- **Legenda:** daftar pihak selalu tampil; jenis relasi hanya tampil bila ada di layar, memakai nama dari konten (misalnya "Rantai pasok" atau "Logistik & daya").

## 7. Simbologi

**Bentuk bingkai menunjukkan pihak, dan warnanya mengulang informasi yang sama:**

| Pihak | Bingkai | Warna |
| --- | --- | --- |
| Pemain | persegi panjang membulat | biru `#4C90F0` |
| Lawan | belah ketupat | merah `#E76A6E` |
| NPC | persegi | hijau `#32A467` |
| Kosong | lingkaran abu putus-putus | abu |
| Slot bangun | kotak putus-putus dengan tanda + | — |
| Kontak hilang | bingkai putus-putus pada 40%, tanda **?**, dan cincin ketidakpastian yang melebar sesuai umur kontak | — |

**Glyph menunjukkan jenis**, dipilih konten dari set resmi (`kit/glyphs.js`).

**Ditambahkan engine:**

- busur kekuatan
- cincin progres tugas (putih) atau cincin progres rebut (warna pihak)
- garis arah gerak
- bayangan untuk unit udara
- cincin benteng
- lencana doktrin ƒ
- kurung cyan untuk yang dipilih, kurung emas untuk sasaran valid

**Label:**

- Titik besar selalu berlabel. Titik kecil berlabel saat di-zoom, dipilih, di-hover, atau terhubung dengan yang dipilih.
- Label memakai garis penunjuk 45°.
- Unit yang diam di sebuah titik menyebar ke kiri bawah, sehingga tidak menutupi label titik.

## 8. Dunia yang hidup

- **Jam dunia:** 1 langkah ≈ 0,7 detik pada 1×, dengan kecepatan 2× dan 4×.
  - **Asisten:** peringatan menurunkan kecepatan ke 1×, kejadian kritis menjeda jam.
  - **Notice di atas peta** menjelaskan alasannya.
- **Niat lawan:** setiap keputusan AI lawan atau NPC menjadi niat (`move / capture / attack / partner`). Niat itu digambar sebagai panah oranye berlabel "NIAT · …" bila lawannya terlihat.
- **Kabut sensor:** di luar jangkauan sensor peta diredupkan. Kontak yang keluar dari jangkauan meninggalkan jejak "terakhir terlihat".
- **Skrip dunia dengan waktu peringatan (`lead`):** diumumkan sebelum terjadi, ditandai ▲ di strip waktu. Jenisnya:
  - unit baru muncul
  - suntikan sumber daya ke lawan
  - nilai sebuah titik berubah
- **Momen Experience Layer** yang diperoleh sistem sendiri:
  - CRITICAL saat lawan menguasai papan;
  - COMEBACK saat papan berbalik.
- **Dinamika engine:**
  - pergerakan di graf jalan (Dijkstra; wilayah lawan lebih mahal)
  - operasi berdurasi yang bisa ditahan bila diperebutkan
  - pertempuran kecil saat unit berlawanan berdekatan
  - titik bergarnisun melawan balik
  - pendapatan dari titik
  - regenerasi

## 9. Kurva adiktif (dan batasnya)

- **Ramalan sebelum komit.** Saat menyeret, pemain sudah melihat ETA, ruas berbahaya, dan "+% papan skor". Keputusan terasa sebagai hipotesis yang diuji, bukan tebakan.
- **Konsekuensi menyebar terlihat.** Warna wilayah merembes, riak muncul saat rebut, hilang, atau kontak baru.
- **Niat lawan terbaca.** Ini memberi teka-teki "potong jalurnya atau perkuat titiknya?".
- **Doktrin.** Kenikmatan melihat aturan buatan sendiri bekerja tanpa disuruh.
- **Waktu bernapas.** Asisten memberi jeda saat genting. Tidak ada hukuman karena berpikir.

Pitfall yang dihindari:

- garis kusut secara default;
- "chatbot berbalut peta" (perintah diketik, hasil hanya berupa teks log, menunggu AI berpikir);
- kepadatan panel ala alat analis;
- konten yang mengubah gaya visual.

## 10. Kontrak paket konten

Paket konten adalah data saja (lihat `src/experience/content/spatial/*.js`).

```js
{
  id, title, kicker, brief, seed,
  world: { width: 1600, height: 1000, scale: '1 : 80.000',
           sea?: { edge: 'south' | 'north' | 'west' | 'east', at: 0.9 },
           mountains?: [{ name?, at: [x, y], r, h }], ridges?: [{ name?, path: [[x, y], ...], w, h }],
           rivers?: [{ name, path: [[x, y], ...], width }], lakes?: [{ name, at, r }], forests?: [{ at, r }] },
  light?: 0..1,                                                       // terang tetap untuk jam non-waktu
  clock: { format: 'step' | 'day' | 'time', start?, per?, label? },
  duration, fog, aiPause, grace,
  resources: { player, enemy },
  vocab: { resource, resourceUnit, score, region, unit, site },
  sides: { player: { label }, enemy: { label }, npc: { label } },
  linkNames: { supply, influence, threat, alliance, intel },          // nama domain untuk 5 jenis engine
  lenses: [{ id, type, label, question }],                            // pertanyaan yang dijawab lensa
  regions: [{ id, name, at: [x, y], value, island?, size? }],         // pusat abstrak; poligon dibuat engine
  sites: [{ id, name, region?, at, kind: 'city' | 'hub' | 'slot', skin?: 'city' | 'town' | 'village' | 'market' | 'depot' | 'port' | 'base' | 'radar' | 'tower' | 'slot',
            side?, glyph, size, value, yield, strength,
            supplier?, entry?, range?, sensor? }],
  paths: [{ a, b, kind: 'highway' | 'road' | 'track' | 'rail' | 'sea' | 'air', name? }],   // geometri dibuat A*
  ops: { [id]: { label, icon, kind: 'capture' | 'attack' | 'defend' | 'collect' | 'scout' | 'partner' | 'build' | 'repair',
                 targets: ['free_site' | 'own_site' | 'npc_site' | 'enemy_site' | 'enemy_unit' | 'slot'],
                 duration, cost, power, range, chance, default?, becomes?, done?, fail? } },
  units: [{ id, name, side, glyph, at, ops: [opId], speed, range, sensor, mobility?: 'air', power?,
            behaviour?: { kind: 'expand' | 'raid' | 'patrol' | 'hold' | 'trade', sites? } }],
  pool: [{ id, name, glyph, cost, ops, ... }],                         // deploy_pool
  relations: [{ type, a, b, label }],                                  // relasi statis dari konten
  doctrine: { when: [{ id, label }], do: [...], on: [...] },          // kosakata Model
  objectives: [{ id, kind: 'share' | 'hold' | 'regions' | 'resource' | 'protect', value | sites | site, label }],
  mission?: 'satu kalimat misi untuk bilah LIVE',
  script: [{ t, lead?, kind: 'spawn' | 'resource' | 'site' | 'weather' | 'unit' | 'hold' | 'crisis', ..., warnText, after, warn?, critical?, mark? }],
  // crisis: { t, kind: 'crisis', focus?: siteId | unitId, kicker, title, body, seconds?,
  //           options: [{ id, kicker, label, description, hint?,
  //                       actions?: [aksi modul: { type: 'order' | 'deploy' | 'doctrine' | 'cancel', ... }],
  //                       effects?: [entri skrip: { kind: 'resource' | 'site' | 'unit' | 'hold' | 'spawn' | 'weather', ... }],
  //                       after?, tone? }] }
  text: { deploy, unitDown, siteDown },                                // templat kalimat
  variants: { [choiceId]: { sitePatch?, resources? } },
}
```

Yang **dihasilkan platform** dari data itu (revisi 3):

- **heightfield:** pita bioma, cahaya toon, garis teras, dan puncak;
- **air:** sungai berkelok yang mengukir lembah, danau, pesisir, buih, dan ombak;
- **tutupan lahan:** hutan sprite dan petak sawah;
- **jalan A\*:** lengkap dengan jembatan dan tanjakan;
- **wilayah:** ditumbuhkan di atas medan, lalu dipetakan ke **papan heks**;
- **bangunan 3/4** per skin, bendera, dan papan nama;
- **cangkang:** jarum, misi, kartu, cakrawala, dan dok krisis;
- semua warna, bentuk, dan label.

Konten tidak pernah mengirim gambar, warna, atau kode. Krisis ditulis dengan kosakata yang sama dengan skrip.

## 11. Keluaran (skema Confluence)

```json
{
  "module_type": "spatial_interaction",
  "feature_type": "spatial",
  "action_data": {
    "instructions": [{ "node_id": "eks", "instruction_type": "operation", "operation": "buka", "target_node_id": "teluk", "t": 3 }],
    "plans": [{ "node_id": "promo", "steps": [{ "type": "nav", "target_position": "teluk" }, { "type": "operation", "operation": "kontrak", "target_node_id": "teluk" }] }],
    "deployments": [{ "node_id": "eks2-4", "deploy_to": "hubraya" }],
    "models": [{ "node_id": "kurir", "model": { "when": "site_hit", "do": "defend", "on": "weakest" } }],
    "confirmed": true
  },
  "summary": { "share": 0.51, "enemyShare": 0.22, "sites": 5, "regions": 3, "resource": 260, "lostUnits": 0, "objectives": [] }
}
```

- `models` adalah tambahan untuk aksi `assign_model`, yang di Confluence belum punya kolom keluaran.
- `summary` adalah ringkasan yang dipakai `resolve()` arena.

## 12. Contoh konten di repo

| Paket | Domain | Yang berbeda dari platform |
| --- | --- | --- |
| `spatial-platform` | — | Semua placeholder |
| `spatial-kirimin` | Perang pasar regional, ekspansi cabang, akuisisi | Kirimin vs Gudangku, 7 pasar, "Buka cabang / Akuisisi / Perang harga / Kunci kontrak / Bangun gudang"; dipakai di arena Runway (beat `b3s`) |
| `spatial-drone` | Perang drone, kendali selat | Wahana udara mengabaikan jalan, radar dan pertahanan udara dengan jangkauan, "Intai / Serang presisi / Jamming / Buka koridor / Pasang relay" |

## 13. Peta kode

| File | Isi |
| --- | --- |
| `modules/kit/Shell.jsx` | Cangkang live bersama: `LiveTitle`, `SunClock`, `Gauge`, `SplitBar`, `Missions`, `Horizon`, `Toolbox`, `Crisis`, `Coach`, `Verdict`, `PausedBadge` |
| `modules/kit/crisis.js` | `openCrisis`, `resolveCrisis`, `optionView`. Runtime menjeda saat `state.crisis` muncul (`rt.interrupt`, `rt.choose`) |
| `modules/spatial/paint.js` | Pelukis peta diorama (palet tanah Pabrik Hidup): raster pita relief, garis teras, pesisir, sungai, sawah, sprite pohon, bukit, dan gunung. Dibuat sekali per paket |
| `modules/spatial/terrain.js` | Medan lokal prosedural: heightfield, sungai, tutupan lahan, kontur (*marching squares*), jalan A\* dan jembatan, area geodesik, viewshed, jejak bangunan |
| `modules/spatial/engine.js` | `setupSpatial`, `tickSpatial`, `applySpatial`, `findRoute`, `previewRoute`, `opsFor`, `forecastOp`, `control`, `sensors`, relasi turunan, doktrin, perilaku AI, `outputOfSpatial` |
| `modules/spatial/MapLayers.jsx` | `LandCanvas` (lukisan di belakang SVG, digeser dengan transform CSS), ombak, `Zones` (halaman wilayah), nama wilayah, jalan dengan lampu dan lalu lintas, jembatan, label medan, cuaca, kabut |
| `modules/spatial/Entities.jsx` | Bangunan 3/4 dengan palet `pipe/Skins.palette`, jendela menyala, panji, gelembung masalah, kendaraan dan drone, kontak hilang, `Links`, `Intents`, `Plans` (garis mars), `DragPreview`, `Bursts` |
| `modules/spatial/Panels.jsx` | Legenda, Inspektur dan Doktrin (di dalam kartu pilihan), Laporan, kartu operasi |
| `modules/spatial/Theatre.jsx` | Komposisi cangkang, geser/zoom/cubit, seret-lepas, deploy, krisis, cakrawala (ramalan dan bayangan), bilah lensa |

## 14. Batasan dan pertanyaan terbuka

- EMF/EFR untuk modul ini belum didesain di Confluence. Engine di repo adalah simulasi peraga, belum kontrak runtime.
- Penyerangan unit bergerak memakai titik terdekatnya sebagai tujuan. Pengejaran sejati butuh rute dinamis.
- Bundel garis untuk lebih dari 25 relasi baru dirancang, belum diimplementasikan; paket contoh berada di bawah batas itu.
- Rencana belum bisa diurutkan ulang (hanya ditambah atau dibatalkan).
- Krisis adalah satu pertanyaan dengan pilihan tetap. Krisis bercabang (pertanyaan lanjutan) belum ada.
- Cakrawala meramal 40 langkah ke depan dengan simulasi ringan (tanpa geometri sensor), dihitung ulang setiap 3 langkah. Untuk world model sungguhan, ramalan ini sebaiknya dikirim server.
- Medan dibuat dan dilukis sekali per paket, sekitar 0,6–0,8 detik di browser. Untuk lembar yang jauh lebih besar, pembuatan ini perlu dipindah ke Web Worker atau dikirim jadi dari server.
- Jembatan belum menjadi titik yang bisa direbut atau dirusak. Ini kandidat mekanik berikutnya (titik sempit).
- Keseimbangan angka (kekuatan lawan, harga operasi) adalah tanggung jawab world model. Nilai di paket contoh hanya untuk peragaan.
