---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Constraint Switchboard"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813143/Constraint+Switchboard
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Panel Sekring — desain platform untuk Constraint Switchboard

Modul `constraint-switchboard` (module_type `constraint_switchboard`, kind `input`, status `experimental`, urutan 26). Nama desain: **Panel Sekring**.

## 1. Peran & mekanisme (dari Confluence)

Constraint Switchboard membuat user **menyalakan atau mematikan batasan dan langsung melihat tradeoff berubah**. Tantangannya bukan memilih satu jawaban, melainkan memutuskan batas mana yang wajib dihormati di bawah tekanan. Yang dilatih: **penalaran batasan**, yaitu menyadari bahwa keputusan menjadi lain ketika waktu, kualitas, biaya, risiko, legalitas, keselamatan, atau sumber daya dibatasi.

Primitive: `constraint`, `toggle_state` (enabled, disabled, locked, forced, unavailable), `tradeoff_delta`, `conflict` (dua batasan atau lebih yang tidak bisa dipenuhi bersama), `objective`, `commit_state` (set batasan final).

Siklus: sistem menampilkan objective dan batasan → user membalik sakelar → metrik dan peringatan langsung berubah → konflik ditunjukkan → user mengunci set batasan → modul berikutnya memakai batasan itu untuk menilai atau membangkitkan situasi baru. Pertanyaan review backend: apakah set batasan hanya keputusan UI lokal atau menjadi **konteks arena yang persisten**. Desain ini menganggapnya konteks (slip "Dikunci · konteks arena berikutnya").

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Daftar centang + tabel delta | Checkbox per batasan, tabel angka di samping | Paling sederhana, padat | Terasa seperti formulir; tidak ada sensasi simulasi; konflik hanya teks |
| B. Papan colok (patch bay) | Colokkan kabel dari batasan ke metrik | Hubungan sebab-akibat terlihat sebagai kabel | Dua gestur (ambil + colok), berantakan di 390 px, tidak memetakan locked/forced |
| **C. Panel sekring + papan annunciator (dipilih)** | Lemari sekring: tiap batasan satu tuas ON/OFF. Di sampingnya meteran; di bawahnya papan lampu opsi yang menyala atau padam | Satu verba (balik), langsung dipahami; lima `toggle_state` punya wujud fisik (penjepit, gembok, pelat penutup); "ruang layak" terlihat sebagai lampu; konflik = percik + panel trip | Butuh lebar untuk 6–7 sakelar (ponsel: grid 3–4 kolom); efek antar-batasan hanya aditif |

C dipilih karena **biaya kognitif terendah** (satu ketukan per batasan, dapat dibatalkan sampai dikunci) sementara akibatnya terlihat di tiga tempat sekaligus: jarum meteran, lampu opsi, dan LED konflik. Dua tambahan di luar Confluence yang mempertahankan mekanisme dan nama keluaran:

- **Ruang layak (feasibility)**: konten menyatakan opsi/aksi mana yang dipadamkan (`blocked_by`) atau dibutuhkan (`needs`) oleh batasan. Ini mewujudkan kalimat Confluence "toggle changes available actions". Bila semua lampu padam, platform menurunkan konflik `empty_space`: batasan itu bersama-sama tidak menyisakan rencana.
- **Ramalan sebelum membalik**: hover/fokus pada sakelar menampilkan jarum putus-putus biru, lampu "akan padam / akan menyala", konflik baru, dan perubahan lampu target, sebelum apa pun berubah.

## 3. Desain

### Anatomi layar
- **Lemari sekring** (kiri, desktop): pelat kuningan "Panel batasan", pita label krem per sakelar (kicker + label), badan plastik gelap dengan LED, slot dan tuas (naik = ON). Chip efek di bawah tiap sakelar (`+16 Kec −3 Cak`). Beban panel (pip) bila `max_enabled`. Tombol "Posisi awal".
- **Papan annunciator "Ruang layak"** (di bawah lemari): ubin opsi. Menyala = krem bercahaya + detail; padam = gelap + alasan ("Padam · Time box 10 hari" / "Butuh · Rilis canary 5% (terkunci)"). Hitungan "3 / 7 menyala".
- **Slip kertas akibat**: apa yang dilakukan sakelar yang dilihat (`on_text` / `off_text`), apa yang baru saja terjadi, atau alasan status tetap.
- **Pembacaan** (kanan): lampu target misi + daftar ambang ✓/✕; satu meteran skala kertas per metrik: jarum = sekarang, segitiga = dunia tanpa batasan (`base`), pita hijau = target, arsir merah = zona bahaya; nilai mono + delta vs tanpa batasan.
- **Konflik**: daftar pasangan/set yang bentrok + alasan; LED sakelar terkait berkedip oranye dengan nomor ⚡.
- **Bilah komit**: "Tahan untuk mengunci · n batasan aktif".

### Tata bahasa / gestur
- **Balik**: ketuk sakelar, atau seret tuasnya naik (ON) / turun (OFF). Keyboard: Tab ke sakelar (`role="switch"`), Spasi/Enter membalik, ↑ / ↓ menyetel, angka 1–9 membalik sakelar ke-n, Esc kembali ke posisi awal.
- **Lihat**: hover mouse atau fokus keyboard → ramalan putus-putus (lihat §2).
- **Tolak**: sakelar `forced` / `locked` / `unavailable`, atau panel penuh (`max_enabled`): getar, dentum, guncang, alasan di slip.
- **Kunci**: tahan tombol komit (atau tahan Enter/Spasi di luar sakelar). Diblokir bila ada konflik terdeklarasi dan `conflict_policy: 'block'`, atau bila ruang layak kosong (selalu).

### State
| toggle_state | Wujud | Bisa dibalik |
| --- | --- | --- |
| `enabled` / `disabled` | tuas atas (LED hijau) / bawah | ya |
| `forced` | tuas atas, penjepit merah "Wajib" | tidak (selalu aktif, masuk `enabled_constraints`) |
| `locked` | tuas bawah, label gembok kuning "Kunci" | tidak (mati, masuk `disabled_constraints`) |
| `unavailable` | pelat penutup berarsir "Tidak tersedia" | tidak (tidak masuk enabled maupun disabled) |

Panel: normal → trip (bingkai oranye, "Trip · konflik / ruang kosong", tombol komit nonaktif dengan petunjuk) → dikunci (cap "Dikunci", lampu membeku, ringkasan chip di footer, "Main lagi").

### Umpan balik & juice
Tuas pegas kaku (snap), bunyi `lift` (ON) / `drop` (OFF) + getar pendek; konflik baru → `spark` + getar ganda, LED berkedip; target tercapai/hilang → `up` / `down`; ruang layak kosong → `alarm`; ubin yang menyala berkedip seperti lampu neon, yang padam memudar; angka hitungan & delta meletup; kunci → `stamp` + `lights`.

### Ponsel (390 px)
Strip pembacaan **lengket** di atas area gulir: lampu target, mini-meteran (pita target, zona bahaya, delta, ✓), hitungan lampu, jumlah konflik. Lalu slip, papan lampu 2 kolom, daftar konflik (bila ada), lemari sekring grid 3–4 kolom di zona jempol, dan tombol tahan di footer. Hanya tuas yang `touch-action: none`; badan sakelar tetap bisa digulir. Tidak ada gulir horizontal (diverifikasi di iPhone 13).

### Aksesibilitas
Sakelar = `button role="switch"` dengan `aria-checked`, `aria-disabled` untuk status tetap, dan `aria-label` lengkap (status, alasan, efek, konflik). Ubin opsi = `role="status"` dengan alasan padam. `aria-live` mengumumkan tiap balikan: nilai metrik, jumlah opsi layak, konflik, status target. Fokus keyboard memicu ramalan seperti hover. `prefers-reduced-motion` mematikan pegas tuas, kedip, dan guncang.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'constraint-switchboard', label, kicker, title, prompt,
  // Parameters
  conflict_policy: 'block' | 'record',      // default 'block'
  max_enabled?: number,                      // kapasitas panel (forced ikut dihitung)
  empty_space_reason?: string,
  // Content
  objective?: { label, description?, targets: [{ metric, min?, max? }] },
  metrics: [{ id, label, short?, unit?, base, min = 0, max = 100, good: 'up' | 'down', decimals = 0, danger?: { below?, above? } }],
  constraints: [{ id, kicker?, label, on_text?, off_text? }],
  options?: [{ id, label, detail? }],        // ruang layak
  // Rules
  toggle_state?: { [constraintId]: { state: 'enabled' | 'disabled' | 'locked' | 'forced' | 'unavailable', reason? } },
  effects: { [constraintId]: { [metricId]: delta } },   // berlaku saat batasan aktif
  conflicts?: [{ id, constraints: [id, id, …], reason }],
  feasibility?: { [optionId]: { blocked_by?: [constraintId], needs?: [constraintId] } },
}
```

`base` adalah nilai metrik di dunia **tanpa batasan**; nilai tampil = `base + Σ effects` batasan aktif (dijepit ke min–max). Efek bersifat aditif; interaksi non-linear dinyatakan sebagai `conflicts`. Id yang tidak dikenal di rules diabaikan oleh `model.js#normalize`.

## 5. Keluaran (skema)

```json
{
  "module_type": "constraint_switchboard",
  "feature_type": "experimental_candidate",
  "action_data": {
    "enabled_constraints": ["time_box", "quality_gate", "security_audit"],
    "disabled_constraints": ["stakeholder_review", "no_overtime", "canary"],
    "conflicts": [],
    "tradeoff_delta": { "speed": 4, "quality": 22, "scope": -3, "load": 16 },
    "objective_met": true,
    "feasible_options": ["friday_demo", "enterprise_claim", "weekend_push"],
    "fixed_constraints": [{ "id": "security_audit", "state": "forced" }, { "id": "canary", "state": "locked" }],
    "toggle_count": 4
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

Empat field pertama sesuai Confluence. `tradeoff_delta` = Σ efek batasan aktif per metrik (relatif ke dunia tanpa batasan; semua metrik selalu ada). Item `conflicts`: `{ id, constraints, reason, kind: 'declared' | 'empty_space' }`; hanya `declared` yang bisa ikut terkunci, dan hanya di bawah `conflict_policy: 'record'`. Tambahan: `objective_met` (null bila tanpa target), `feasible_options`, `fixed_constraints`, `toggle_count` (jumlah balikan, termasuk reset). Mode dok: `onChange` mengirim `action_data` yang sama (`partial: true` saat panel trip), `onPreview` mengirim ramalan sakelar yang sedang dilihat.

## 6. Contoh konten di repo
- `src/experience/content/constraint-switchboard/platform.js`: placeholder dengan 7 sakelar yang memperlihatkan kelima `toggle_state`, `max_enabled: 4`, satu konflik B × C, dan kombinasi A + C + D yang mengosongkan ruang layak. Target dapat dicapai dengan A + D.
- `src/experience/content/constraint-switchboard/rilis.js`: tim produk, rilis v2 sebelum demo investor (time box, QA gate, review pemangku, tanpa lembur; audit keamanan `forced`, canary `locked`). Konflik pasangan dan konflik tiga batasan; policy `block`.
- `src/experience/content/constraint-switchboard/konvoi.js`: logistik kemanusiaan, konvoi air bersih banjir (BBM, tenggat, jembatan retak, batas muat; larangan jalan malam `forced`, kawal aparat `locked`); policy `record`, jadi konflik boleh dikunci sebagai risiko. Solusi tak terduga: batas muat 80%.

## 7. Peta kode
- `src/experience/modules/constraint-switchboard/manifest.js`: manifest registry.
- `Surface.jsx`: tata letak lab/dok/ponsel, `Breaker` (ketuk, seret tuas, keyboard), `Board` (annunciator), `Meter`/`Scale`/`Strip` (pembacaan), `Objective`, `Conflicts`, `Slip`, `Landed`, komit.
- `model.js`: normalisasi paket, evaluasi konfigurasi (delta, nilai, lampu, konflik, target), aturan boleh-kunci, skema keluaran, format angka.
- `constraint-switchboard.css`: lemari, sakelar, penjepit/gembok/penutup, ubin annunciator, meteran kertas, cap.

## 8. Batasan & pertanyaan terbuka
- Efek aditif saja; sinergi antar-batasan (A + B lebih baik dari jumlahnya) belum ada. Bisa ditambah sebagai `interactions` di rules bila konten membutuhkannya.
- `locked` berarti "terkunci mati". Batasan yang terkunci dalam keadaan hidup dinyatakan sebagai `forced`. Membuka kunci di tengah sesi (misalnya setelah modul lain) adalah tugas arena: kirim paket baru dengan `toggle_state` berbeda.
- Ruang layak kosong selalu memblokir, apa pun `conflict_policy`, karena modul berikutnya tidak punya aksi. Bila arena ingin mengizinkan "tidak berangkat" sebagai keputusan, konten sebaiknya menyediakan opsi itu secara eksplisit.
- Belum dipasang di dok keputusan arena (`dock` tidak dideklarasikan di manifest). Mode `dock` sudah merender strip + lemari dan memanggil `onChange`/`onPreview`, tetapi `decisionRegistry` arena belum memetakan `constraint_switchboard` dan belum diuji di arena.
- Pada 1440×900 slip akibat berada tepat di bawah lipatan layar untuk paket dengan 4 metrik; konten utama (lemari, lampu, meteran, konflik) tetap terlihat tanpa gulir.
- Pertanyaan backend Confluence tetap terbuka: bagaimana set batasan yang dikunci disimpan sebagai konteks arena persisten dan dibaca generator situasi berikutnya.
