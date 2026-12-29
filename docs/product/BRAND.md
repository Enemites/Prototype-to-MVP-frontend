# Dua Sisi: bahasa rupa modul interaksi

Berlaku untuk versi baru di Lab. Spatial punya petanya sendiri dan tidak ikut aturan ini.

## Gagasan

Setiap keputusan punya dua sisi: yang didapat dan yang dibayar. Maka setiap benda di layar digambar **dua sisi**: separuh terang, separuh teduh, dengan satu cahaya dari kiri. Batas di antara keduanya yang menggambar hidung, lipatan, dan ketebalan. Tidak ada garis tepi, gradasi, kilau, kabur, atau bayangan lembut.

| | |
|---|---|
| Untuk siapa | orang yang belajar memutuskan di bawah tekanan, di ponsel, sering sambil berdiri |
| Kepribadian | tegas, hangat, jujur, sedikit jenaka |
| Bukan | imut, futuristik, mewah, "presentasi AI" |
| Kesan 1 detik pertama | poster: satu bidang warna penuh, satu benda besar, satu hal kuning yang minta disentuh |

## Rujukan, dan apa yang diambil

Yang diambil adalah aturannya, bukan gambarnya.

| Rujukan | Yang diambil |
|---|---|
| Reigns | wajah dari sedikit bidang datar; perasaan terbaca sebelum teks |
| Mini Metro, Mini Motorways | keadaan dibaca dari bentuk dan warna, bukan angka; peta tidak pernah diberi hiasan |
| Balatro | kartu di tangan membesar saat ditimbang, nama kartu di pojok kiri atas supaya terbaca saat bertumpuk |
| Into the Breach | akibat terlihat penuh sebelum diputuskan |
| Mirror's Edge | satu warna berarti "ke sini", dan tidak dipakai untuk hal lain |
| Threes | sedikit warna, tiap benda punya muka |
| David Hockney, *A Bigger Splash* | bidang datar yang luas dan yakin, satu peristiwa |
| Mead dan Conway, KLayout | warna lapisan chip yang dipakai perancang sungguhan |

## Warna

**Satu ruang, satu warna.** Tiap modul adalah ruang berwarna sendiri, sehingga orang tahu ia di mana sebelum membaca judul. Proporsi: ruang ±60%, lembar putih ±30%, Kunyit ±10%.

Tetap di semua ruang:

| Nama | HEX | Arti |
|---|---|---|
| **Kunyit** | `#FFC629` | "sentuh ini". Hanya untuk yang bisa digerakkan atau ditekan sekarang |
| **Tinta** | `#1B1830` | teks dan raut wajah (kontras 17:1 di atas putih, 11:1 di atas Kunyit) |
| **Kapur** | `#FFFFFF` | lembar kalimat dan benda yang netral |
| **Naik** | `#1FB57A` | bertambah baik. Selalu bersama arah gerak, tidak pernah warna saja |
| **Turun** | `#F0402F` | bertambah buruk, atau sudah berbahaya |

Ruang (terang, teduh, dalam):

| Modul | Ruang | Kenapa |
|---|---|---|
| Selection | hijau `#1F9D78` `#17805F` `#0B3F32` | meja kartu; orang sudah tahu di sini kartu dimainkan |
| Crisis Interrupt | merah `#EF4B35` `#CB3221` `#4F0D16` | bahaya, dan satu-satunya ruang merah |
| Stake Wager | langit `#6CCBEE`, kolam `#1C86CC` `#0F4F8F` | papan loncat di atas air: makin ke ujung makin nekat |
| Bot Council | satu warna per orang | warna = suara siapa |
| Manual Assignment | lembayung `#CABDF2` `#B1A1E6` `#33256B` | latar tenang supaya balok kuning dan yang merah menonjol |
| Data | biru `#2F55E6` `#2443BF` `#101C5C` | kertas gambar; garismu kuning, kenyataannya putih |
| Technical Pipe Operation | merah muda wafer `#F7A8C4` `#EC8AAF` `#5A1438`; saat terik `#FF9E6B` `#EE8350` | wafer silikon di bawah cahaya. Tiap sinyal punya warna jalur sendiri: biru `#2C4FC9`, ungu `#7A3FB8`, teal `#0B7F8C`, tembaga `#B4501E` |

Dihindari karena tanda pengenal buatan mesin: krem dengan huruf serif, hitam dengan jingga atau neon, gradasi ungu, kaca buram, garis tepi hitam tebal dengan bayangan keras, ikon garis di dalam lingkaran, judul di tengah ruang gelap, dan kayu di mana-mana.

## Huruf

- **Anybody** (lebar 78 sampai 100, tebal 800) untuk judul, nama benda, dan angka. Lengkungnya persegi, sekeluarga dengan kepala, balok, dan chip.
- **Archivo** untuk kalimat.
- Rata kiri. Tidak ada huruf kapital berjarak, tidak ada label kecil di atas judul.

## Bentuk

- Benda: persegi dengan sudut membulat 12 sampai 18% dari sisi pendek. Bidang ruang: tepi tajam sampai pinggir layar.
- **Benda yang memuat tulisan tidak dibelah di tengah tulisannya.** Sisi teduhnya cukup selajur sempit di tepi kanan.
- Nama yang panjang mengecil lebih dulu, lalu dipotong dengan titik tiga. Satu kata tidak pernah dipatahkan.
- Benda yang bergerak tidak menutupi kata yang sedang dipertimbangkan.
- Satu benda paling banyak enam bidang. Kalau butuh lebih, bendanya salah.
- Gambar boleh terpotong tepi. Yang besar lebih baik daripada yang lengkap.
- Dalam satu ruang tidak lebih dari lima warna di luar wajah.

## Gerak

| Kapan | Berapa lama | Bagaimana |
|---|---|---|
| Mengikuti jari | 0 | tanpa jeda |
| Menanggapi sentuhan | 140 ms | sedikit lewat lalu kembali |
| Berpindah tempat | 280 ms | dari tempat asalnya, tidak muncul dari udara |
| Akibat | 420 ms, berurutan | manik demi manik, supaya sebab dan akibat terlihat |

Tidak ada yang bergerak tanpa sebab. Kalau pengguna meminta gerak dikurangi, semuanya langsung di tempat akhir.

## Tiga dimensi

Hanya kalau ruangnya memang bagian dari soal (peta Spatial). Benda tiga dimensi harus disiapkan lebih dulu sebagai aset jadi, bukan dirakit dari balok di layar.
