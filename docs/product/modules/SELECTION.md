---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Selection"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288837/Selection
    confluence_version: 4
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Meja Kartu — desain platform untuk Selection

Modul `selection` (kind `input`, status `defined`, urutan 20). Nama desain: **Meja Kartu**. Bisa dipasang di dok keputusan arena (`dock: true`).

## 1. Peran & mekanisme (dari Confluence)

Selection dipakai ketika user harus **memilih satu atau beberapa opsi dari set yang sudah dibatasi sistem**. Primitive-nya:

```
option set -> compare -> select -> confirm
```

Field logika: `options`, `selection_mode` (single · multi · ranked), `required`, `constraints` (min/maks), `effects` (konsekuensi tiap opsi), `disabled_state` (alasan opsi terkunci). Aksi user: inspect, select, deselect, compare, confirm. Berganti pilihan sebelum konfirmasi adalah **pola deliberasi** yang harus dicatat (`changed_before_confirm`).

Batas: bukan untuk menyusun struktur, mengalokasikan angka, atau memindahkan banyak resource (itu Flow / Adjustable Bar / Drag and Drop), dan bukan Voting (keputusan satu aktor).

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Daftar kartu + tombol (CardHand lama) | Kartu opsi berjajar, klik untuk memilih, ramalan dalam teks | Murah, jelas | Terasa seperti formulir pilihan ganda; ramalan dibaca, bukan dilihat; ranked/multi tidak punya bentuk fisik |
| B. Roda pilihan (dial putar) | Opsi di lingkaran, putar untuk memilih | Taktil, satu tangan | Buruk untuk multi & ranked; teks opsi panjang tidak muat; membandingkan dua opsi sulit |
| **C. Meja kartu (dipilih)** | Opsi = kartu di tangan; memainkan = meletakkan kartu di slot meja; papan dial akibat di atas meja meramal sebelum memutuskan | Satu tata bahasa untuk single/multi/ranked (jumlah & penomoran slot); bandingkan = lihat kartu lain sementara kartu di meja tetap tergambar; deliberasi terlihat (kartu diambil kembali) | Butuh tata letak berbeda untuk ponsel (tangan di zona jempol) |

C dipilih karena metafora kartu membuat "memilih dari set terbatas" menjadi gestur fisik yang langsung dipahami, dan karena **bandingkan** bisa dibuat visual: jarum putus-putus biru = kartu di meja, cincin krem = kartu yang sedang dilihat. Dibanding CardHand lama, kartu kini *bermain* (seret/ketuk ke slot), akibat tampil di instrumen kuningan, dan multi/ranked punya bentuk (slot opsional, slot bernomor dengan bobot menurun).

## 3. Desain

### Anatomi layar
- **Kain meja** (gradasi cokelat hangat di bawah satu lampu, bingkai kayu, register Pabrik Hidup).
- **Papan akibat**: satu dial kuningan per vital. Jarum putih = nilai sekarang, busur + jarum putus-putus biru = ramalan kartu di meja, cincin krem = ramalan kartu yang sedang dilihat; pita bahaya merah; angka mono `46 → 64`, delta `+18 · ◦ +2`.
- **Slot meja**: single = 1 slot; multi = `max` slot (slot di atas `min` ditandai opsional); ranked = slot bernomor "Prioritas 1…n".
- **Gelembung cerita**: akibat cepat (`hint`) kartu yang dilihat/diletakkan, atau alasan kunci.
- **Tangan**: kartu krem dengan medali glyph (set resmi), kicker, label, deskripsi, panah dampak (▲▲▲ hijau/merah sesuai baik-buruk), tag. Desktop: kipas di tepi dekat meja. Ponsel: baris geser dengan snap di zona jempol, di atas tombol tahan.

### Tata bahasa / gestur
- **Lihat**: hover/fokus (desktop) atau kartu yang berada di tengah baris (ponsel) → ramalan "sedang dilihat" di dial.
- **Mainkan**: ketuk kartu, atau seret ke slot / ke atas kain. Ranked: seret ke slot tertentu menyisipkan di urutan itu.
- **Ambil kembali**: ketuk kartu di meja atau seret keluar meja → dicatat sebagai perubahan.
- **Kunci**: kartu `disabled_state` berarsir + pita "Terkunci"; mencoba memainkannya → getar + bunyi + alasan.
- **Putuskan**: tahan tombol (HoldToCommit). Esc mengosongkan meja; tombol 1–9 memainkan/mengambil kartu.

### State
Kosong → ada kartu di meja (siap bila `min ≤ n ≤ max`) → diputuskan (cap "Dimainkan", jarum berayun ke nilai baru, chip akibat tetap tampil di footer, tangan turun).

### Umpan balik & juice
Kartu terangkat & berputar mengikuti seretan, slot menyala biru saat dihampiri, pegas framer-motion, bunyi `lift/drop/thud/stamp`, haptic pendek, guncang saat meja penuh.

### Ponsel (390 px)
Dial 4 kolom ringkas (label dipotong rapi), slot berbentuk baris, tangan kartu ringkas (deskripsi 2 baris, tanpa tag) di footer bersama tombol tahan.

### Aksesibilitas
Tangan = `listbox` (`aria-multiselectable` untuk multi/ranked), kartu = `option` dengan `aria-selected`/`aria-disabled` dan label lengkap; dial ber-`role=img` dengan nilai & ramalan; pengumuman `aria-live`; `prefers-reduced-motion` mematikan layout animation.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'selection', label, kicker, title, prompt,
  selection_mode: 'single' | 'multi' | 'ranked',
  required: true,
  constraints: { min, max, rank_weights?: [1, .7, .45] },
  vitals?: [{ id, label, unit, value, min, max, decimals?, danger?: { below|above }, invert? }], // di arena: vitals milik arena
  options: [{ id, kicker?, label, description?, hint?, tags?: [], glyph?: '<kunci set resmi>' }],
  effects: { <option_id>: { <vital_id>: number } },
  disabled_state: { <option_id>: 'alasan' }
}
```
Payload arena lama (`options[].forecast` berupa rentang, `action_id`, `variant`) dinormalisasi oleh `model.js#normalize` — titik tengah rentang dipakai sebagai efek.

## 5. Keluaran (skema)

```json
{
  "module_type": "selection",
  "feature_type": "selection",
  "action_data": {
    "selected_option_ids": ["scale", "flag"],
    "selection_mode": "multi",
    "changed_before_confirm": true,
    "confirmed": true
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Mode dok: `onChange` mengirim objek yang sama dengan `partial: true` selama belum memenuhi `min`; `onPreview` mengirim ramalan kartu yang sedang dilihat (`confirmed: false`).

## 6. Contoh konten di repo
- `src/experience/content/selection/platform.js` — placeholder (Opsi A–D, Metrik α–δ), single, satu kartu terkunci.
- `src/experience/content/selection/insiden.js` — rekayasa perangkat lunak: insiden checkout, multi (1–2 mitigasi), satu opsi terkunci.
- `src/experience/content/selection/triase.js` — kesehatan: triase IGD malam, ranked (urutkan 3 dari 5 pasien), satu pasien terkunci.

## 7. Peta kode
- `src/experience/modules/selection/manifest.js` — manifest registry.
- `Surface.jsx` — tata bahasa, seret, keyboard, mode lab/dok, komit.
- `model.js` — normalisasi pack/payload, ramalan efek (bobot urutan), skema keluaran.
- `Card.jsx` — muka kartu (tangan, slot), panah dampak, medali glyph.
- `Dial.jsx` — instrumen kuningan dengan jarum nyata, ramalan, dan pembanding.
- `selection.css` — kain, slot, kartu, cap, gelembung.

## 8. Batasan & pertanyaan terbuka
- Efek dijumlahkan linear (ranked: dibobot per urutan). Bila world model punya interaksi antar-opsi, ia harus mengirim `effects` gabungan atau arena menghitung ulang.
- "Inspect option" belum punya panel detail panjang; deskripsi dibatasi kartu. Opsi dengan teks panjang sebaiknya memakai `hint`.
- Di ponsel, meja dan tangan tidak selalu terlihat bersamaan pada layar pendek; perlu uji apakah auto-scroll ke meja saat kartu dimainkan membantu.
- `changed_before_confirm` hanya boolean; jumlah perubahan dan urutan deliberasi bisa ditambahkan bila backend membutuhkannya.
