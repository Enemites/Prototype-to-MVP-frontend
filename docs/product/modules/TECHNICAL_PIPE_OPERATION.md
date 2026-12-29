---
created: 2026-11-06
last_updated: 2026-12-29
version: 8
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

## Versi baru di Lab: merancang chip (Desember 2026)

Hanya di Lab, tombol **Baru**. Realm masih memakai Pabrik Hidup yang dijelaskan di bawah bagian ini.

**Yang dilakukan pemain.** Menarik satu goresan dari sumber sinyal, lewat blok, sampai ke layar pemakainya. Layar itu langsung menunjukkan hasilnya: foto berbintik, game yang separuh tergambar, atau panggilan yang tersendat.

**Kenapa tetap teknis.** Ketiga ukurannya berasal dari rancangan Confluence (volume, kemurnian, kecepatan), dan pilihannya sama dengan yang dihadapi perancang chip: blok pengolah gambar cepat tapi kurang bersih, blok AI paling bersih tapi lama, mempercepat blok membuatnya panas, dan membagi beban butuh bahan lebih.

**Kenapa terbaca tanpa istilah.**

| Ukuran | Terlihat sebagai |
| --- | --- |
| Volume | gambar yang belum terisi penuh, dan tebal jalur |
| Kemurnian | bintik di gambar, dan titik kotor yang berjalan di jalur |
| Kecepatan | tanda tunggu di atas gambar |
| Kesibukan blok | sel yang menyala di dalamnya |
| Panas | blok yang terisi merah dari bawah |
| Penyebab masalah | blok bercincin merah, ditambah satu kalimat pendek |

**Kenapa tidak berulang.** Satu hari berisi 4 sampai 6 kejadian. Tiap kejadian dipilih acak dari beberapa kemungkinan dan bisa membidik rancangan pemain sendiri (`@busiest` = blok yang paling diandalkan). Rancangan yang tadinya cukup harus diubah karena kebutuhannya berganti, bukan karena levelnya diganti.

**Gestur.** Tarik untuk menyambung. Sapu melintang atau ketuk jalur lalu **Potong** untuk memutus; bahannya kembali. Seret blok dari laci ke lantai atau ke tengah jalur. Ketuk blok lalu **Percepat**. Selama jari menempel, waktu melambat sampai 0,15 kali. Semuanya juga bisa dengan papan ketik.

**Isi yang dikirim backend** (contoh lengkap: `src/experience/content/pipe/ponsel.js`):

- `nodes`: `role: 'source'` (`flow`, `rate`, `purity`), `role: 'block'` (`capacity`, `clean`, `delay`, `art`), `role: 'sink'` (`view`, `takes`, `need`, `words`).
- `shelf`: blok yang bisa ditambahkan, dengan `cost` dan `approval` bila perlu izin.
- `moments`: daftar kejadian. Satu butir berupa array berarti "pilih salah satu".
- `budget`, `costs.wire`, `owner`, `finish`, `after`.

**Keluaran.** Tetap `tech_pipe_operation` dengan `action_data.actions` (`connect`, `disconnect`, `bend`, `overclock`, dan seterusnya) dan `confirmed`. Tambahannya opsional: `served`, `total`, `moments`.

**Kode.** `modules/pipe/next/`: `model.js` (aturan, fungsi murni), `route.js` (mencari jalan jalur), `Floor.jsx` (lantai chip dan gestur), `Art.jsx` (gambar blok dan layar), `Next.jsx` (jalannya hari).

**Diuji dengan** 709 hari simulasi pemain ceroboh yang tidak pernah membatalkan langkah: 6 hari buntu di satu kejadian. Rata-rata 0,4 sampai 2,3 langkah per kejadian.

## Penilaian & peningkatan (revisi 6)

Masukan pemilik: *"optimalkan lagi visualisasi, keseruan, dan desainnya … ada yang kurang, saya tidak tahu apa."* Kelima paket dimainkan ujung ke ujung (1440×900 dan iPhone 13, plus arena Grid Senja). Dioramanya sudah kuat. Yang kurang ada di sekelilingnya: **dunia belum menjawab pemain**, dan **pemain belum melihat kemajuannya menuju sesuatu**.

**Temuan, dari dampak terbesar:**

1. **Tidak ada lingkaran kemajuan dan hadiah.** Engine sudah punya mekanik kunci (15 langkah di dalam kotak), tetapi hanya muncul sebagai baris kabar. Tidak ada yang terisi, terhitung, atau dirayakan.
2. **Tujuan tiap sink sulit dibaca.** Keadaannya tersebar di angka kecil, lampu, dan gelembung. Di ponsel, tujuan berada di luar layar dan panel misi tersembunyi.
3. **"Sekarang harus apa?"** Gestur hanya dijelaskan sebelum main. Saat cakrawala memerah, tidak ada petunjuk dalam konteks tentang apa yang bisa disentuh dan apa akibatnya.
4. **Dunia tanpa orang.** Gangguan, panas, kalibrasi, dan pemasangan pipa hanya berupa gelembung. Tidak ada kru yang dikirim.
5. **Akibat gestur mendarat diam-diam.** Pipa baru, mesin yang selesai kalibrasi, dan permintaan yang disetujui tidak punya momen.
6. **Dunia datar tanpa kedalaman.** Senja hanya terbaca dari jam kecil dan tanah yang menggelap.
7. **Hierarki di ponsel.** Instrumen menumpuk, sehingga dunia baru mulai di sekitar 60% layar pertama.
8. **Vonis tidak bercerita tentang cara bermain.**

**Yang berubah.** Semuanya aditif, milik platform, dan membaca state engine. Paket konten tidak berubah.

| Perubahan | Sumber engine | Wujud |
| --- | --- | --- |
| Lingkaran kunci terlihat | `inBox`, `streak` | Garis gelembung bintang terisi emas menuju kunci (15 langkah), lalu bintang emas penuh |
| Meter tujuan | `sat`, `got/need` | Bar kecil tepat di bawah bangunan, di atas namanya, seperti bar nyawa: isi = kepuasan, garis = target 85%, warna = keadaan, VITAL di depannya |
| Pita tujuan | sama | Satu titik per tujuan (keadaan, cincin kunci, titik vital) dan hitungan ★ n/m. Ketuk untuk memilih; di ponsel sekaligus menggeser peta ke sana |
| Momen bangun | selisih dua state | *MENYALA* (distrik gelap menyala lagi), *★ TERKUNCI* (kilau + konfeti), *AKTIF* (kalibrasi selesai), *DISETUJUI*, *PULIH*. Sapuan cahaya di pipa baru saat aliran pertamanya lewat. **Kembang api di semua tujuan + stempel "SEMUA TERKUNCI"** bila semuanya terkunci serentak |
| Saran (nudge) | `project()` + `applyPipe()` | Bila pemain diam ≥5 langkah sementara layanan di bawah sasaran atau celah ≤10 langkah lagi, engine mencoba beberapa perintah nyata pada salinan dunia selama 30 langkah. Kandidatnya: sambung node yang punya sisa, buka katup, dorong pipa pemasok ×1, sisipkan proses pembersih, atau bypass tahap yang sedang kalibrasi/panas. Yang terbaik tampil sebagai **gestur hantu** (kabel emas dengan ujung jari bergerak, cincin ketuk, atau cincin tahan) + kartu krem dengan dampaknya ("+8 poin terlayani"). Hilang saat pemain bertindak, bisa ditutup, dan menyalakan kartu bangun yang dimaksud |
| Kru | `state` node/pipa | Van menyusuri jalan servis; pekerja (helm, kunci pas, selang, percikan las) bekerja di node yang kalibrasi, kepanasan, atau mati, dan di pipa yang sedang dipasang, lalu pergi. Di papan dan skematik krunya drone servis dengan lampu kerja |
| Langit (tampilan pabrik) | `nightOfPipe`, jam, `metrics.service` | Pita latar di atas halaman: gradien langit, matahari mengikuti jam lalu tenggelam ke pendar senja, bulan dan bintang berkelip, awan dan burung, punggung bukit, dan **kota jauh yang jendelanya menyala sesuai layanan** |
| Ponsel | — | Jam dan jarum berdampingan sehingga dunia naik ±100 px. Jarum mengecil sesuai ruang yang tersisa dari jam, dan baris pasokan/butuh tetap tampil di bawahnya. Bidang memanjang saat vonis |
| Vonis | — | Baris tambahan: *Tujuan terkunci*, *Kunci serentak*, *Sisa anggaran* |

**Perbaikan setelah review independen (revisi 6.1).** Diff revisi 6 diperiksa dari tiga sudut (kebenaran, performa, regresi visual/ponsel), dan tiap temuan diverifikasi ulang secara adversarial. Delapan temuan terkonfirmasi, semuanya diperbaiki:

| Temuan | Perbaikan |
| --- | --- |
| Saran tidak pernah muncul selama permintaan node menunggu jawaban. `record()` menambah ke array log yang dipakai bersama oleh state hasil `clone()`, sehingga ramalan menambah catatan hantu ke log state hidup, dan gerbang "diam" yang membaca panjang log terus tereset | `record()` kini menambah tanpa mutasi (`s.log = [...s.log, …]`). Gerbang diam membaca waktu perintah terakhir pemain (gestur, jawaban krisis, permintaan), bukan panjang log. Ini juga menghapus catatan hantu di `action_data.actions` dan hitungan "Perintah" di vonis (bug lama) |
| Simulasi Saran berjalan sinkron di dalam render dan menimbulkan tugas panjang berulang di CPU lambat, bahkan saat tidak menemukan apa-apa | Dihitung di luar render lewat idle callback. Setelah gagal, ia menunggu sampai topologi, anggaran, atau perintah berubah, atau 15 langkah berlalu |
| Ponsel: kartu Saran ditempatkan terhadap lebar gulir penuh, sehingga terpotong atau di luar layar | Posisi dijepit ke jendela yang terlihat dan diperbarui saat digeser |
| Kartu Saran menutupi mesin dan menghalangi ketukan | Kartu memilih titik dan sisi (atas/bawah) yang menutupi paling sedikit mesin dan pelat, menghindari pita atas dan notifikasi. Badannya meneruskan ketukan; hanya tombol tutup yang interaktif |
| Ponsel: jarum 140 px di samping jam meluap (terpotong di arena, kolom bisa tergeser ke samping) | Jarum diskalakan dari ruang yang tersisa; kolom tidak bisa digulir horizontal |
| Desktop: pita tujuan menutupi kepala zona dan label rel di papan dan skematik | Setiap tampilan kini punya **pita atas** (langit di pabrik, pita kosong di papan/skematik) yang tingginya dihitung agar pita tujuan selalu muat. Pita tujuan selalu di sana, di semua ukuran layar |
| Ponsel: pita tujuan di kiri bawah menutupi pelat baris bawah | Sama: dipindah ke pita atas |
| Meter tujuan tertimpa bangunan tujuan berikutnya, dan di papan jatuh ke luar bingkai zona | Meter dipindah ke atas pelat, tepat di bawah bangunannya sendiri |

Temuan kecil yang juga diperbaiki:
- Gelembung bintang tidak lagi dibuat ulang setiap langkah, sehingga isinya beranimasi.
- Saat pemain memulai gestur yang diajarkan Saran, hantunya (pipa atau tujuan sasaran) tetap tampil dan hanya kartunya yang minggir.
- Saran bypass menghitung dampak 50%, sama dengan ketukan pertama gagang ≈.
- Notifikasi dan lencana jeda turun ke bawah pita tujuan pada layar di bawah `lg`.
- Siluet kota di langit digambar sebagai beberapa path, bukan ±200 elemen.

**Yang sengaja tidak dikerjakan:**

- Cangkang bersama (Shell/Hud/Toolbox) tidak diubah, termasuk kartu baki yang terpotong dan notifikasi yang sempat bertumpuk.
- Langit untuk papan dan skematik tidak ditambahkan, karena papan atau lembar IC yang dilihat dari atas tidak punya cakrawala.
- Tidak ada bunyi latar baru.
- Tidak ada pejalan kaki maupun properti di halaman kosong.
- Skor, combo, dan engine tidak diubah; kontrak keluaran tetap.
- Saran tidak dijalankan otomatis: ia mengajarkan gestur, bukan bermain untukmu.
- Zoom di ponsel belum ada.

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
  id, title, kicker, brief, seed, motif: 'blueprint' | 'circuit' | 'terrain' | 'board' | 'schematic',
  board?: { name, process? | tag?, rev?, rails?: [atas, bawah] }, // papan integrasi (§12.1); alias lama: die
  design?: { name, process?, rev?, corner?, sheet? }, // skematik: blok judul lembar (§12.2)
  timing?: { unit?, scale?, step? },                 // skematik: label slack dan tunda (ps)
  mission?,                                          // satu kalimat di sebelah LIVE
  zones?: { source, middle: string | string[], sink }, // nama halaman kolom
  gauge?: { label, from: 'service', base, scale, unit, decimals, lo, hi, left, right,
            bands: [[from, to, color]] },          // terjemahan jarum; bawaan: layanan %
  verdicts?: { good, mixed, bad }, coach?: [{ k, v }], light?,
  clock: { format: 'step' | 'time', start?, per? }, duration, budget, warmup?,
  vocab: { flow, volume, velocity, purity, unit, scale?, budget, budgetUnit, service, verbs: { bend, overclock }, roles? },
  flows: [{ id, label, slot, kind? }],              // maks. 4; slot palet, bukan warna; kind: data | clock | power (skematik)
  nodes: [{ id, name, role: 'source' | 'relay' | 'buffer' | 'transformer' | 'sink',
            origin: 'natural' | 'built' | 'infrastructure', glyph, skin?, tag?,  // tag: label kecil di blok/pin
            flow?, rate?, purity?, reserve?, regen?,                 // sumber
            capacity?, storage?, fill?, gain?, hold?, converts?,      // perantara
            need?: { rate, purity, speed, flow }, vital? }],          // tujuan
  pipes: [{ id?, from, to, capacity, lag, weight? }], // id: agar opsi krisis bisa menunjuk pipa (onPipe)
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
- rute ortogonal ber-chamfer (atau Manhattan berpin di motif skematik), penyangga pipa, rel balik untuk siklus, dan loop bypass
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
| `pipe-credit` | Data/fintech | Data mentah dikonversi menjadi skor oleh Model Skor (konversi jenis aliran). Kampanye 11.11 menuntut kecepatan, regulator memperketat akurasi, API mitra padam. Skin data: menara sinyal, biro, data lake, gerbang KYC, inti model, layar pengguna, gedung regulator. Krisis: bot membanjiri aplikasi. Memakai motif `circuit` **tanpa** `board`/`die`, jadi tampilannya tetap seperti sebelumnya. |
| `pipe-integrasi` | Integrasi sistem | Arsitektur platform pembayaran saat flash sale 11.11 (23.28–03.28), di **papan integrasi**. Aplikasi mobile, web checkout, QRIS → API gateway / ruang tunggu virtual → auth & anti-fraud (permintaan → transaksi sah) → ledger, message bus, cache Redis → bank mitra A/B, database ledger (vital), dashboard merchant. Lonjakan 00.00, card testing, QRIS maintenance. Jarum = pembayaran sukses (%). Krisis 01.00: pool koneksi database ledger habis. Lihat §12.1. |
| `pipe-chip` | Desain sirkuit chip | Timing closure datapath inti RISC-V IoT NX-R1 (14.00–22.00), di **skematik**. Data, clock, dan daya sebagai tiga jenis net; pad → register → ALU → register/komparator → pin; PLL → pohon clock → ICG → inverter → flip-flop; LDO → VDD_CORE. Crosstalk, jitter PLL, CTS, PLL re-lock. Jarum = Fmax tercapai (GHz). Krisis 17.04: pelanggaran setup time di jalur kritis. Lihat §12.2. |

## 12. Varian sirkuit: papan integrasi dan skematik chip

Pemilik produk menyatakan pabrik ini "100% benar". Kedua varian di bawah **tidak mengubah mekanisme**: engine, gestur, cangkang live, dan keluaran tetap sama. Masing-masing hanya memberi dunia sendiri lewat `motif`.

**Revisi 5 (2026-11-11).** Umpan balik pemilik atas varian "desain chip" revisi 4: tampilannya tidak terbaca sebagai desain chip atau sirkuit, melainkan **alur integrasi antarmesin — blok-blok yang dikabel di sebuah papan**. Tampilan itu disukai dan dipertahankan, tetapi diberi nama dan konten yang pas (§12.1). Desain chip yang sungguhan dibangun sebagai motif baru `schematic` (§12.2).

| | Papan integrasi | Skematik sirkuit chip |
| --- | --- | --- |
| Motif | `board` (alias lama: `circuit` + `die`) | `schematic` |
| Terbaca sebagai | Blok-blok di papan yang saling dikabel | Lembar skematik di atas tata letak IC, seperti alat EDA |
| Node | Blok 3/4 di papan (macro, titik akhir) | Simbol sirkuit dengan pin berlabel |
| Pipa | Jalur tembaga/bus, tikungan 45°, via bulat | Net Manhattan, via persegi, titik sambung, garis miring bus |
| Partikel | Pulsa sinyal (garis + kepala terang) | Pulsa gelombang kotak, pola bit, ringing |
| Contoh | `pipe-integrasi` — arsitektur pembayaran 11.11 | `pipe-chip` — timing closure datapath RISC-V |

### 12.1 Papan integrasi (`motif: 'board'`)

**Konsep.** Tampilan revisi 4 apa adanya, dengan nama yang jujur: *blok-blok yang dikabel di sebuah papan*. Ia cocok untuk konten yang menghubungkan hal berbeda lewat integrasi: arsitektur sistem (layanan, API, data store), jaringan investor, rantai pasok antarperusahaan, perjalanan pelanggan lintas kanal.

- **Tanah.** Kolom 0…n−2 menjadi area blok di pelat dalam (baris sel, grid, dummy fill, pagar via di tepi). Kolom terakhir berada di papan, di luar tepi pelat, tempat titik akhir. Di sekelilingnya: seal ring, cincin pad emas dan kawat, solder mask bertekstur, tuangan tembaga berarsir.
- **Silkscreen** dari kolom tata letak otomatis (`U1 · KANAL` … `J5 · TUJUAN`, nama dari `zones`), tanda sudut, nama papan dari `board`, dan fiducial.
- **Jalan servis menjadi dua rel bersama** dengan paket yang bergerak dan via jahitan (menyala hangat di malam hari). Labelnya dari `board.rails`; bawaannya `VDD_CORE 0,75 V` / `VSS`.
- **Siang–malam tetap:** warna substrat, pelat, dan tembaga mengikuti jam.

**Identik piksel.** Revisi 5 hanya mengganti nama (`DieGround` → `BoardGround`, `ChipSkin` → `BoardSkin`, prop `chip` → `look`), menambah alias, dan menambah `tag`. Diverifikasi: paket `pipe-chip` revisi 4 yang dijalankan di kode baru menghasilkan tangkapan layar bidang yang identik piksel (0 piksel beda, mode gerak dikurangi).

**Pengodean jalur.**

| Besaran | Pipa (motif lain) | Jalur papan (board) |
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
| Kopling | Kuningan | Pad emas |

Tekanan balik, overclock, percikan, sayat, dan hit area sama dengan pipa.

**Skin blok papan (milik platform).** Semua blok menerima `tag` opsional yang mengganti label kecil yang tercetak (mis. `DDR5` → `REDIS`, `MAC 5×4` → `RISK ML`, `L2 · 4 CORE` → `LEDGER · 4 POD`, `TX/RX` → `REQ/RES`, `120 Hz` → `GMV · LIVE`). Skin generik (gedung bank `regulator`, menara `office`, dan lain-lain) juga boleh dipakai di papan.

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
| Sumber | `mobile` | Tiga ponsel; layar menyala ∝ produksi dengan tanda centang, garis glitch bila kotor (baru, rev 5) |
| Relay | `bus` | Message bus: empat partisi sebagai lajur, pesan berbaris ∝ beban, bar beban (baru, rev 5) |
| Tujuan | `display` | Monitor: piksel menyala ∝ pasokan, berkedip + garis glitch bila kotor, label 120 Hz |
| Tujuan | `netport` | Panel QSFP 100G: LED link hijau/kuning per port, serat optik |
| Tujuan | `storage` | Tiga NVMe M.2 dengan LED aktivitas + lampu baris |
| Tujuan | `bench` | Papan skor MLPerf: batang naik ∝ pasokan, skor berwarna |

Semua titik akhir memakai pendar hangat, cincin merah bernapas saat kurang, dan **gelembung isu yang sama**. Kunci yang tidak dikenal tetap jatuh ke skin peran.

**Contoh `pipe-integrasi` — pemetaan metrik.**

| Engine | Bahasa integrasi | Contoh |
| --- | --- | --- |
| Aliran | Permintaan bayar → transaksi sah (dikonversi auth & anti-fraud) | slot 0 teal, slot 2 ungu |
| Volume | Throughput | `vocab.unit: 'TPS'`, `scale: 150` |
| Kecepatan | Kecepatan respons (kebalikan latensi) | Bank A ≥ 0,85; dashboard ≥ 0,95, lalu ≥ 1,05 |
| Kemurnian | Keabsahan: bebas bot, card testing, duplikat | Bank A dan database ≥ 90% |
| Kapasitas | Kapasitas koneksi/layanan | Auth 32, ledger 20 |
| Penyangga | Ruang tunggu virtual, cache Redis | |
| Anggaran | Anggaran cloud (jt) | 1.100 jt; koneksi baru 40 jt; autoscale 3 jt/langkah |
| Overclock | Autoscale | Panas naik, kepanasan di 100 |
| Bend | Jalur pintas | +kecepatan, −keabsahan |
| Layanan | Pembayaran sukses | Jarum `%`, hijau ≥ 85% |
| Jam | 23.28 → 03.28, flash sale dibuka 00.00 | `clock: { format: 'time', start: 1408, per: 2 }` |

Cakrawala menandai pembukaan 00.00, card testing, insiden, GMV live, QRIS, dan reda. **Krisis 01.00: pool koneksi database ledger habis** (efek `heat` +60 dan `capacity` ledger → 10). Opsi: *Utamakan pencatatan* (`valve ledger → bnk1 0.3`), *Settlement lewat message bus* (`connect bus → bnk1`, −40 jt), *Autoscale ledger ×1* (efek `capacity` 20 + `overclock ledger 1`; harus dilepas sebelum kepanasan). Kalibrasi headless (120 langkah): tanpa tindakan, rata-rata sukses ≈ 0,77 ("dengan antrean dan refund"); rate limiter di kanal aplikasi + autoscale auth sesaat + prioritas ≈ 0,83; autoscale ledger tanpa dilepas ≈ 0,66.

**Tambahan kontrak.**

- `motif: 'board'`, atau `motif: 'circuit'` bersama `board`/`die` (alias lama, tetap diterima). `pipe-credit` memakai `circuit` tanpa keduanya, jadi tetap mendapat halaman lama.
- `board?: { name, process? | tag?, rev?, rails?: [atas, bawah] }` — hanya data silkscreen.
- `node.tag?` — label kecil yang tercetak di blok.
- Kunci skin papan: `serdes`, `sensor`, `dramctl`, `pll`, `pmic`, `cpu`, `npu`, `sram`, `noc`, `decap`, `mobile`, `bus`, `display`, `netport`, `storage`, `bench`.

### 12.2 Skematik sirkuit chip (`motif: 'schematic'`)

**Konsep.** Dunia digambar seperti alat EDA: simbol skematik berpin di atas kanvas tata letak IC, net Manhattan, dan gelombang logika. Register meja hangat-gelap tetap dijaga: tinta krem di atas pelat gelap yang terangkat, pendar, gelembung isu, pelat nama, dan kartu yang sama.

**Tanah: kanvas tata letak IC** (`SchematicGround`).

- Substrat gelap hangat dan grid penempatan bertitik (16 unit).
- Kolom inti berisi **baris sel standar** (baris berselang, rel M1 biru, gerbang poly merah, kontak) dengan batas region putus-putus. Kolom I/O (pertama dan terakhir) berisi pola bond pad.
- Strap daya vertikal berselang VDD/VSS (emas/biru samar), ring VDD di atas dan VSS di bawah.
- **Spine clock** ungu putus-putus yang selalu lewat di antara dua baris, dengan cabang ke tiap kolom inti.
- Label blok bergaya silkscreen dari `zones` dan **blok judul lembar** di kanan bawah dari `design` (nama, proses, revisi, corner timing, nomor lembar).
- Palet lapisan EDA yang diredam: poly merah, M1 biru, strap emas/biru, clock ungu, via persegi.

**Pustaka simbol (milik platform; konten memilih kunci skin).** Simbol digambar 1,25× dengan stub pin yang selalu berakhir di port (±44), jadi gestur tarik kabel dan sayat tetap sama.

| Kunci | Simbol | Pin |
| --- | --- | --- |
| `and`, `nand`, `or`, `nor`, `xor` | Gerbang bentuk khas: D, perisai, kurva ganda XOR, gelembung inversi | A, B → Y |
| `not`, `buf` | Segitiga, gelembung pada NOT | A → Y |
| `dff` | Flip-flop D: kotak, segitiga clock, QN bergelembung | D, CLK → Q |
| `register` | Bank DFF bertumpuk, garis miring bus | D[31:0], CLK → Q |
| `mux` | Trapesium dengan pin pilih di bawah | 0, 1, S → Y |
| `alu`, `adder` | Chevron bertakik (`ALU` / `Σ`) | A, B → Y (bus) |
| `comparator` | Segitiga + / − | +, − → Y |
| `sram_macro` | Makro dengan larik bit-cell 8×6 yang terisi dari bawah ∝ isi | D → Q |
| `clockgen` | PLL: kristal referensi, gelombang VCO, LED LOCK, keluaran kotak | REF → CLK |
| `ldo` | Regulator: VIN/VOUT, simbol ground, riak ∝ kemurnian rendah | VIN → VOUT |
| `pad_in`, `pin_in` | Bond pad + dioda ESD + buffer input, atau bendera pin | → Y |
| `pad_out`, `pin_out` | (tujuan) Driver + bond pad, atau bendera pin, + **jendela probe gelombang** | A → probe |

Keadaan dibaca dari simbol itu sendiri:

- **Keluaran tinggi/rendah:** stub keluaran bergantian menyala (warna aliran, nilai `1`) dan redup (`0`), dengan ritme ∝ kerja. Sel mati menampilkan `0` tetap.
- **Metastabil:** bila kemurnian di dalam sel < 0,66, stub berkedip kuning dan nilai pin menjadi **`X` merah**, seperti di simulator logika.
- **Kepanasan:** mekar termal di bawah simbol, tinta memerah, pelat merah tua.
- **Pin:** setiap net masuk mendarat di pinnya sendiri (net clock di pin CLK). Pin input yang tidak tersambung berakhir dengan cincin terbuka.
- **Probe di pin keluaran:** gelombang yang sampai. Bagian yang valid menyala ∝ pasokan; ada glitch kuning bila kotor, tepi miring bila telat, dan status `OK` / `TELAT` / `GLITCH` / `LEMAH` / `KOSONG`.

**Pengodean net** (`NetShape`, `routeNets`, `drawPulses`).

| Besaran | Net skematik |
| --- | --- |
| Rute | Manhattan ketat (horizontal–vertikal). Trek vertikal di koridor antarkolom dirapatkan ke grid 8 dan diurutkan agar tidak bersilangan (net naik dulu: sumber lebih rendah berbelok belakangan; lalu net turun). Lompatan jauh dan net balik lewat kanal atas/bawah, tidak memotong baris |
| Cabang | **Titik sambung** di tempat net bercabang (fan-out) atau bergabung di satu pin (fan-in). Persilangan tanpa titik berarti tidak tersambung |
| Ganti lapisan | **Via persegi** di setiap tikungan (horizontal ↔ vertikal) |
| Kapasitas | Lebar kawat (drive/fan-out) + **garis miring bus** dengan lebarnya di net data: 1 (< 8), 8, 16, 32, 64 bit |
| Jenis aliran | Warna lapisan per `flows[].kind`: data (slot 0 teal), clock (slot 2 ungu, kawat 1-bit tipis), daya (slot 3 merah muda, strap tebal berstipel) |
| Volume | Inti kawat yang menyala, lebar ∝ utilisasi; kepadatan bit `1` di pulsa |
| Kecepatan | **Jarak antarpulsa** ∝ kecepatan (clock sama, propagasi lebih cepat → gelombang lebih panjang) + **label slack**. Di net ke pin keluaran: `(kecepatan tiba − kebutuhan) × timing.scale` ps, hijau `+12 ps` atau merah `−8 ps`. Di net dalam: tunda propagasi `lag ÷ kecepatan × timing.step` ps, redup |
| Kemurnian | **Lonjakan glitch** di sisi kawat (kuning bila parah), pulsa runt dengan **ringing** di kanvas, overshoot di tepi naik saat marginal |
| Panas | Pendar termal oranye, inti memijar; kilau merah saat kepanasan |
| Katup | Gerbang enable (`EN 30%`) |
| Bypass | Loop persegi di atas simbol yang dilompati, dengan titik sambung di kedua ujung |
| Daya | Tanpa pulsa logika; paket arus pendek bergerak di strap |

Tekanan balik, overclock, percikan, sayat, bangun, dan hit area sama dengan pipa.

**Contoh `pipe-chip` — pemetaan metrik.**

| Engine | Bahasa chip | Contoh |
| --- | --- | --- |
| Aliran | Data, clock, daya (`kind`) | Pad DIN, PLL, LDO always-on |
| Volume | Drive/arus | `vocab.unit: 'mA'`, `scale: 4` |
| Kecepatan | Timing: slack dan propagasi | DOUT ≥ 0,82, lalu ≥ 1,10 setelah STA |
| Kemurnian | Integritas sinyal | DOUT ≥ 86%, IRQ ≥ 75%, clock ≥ 86% lalu ≥ 90% |
| Kapasitas | Fan-out/drive dan lebar bus | Bus DIN 16 bit, ALU 32 bit |
| Proses | Register (retiming membersihkan sinyal) | `gain` 0,5 dan 0,45, `hold` 1 |
| Penyangga | Makro SRAM | `capacity` 8 = aliran masuk, jadi isinya stabil sekitar 17% (bit-cell sebagian menyala) |
| Anggaran | Anggaran daya (mW) | 1.000 mW; net baru 40 mW; upsize 3 mW/langkah |
| Overclock | Upsize driver | Panas naik, kepanasan di 100 |
| Bend | Rute forwarding melompati register | +timing, −integritas |
| Layanan | Pin lolos | |
| Jarum | **Fmax tercapai** = `1,72 × kecepatan rata-rata` GHz | Hijau ≥ 1,50 GHz |
| Jam | 14.00 → 22.00 (ECO freeze) | `clock: { format: 'time', start: 840, per: 4 }` |

Cakrawala menandai crosstalk, jitter, timing (krisis), CTS, re-lock, dan freeze. Kalibrasi headless (120 langkah): tanpa tindakan ≈ 0,78 ("dengan waiver timing"); register pipeline ≈ 0,83; ditambah register di jalur komparator sejak awal ≈ 0,88; upsize tanpa diturunkan ≈ 0,76 (net kepanasan); forwarding ≈ 0,72 (glitch di DOUT).

**Krisis 17.04: pelanggaran setup time di jalur kritis.** Dibangun dari kata kerja modul dan kosakata skrip, tanpa kode baru:

- **Efek saat krisis:** `need dout speed → 1,10` dan `pipeBetween alu → rout { lag: 4, heat: 55 }` (net kritis lebih panjang dan sudah hangat).
- **Sisipkan register pipeline** (bangun): `build transformer onPipe: 'crit'` (−110 mW, kalibrasi 2 langkah) + efek `need dout speed → 0,80`. Tiap tahap kembali lolos setup; latensi bertambah satu siklus.
- **Upsize driver ×1** (dorong): `overclock alu → rout 1`. Timing naik seketika, tetapi net yang sudah hangat terus memanas dan harus diturunkan sebelum 100.
- **Belokkan lewat forwarding** (rute ulang): `bend alu → rout 0.5`. Separuh data melompati register keluaran: lebih cepat, tanpa retiming, glitch lolos ke DOUT.
- Net kritis diberi `id: 'crit'` di paket agar opsi bisa menunjuk pipanya.

**Tambahan kontrak.**

- `motif: 'schematic'`.
- `flows[].kind?: 'data' | 'clock' | 'power'` — cara net digambar (bus, kawat clock 1-bit, strap). Bawaan `data`.
- `design?: { name, process?, rev?, corner?, sheet? }` — blok judul lembar.
- `timing?: { unit = 'ps', scale = 100, step = 20 }` — skala label slack dan tunda.
- `pipes[].id?` — nama pipa yang dirujuk opsi krisis (`onPipe`).
- `node.tag?` — label pin atau probe (mis. `'DOUT[31:0]'`).
- Kunci skin simbol: lihat tabel di atas. Urutan baris di kolom sumber mengikuti id bila tidak ada petunjuk lain; contoh memberi LDO id `aon` (always-on) agar strap daya berjalan di kanal atas tanpa memotong net lain.

## 13. Peta kode

| File | Isi |
| --- | --- |
| `modules/pipe/engine.js` | `setupPipe`, `tick`, `applyPipe` (termasuk `crisis`), `runEffect` (kosakata skrip), `seriesOf` (butuh vs sampai), `nightOfPipe`, `canConnect`, `canBend`, `shockOf`, `emits`, `objectivesOf`, `summarizePipe`, `outputOf` |
| `modules/pipe/layout.js` | `layoutPlant` (kolom berlapis stabil), `routePipes` (ortogonal ber-chamfer, bundel, rel balik, bypass), `routeNets` (Manhattan untuk skematik: pin per input, trek di grid, kanal atas/bawah, titik sambung, bypass persegi), uji tabrak dan sayat |
| `modules/pipe/Skins.jsx` | Pustaka skin diorama (mesin, gudang, distrik), primitif `Box`/`Cyl`, palet siang–malam `palette()` (juga dipakai modul lain); blok papan (`BoardSkin`, `BoardWorkload`, `Thermal`, `Leds`, termasuk `mobile` dan `bus`); meneruskan kunci simbol ke `Symbols.jsx` |
| `modules/pipe/Symbols.jsx` | Pustaka simbol skematik `SymbolSkin`, `PINS` (pin input per simbol untuk router), `SYMBOL_FOOT`; gerbang, DFF/register, MUX, ALU/adder, komparator, makro SRAM, PLL, LDO, pad/pin I/O, probe gelombang |
| `modules/pipe/Schematic.jsx` | `SchematicGround` (kanvas tata letak IC), `NetShape` (net: lapisan, via, bus, slack, glitch, pendar), `NetDots`, `drawPulses` (pulsa gelombang kotak di kanvas), `timingOf`, `busBits` |
| `modules/pipe/Ground.jsx` | `lookOf(pack)` → `plant` / `board` / `schematic`; `Ground` memilih `YardGround` (halaman kolom, jalan servis + lampu + lalu lintas, air, pepohonan, motif) atau `BoardGround` (papan integrasi: pelat, seal ring, pad, area blok, silkscreen, via, dua rel) |
| `modules/pipe/Parts.jsx` | `NodeShape` (skin + kopling, pad emas, atau terminal pin menurut `look` + pelat + gelembung), `PipeShape` (penyangga, selubung, inti, percikan, katup), `TraceShape` (jalur papan: lebar, lajur, via, derau, pendar termal, clock gate), `NeedWindow` |
| `modules/pipe/Life.jsx` | Lapisan hidup (rev 6): `Sky` (pita langit), `Crews` / `jobsOf` / `updateCrews` (kru), `Bursts` (momen bangun, kembang api), `suggestOf` / `NudgeGhost` / `NudgeCard` (saran yang dicoba pada salinan dunia), `SinkStrip` / `sinkState` |
| `modules/pipe/Plant.jsx` | Komposisi dalam cangkang live (`kit/Shell.jsx`): jarum, misi, dunia menurut `lookOf` (pipa/jalur/net, tanah, partikel butir / `signal()` / `drawPulses()`), gestur, juice, inspektur di atas pabrik, krisis, cakrawala via `project()` |
| `modules/pipe/plant.css` | Gerak khusus pabrik (sinar pemindai, riak, getar derau `pl-jitter`, pendar termal `pl-thermal`, keluaran tinggi/rendah `pl-hi`/`pl-lo`, gulir probe `pl-wave`) |
| `content/pipe/integrasi.js` | Paket contoh `pipe-integrasi` (papan integrasi: arsitektur pembayaran 11.11) |
| `content/pipe/chip.js` | Paket contoh `pipe-chip` (skematik: timing closure datapath RISC-V) |

## 14. Batasan

- EMF/EFR belum didesain di Confluence. Engine ini adalah simulasi peraga.
- Siklus diizinkan dan digambar di rel balik, tetapi formula *cycle degradation* belum diterapkan.
- Tata letak dirancang untuk sekitar 5 kolom × 4 baris. Graf yang lebih besar butuh node "manifold" yang bisa dibuka (belum ada).
- Di ponsel, pabrik digeser horizontal dan belum bisa di-zoom.
- Skin digambar SVG tangan dalam satu gaya. Menambah domain baru berarti menambah skin di platform, bukan di konten.
- Papan integrasi: lebar jalur dan pad bersifat dekoratif, bukan aturan desain. Titik akhir selalu di papan di luar pelat karena kolom terakhir selalu berisi tujuan.
- Skematik: nilai `1`/`0` di pin adalah ritme aktivitas, bukan simulasi bit; slack adalah terjemahan kecepatan engine, bukan STA sungguhan. Menyisipkan sel di jalur menambah kolom, sehingga sebagian net menjadi lompatan jauh lewat kanal atas/bawah dan bisa panjang. Pada graf padat persilangan masih mungkin, dan label tunda di setiap net bisa ramai.
- Revisi 6:
  - Pita atas (langit, atau ruang untuk pita tujuan di papan/skematik) mengecilkan skala pabrik sekitar 5–8% bila bidang dibatasi tinggi.
  - Saran dipilih dari rata-rata layanan 30 langkah ke depan, jadi bisa menyarankan dorongan ×1 yang panasnya baru terasa sesudah jendela itu; kartunya karena itu berkata "lepas lagi sebelum panas".
  - Di ponsel, bila gestur yang disarankan berada di luar layar, kartu tetap di tepi layar tanpa panah ke arahnya.
  - Kunci serentak dan tujuan terkunci hanya presentasi; keduanya tidak masuk keluaran.
- Ramalan cakrawala menjalankan ulang engine sampai akhir setiap langkah (±5–10 ms untuk 120 langkah). Untuk graf besar perlu sampling lebih jarang atau worker.
