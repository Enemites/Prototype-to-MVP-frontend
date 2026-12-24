---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Stake Wager"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223463/Stake+Wager
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Meja Taruhan — desain platform untuk Stake Wager

Modul `stake-wager` (module_type `stake_wager`, kind `input`, status `experimental`, urutan 22). Nama desain: **Meja Taruhan**. Bisa dipasang di dok keputusan arena (`dock: true`).

## 1. Peran & mekanisme (dari Confluence)

Stake Wager meminta user **menyatakan seberapa besar keyakinan atau risiko** yang ia lekatkan pada sebuah keputusan. Ketegangan muncul karena user bukan hanya memilih jawaban, tetapi juga memilih seberapa kuat ia berdiri di belakangnya. Yang dilatih: **kalibrasi** — mencocokkan keyakinan dengan kualitas bukti.

Primitive: `stake_option` (low, medium, high, all-in, cautious, aggressive, custom), `confidence`, `risk_budget`, `reward_multiplier`, `penalty_multiplier`, `justification` (opsional). Stake **tidak menggantikan jawaban**; ia memodifikasi makna jawaban.

Siklus: user tiba di titik keputusan → memilih level stake → UI menunjukkan tradeoff → boleh revisi sebelum commit → stake menjadi bagian dari keputusan → konsekuensi nanti membandingkan keyakinan dengan hasil. Catatan backend: versi teraman **hanya mencatat data kalibrasi tanpa mengubah skor**.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Kartu level + dial keyakinan | Pilih kartu level (seperti Selection), lalu putar dial keyakinan | Eksplisit, tiap field punya kontrol | Dua kontrol = dua keputusan, beban kognitif naik; terlalu mirip Meja Kartu |
| B. Timbangan | Letakkan beban di piringan "yakin" vs "ragu" | Metafora kalibrasi yang indah | Tidak memetakan multiplier & risk budget; sulit dibaca angka |
| **C. Meja taruhan, satu dorongan (dipilih)** | Tumpukan chip didorong maju melintasi pita level yang dicetak di kain: jarak = keyakinan, pita = level (pengali), tinggi tumpukan = risk budget | Satu gestur mengisi semua field; untung-rugi tumbuh langsung; metafora taruhan langsung dipahami dan menegangkan | Keyakinan & risk budget terikat (risk diinterpolasi dalam pita); level custom harus dinyatakan sebagai pita |

C dipilih karena **biaya kognitif terendah** (satu tarikan jempol) sementara tradeoff tetap terlihat. Dua alat kalibrasi ditambahkan sebagai ramalan:
- **Nilai harapan pada keyakinanmu sendiri**: `c × untung − (1 − c) × rugi`.
- **Garis impas** level aktif: `penalty / (reward + penalty)`. Di bawah garis, taruhan merugi menurut perkiraanmu sendiri — pemain langsung merasakan bahwa "All-in pada 60%" tidak masuk akal, tanpa platform memberi tahu jawaban yang benar.

Keluarga visual dengan Meja Kartu (kain di bawah satu lampu, kartu krem, angka mono) dan Ruang Sidang (chip, kuningan), tetapi berbeda: kain hijau botol, pita emas melengkung seperti meja kasino, tumpukan chip poker.

## 3. Desain

### Anatomi layar
- **Kartu keputusan** (krem): keputusan yang dipertaruhkan (`decision`), dengan kicker sesuai `timing` (sebelum/sesudah).
- **Bukti di meja**: kartu krem kecil berisi bukti dan tanda kekuatan (▲▲▲ kuat, ▲▲ sedang, ▲ lemah, ▼ melawan).
- **Kain taruhan**: pita level dari tepi pemain (bawah) ke tepi bandar (atas), label emas + pengali `×1,8 / ×1,4`; skala 0–100% di kiri; garis impas putus-putus biru; tumpukan chip berwarna level (biru → hijau → kuning → oranye → merah) dengan tab krem `Tinggi · 82% · 30 poin`.
- **Untung-rugi**: tumpukan "Jika benar +54" (hijau) dan "Jika salah −42" (merah), panel nilai harapan + kalimat kalibrasi.
- **Alasan**: chip alasan dari konten (opsional atau wajib).
- **Footer**: tahan untuk memasang (label menyebut level & %), catatan "direvisi n× sebelum dipasang".

### Tata bahasa / gestur
- **Dorong**: seret tumpukan ke atas/bawah (tanpa lompatan bila menyeret dari tumpukan); ketuk pita/kain untuk melompat; pegas saat dilepas.
- **Detent**: melewati batas pita = tik + getar + pengumuman pengali.
- **Revisi**: setiap posisi yang "diletakkan" (lepas, ketuk, tombol) dan berbeda level dari sebelumnya dihitung.
- **Pasang**: tahan. Tumpukan dihentak, cap "Dipasang · Tinggi · 82%", nilai terkunci, footer merangkum.
- Keyboard: ↑/↓ (Shift ×5), PageUp/PageDown = pita berikut/sebelum, Home/End.

### Umpan balik & juice
Chip jatuh satu-satu saat tumpukan meninggi, tumpukan untung-rugi tumbuh, pita aktif menyala emas, panel nilai harapan berubah merah saat di bawah garis impas, bunyi `lift/tick/drop/commit/stamp`, haptic.

### Ponsel (390 px)
Urutan vertikal: keputusan → bukti (baris geser) → untung-rugi (2 kolom) → kain 330 px → alasan; pengali pita pindah ke bawah label agar tidak tertutup tab; tombol tahan di zona jempol.

### Aksesibilitas
Tumpukan = `role="slider"` dengan `aria-valuetext` ("Tinggi, keyakinan 82 persen, mempertaruhkan 30 poin"); alasan = `radiogroup`; bukti punya label kekuatan; `aria-live` untuk perubahan level & pemasangan; `prefers-reduced-motion` mematikan pegas.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'stake-wager', label, kicker, title, prompt,
  timing: 'before' | 'after', revisable: true,
  confidence: { min, max, start, step },
  risk_budget: { label, unit, max, step?, decimals? },
  decision: { kicker?, label, description? },
  evidence: [{ id, label, detail?, strength: 'strong' | 'medium' | 'weak' | 'against' }],
  stake_options: [{ id, label, hint?, confidence: [lo, hi], risk_budget: [lo, hi], reward_multiplier, penalty_multiplier }],
  justification: { required: boolean, options: ['alasan', …] | [{ id, label }] }
}
```
Bila `stake_options` tidak memberi rentang, platform membagi rata 0–100% dan `risk_budget.max`. Payload arena (`{ payload: {…} }`) dinormalisasi oleh `model.js#normalize`.

## 5. Keluaran (skema)

```json
{
  "module_type": "stake_wager",
  "feature_type": "experimental_candidate",
  "action_data": {
    "stake_id": "high",
    "confidence": 76,
    "risk_budget": 42,
    "reward_multiplier": 1.8,
    "penalty_multiplier": 1.4,
    "justification": "Model cuaca terbaru cukup kuat"
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Mode dok: `onChange`/`onPreview` mengirim `action_data` yang sama, dengan `partial: true` sebelum tumpukan disentuh (atau alasan wajib belum dipilih).

## 6. Contoh konten di repo
- `src/experience/content/stake-wager/platform.js` — placeholder: 4 level (Hati-hati → All-in), 3 bukti, alasan opsional.
- `src/experience/content/stake-wager/maritim.js` — logistik maritim: memotong Selat Timur di tengah peringatan badai; taruhannya cadangan BBM (ton, step 0,5).
- `src/experience/content/stake-wager/riset.js` — riset investasi: analis mempertaruhkan kredibilitas pada prediksi titik impas; alasan wajib, `timing: before`.

## 7. Peta kode
- `src/experience/modules/stake-wager/manifest.js` — manifest registry.
- `Surface.jsx` — tata letak lab/dok, kain (`Felt`: seret, ketuk, keyboard, detent), untung-rugi (`Payoff`), alasan, komit.
- `model.js` — normalisasi, pita per keyakinan, interpolasi risk budget, untung/rugi, nilai harapan, garis impas, skema keluaran.
- `stake.css` — kain hijau, pita emas, chip, tab, cap.

## 8. Batasan & pertanyaan terbuka
- Keyakinan dan risk budget sengaja terikat (satu gestur). Bila arena butuh keduanya independen (yakin tinggi tetapi mempertaruhkan sedikit), perlu kontrol kedua — misalnya cubit/geser horizontal untuk menipiskan tumpukan.
- Skor tidak diubah di modul (sesuai catatan backend). Perbandingan keyakinan vs hasil adalah tugas Implication/Outcome berikutnya.
- Kekuatan bukti adalah label konten; platform tidak menghitung "keyakinan yang benar". Apakah bukti boleh berbobot numerik (untuk skor kalibrasi Brier) masih terbuka.
- `justification` hanya dari chip konten; teks bebas sengaja ditiadakan sebagai interaksi utama. Bila diperlukan, tambahkan sebagai langkah opsional sesudah pemasangan.
- Jumlah revisi hanya ditampilkan, belum dikirim di keluaran (skema Confluence tidak memuatnya).
