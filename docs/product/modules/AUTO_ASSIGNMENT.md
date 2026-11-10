---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Auto Assignment"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223382/Auto+Assignment
    confluence_version: 5
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Mesin Bagi — desain platform untuk Auto Assignment

Modul `auto-assignment` (kind `output`, status `defined`, urutan 41, `module_type: auto_assignment`). Nama desain: **Mesin Bagi**. Tidak dipasang di dok arena; ia tampil sebagai momen penuh layar setelah sistem membagi.

## 1. Peran & mekanisme (dari Confluence)

Auto Assignment adalah **output**: pembagian tugas, peran, beban, atau resource yang dibuat **sistem/AI**, bukan user. User menerima hasilnya, lalu menyetujui, mempertanyakan, atau mengubahnya **lewat feature lain**.

```
actors + assignables + constraints -> generated assignment -> review/accept/override
```

Field logika: `actors`, `assignables`, `capacity_model`, `personalization_signal`, `objective`, `constraints`, `explanation`. Bentuk output: siapa mendapat apa, kenapa, aktor berisiko overload, item yang belum ter-cover, confidence sistem, opsi override.

Batas: perubahan langsung oleh user dicatat sebagai **Manual Assignment** atau adjustment terpisah, bukan Auto Assignment baru. Karena itu modul ini **tidak memindahkan tiket**: "Pertanyakan" ditangkap sebagai keberatan dan diserahkan (`handoff: 'manual_assignment'`).

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Tabel hasil + tombol Terima | Daftar "aktor → tugas" dengan kolom alasan | Murah, padat | Terasa laporan, bukan simulasi; beban & keadilan harus dibaca, tidak terlihat; tidak ada momen "sistem bekerja" |
| B. Graf bipartit | Aktor dan tugas sebagai simpul, garis = assignment | Struktur jelas | Garis kusut di 8+ item; beban/kapasitas sulit dibaca; buruk di 390 px |
| **C. Mesin Bagi (dipilih)** | Mesin di kepala meja membagikan tiket satu per satu ke kursi aktor; bar beban terisi, timbangan keadilan miring, gelembung risiko muncul, layar struk menulis alasan | "Melihat sistem bekerja" jadi tontonan singkat yang memuaskan; beban, risiko, dan cakupan terlihat sebagai benda; review per tiket satu ketuk | Perlu tombol Lewati agar tidak lambat; papan 5 aktor padat di ponsel |

C dipilih karena output sistem terasa sebagai **kejadian di dunia** (tiket jatuh ke kursi, bar melewati pita risiko), bukan teks dari LLM. Keberatan user pun fisik: tiket terangkat miring dengan tanda "?", dan bayangan biru di bar & meter meramal akibatnya sebelum diputuskan.

## 3. Desain

### Anatomi layar
- **Mesin bagi** (panel kuningan gelap): lampu status, layar struk ambar (3 baris terakhir: `item → aktor · alasan`, lalu `selesai · 7/8 terbagi · yakin 79%`), **rel** tiket yang belum dibagi, tombol **Lewati** / **Putar ulang**. Setelah diputuskan: cap `DITERIMA` / `DITERIMA SEBAGIAN`.
- **Meter**: Cakupan (`7/8`), Berisiko (jumlah aktor ≥ `risk_at`), Keyakinan sistem, **Keadilan**: selisih beban (maks − min rasio) + indeks Jain, dengan **timbangan kuningan** yang miring sesuai selisih (bayangan biru putus-putus = setelah keberatan).
- **Strip aturan**: tujuan, sinyal personalisasi, label constraint.
- **Kursi aktor**: papan nama krem (medali glyph, nama, peran, lampu status hijau/kuning/merah berkedip saat lewat batas), **bar beban** (beban awal berarsir, isian berwarna status, garis kapasitas putih, pita risiko, tick per unit, bayangan biru bergaris untuk beban yang akan lepas bila dipertanyakan), baki tiket. Gelembung "Berisiko 88%" / "Lewat batas" melayang di sudut.
- **Tiket**: kertas krem, medali glyph, label, beban; strip kiri = prioritas (merah P3, kuning P2).
- **Baki "Belum ter-cover"**: tiket berarsir + alasan platform (`no_skill`, `no_capacity`, `constraint`, `missing`).
- **Inspektur** (kartu krem): ringkasan sistem; atau untuk tiket: alasan (pill), catatan AI / teks default, sinyal ✓ ! ✗ • (syarat, skill, beban sebelum→sesudah, preferensi, performa, aturan), keyakinan, kandidat ke-2, peringatan "melanggar aturan"; atau untuk aktor: beban, skill, preferensi, performa, tiket yang dipegang.

### Gestur
- **Tonton**: pembagian berjalan sendiri (≈0,46 s per tiket; tiket terbang dari rel ke kursi dengan pegas). **Lewati** (atau `S`) membagi semuanya sekaligus.
- **Periksa**: ketuk tiket / papan nama → inspektur. `←/→` menelusuri tiket.
- **Setuju**: menandai sudah dilihat dan lompat ke tiket berikutnya yang belum dilihat.
- **Pertanyakan** (atau `P`): tiket terangkat miring + "?", alasan satu ketuk (default ditebak: terlalu berat bila aktor berisiko, skill bila ada sinyal ✗). Ketuk lagi / Batalkan = diterima kembali.
- **Putuskan**: tahan tombol (HoldToCommit). Label berubah: "Tahan untuk menerima pembagian" atau "Tahan: terima 8, pertanyakan 1".

### State
Membaca → membagi (rel berkurang, meter hidup) → selesai (review) → diputuskan (cap, tiket diterima bertanda ✓ hijau, yang dipertanyakan tetap "?"; footer menampilkan chip ringkasan + Main lagi).

### Umpan balik & juice
Bunyi `drop` per tiket, `down` + getar saat aktor melewati pita risiko, `thud` saat item jatuh ke baki belum ter-cover, `whoosh` saat Lewati, `up` saat selesai, `swipe` saat mempertanyakan, `stamp` saat diputuskan. Kilat cincin pada kursi yang baru menerima tiket, timbangan berayun (pegas lemah), gelembung `wm-bob`, lampu `wm-flicker` saat lewat batas. Getar hanya setelah user pernah menyentuh halaman (pembagian berjalan sendiri).

### Ponsel (390 px)
Papan 2 kolom, label tiket 2 baris, meter 4 kolom ringkas + baris keadilan. Inspektur pindah ke footer (zona jempol) dalam versi ringkas: satu sinyal terburuk + keyakinan, tombol Setuju/Pertanyakan 38 px; saat dipertanyakan, baris aksi menjadi tombol batal + chip alasan bergulir. Footer ≈257 px saat tiket dipertanyakan.

### Aksesibilitas
Tiket & papan nama adalah tombol dengan `aria-pressed` dan label lengkap (beban, status). Bar beban & timbangan `role=img` dengan nilai. Pengumuman `aria-live` untuk tiap tiket yang dibagi, keberatan, dan keputusan. Pintasan `S`, `P`, `←/→`, `Esc`, tahan `Enter`. `prefers-reduced-motion`: pembagian langsung selesai, tanpa layout animation, tanpa kilat; tombol Putar ulang disembunyikan.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'auto-assignment', label, kicker, title, prompt,
  capacity_model: { unit, label?, risk_at: 0.85, hard: false },   // hard: tidak boleh melewati kapasitas
  objective: 'load_balance' | { id: 'load_balance'|'fairness'|'specialization'|'speed'|'risk_reduction', label?, note?, weights?: { skill, pref, head, perf } },
  personalization_signal: { label, fields: ['skills','prefers','avoid','perf'] },
  actors: [{ id, name, role?, glyph?, capacity, load? /* beban awal */, skills?: [], prefers?: [], avoid?: [], perf?: 0..1, note? }],
  assignables: [{ id, label, kind?, glyph?, load, tags?: [], needs?: [], not?: [actor_id], priority?: 1|2|3 }],
  constraints: [
    { type: 'requires', items: [...], tag, label },     // → needs (divalidasi)
    { type: 'exclude', actor, items: [...], label },    // → not (divalidasi)
    { type: 'conflict', items: [a, b], label },         // tidak pada aktor yang sama (divalidasi)
    { type: 'timing' | 'location' | 'priority' | 'dependency', label }  // ditampilkan
  ],
  explanation: { summary, reasons?: { <code>: { label?, text? /* {actor} {item} */ } }, items?: { <assignable_id>: 'catatan' } },
  assignment?: [{ assignable_id, actor_id | null, reason, confidence?, note? }],   // urutan = urutan dibagikan
  confidence?: 0..1,                // menimpa keyakinan hasil hitungan
  contest_reasons?: [{ id, label }] // default: overload, skill, timing, fairness, other
}
```

- **Dengan `assignment`** (hasil AI/world model): platform tidak memutuskan ulang. Ia memvalidasi tiap pasangan (syarat, pengecualian, bentrok, kapasitas keras) → `violates_constraint`, menghitung kandidat ke-2 dan keyakinan bila tidak diberikan, lalu mengukur. Item yang tidak disebut menjadi `missing`.
- **Tanpa `assignment`**: solver platform deterministik. Urutan: prioritas turun lalu beban terberat (LPT). Skor = bobot tujuan × (kecocokan skill, preferensi ±, ruang kapasitas setelah tiket dengan penalti di atas kapasitas & pita risiko, performa × prioritas). Alasan = komponen skor terbesar (`skill_match`, `preference`, `history`, `load_balance`/`capacity_match`), atau `only_option` bila hanya satu kandidat sah.
- Kode alasan bawaan: `skill_match`, `capacity_match`, `load_balance`, `preference`, `history`, `only_option`, `priority`; konten boleh menambah kode sendiri dengan label di `explanation.reasons`.

## 5. Keluaran (skema)

```json
{
  "module_type": "auto_assignment",
  "feature_type": "auto_assignment",
  "action_data": {
    "generated_assignments": [
      { "actor_id": "d1", "assignable_id": "r8", "reason": "history", "confidence": 0.62, "review": "contested", "contest_reason": "overload" },
      { "actor_id": "d1", "assignable_id": "r1", "reason": "skill_match", "confidence": 0.93, "review": "accepted" }
    ],
    "unassigned_items": [{ "assignable_id": "r10", "reason": "no_skill" }],
    "overload_risks": [{ "actor_id": "d1", "load": 7, "capacity": 8, "ratio": 0.88, "level": "risk" }],
    "accepted_by_user": false,
    "contested_assignments": [{ "actor_id": "d1", "assignable_id": "r8", "reason": "overload" }],
    "handoff": "manual_assignment",
    "objective": "risk_reduction",
    "coverage": { "assigned": 9, "total": 10 },
    "fairness_index": 0.96,
    "load_spread": 0.38,
    "system_confidence": 0.75,
    "inspected_ids": ["r8"],
    "source": "content"
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

- Field Confluence dipertahankan: `generated_assignments[].{actor_id, assignable_id, reason}`, `unassigned_items`, `overload_risks`, `accepted_by_user` (`null` sebelum diputuskan; `true` = seluruh pembagian diterima; `false` = ada yang dipertanyakan, detail per item di `review`).
- `overload_risks` menggambarkan pembagian **sistem** (`level: 'risk'` ≥ `risk_at`, `'over'` > kapasitas), tidak dikurangi keberatan user.
- `source`: `content` (AI memberi assignment) atau `platform_solver`.
- `onChange` (bila diberikan) menerima `action_data` terbaru setiap kali review berubah setelah pembagian selesai.

## 6. Contoh konten di repo
- `src/experience/content/auto-assignment/platform.js`: placeholder (Aktor A–D, Item 1–8), solver platform, satu item tanpa pemilik syarat, satu konflik dan satu pengecualian.
- `src/experience/content/auto-assignment/armada.js`: rantai pasok, dispatch subuh 10 rute ke 4 sopir; **assignment dari AI** dengan catatan & keyakinan; satu rute tanpa izin bandara (belum ter-cover), satu sopir berisiko, satu penugasan meragukan (Agus menghindari tol) yang layak dipertanyakan.
- `src/experience/content/auto-assignment/posko.js`: tanggap darurat (posko banjir), 8 peran ke 5 pemain; **solver** dengan stamina keras, tujuan keadilan, performa ronde lalu sebagai sinyal; regu perahu kedua tidak ter-cover karena kapasitas.

## 7. Peta kode
- `src/experience/modules/auto-assignment/manifest.js`: manifest registry.
- `Surface.jsx`: alur pembagian, review (pilih/setuju/pertanyakan), keyboard, komit; subkomponen Machine, Meters, Beam, LoadBar, Token, Inspector, Landed.
- `model.js`: normalisasi paket, validasi + solver (`deal`), ukuran (`measure`: beban, risiko, cakupan, Jain, selisih, keyakinan), skema keluaran (`output`).
- `auto-assignment.css`: kain, mesin & layar struk, kursi, bar beban, tiket, baki, kartu inspektur.

## 8. Batasan & pertanyaan terbuka
- Solver bersifat greedy (bukan optimal global); cukup untuk mock dan untuk memvalidasi hasil AI, tetapi backend sebaiknya mengirim `assignment` sendiri bila punya optimizer.
- Constraint `timing`/`location`/`dependency` hanya ditampilkan; validasi waktu nyata butuh model jadwal yang belum ada di skema.
- Keberatan tidak membagi ulang (sesuai batas Confluence). Alur lanjutan ke Manual Assignment (membawa `contested_assignments` sebagai titik awal) perlu disepakati dengan modul Manual Assignment.
- Di Lab ponsel, kepala Lab (~160 px) + footer inspektur menyisakan ruang papan yang sempit saat tiket dipertanyakan; di arena (tanpa kepala Lab) lebih lega. Perlu uji apakah inspektur sebaiknya menjadi lembar yang bisa diciutkan.
- `inspected_ids` hanya mencatat tiket yang dibuka, bukan lamanya; bila backend butuh sinyal deliberasi lebih kaya, tambahkan waktu per tiket.
