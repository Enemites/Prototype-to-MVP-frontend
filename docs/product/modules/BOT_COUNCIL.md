---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Bot Council"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288914/Bot+Council
    confluence_version: 3
---

# Meja Dewan — desain platform untuk Bot Council

Modul `bot-council` (module_type `bot_council`, kind `input`, status `experimental`, urutan 32). Nama desain: **Meja Dewan**. Bisa dipasang di dok keputusan arena (`dock: true`).

## 1. Peran & mekanisme (dari Confluence)

Bot Council menampilkan **beberapa suara penasihat yang tidak sepakat** atau menekankan prioritas berbeda. User harus memutuskan: mengikuti satu penasihat, menggabungkan posisi, menantang, atau menolak semua rekomendasi. Penalaran terasa seperti kerja tim, tetapi **tanggung jawab memutuskan tetap di user**.

Primitive: `advisor` (perspektif bernama), `stance` (arah yang direkomendasikan), `argument` (alasannya), `bias_or_priority` (apa yang dioptimalkan), `evidence` (sinyal pendukung atau kelemahan), `user_decision` (follow, reject, ask, challenge, synthesize, defer).

Siklus: dewan diperkenalkan → user membaca/menginspeksi argumen → memilih penasihat, menolak semua, atau meminta sintesis/tantangan → UI mencatat jalur pengaruh → modul berikutnya bisa memakai penasihat terpilih sebagai konteks atau tekanan.

Catatan backend: modul ini **menciptakan konflik perspektif yang terstruktur**, bukan memberi jawaban benar. Keluaran harus menangkap perspektif mana yang memengaruhi user dan mengapa.

## 2. Analisis: konsep yang dipertimbangkan

1. **Ruang obrolan berkelompok** (gelembung chat bergantian, user membalas). Paling dekat dengan "asisten AI", tetapi justru itu yang diperingatkan Confluence: terasa seperti tombol yang dijawab LLM, berat dibaca, dan perbedaan pendapat tenggelam dalam urutan waktu. Ditolak.
2. **Timbangan dua lengan** (argumen ditaruh di piring kiri/kanan, timbangan miring). Taktil dan jelas untuk dua kubu, tetapi tidak muat untuk 4–6 penasihat dengan prioritas berbeda, dan menyiratkan bahwa ada satu "berat" yang benar.
3. **Meja dewan (dipilih)**. Semua penasihat duduk berdampingan di satu ruang, sehingga perbedaan terlihat **sekaligus**, bukan berurutan. Setiap atribut abstrak dijadikan benda: keyakinan = terang lampu bankir di meja, rekam jejak = deret koin (mint = tepat, bara = meleset), sikap = gelembung bicara, putusan = **stempel kuningan** yang ditekan ke meja orang yang diikuti. Di bawahnya, **peta klaim** menaruh klaim semua penasihat di sumbu yang sama sehingga perbedaan pendapat terbaca sebagai jarak. Konsep ini mempertahankan mekanisme Confluence (follow / synthesize / reject / challenge / defer) dan menambah dua hal yang mendorong tujuan produk: pratinjau akibat sebelum memutuskan, dan reaksi para penasihat sesudahnya.

## 3. Desain

### Anatomi layar
- **Ruang dewan** (SVG 3/4, register Pabrik Hidup): dinding kayu gelap dengan jendela berlampu kota, wainscot, lantai papan, karpet merah menuju kursimu (alas stempel). Penasihat digambar platform dari kunci persona: `guardian` (helm), `builder` (helm proyek), `analyst` (kacamata bundar), `steward` (dasi kupu-kupu), `scout` (goggle), `advocate` (headset), `strategist` (topi perwira), `skeptic` (kacamata kotak + janggut). Warna jas, kulit, rambut ditentukan platform dari urutan, bukan dari konten.
- **Meja tiap penasihat**: lampu bankir (terang = keyakinan; berkedip saat ditantang), deret koin rekam jejak, plakat kuningan bernama (lapisan HTML agar tetap terbaca), ikon persona.
- **Gelembung bicara** di atas tiap kursi (layar lebar) berisi `stance`; setelah ditantang berganti ke jawaban tantangan; setelah diputuskan berganti ke `reaction`.
- **Kartu penasihat** (kertas krem) saat seseorang didengar: nama, peran, prioritas, sikap, argumen, bukti (bisa disematkan), catatan risiko, chip klaim per metrik, bar keyakinan, titik rekam jejak, usul tindakan, tombol tantang, aksi Ikuti / Gabung / Tolak.
- **Daftar dewan** (saat tak ada yang didengar): semua penasihat, sikap satu baris, lampu keyakinan, tanda "sudah didengar".
- **Peta klaim**: satu sumbu per `claim_metric` (−R…+R), zona "lebih baik" diarsir mint di sisi yang benar, token inisial tiap penasihat (cincin emas = keyakinan, token yang berdekatan ditumpuk), garis emas = putusanmu, cincin biru putus-putus = "jika diikuti".
- **Alasanmu**: bukti yang disematkan menjadi kartu kecil; atau tulis dengan kata-kata sendiri.
- **Bilah bawah**: kalimat putusan ("Ikuti Laras — Latihan rollback…"), tombol Tolak semua dan Tunda, lalu tombol tahan untuk memutuskan.

### Tata bahasa / gestur
- **Ketuk penasihat** = dengarkan (kartu terbuka, sosok berdiri sedikit, sorot lampu di lantai). Menyorot (mouse) = pratinjau "jika diikuti" di peta klaim.
- **Tantang** = pertanyaan dari konten; penasihat menjawab, keyakinannya bergeser (bar dan lampu ikut berubah), dicatat di `challenged_advisors`.
- **Sematkan bukti** (ikon pin) = bukti menjadi alasan putusan.
- **Seret stempel** dari alas ke meja penasihat = ikuti (plakat menyala, pita "diikuti"). Seret stempel keluar meja = tarik kembali. Alternatif tanpa seret: tombol "Ikuti …" di kartu, atau tombol F.
- **Gabung**: setelah mengikuti satu penasihat, chip "gabung" muncul di meja yang punya `syntheses` dengan pilihanmu; tali emas mengikat dua meja, stempel berpindah ke tengah.
- **Usap plakat ke bawah** = tolak (plakat terbalik "Ditolak", sosok bersandar dan meredup, lampu padam). Ketuk lagi Tolak untuk membatalkan.
- **Tolak semua / Tunda** = langkah seluruh meja di bilah bawah.
- **Tahan** tombol (atau tahan Enter/Spasi) = memutuskan.

### State
idle → mendengar (min. `min_inspected` penasihat) → putusan terbentuk (follow / synthesize / reject_all / defer) → alasan terpenuhi (jika `require_reason`) → siap → tahan → diputuskan (cap "Diputuskan", reaksi penasihat, keluaran dikirim ±1 detik kemudian). Petunjuk di tombol tahan selalu menyebut langkah berikutnya yang kurang.

### Umpan balik & juice
Suara `lift` saat mengangkat stempel, `tick` saat melintasi meja, `drop` + `up` saat mendarat, `swipe` saat menolak, `spark` saat menantang/menggabung (lalu `down`/`up` sesuai arah keyakinan), `stamp` saat memutuskan; haptic pada tiap langkah utama. Gerak hidup: penasihat bernapas, mulut bergerak saat bicara, lampu jendela berkedip, stempel di alas mengambang, tali gabungan berjalan, plakat berputar 3D saat ditolak.

### Ponsel (390 px)
Ruang dewan menyusut (viewBox 400×340); gelembung per kursi diganti **satu banner bicara** di atas ruang dengan ekor yang menunjuk kursi yang sedang didengar. Kartu, peta klaim dan alasan bertumpuk di bawah. Kalimat putusan, Tolak semua, Tunda dan tombol tahan ada di bilah bawah (zona jempol). Target sentuh ≥ 38–48 px.

### Aksesibilitas
Setiap kursi adalah `button` dengan aria-label lengkap (nama, peran, sikap, keyakinan, status) dan `aria-keyshortcuts`: ←/→ pindah penasihat, Enter/Spasi dengarkan, F ikuti, X tolak, Esc tutup kartu. Bukti dan aksi adalah tombol dengan `aria-pressed`. Banner ponsel `aria-live="polite"`. Peta klaim per baris punya `role="img"` + ringkasan teks. Stempel adalah alternatif visual; semua putusan juga bisa lewat tombol. `prefers-reduced-motion`: animasi CSS dimatikan dan framer-motion memakai `reducedMotion="user"`.

## 4. Kontrak paket konten (AI-side)

Paket adalah data murni (tanpa warna, bentuk, atau gambar):

```js
{
  id, module: 'bot-council', label, kicker, title, prompt,
  parameters: { show_confidence, show_track_record, show_claims },
  content: {
    claim_metrics: [{ id, label, unit?, higher_is_better }],   // di arena boleh diganti vitals
    advisors: [{
      id, name, role, persona,            // persona ∈ guardian|builder|analyst|steward|scout|advocate|strategist|skeptic
      stance, argument, bias_or_priority,
      evidence: [{ id, text, kind: 'support' | 'weakness' }],
      risk_note, suggested_action,
      confidence,                          // 0–1
      track_record: { right, total },
      claims: { [metricId]: number },      // klaim penasihat, bukan kepastian
      challenge?: { question, response, confidence_after },
      reaction?: { followed, rejected },
    }],
    syntheses?: [{ id, advisor_ids: [a, b], label, stance, claims }],
  },
  rules: { allowed_decisions: ['follow_advisor','synthesize','reject_all','defer'], require_reason, min_inspected },
}
```

Normalisasi juga menerima payload arena (`{ payload: { data } }`) dan nama alternatif (`recommendation`, `priority`, `risk`, `projected_effect`, `track_record` sebagai larik boolean). Sintesis hanya aktif jika `synthesize` diizinkan dan kedua id ada.

## 5. Keluaran (skema)

Bentuk Confluence dipertahankan; field tambahan merekam jalur pengaruh.

```json
{
  "module_type": "bot_council",
  "feature_type": "experimental_candidate",
  "action_data": {
    "selected_advisor_id": "growth-lead",
    "decision": "follow_advisor",
    "rejected_advisors": ["sre-lead"],
    "reason": "Volume promo diproyeksikan 3× minggu biasa.",
    "challenged_advisors": ["growth-lead"],
    "inspected_advisors": ["sre-lead", "growth-lead"],
    "reason_evidence_ids": ["gr-e1"]
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

- `decision`: `follow_advisor` · `synthesize` (ditambah `combined_advisors` dan `synthesis_id`; `selected_advisor_id` = penasihat pertama) · `reject_all` (`selected_advisor_id: null`, semua id di `rejected_advisors`) · `defer` (`selected_advisor_id: null`).
- `reason`: teks user, atau gabungan bukti yang disematkan (`reason_evidence_ids`).
- `challenge` dicatat sebagai `challenged_advisors` (probe sebelum memutuskan), bukan putusan akhir. `ask` belum dipakai.
- Mode dock mengirim draf lewat `onChange` (dengan `partial: true` bila belum siap) dan pratinjau "jika diikuti" lewat `onPreview`.

## 6. Contoh konten di repo

- `src/experience/content/bot-council/platform.js` — Platform (tanpa konten): empat aktor netral, metrik X/Y/Z.
- `src/experience/content/bot-council/payment.js` — Contoh · Migrasi gateway pembayaran (teknis/produk): SRE, Growth, Keamanan, Keuangan; dua sintesis.
- `src/experience/content/bot-council/convoy.js` — Contoh · Konvoi bantuan banjir (logistik): navigator, kepala gudang, pengintai, perwira risiko, komandan; dua sintesis.

## 7. Peta kode

- `src/experience/modules/bot-council/manifest.js` — manifest registri.
- `src/experience/modules/bot-council/Surface.jsx` — state, gestur tingkat meja, mode lab/arena/dock, commit.
- `src/experience/modules/bot-council/Chamber.jsx` — ruang dewan: tata letak kursi, seret stempel, usap tolak, banner/gelembung, plakat, chip gabung.
- `src/experience/modules/bot-council/Figures.jsx` — gambar penasihat per persona dan meja (lampu, koin).
- `src/experience/modules/bot-council/Board.jsx` — peta klaim, daftar dewan, kartu penasihat, alasan, kalimat putusan.
- `src/experience/modules/bot-council/model.js` — normalisasi paket, kesiapan, keluaran.
- `src/experience/modules/bot-council/paint.js` — pencampur warna dan acak berbenih.
- `src/experience/modules/bot-council/bot-council.css` — gaya modul.

## 8. Batasan & pertanyaan terbuka

- Status eksperimental: kontrak backend belum final. `ask` (minta penjelasan tambahan) dan sintesis bebas (gabung tiga atau lebih) belum didukung; sintesis hanya untuk pasangan yang ditulis konten.
- Klaim per metrik adalah klaim penasihat, bukan simulasi; akibat nyata ditentukan world model sesudahnya. Di arena, `claim_metrics` bisa diturunkan dari vitals.
- Lebih dari 6 penasihat membuat kursi terlalu sempit di ponsel; konten sebaiknya 3–5 penasihat.
- Seret stempel pada layar sentuh bergantung pada pointer events; tombol "Ikuti" tetap menjadi jalan setara.
