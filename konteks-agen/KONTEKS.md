---
untuk: agen AI yang melanjutkan pekerjaan ini di sesi baru
bukan_untuk: pengembangan, spesifikasi, atau dokumentasi produk
terakhir_diperbarui: 2026-12-29
---

# Konteks kerja untuk agen berikutnya

> **File ini bukan dokumentasi project.** Isinya konteks percakapan: apa yang diminta pemilik project ("user"), cara berpikirnya, apa yang sudah dikerjakan, dan apa yang harus dilanjutkan. Jangan jadikan file ini spesifikasi, jangan impor ke aplikasi, dan jangan tampilkan isinya di produk. Dokumentasi project ada di `docs/`.
>
> **Repo ini publik.** Jangan menulis data pribadi, rahasia, atau isi dokumen internal di sini.

Baca sampai habis sebelum bekerja, supaya user tidak perlu menjelaskan ulang.

## 1. Cara menimbang konteks

1. **Yang baru lebih kuat daripada yang lama.** Permintaan user di sesi yang sedang berjalan selalu di atas file ini.
2. **Yang lama tetap berlaku** selama masih relevan, terutama kalau berupa arah.
3. **Yang lama gugur** hanya kalau sudah tidak relevan, atau tertimpa hal baru yang memang menggantikannya secara umum. Permintaan baru yang sempit tidak menghapus arah yang luas.

Contoh: "ubah di Lab saja" (25 Des) menimpa "Lab dan realm harus sama" (24 Des) untuk versi eksperimen. Arah "buat seintuitif mungkin" (23 Des) tetap berlaku untuk keduanya.

## 2. Status saat ini (29 Des 2026)

- **Tujuh modul punya versi baru yang hanya ada di Lab**: Selection, Crisis Interrupt, Stake Wager, Bot Council, Manual Assignment, Data, dan Technical Pipe Operation.
- Rupa ketujuhnya **dua dimensi**, mengikuti brand "Satu Garis" di `docs/product/BRAND.md`. Ini rupa keempat: motion graphics, benda 3D, dan "Dua Sisi" semuanya sudah ditolak user.
- **Technical Pipe Operation dirancang ulang** menjadi merancang chip: tarik jalur dari sumber lewat blok ke layar pemakainya, dan kebutuhannya terus berganti.
- **User belum menilai rupa "Satu Garis".** Itu yang sedang ditunggu. Interaksinya tidak ikut diubah.
- **Spatial Interaction: jangan diubah dulu.** User suka hasilnya ("pertama kali saya merasakan spatial seru dan intuitif"), tetapi sedang menulis sendiri rincian penyesuaiannya. Peta 3D-nya tetap.
- Tidak ada pekerjaan yang setengah jadi.

### Langkah berikutnya

1. Terima penilaian user atas rupa "Satu Garis", lalu perbaiki berdasarkan itu. Sesudahnya baru optimasi UX keenam modul lain (kata user: "nanti").
2. Kalau rincian Spatial dari user sudah datang, kerjakan.
3. Kalau user minta lanjut ke modul lain, pakai arah di bagian 4 dan brand di `BRAND.md`. Jumlah kata di layar pertama sebelum diubah, sebagai petunjuk mana yang paling berat dibaca: Visual Mission Board 102, Drag and Drop 96, Constraint Switchboard 95, Auto Assignment 82, Flow 82, Swipe 81, Implication 76, Alternate Timeline 74, Prompt Suggestion Popup 68, Adjustable Bar 66, Voting 66, Text Input 60, Pulse Lock 46, Fast Implication 41, Consequence Domino 33.
4. Pindahkan versi baru ke realm **hanya kalau user memintanya** (caranya di `docs/product/modules/README.md`).

## 3. Apa yang sedang dibuat, dari sudut pandang user

- Website ini **mock untuk menguji** UI, pengalaman pengguna, dan interaksi. Bukan produk akhir.
- Yang dibuat adalah realm **focused** (untuk belajar). Dokumen di Google Drive folder "Realms" membahas realm **casual**. Aturan user: **prinsip dan insight-nya dipakai setengah kekuatan, desain produknya jangan dipakai sama sekali.**
- **Lab** = modul interaksi berdiri sendiri, tanpa realm, untuk menguji modulnya. **Realm** = modul yang sama di dalam alur, untuk menguji alurnya.
- Isi nanti **dinamis dan dibuat backend**. Realm asli tidak diketahui kapan selesainya, jadi imbalan tidak boleh menunggu akhir.
- Produknya **tidak konvensional**: user mengharapkan solusi kreatif dan riset, bukan pola aplikasi umum.

**Fokus:** Lab, modul interaksi, dan mock.
**Di luar fokus** (kata user, jangan dipedulikan): manfaat belajar, arsitektur, integrasi backend, dan hal di luar realm seperti profil.

## 4. Cara berpikir user: konsep yang menjadi patokan

### Rasio cost to reward, total dan per momen
- Ukurannya **bukan jumlah ketukan**, tetapi apakah setiap momen memberi imbalan yang setara dengan biayanya.
- Contoh dari user: orang yang senang coding tidak capek mengetik lama. Bukan karena mengetiknya ringan, tetapi karena imbalannya langsung dan besar.
- Artinya: tiap tindakan dijawab seketika, di benda yang disentuh, dengan besar yang sepadan. Jangan menumpuk imbalan di ujung.

### Biaya termasuk menerima dan memproses
- Mencari informasi, membaca, memeriksa visual, dan memahami **juga pekerjaan** bagi user, sama seperti mengetuk.
- Di situlah intuitivitas terjadi, dan di situ bias serta pengetahuan bawaan manusia harus dimanfaatkan.

### Prior dan bias manusia
- Pakai hal yang sudah dipahami orang tanpa diajari: berat, jatuh, miring, penuh atau kosong, jarak, wajah dan reaksi orang, waktu yang terbakar, naik dan turunnya nada.
- Tujuannya memudahkan pemahaman. Jangan membuat tekanan palsu, angka karangan, atau hadiah acak.
- Kurangi hal yang tidak alami bagi otak: teks panjang, tabel, istilah, angka yang harus dibandingkan sendiri.

### Tekanan terbaru (25 Des): pemrosesan informasi
- Keluhan user: sudah cukup intuitif, tetapi cara informasi disampaikan **masih mahal dan bikin pusing** karena harus membaca semuanya supaya paham.
- **Isi teks bukan wilayah kita**, itu tugas backend. Tampilan dan interaksinya harus tetap baik entah isinya nanti bagus atau tidak, pendek atau panjang.
- Boleh meniru game atau aplikasi apa pun sebagai rujukan, dan boleh mengubah modul secara **signifikan**.
- Tidak harus semua modul sekaligus.

### Hilangkan AI slop
- Hindari tampilan generik (judul, paragraf, lalu tumpukan kartu), kata-kata puitis, dan hiasan tanpa arti. User menyebut peta Spatial lama "jelek/jadul" dan meminta rujukan seperti Rise of Kingdoms dan Clash of Clans, tanpa menirunya langsung.
- **Slop yang dimaksud user (27 Des)**: tampilannya terasa seperti **video short yang dibuat LLM memakai kode motion graphics**. Aset dan animasinya boleh beda, tetapi "vibes"-nya sama, dan manusia mengenalinya dalam beberapa detik. User tidak bisa merinci bagian mana yang salah, jadi **agen yang harus mendiagnosis sendiri**, bukan bertanya.
- **3D setengah jadi juga slop (29 Des).** Kata user: 3D-nya "setengah-setengah" dan "tidak berkualitas", dan tidak semuanya harus 3D. Software dan game terkenal banyak yang tetap 2D. 3D boleh untuk beberapa bagian, dengan syarat asetnya dibuat dulu sampai bagus. "Semuanya kayu" juga termasuk slop.
- **Berpikir spesifik, bukan umum (29 Des).** Sebelum menggambar, tetapkan brand, tema, vibes, warna, dan gaya, lalu rujuk software atau game yang nyata. Tujuannya keluar dari gaya rata-rata yang dihasilkan AI.
- **Modern, simpel, terasa teknologi (29 Des).** Penilaian user atas rupa "Dua Sisi": warnanya terlalu cerah, bentuk manusianya jadul dan kurang khas, tidak ada bau tech, tidak canggih, dan kesannya seperti game zaman dulu. Yang diminta: **manusia abstrak ala ilustrasi Anthropic** dan **kesederhanaan ala Apple**.
- User meminta agen mencari skill anti-slop terbaru dan rujukan dari game atau software terdepan, lalu memilih sendiri mana yang relevan. Rujukan bukan untuk ditiru karena produknya tidak konvensional.

### Dinamis, teknis, dan tetap intuitif (29 Des)
Diminta untuk Technical Pipe Operation, dan layak dipakai saat menilai modul lain:
- Interaksinya **tidak berulang** seperti game atau software statis.
- Informasinya boleh terus berubah, asalkan tetap langsung terbaca karena memakai bias dan pengetahuan bawaan manusia.
- Harus **menempel pada sesuatu yang teknis** (contoh user: merancang chip), jadi tidak dangkal.

## 5. Pola yang sudah dipakai dan bisa diteruskan

Ini pilihan rancangan agen, bukan perintah user. Boleh diganti kalau ada yang lebih baik.

- Keadaan ditunjukkan lewat benda, bukan kalimat.
- Satu kalimat dalam satu waktu, di satu tempat. Teks panjang dipotong otomatis.
- Sentuh untuk melihat akibatnya, sentuh lagi atau dorong untuk melakukannya.
- Satu perumpamaan fisik per modul: kartu di tangan, tuas darurat, papan loncat di atas kolam, berdiri di samping orang, memikul balok, menggambar dugaan, merancang chip.
- **Diagnosis agen soal "vibe video AI"**: judul dan teks di tengah, diagram kecil di ruang gelap yang kosong, tombol di bawah, dan susunan itu sama di semua modul; aksen jingga di atas hitam, kartu krem, huruf serif; ikon garis, orang vektor datar, cincin infografik; semuanya menyala, memantul, dan muncul perlahan.
- **Rupa sekarang, brand "Satu Garis"** (`docs/product/BRAND.md`): halaman abu tenang, satu ubin redam, satu garis yang bekerja, biru hanya untuk pengguna, manusia berupa siluet dengan satu garis pikiran. Yang sudah ditolak user dan jangan diulang: set permainan papan 3D dari kayu, dan poster "Dua Sisi" (warna penuh yang terang, wajah dua bidang, kuning, huruf tebal melebar).
- **Dinamis tanpa membingungkan** (Technical Pipe Operation): yang berubah hanya kebutuhannya, aturannya tetap; kejadian dipilih acak dan bisa membidik rancangan pemain; akibatnya tampil di gambar yang sudah dikenal (foto, game, panggilan video); waktu melambat selama jari menempel.
- Bagian bersamanya di `src/experience/modules/native/`. Versi baru didaftarkan lewat `loadNext` di manifest, dan hanya Lab yang membacanya. Tombol **Baru | Lama** membandingkan keduanya.

## 6. Perjalanan sejauh ini

| Tanggal | Yang diminta user | Hasil |
| --- | --- | --- |
| 23 Des | Uji web seperti QA, buat daftar masalah saja tanpa solusi | Daftar masalah selesai (tidak disimpan di repo) |
| 23 Des | Cari solusi kreatif, terapkan, termasuk masalah baru yang ditemukan | Realm dan 23 modul dirombak |
| 23 Des | Fokus hanya ke pengalaman di Lab, modul, dan mock | Audit ulang dari sudut pemain baru |
| 24 Des | Ukur rasio per momen, bukan jumlah ketukan. Spatial sulit dipahami dan petanya jelek | Imbalan per ketukan, beban baca turun, Spatial dirancang ulang |
| 24 Des | Spatial di Lab harus ikut berubah, rujuk game strategi | Peta diorama 3D yang sama di Lab dan realm (PR #5) |
| 24 Des | Nama modul harus sesuai Confluence | Nama dikembalikan (PR #6) |
| 25 Des | Kurangi biaya baca, boleh ubah besar-besaran, di Lab saja | Enam modul versi baru (PR #7) |
| 26 Des | Buat file konteks ini | File ini |
| 27 Des | Tampilan enam versi baru terasa seperti video buatan AI, hindari itu | Rupanya diganti total menjadi benda 3D di meja; interaksi tetap (PR #9) |
| 29 Des | 3D-nya setengah-setengah, pakai 2D dengan brand yang jelas. Technical Pipe Operation harus dinamis, teknis, dan tetap intuitif | Brand "Dua Sisi", enam modul digambar ulang 2D, Technical Pipe Operation versi baru (merancang chip) (PR #10) |
| 29 Des | Warnanya terlalu cerah, manusianya jadul, tidak modern dan tidak terasa teknologi. Manusia abstrak ala Anthropic, simpel ala Apple | Brand "Satu Garis": tujuh modul dan bingkai Lab digambar ulang, interaksi tetap |

Kata di layar pertama, sebelum → sesudah: Selection 92 → 43, Crisis Interrupt 69 → 29, Stake Wager 84 → 11, Bot Council 90 → 33, Manual Assignment 95 → 36, Data 70 → 20.

## 7. Cara bekerja dengan user

- Balas dalam **Bahasa Indonesia**, singkat dan jelas, dengan kata sehari-hari.
- **Nama modul harus persis seperti di Confluence** (Selection, Technical Pipe Operation, Spatial Interaction, dan seterusnya). Itu rancangan user. Nama buatan sendiri membuatnya bingung.
- Setelah mengubah tampilan, beri **daftar modul yang diubah dan tangkapan layar sebelum/sesudah**.
- User sering memakai dikte suara, jadi ada kata yang salah tangkap. Contoh: "kutukan" = ketukan, "relaunch" = realm. Tafsirkan dari konteksnya.
- Saat user bilang "go" atau meminta solusi kreatif, langsung kerjakan sampai selesai dan teruji. Tanya hanya kalau keputusannya memang milik user.
- Laporkan apa adanya, termasuk yang belum diuji.

## 8. Git dan deploy

- Branch kerja selama ini: `claude/optimistic-keller-x9yav9`. Ikuti branch sesi baru kalau user atau sesinya menentukan lain.
- Push ke branch menghasilkan Preview di Vercel. Masuk `main` langsung tampil di https://prototype-to-mvp-frontend.vercel.app.
- **Buat atau gabungkan PR hanya kalau user memintanya**, dan izinnya berlaku untuk PR itu saja.
- File di `.github/workflows` memakai `screens:` padahal seharusnya `steps:`, sehingga tidak berjalan. **Jangan diperbaiki tanpa izin user**: itu akan menghidupkan deploy ke EC2 pada tiap push ke `main`.

## 9. Yang belum beres atau belum pasti

- Belum pernah diuji di ponsel sungguhan, hanya di simulasi browser.
- Technical Pipe Operation versi baru baru dimainkan oleh skrip dan simulasi, belum oleh orang. Yang perlu diperhatikan: apakah batas waktunya (sekitar 26 detik per kejadian) terasa pas, dan apakah menyapu jalur untuk memutus mudah ditemukan.
- Di ponsel, balok tugas Manual Assignment hanya berupa ikon. Namanya muncul saat disentuh.
- `PROJECT.md` di root membahas prototipe Spatial lama bergaya cyberpunk, jadi bukan arah sekarang.

## 10. Kalau perlu rincian

- Rupa versi baru: `docs/product/BRAND.md`
- Modul dan aturannya: `docs/product/modules/README.md`
- Realm focused: `docs/product/FOCUSED_REALMS.md`
- Orang dan suara: `docs/product/PEOPLE.md`, `docs/product/VOICE.md`
- Rancangan asli modul: Confluence (tautannya di README modul). Prinsip realm casual: Google Drive folder "Realms". Keduanya perlu akses user.

## 11. Memperbarui file ini

Perbarui saat user memberi arah baru, saat pekerjaan besar selesai, atau saat user meminta. Ganti bagian 2 dengan keadaan terbaru, tambah satu baris di bagian 6, dan ubah tanggal di atas. Kalau arah baru menimpa yang lama, perbaiki yang lama supaya tidak ada dua perintah yang bertentangan. Bedakan selalu apa yang **dikatakan user** dan apa yang **dipilih agen**.
