---
title: Focused Realms
last_updated: 2026-12-23
---

# Focused Realms

Focused Realms adalah ruang belajar: pemain memutuskan, melihat akibatnya, dan tahu kenapa. Dokumen ini mencatat
masalah yang mendorong perubahan, solusi yang dipakai, risetnya, dan apa yang belum selesai.

## 1. Satu putaran

| Layar | Yang terjadi | Yang tidak ada di situ |
|---|---|---|
| Situasi | Gambar, satu kalimat kabar, cerita pendek | Pilihan, tenggat |
| Putuskan | Pertanyaan, pilihan, sasaran | Cerita panjang, suara |
| Akibat | Apa yang berubah dan sebabnya, tebakan dibandingkan dengan kenyataan | Suara, stempel, skor |
| Debrief | Sasaran, titik balik, pelajaran, siapa yang menanggung | Persentil, pujian otomatis |

## 2. Tebak harga

Ini mekanik inti dan hanya memakai satu ketukan.

1. Kartu pilihan menyebut apa yang dibeli. Harganya tidak disebut.
2. Pemain mengetuk ukuran yang menurutnya paling dirugikan. Ketukan itu menebak sekaligus memutuskan. Tombolnya terisi
   selama hampir satu detik, dan ketukan kedua membatalkan.
3. Layar akibat menunjukkan harga sebenarnya beserta sebabnya.
4. Debrief merangkum tebakan yang tepat dan yang meleset.

Pemain yang tidak mau menebak memakai "Putuskan tanpa menebak".

**Kenapa.** Menebak sebelum melihat jawaban membantu belajar, terutama ketika hasilnya mengejutkan
([Brod, 2021](https://link.springer.com/10.3758/s13423-021-01904-1)). Mencoba dulu sebelum diajari juga bisa menguatkan
pemahaman, dengan syarat tertentu
([productive failure](https://www.frontiersin.org/articles/10.3389/feduc.2022.956416/pdf)).

## 3. Mesin yang jujur

`src/experience/sim/engine.js` adalah fungsi murni. Keputusan yang sama selalu memberi hasil yang sama.

- **Setiap perubahan angka punya baris sebab.** Pemain simulator sering salah membaca umpan balik, sehingga sebab-akibat
  perlu dibuat terlihat ([Sterman](https://link.springer.com/chapter/10.1007/978-3-642-74946-9_3)).
- **Titik balik diukur.** Mesin memutar ulang permainan dengan satu keputusan diganti, lalu melaporkan keputusan yang
  paling mengubah hasil. Pemain bisa mencoba lagi dari titik itu. Bahan bacaan:
  [penjelasan kontrafaktual, Alien Zoo](https://arxiv.org/pdf/2205.03398).
- **Batas dalam cerita berlaku di mesin.** Kapasitas, keahlian, dan slot benar-benar membatasi pilihan.
- **Tidak ada angka karangan.** Persentil acak, gerak acak, dan penilaian tulisan dari kata kunci dihapus. Modul tulis
  hanya menyebut bagian yang belum ketemu, lalu berkata isinya belum dinilai.
- **Masalah yang dibiarkan terus menagih.** Benang terbuka mengurangi angka di tiap langkah (`drain`), dengan sebabnya.

Grid Senja memakai frekuensi nominal 50 Hz dan batas darurat 49,5 Hz
([Permen ESDM 03/2007](https://jdih.esdm.go.id/storage/document/permen-esdm-03-2007.pdf),
[Permen ESDM 20/2020](https://jdih.esdm.go.id/storage/document/PM%20ESDM%20No%2020%20Tahun%202020.pdf)).

## 4. Biaya per momen

| Biaya | Yang dilakukan |
|---|---|
| Membaca | Situasi dan keputusan dipisah. Satu pertanyaan per layar. |
| Waktu | Tenggat hanya di momen yang memang darurat, dan bisa dimatikan di Setelan. |
| Mendengar | Narator hanya mengucapkan satu kalimat kabar. Teks dan suara yang bersaing membebani perhatian ([redundansi](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10192876/)). |
| Mempelajari aturan | Judul modul adalah pertanyaannya. Kejelasan didahulukan dari ide yang menarik ([Into the Breach](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)). |
| Memeriksa usulan mesin | Pembagian otomatis menandai paling banyak dua tugas yang meragukan. |
| Berhenti di tengah | Permainan tersimpan di browser dan bisa dilanjutkan. |

## 5. Gaya bahasa

- Judul keputusan berupa pertanyaan. Tombol menyebut tindakannya.
- Tidak memakai aforisme, pola "X, bukan Y", tanda pisah panjang, atau istilah internal.
- Baik dan buruk ditandai dengan kata dan panah selain warna.

## 6. Yang belum selesai

- **Belum diuji dengan pengguna nyata.** Efek belajarnya masih hipotesis yang disusun dari riset di atas.
- **Isi keempat realm adalah contoh.** Selain batas frekuensi listrik, angkanya belum diperiksa ahli di bidangnya.
- **Tulisan pemain belum dinilai.** Ini butuh evaluator di backend.
- **Mode server hanya diuji dengan server tiruan.** Login, profil, dan peringkat dengan data nyata belum diuji.
- **Suara Indonesia belum dinilai telinga manusia.** Hasilnya baru dicek lewat transkripsi balik (`VOICE.md`).
- **Paket teknis di Lab** (chip, skor kredit, integrasi) masih memakai istilah bidangnya.
- **Teks kecil di papan bergambar.** Di ponsel, sebagian label pada Technical Pipe Operation, Flow, dan Prompt Suggestion Popup
  masih 8–11 px karena ikut mengecil bersama gambarnya.
