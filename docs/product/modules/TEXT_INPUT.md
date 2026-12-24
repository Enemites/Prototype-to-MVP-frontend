---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Text Input"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223319/Text+Input
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Kawat — desain platform untuk Text Input

Modul `text-input` (kind `input`, status `defined`, urutan 28, `dock: true`, tipe `text_input`). Nama desain: **Kawat**. Menulis bukan mengisi kotak formulir, tetapi **mengirim sesuatu ke seseorang di dunia**: memo ke dewan, catatan jaga ke tim IGD, kawat ke penerima. Tulisan dibaca langsung, dicap fungsinya, dilipat, berjalan di kabel, dan menyalakan gedung penerima.

Satu keluarga dengan **Bisikan Tepi** (Prompt Suggestion Popup, `docs/product/modules/PROMPT_SUGGESTION_POPUP.md`): slip krem, cap, tinta tanda, dan diorama yang sama. Host teks di Bisikan Tepi *adalah* slip Kawat ini.

## 1. Peran & mekanisme (dari Confluence)

Text Input menangkap **bahasa natural** user: jawaban, alasan, pertanyaan, framing masalah, hipotesis, klarifikasi, atau refleksi. Berbeda dengan text output (sistem berbicara), ini saat user perlu berbicara dengan kalimatnya sendiri. Sistem membaca bukan hanya isi akhirnya, tetapi juga **fungsi** respons.

```
prompt/context -> user language response -> intent/meaning extraction -> commit
```

Field: `prompt`, `expected_response_type` (answer · question · explanation · hypothesis · reflection · clarification), `minimum_depth`, `validation_rule`, `interpretation_target`, `follow_up_policy`. Aksi user: write answer, explain reasoning, ask question, reframe problem, propose hypothesis, revise text before submit.

Batas: bila keputusan lebih jelas sebagai pilihan (Selection), angka (Adjustable Bar), atau struktur (Flow), jangan pakai Text Input. Ia penting ketika kualitas berpikir tidak terlihat dari klik: framing, alasan, keraguan, asumsi, insight.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Textarea + checklist (legacy `Statement.jsx`) | Kotak teks, chip pembuka, daftar sinyal yang tercentang | Murah, jelas | Terasa formulir; tidak ada penerima, tidak ada akibat; sinyal tidak terhubung ke kata yang ditulis |
| B. Mesin ketik / papan tulis | Ketikan jadi objek fisik (tuts, kapur) | Taktil | Gimmick saat mengetik di ponsel; tidak menjawab "untuk siapa" & "apa akibatnya" |
| **C. Kawat (dipilih)** | Slip krem bergaris dengan kepala *Kepada/Dari*, cap fungsi, tinta tanda; di atasnya diorama 3/4: pos pengirim → kabel telegraf → gedung penerima | Menulis jadi **tindakan konsekuensial**: ada penerima nyata, ramalan reaksinya, dan pengiriman yang terlihat. Sasaran tafsir menjadi **lampu** yang menyala saat kata yang tepat muncul, dan kata itu digarisbawahi tinta lampunya — umpan balik langsung, tanpa LLM | Lebih banyak elemen di layar; perlu varian ringkas untuk dok |

C dipilih karena memenuhi semua tujuan produk sekaligus: biaya kognitif rendah (lampu memberi tahu apa yang dicari pembaca, pembuka kalimat satu ketukan), terasa simulasi (penerima bereaksi, gedung menyala), konsekuensi diramal sebelum kirim (jendela bayangan + gelembung "?" bila kemungkinan ditanya balik), dan tetap ada di tempat setelah kirim (tembusan + lampu yang terbaca).

## 3. Desain

### Anatomi layar (Lab)
1. **Kepala** (`ModuleStage`): chip *Tulis/Terkirim*, kicker, judul serif, prompt.
2. **Diorama** (`Scene.jsx`): pos pengirim (kiri, jendela menyala), tiang & kabel telegraf, gedung penerima (skin `office · hall · ward · post · tower · lab`, dipilih dari kunci di paket). Jendela penerima menyala sebanding kualitas; jendela putus-putus biru = ramalan. Gelembung di atas gedung: ✓ / ? / lampu.
3. **Slip** (`Slip.jsx`): perforasi, `Kawat · No. 0001`, *Kepada/Dari*, baris "diminta: penjelasan · beralasan · boleh ditanya balik ×1", **cap fungsi** di kanan (terbaca otomatis, bisa diganti lewat baki cap), area tulis bergaris dengan cermin tinta (kata pemicu lampu digarisbawahi warna lampunya), meter kedalaman *Singkat · Beralasan · Mendalam* + jumlah kata + sisa karakter.
4. **Lampu sasaran** (aside desktop / baris geser di ponsel): satu lampu per `interpretation_target`, dengan ikon jenis tanda, petunjuk, tombol **+ pembuka** (menyisipkan `scaffold` di kursor) dan kilatan pada kata yang menyalakannya.
5. **Pembuka kalimat** (`scaffolds`): kartu krem miring kecil, satu ketukan.
6. **Kaki**: kalimat ramalan ("Bila dikirim: Tim Jaga IGD menerima hipotesis · 2/3 tanda terbaca · kemungkinan bertanya balik soal langkah sementara.") + **tahan untuk mengirim {jenis slip}**.

### Tata bahasa / gestur
- Ketik bebas; ketuk lampu "+ pembuka" atau kartu pembuka untuk memulai kalimat; ketuk cap untuk mengganti fungsi (jawaban ↔ hipotesis …).
- **Revisi** dihitung saat user menghapus/menyisipkan di tengah tulisan yang sudah ≥ 3 kata (satu ledakan edit = satu revisi), sesuai `revise text before submit`.
- **Tahan untuk mengirim** (HoldToCommit, global: Enter/Space ditahan juga bisa). Tombol terkunci dengan alasan spesifik: "4 kata lagi", "Tambahkan alasanmu: “karena…”", "Terlalu panjang — pangkas 12 karakter".
- Urutan kirim: cap menghantam → slip terlipat → paket cahaya menyusuri kabel → gedung menyala → kalimat reaksi penerima (`reception.strong|partial|thin`) → tembusan tinggal di tempat.

### Pembacaan (platform, tanpa LLM — `read.js`)
- **Fungsi**: penanda kuat (tanda tanya/kata tanya → question, "dugaan/hipotesis/kalau benar" → hypothesis, "saya sadar/ternyata saya" → reflection, …) mengalahkan `expected_response_type`; bila tak ada penanda, dipakai tipe yang diminta.
- **Kedalaman**: kata, kalimat, dan kata alasan ("karena", "sehingga", …) → `brief | reasoned | deep`; `minimum_depth` bisa berupa string atau `{ level, min_words }`.
- **Sasaran tafsir**: setiap target punya `detect` (jenis tanda platform: `number · time · reason · contrast · test · question · action`) dan/atau `cues` (kata kunci dari konten). Tanda yang cocok menyalakan lampu dan menandai rentang teks.
- **Validasi** (`validation_rule`): kosong, terlalu pendek (kata/karakter), terlalu dangkal, terlalu panjang, belum menyinggung konteks (`relevance.terms`, mode `warn` atau `block`).
- **Tanya balik**: bila `follow_up_policy.allowed` dan masih ada target kosong / fungsi melenceng / kedalaman kurang → ramalan "?" dan `follow_up_expected: true`.

### Umpan balik & juice
Lampu menyala dengan `sfx.spark` + haptik ringan; minimum tercapai `sfx.up`; cap `sfx.stamp`; lipat `sfx.whoosh`; tiba `sfx.lights`. Kabel berdenyut saat mengetik, jendela penerima menyala bertahap, gelembung muncul dengan pegas.

### Ponsel (390 px)
Diorama versi sempit (dua tiang, gedung diperkecil), slip penuh lebar dengan font 16.5 px, lampu menjadi baris geser horizontal di bawah slip, tombol tahan di zona jempol (kaki). Saat keyboard terbuka slip tetap terlihat; diorama boleh tergulir ke atas.

### Aksesibilitas
Textarea berlabel prompt; cap & baki cap adalah tombol dengan `aria-label`; lampu = tombol dengan status "terbaca"; tahan-untuk-kirim bisa dengan keyboard; `prefers-reduced-motion` mematikan perjalanan paket dan animasi lampu (langsung ke status terkirim).

### Mode dok arena (`mode: 'dock'`)
Tanpa `ModuleStage`/diorama/CommitBar: slip ringkas + baris lampu + kalimat ramalan. Memanggil `onChange(output)` (dengan `partial: true` selama belum siap) dan `onPreview(output)`; menambahkan `response`, `word_count`, `edit_count` agar `forecast()` arena lama (yang membaca `output.response`) tetap berjalan.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'text-input', label, kicker, title,
  prompt: 'konteks yang dijawab',
  placeholder: 'Mulai dari…',
  recipient: { name, role, skin: 'office|hall|ward|post|tower|lab' },   // skin = kunci, bukan gambar
  slip: { kind: 'Memo|Kawat|Catatan jaga|…', from, number },
  expected_response_type: 'answer|question|explanation|hypothesis|reflection|clarification',
  minimum_depth: 'brief|reasoned|deep' | { level, min_words },
  validation_rule: { required, min_chars, max_chars, relevance: { terms: [...], mode: 'warn|block' } },
  interpretation_target: [ { id, label, hint, detect: ['number'|'time'|'reason'|'contrast'|'test'|'question'|'action'], cues: [...], scaffold } ],
  follow_up_policy: { allowed: true, max_questions: 1 },   // atau 'never'
  scaffolds: ['Pembuka kalimat ', …],
  reception: { strong, partial, thin },                     // reaksi penerima per tingkat
}
```

Payload arena lama juga diterima apa adanya: `{ prompt, placeholder, min_length, max_length, stance_chips, signals }` (`stance_chips` → scaffolds, `signals` → target dengan jenis tanda ditebak dari labelnya, `min_length` → kedalaman). Konten tidak pernah membawa warna, bentuk, atau kode.

## 5. Keluaran (skema)

```json
{
  "module_type": "text",
  "feature_type": "text_input",
  "action_data": {
    "text": "Dugaan saya, antrean triase naik karena hasil lab tertahan; …",
    "response_type": "hypothesis",
    "revision_count": 1,
    "confirmed": true,
    "expected_response_type": "hypothesis",
    "word_count": 25,
    "depth_level": "reasoned",
    "interpretation_hits": ["penyebab", "bukti"],
    "scaffolds_used": ["penyebab"],
    "follow_up_expected": true
  },
  "captured_at": "2026-11-10T16:11:16.638Z"
}
```

Empat field pertama `action_data` persis Confluence. Sisanya ekstensi platform (aditif): apa yang sudah terbaca di klien, agar world model tidak perlu membaca ulang dari nol.

## 6. Contoh konten di repo

| Paket | Domain | Yang ditunjukkan |
| --- | --- | --- |
| `text-input-platform` | tanpa konten (Penerima A, Opsi A/B, Wilayah α) | penjelasan beralasan, tiga lampu (alasan, ukuran, harga) |
| `text-input-board` | startup · dewan direksi | jawaban; kompatibel payload `scenarios.js` (stance_chips, signals, min_length) |
| `text-input-igd` | kesehatan · IGD malam | hipotesis + cara menguji; `cues` konten; tanya balik |

## 7. Peta kode

- `src/experience/modules/text-input/manifest.js` — registrasi (dock: true).
- `Surface.jsx` — status, revisi, sisip pembuka, urutan kirim, mode lab/dock.
- `read.js` — `normalize` (paket Lab + payload arena), `readText` (fungsi, kedalaman, tanda, validasi, tanya balik), `outputOf`.
- `Slip.jsx` — slip krem, cermin tinta, cap & baki cap. Dipakai ulang oleh Bisikan Tepi.
- `Scene.jsx` — diorama 3/4 (Box, Windows, Tree, LampPost, Label, Building diekspor untuk keluarga modul).
- `text-input.css` — gaya lokal modul.
- Konten: `src/experience/content/text-input/{platform,board,igd}.js`.

## 8. Batasan & pertanyaan terbuka

- Pembacaan fungsi/tanda adalah heuristik bahasa Indonesia (+ sedikit Inggris) di klien; world model tetap pemilik tafsir akhir (`interpretation_target` hanya memberi tahu apa yang dicari).
- `follow_up_policy` di sini hanya diramal (`follow_up_expected`); pertanyaan balik sungguhan adalah giliran berikutnya dari world model.
- Diorama tengah (antara tiang) masih sepi; kandidat: stasiun relai yang menyala sesuai kedalaman.
- Saat user tertahan, Bisikan Tepi bisa dipasang di atas slip ini (lihat dok Prompt Suggestion Popup) — penghubung runtime di arena belum dibuat (butuh lapisan overlay bersama).
