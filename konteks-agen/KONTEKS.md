---
untuk: agen AI yang melanjutkan pekerjaan ini di sesi baru
bukan_untuk: pengembangan, spesifikasi, atau dokumentasi produk
terakhir_diperbarui: 2026-12-27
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

## 2. Status saat ini (27 Des 2026)

- Enam modul punya **versi baru yang hanya ada di Lab**: Selection, Crisis Interrupt, Stake Wager, Bot Council, Manual Assignment, Data. Interaksinya sudah masuk `main` (PR #7).
- **Penilaian user atas enam versi itu: interaksinya sudah cukup sukses, tetapi tampilannya "slop"**, kecuali Spatial. Optimasi UX ditunda, kata user "nanti".
- Karena itu **rupanya diganti total** menjadi benda di atas meja (27 Des, di branch kerja; cek apakah sudah masuk `main`). Interaksi dan keluarannya sengaja tidak diubah.
- **User belum menilai rupa yang baru.** Itu yang sedang ditunggu.
- **Spatial Interaction: jangan diubah dulu.** User suka hasilnya ("pertama kali saya merasakan spatial seru dan intuitif"), tetapi sedang menulis sendiri rincian penyesuaiannya.
- Tidak ada pekerjaan yang setengah jadi.

### Langkah berikutnya

1. Terima penilaian user atas rupa baru, lalu perbaiki berdasarkan itu. Sesudahnya baru optimasi UX keenam modul.
2. Kalau rincian Spatial dari user sudah datang, kerjakan.
3. Kalau user minta lanjut ke modul lain, pakai arah di bagian 4. Jumlah kata di layar pertama sebelum diubah, sebagai petunjuk mana yang paling berat dibaca: Visual Mission Board 102, Drag and Drop 96, Constraint Switchboard 95, Auto Assignment 82, Flow 82, Swipe 81, Technical Pipe Operation 78, Implication 76, Alternate Timeline 74, Prompt Suggestion Popup 68, Adjustable Bar 66, Voting 66, Text Input 60, Pulse Lock 46, Fast Implication 41, Consequence Domino 33.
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
- User meminta agen mencari skill anti-slop terbaru dan rujukan dari game atau software terdepan, lalu memilih sendiri mana yang relevan. Rujukan bukan untuk ditiru karena produknya tidak konvensional.

## 5. Pola yang sudah dipakai dan bisa diteruskan

Ini pilihan rancangan agen, bukan perintah user. Boleh diganti kalau ada yang lebih baik.

- Keadaan ditunjukkan lewat benda, bukan kalimat.
- Satu kalimat dalam satu waktu, di satu tempat. Teks panjang dipotong otomatis.
- Sentuh untuk melihat akibatnya, sentuh lagi atau dorong untuk melakukannya.
- Satu perumpamaan fisik per modul: kartu di meja, tuas darurat, papan di atas jurang, bidak di samping orang, memikul balok, menggambar dugaan.
- **Diagnosis agen soal "vibe video AI"**: judul dan teks di tengah, diagram kecil di ruang gelap yang kosong, tombol di bawah, dan susunan itu sama di semua modul; aksen jingga di atas hitam, kartu krem, huruf serif; ikon garis, orang vektor datar, cincin infografik; semuanya menyala, memantul, dan muncul perlahan.
- **Lawannya**: satu set permainan papan sungguhan di meja, siang hari. Benda berbahan nyata memenuhi layar, tulisan rata kiri di tepi, ikon padat seperti dicetak, pemain selalu biru, dan benda diam sampai disentuh.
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
| 27 Des | Tampilan enam versi baru terasa seperti video buatan AI, hindari itu | Rupanya diganti total menjadi benda di meja; interaksi tetap |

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
- Versi baru memakai 3D (three.js). Di ponsel lambat, ketajamannya turun saat benda bergerak lalu kembali saat diam. Ini baru diuji di simulasi tanpa GPU.
- Di ponsel, balok tugas Manual Assignment hanya berupa ikon. Namanya muncul saat disentuh.
- `PROJECT.md` di root membahas prototipe Spatial lama bergaya cyberpunk, jadi bukan arah sekarang.

## 10. Kalau perlu rincian

- Modul dan aturannya: `docs/product/modules/README.md`
- Realm focused: `docs/product/FOCUSED_REALMS.md`
- Orang dan suara: `docs/product/PEOPLE.md`, `docs/product/VOICE.md`
- Rancangan asli modul: Confluence (tautannya di README modul). Prinsip realm casual: Google Drive folder "Realms". Keduanya perlu akses user.

## 11. Memperbarui file ini

Perbarui saat user memberi arah baru, saat pekerjaan besar selesai, atau saat user meminta. Ganti bagian 2 dengan keadaan terbaru, tambah satu baris di bagian 6, dan ubah tanggal di atas. Kalau arah baru menimpa yang lama, perbaiki yang lama supaya tidak ada dua perintah yang bertentangan. Bedakan selalu apa yang **dikatakan user** dan apa yang **dipilih agen**.
