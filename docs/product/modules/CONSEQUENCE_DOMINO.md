---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: Consequence Domino
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223485/Consequence+Domino
    confluence_version: 3
---

# Consequence Domino — "Rantai Domino"

Modul **input** eksperimental (`module_type: consequence_domino`, urutan 30). Pengguna meramal reaksi berantai dari satu keputusan: menegakkan domino akibat di belakang domino pertama, memasang pin pada sambungan yang ia yakini, lalu **menjatuhkan domino pertama**. Rantai yang *sebenarnya* (aturan tersembunyi dari world model) berjalan melewati ramalannya dan menunjukkan di mana ia benar, tertukar, atau keliru.

## Peran & mekanisme

- **Melatih**: pemetaan konsekuensi, berpikir orde-kedua, kesadaran urutan sebab-akibat, dan kalibrasi keyakinan.
- **Berbeda dari Implication**: implication adalah keluaran sistem; Consequence Domino adalah *input* — pengguna sendiri yang memodelkan rantainya.
- **Siklus** (sesuai Confluence): sistem menyajikan sumber → pengguna menyusun kartu & sambungan → umpan balik parsial (jika diaktifkan) → komit → dibandingkan dengan aturan tersembunyi → penjelasan sambungan yang kuat, hilang, terbalik, atau tak didukung.
- **Primitif Confluence** dipetakan 1:1: `source_action` (domino pertama berlapis lak), `domino_card` (domino tulang krem di meja), `sequence_order` (alur posisi), `causal_link` (pin kuningan di sambungan), `hidden_rule` (rantai yang diputar saat domino jatuh), `impact_summary` (pelat di ujung rantai).

## Analisis

Tiga konsep dipertimbangkan:

1. **Daftar urut (drag-to-reorder)** — paling murah dibangun, tetapi terasa seperti formulir; tidak ada momen "akibat terlihat". Ditolak.
2. **Papan graf bebas (tarik kabel antar kartu)** — paling ekspresif untuk rantai bercabang, tetapi beban kognitif tinggi di ponsel dan keluaran sulit dibandingkan dengan rantai linear yang diharapkan. Disimpan sebagai arah masa depan (lihat Batasan).
3. **Rantai domino + momen "jatuhkan"** — *dipilih*. Metafora fisik yang langsung dipahami (satu mendorong berikutnya), urutan = posisi alur, sambungan = jarak antar domino. Komit bukan tombol "kirim" tetapi gestur menahan yang **menjatuhkan domino pertama**: kenyataan berjalan di depan mata, domino demi domino, dan setiap kesalahan tampil di tempatnya. Ini memberi rasa simulasi dan "satu lagi" (main lagi untuk memperbaiki rantai).

Perbaikan terhadap konsep Confluence: `chain_confidence` tidak diminta lewat slider terpisah — ia **dibaca dari pin** yang dipasang pengguna (tanpa pin = menebak 30, semua sambungan dipin = 95). Satu tindakan (memasang pin) menghasilkan `links` sekaligus keyakinan, dan setelah jatuh, pin yang salah tampil sebagai "pin patah" — umpan balik kalibrasi tanpa beban tambahan.

## Desain

**Anatomi** (meja kayu hangat di bawah satu lampu, register Pabrik Hidup):
- *Domino pertama* — lak gelap, garis sinyal oranye, satu pip menyala: keputusan/peristiwa sumber.
- *Alur* — `chain_length` ceruk berukir bernomor; ceruk berikutnya diberi tanda "berikutnya". Domino yang berdiri menampilkan posisinya sebagai **pip** di separuh bawahnya (posisi 3 = tiga pip).
- *Sambungan* — di antara dua domino ada pin kuningan (`role=switch`). Terpasang = batang kuningan menyala = "aku yakin A menyebabkan B".
- *Pelat akhir rantai* — "?" berkedip sampai rantai jatuh; lalu terbuka menjadi kartu `impact_summary` dengan chip dampak.
- *Meja* — domino akibat (benar + pengecoh, diacak oleh konten) berbaring mendatar dengan separuh pip kosong "?". Domino yang sudah berdiri meninggalkan bayangan putus-putus biru "di posisi n".
- *Gelembung cerita* (desktop) — detail domino yang sedang dilihat.

**Gestur**
- Ketuk domino di meja → berdiri di ceruk kosong berikutnya (pegas `layoutId`, bunyi `drop`).
- Seret domino ke ceruk mana pun → menempati ceruk itu; jika ceruk terisi dan domino berasal dari alur, keduanya bertukar; jika dari meja, penghuni lama kembali ke meja.
- Ketuk domino di alur → kembali ke meja. Seret ke meja → sama.
- Ketuk pin → pasang/lepas `causal_link`.
- **Tahan** (≈0,65 dtk, juga Enter/Spasi) "Tahan untuk menjatuhkan domino pertama" — aktif hanya jika semua ceruk terisi.

**State**: `build` → `run` (jam rantai: sumber jatuh, lalu tiap ceruk ±0,46 dtk, pengecoh menahan lebih lama) → `done` (laporan + bilah hasil). `onComplete` dipanggil sekali, ±0,9 dtk setelah pelat akhir terbuka.

**Umpan balik**
- Saat jatuh, tiap domino diberi warna putusan: hijau = posisi tepat (bersandar rapi ke domino berikutnya), kuning = akibat benar tapi posisinya lain ("seharusnya #k"), oranye = tak didukung (terdorong ke samping, tidak ikut jatuh). Di bawah setiap ceruk tertulis **kenyataan** dengan warna biru baja ("nyatanya: …").
- Di setiap sambungan muncul lencana: ✓ kuat, ⇄ terbalik, ⋯ ada langkah terlewat, ✕ tak didukung; pin yang salah menjadi ikon "pin patah".
- Laporan "Rantai sebenarnya": setiap langkah nyata dengan alasan (`hidden_rule.why`) dan apa yang diramal pengguna di posisi itu; daftar sambungan; "terlewat dari rantaimu"; kalibrasi (keyakinan vs ketepatan: terlalu yakin / kurang yakin / terkalibrasi).
- Umpan balik parsial (`partial_feedback: true`): domino pengecoh yang ditegakkan **goyah** (bergoyang + label "goyah") sebelum komit.
- Bunyi: `lift` angkat, `drop` berdiri, `tick`/`up` pin, `thud` ditolak/pengecoh, `whoosh` dorongan pertama, `down` posisi lain, `stamp` pelat akhir; haptik di ponsel.

**Ponsel (390 px)**: alur menjadi vertikal (domino mendatar selebar layar dengan detail satu baris; jatuh = miring ke belakang). Meja domino berada di zona ibu jari (strip geser horizontal di footer) tepat di atas tombol tahan; ketuk = tegakkan. Seret ke atas dari strip untuk menaruh di ceruk tertentu (geser ke samping tetap menggulir).

**Aksesibilitas**: semua domino adalah tombol dengan label lengkap (posisi, isi, detail, status goyah). Di alur: ←/↑ dan →/↓ memindah domino, Delete/Backspace mengembalikan. Pin adalah `switch` dengan `aria-checked`. Pengukur keyakinan adalah `role=meter`. Setiap perubahan diumumkan lewat wilayah `aria-live`. `prefers-reduced-motion`: tidak ada goyangan/guncangan/animasi jatuh; hasil tampil sekaligus dan `onComplete` dipanggil setelah 0,3 dtk.

## Kontrak paket konten

Konten hanya mengisi data; platform menggambar semuanya.

| Bidang | Jenis | Keterangan |
| --- | --- | --- |
| `id`, `module`, `label`, `kicker`, `title`, `prompt` | string | Identitas & pertanyaan pembuka |
| `chain_length` | number | Parameter: jumlah ceruk (≤ panjang `expected_order`; dibandingkan dengan n langkah pertama) |
| `partial_feedback` | boolean | Parameter: pengecoh goyah sebelum komit |
| `source_action` | `{ id, kicker, label, detail }` | Domino pertama |
| `domino_cards[]` | `{ id, kicker, label, detail, tag? }` | Akibat benar + pengecoh, **sudah diacak** oleh konten |
| `hidden_rule.expected_order` | id[] | Rantai yang sebenarnya |
| `hidden_rule.why` | `{ [cardId]: string }` | Alasan tiap langkah benar dan mengapa pengecoh tak didukung |
| `impact_summary` | `{ kicker, title, text, chips:[{ label, delta, tone:'good'|'bad' }] }` | Pelat akhir rantai |

Aturan konten: pengecoh harus masuk akal tetapi tidak disebabkan sumbernya (korelasi, keputusan lain, efek pengukuran); setiap kartu butuh entri `why`.

## Keluaran

Skema Confluence, tanpa bidang tambahan:

```json
{
  "module_type": "consequence_domino",
  "feature_type": "experimental_candidate",
  "action_data": {
    "source_action_id": "freeze_scope",
    "ordered_consequences": ["scope_trimmed", "qa_stabilizes", "demo_narrows", "confidence_recovers"],
    "links": [
      { "from": "scope_trimmed", "to": "qa_stabilizes" },
      { "from": "qa_stabilizes", "to": "demo_narrows" }
    ],
    "chain_confidence": 73
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

- `ordered_consequences` = id domino per posisi alur.
- `links` = hanya sambungan yang dipin pengguna dan masih bersebelahan (pin yang domino-nya dipindah otomatis gugur).
- `chain_confidence` = `round(30 + 65 × pin / (chain_length − 1))`.
- Mode `dock`: `onChange(action_data)` setiap perubahan (`partial: true` selama alur belum penuh); `onPreview(action_data)` juga tersedia.

## Contoh di repo

- `consequence-domino-platform` — placeholder murni (Keputusan X, Akibat A–D, pengecoh P/Q), 4 ceruk.
- `consequence-domino-demo-scope` — **Tim produk**: scope dibekukan dua minggu sebelum demo investor (id sama dengan contoh Confluence), 4 ceruk, pengecoh "velocity melonjak" dan "churn turun".
- `consequence-domino-konvoi-bantuan` — **Logistik bencana**: konvoi bantuan dialihkan lewat jalur gunung, 5 ceruk, `partial_feedback: true`, pengecoh "donasi melonjak" dan "jembatan diperbaiki".

Buka di Lab: `/lab?m=consequence-domino&p=<id paket>`.

## Peta kode

- `src/experience/modules/consequence-domino/manifest.js` — manifest (ditemukan otomatis oleh registry).
- `src/experience/modules/consequence-domino/Surface.jsx` — permukaan: meja, alur, pin, seret, jam rantai, laporan.
- `src/experience/modules/consequence-domino/model.js` — aturan murni: `normalize`, `validLinks`, `confidence`, `actionData`, `evaluate` (putusan posisi & sambungan, kalibrasi).
- `src/experience/modules/consequence-domino/consequence-domino.css` — meja, domino tulang, domino lak, pin kuningan, goyang.
- `src/experience/content/consequence-domino/*.js` — paket konten (data murni).

## Batasan

- Rantai linear saja; cabang (satu sebab → dua akibat) belum didukung — kandidat: alur bercabang atau mode graf.
- Penilaian posisi bersifat ketat (indeks); dua akibat yang dalam kenyataan sejajar akan dinilai "posisi lain". World model dapat menambahkan toleransi di `hidden_rule` kelak.
- Umpan balik parsial hanya menandai pengecoh, belum urutan.
- Keyakinan diturunkan dari pin, bukan dinyatakan langsung; jika backend butuh keyakinan per sambungan, `links` dapat diperkaya tanpa mengubah gestur.
- Belum ada `dock: true` di manifest; mode dok sudah dirender (tanpa tombol sendiri) tetapi belum diuji di arena.
