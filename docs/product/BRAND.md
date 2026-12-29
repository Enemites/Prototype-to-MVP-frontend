# Satu Garis: bahasa rupa modul interaksi

Berlaku untuk versi baru di Lab. Spatial punya petanya sendiri dan tidak ikut aturan ini.

## Gagasan

Setiap keputusan meninggalkan satu garis: garis yang kamu tarik, garis yang menahan bebanmu, garis pikiran orang di depanmu. Maka tiap layar hanya punya **satu halaman tenang, satu ubin berwarna redam, dan satu garis yang bekerja**. Sisanya kosong.

> Tinta = yang ada. Biru = kamu.

| | |
|---|---|
| Untuk siapa | orang yang belajar memutuskan di bawah tekanan, di ponsel, sering sambil berdiri |
| Kepribadian | tenang, cermat, manusiawi, sedikit jenaka |
| Bukan | ramai, imut, retro, game lama, "presentasi AI" |
| Kesan 1 detik pertama | alat yang rapi: satu ubin, satu benda, satu hal biru yang bergerak karena kamu |

## Rujukan, dan apa yang diambil

Yang diambil adalah aturannya, bukan gambar, logo, atau hurufnya.

| Rujukan | Yang diambil |
|---|---|
| Ilustrasi Anthropic (dibuat bersama Geist) | orang digambar sebagai siluet satu warna; pikirannya satu garis yang tampak ditarik tangan |
| Apple Human Interface Guidelines | isi di depan, bingkai mundur; warna dipakai hemat dan selalu berarti |
| Halaman fitur Apple (susunan bento) | ubin bersudut besar, satu gagasan per ubin |
| Foto die prosesor | chip dilihat dari atas: blok berisi pola yang berulang, bukan gambar mesin |
| Figma | kursor orang lain bernama dan berwarna; di sini satu-satunya kursor itu "Kamu" |
| Alat ukur Teenage Engineering | nilai dibaca dari garis takar, bukan dari batang gemuk |

## Warna

Halaman ±45%, ubin ±40%, putih ±10%, Tinta dan Biru sisanya.

Tetap di semua modul (`native/world.css`):

| Nama | HEX | Arti |
|---|---|---|
| Halaman | `#F4F5F6` | latar, juga latar tombol dan pertanyaan |
| Lembar | `#FFFFFF` | benda yang bisa dipegang |
| **Tinta** | `#15171A` | teks, benda tetap, tombol utama |
| Tinta kedua | `#5C626B` | keterangan |
| **Biru** | `#3A5FD9` | kamu: yang sedang kamu pegang, pilih, atau gambar |
| Naik | `#27835F` | bertambah baik. Garisnya juga lebih tinggi |
| Turun | `#C84A38` | bertambah buruk atau berbahaya. Garisnya juga lebih pendek |

Biru tidak dipakai untuk hiasan, merek, atau tombol yang belum disentuh.

Ubin (latar, dan warna tuanya untuk benda di atasnya):

| Modul | Ubin | Tua |
|---|---|---|
| Selection | sage `#CBD5CF` | `#2E4F43` |
| Crisis Interrupt | tanah liat `#DCCEC7`, menyempit ke grafit saat waktu habis | Tinta |
| Stake Wager | biru kabut `#CCD5E0` | `#2B4163` |
| Bot Council | satu ubin per orang; saat dihampiri, latar dan orangnya bertukar warna | per orang |
| Manual Assignment | lembayung abu `#D5D0DF` | `#4A3B66` |
| Data | pasir `#DAD7CA`, terisi `#C2BDA8` | `#5A512F` |
| Technical Pipe Operation | grafit `#1C1E22`, saat panas `#2C2321` | empat jalur pastel |

Dihindari: warna primer terang, warna penuh sampai tepi layar, krem dengan jingga dan huruf serif, ruang gelap kosong yang bercahaya, gradasi ungu, kaca buram, ikon garis di dalam lingkaran, kayu, garis tepi hitam tebal.

## Manusia

- **Siluet profil, satu warna.** Tidak ada mata, mulut, alis, atau warna kulit. Orang dibedakan dari bentuk rambut dan penutup kepala (delapan siluet di `native/Face.jsx`).
- **Satu garis di kepala adalah perasaannya**: melengkung naik = setuju, gelombang = tenang, zigzag = menolak, kusut = kewalahan. Garis yang sama berubah bentuk, tidak diganti gambar lain.
- **Arah hadap adalah sikapnya**: menghadap kamu atau membelakangi.
- Kamu selalu biru.

## Huruf

- **Geist** untuk semuanya, tebal 400 sampai 600. Ukuran dan jarak yang membedakan, bukan ketebalan.
- Makin besar hurufnya makin rapat (−0,02 sampai −0,06 em).
- Rata kiri. Tidak ada huruf kapital berjarak, tidak ada label kecil di atas judul.

## Bentuk

- Ubin bersudut 28 px (22 px di layar pendek), berjarak 10 px dari tepi layar (16 px di layar lebar). Benda di dalamnya bersudut lebih kecil daripada ubinnya.
- Tidak ada garis tepi, gradasi, atau bayangan. Yang di depan dibedakan dengan warna.
- Tombol utama berupa pil Tinta, dan hanya satu di tiap layar.
- Metrik adalah **32 garis takar**. Garis hijau berdiri lebih tinggi, garis merah memendek, dan titik merah kecil adalah batas bahaya, jadi tetap terbaca tanpa membedakan warna.
- Nama yang panjang mengecil lebih dulu, lalu dipotong dengan titik tiga.
- Gambar boleh terpotong tepi ubin. Yang besar lebih baik daripada yang lengkap.

## Gerak

| Kapan | Berapa lama | Bagaimana |
|---|---|---|
| Mengikuti jari | 0 | tanpa jeda |
| Menanggapi sentuhan | 140 ms | langsung ke tempatnya |
| Berpindah tempat | 280 ms | dari tempat asalnya, tidak muncul dari udara |
| Perasaan orang | 380 ms | garis pikirannya berubah bentuk |
| Akibat | 420 ms, berurutan | garis demi garis, supaya sebab dan akibat terlihat |

Tidak ada yang bergerak tanpa sebab. Kalau pengguna meminta gerak dikurangi, semuanya langsung di tempat akhir.

## Tiga dimensi

Hanya kalau ruangnya memang bagian dari soal (peta Spatial). Benda tiga dimensi harus disiapkan lebih dulu sebagai aset jadi, bukan dirakit dari balok di layar.
