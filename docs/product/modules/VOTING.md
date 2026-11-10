---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Voting"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387159/Voting
    confluence_version: 5
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Ruang Sidang — desain platform untuk Voting

Modul `voting` (kind `input`, status `defined`, urutan 21). Nama desain: **Ruang Sidang**. Modul ini butuh satu layar penuh (bukan dok keputusan), karena intinya adalah membaca banyak aktor sekaligus.

## 1. Peran & mekanisme (dari Confluence)

Voting adalah input untuk **keputusan kolektif**: hasil berasal dari beberapa aktor (manusia atau simulasi), dipakai untuk melatih dinamika konsensus, konflik preferensi, dan legitimasi.

```
shared options -> actor votes -> aggregation rule -> collective decision
```

Field: `actors`, `options`, `ballot_type` (single · ranked · weighted · veto · approval), `quorum`, `weighting`, `tie_breaker`, `discussion_state`. Aksi user: cast vote, change vote before lock, inspect actor stance, propose option (jika diizinkan), accept result, challenge result (jika aturan memperbolehkan).

Batas: bukan sekadar menampilkan polling (itu Data/Implication), bukan Selection (pilihan satu aktor), bukan Bot Council (argumen tanpa ballot formal). Voting wajib punya **ballot, rule, dan result**.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Timbangan | Opsi = piringan timbangan, suara = beban | Sangat fisik, berat langsung terlihat | Hanya cocok 2 opsi; ranked/approval tidak punya bentuk |
| B. Diagram parlemen (hemicycle titik) | Kursi = titik berwarna, terisi saat voting | Terbaca cepat untuk banyak aktor | Terasa seperti grafik, bukan simulasi; aktor kehilangan wajah & alasan; user hanya penonton |
| **C. Ruang sidang (dipilih)** | Meja setengah lingkaran kayu: kursi = medali aktor dengan chip condong + cincin keyakinan; di tengah kotak suara ilustrasi 3/4 per opsi; tokenmu di zona jempol | Semua primitive punya objek: aktor (kursi), ballot (token), rule (garis mayoritas, X veto, poin), result (pita). User *ikut* menentukan dan melihat efek suaranya pada aktor ayun. Hitung chip satu-satu memberi ketegangan | Lebih banyak elemen di layar; perlu geometri khusus ponsel |

C dipilih karena menjawab inti Confluence: user **membaca konflik aktor** lalu **memberi suara** yang mengubah hasil kolektif. Dua mekanik tambahan membuatnya simulasi, bukan formulir:
1. **Ucapan vs tindakan.** Setiap aktor punya `lean` (yang ia katakan, terlihat) dan boleh punya `vote` (yang ia lakukan, tersembunyi sampai kotak dibuka). Ramalan dibangun dari ucapan; hitungan memakai tindakan — aktor yang berbalik ditandai "berbalik". Ini melatih legitimasi & kepercayaan.
2. **Aktor ayun (`sway`).** "Jika ketua memilih X, saya ikut Y." Saat kamu menjatuhkan token, kursi itu langsung bereaksi ("ikut kamu"), dan kolom ramalan berubah. Suaramu bernilai lebih dari satu.

## 3. Desain

### Anatomi layar
- **Plakat aturan** (chip kuningan): aturan hitung, kuorum `5/7 · hadir 6` (hijau/merah), pemecah seri.
- **Meja setengah lingkaran** kayu di atas lantai hangat, satu lampu. Kursi di sepanjang busur: medali kuningan berinisial, cincin keyakinan berwarna opsi yang dicondongi, chip condong dengan glyph opsi (atau "?" bila tertutup), nama krem bergaris gelap, peran mono, `bobot ×2` bila tidak setara; kursi absen redup abu-abu.
- **Kotak suara** ilustrasi 3/4 per opsi dengan pita warna opsi dan label krem. Di atas celah: **kolom chip** = perolehan; **kolom putus-putus biru** = ramalan dari ucapan dewan. Garis kuning putus-putus = ambang mayoritas (single/weighted/veto). X merah = opsi diveto.
- **Pita hasil** krem yang dicap: "Diputuskan · Opsi B", "Seri · ketua memutus", "Kuorum tidak tercapai", "Semua opsi diveto".
- **Gelembung sikap** (kursi yang dipilih): peran, condong + keyakinan (`condong ke B · 70%`), argumen dari `discussion_state`, syarat sway.
- **Kursimu** (footer, zona jempol): medali + token. Single/weighted: satu token (`×w` bila berbobot). Ranked: token bernomor 1..n. Approval: token ✓. Veto: token suara + token veto merah.

### Tata bahasa / gestur
- **Baca sikap**: ketuk kursi.
- **Beri suara**: ketuk kotak (atau seret token ke kotak). Ketuk lagi = cabut. Ranked: ketukan berurutan memberi nomor 1, 2, 3; ketuk kotak bernomor untuk mencabut. Approval: ketuk tiap kotak yang disetujui. Veto: pilih token veto lalu ketuk kotak (V di keyboard).
- **Ganti suara sebelum dikunci**: bebas; aktor ayun bereaksi setiap kali.
- **Buka kotak**: tahan tombol. Chip terbang dari kursimu lalu tiap kursi, satu per satu; kolom tumbuh; aktor yang memilih berbeda dari ucapannya ditandai.
- **Terima / gugat**: setelah pita hasil, "Terima hasil" atau (bila `challenge_allowed`) "Gugat hasil".

### Aturan hitung (platform)
| `ballot_type` | Hitung | `rule` keluaran |
| --- | --- | --- |
| single | 1 suara per aktor hadir; menang = terbanyak; mayoritas mutlak ditandai | `majority` |
| weighted | jumlah `weighting` per aktor | `weighted` |
| approval | 1 per opsi yang disetujui | `approval` |
| ranked | poin Borda: peringkat r dari kedalaman n mendapat n−r | `ranked` |
| veto | seperti single, tetapi opsi yang diveto siapa pun gugur | `majority` (+ `veto` per suara) |

Kuorum: `{ min }`, `{ ratio }`, atau angka. Seri: `chair` (opsi yang kamu pilih), `status_quo`, `weight` (pendukung berbobot terbesar), `revote` (tanpa hasil → putaran ulang).

### Umpan balik & juice
Token jatuh dengan pegas, kursi berdenyut saat berpindah, bunyi `drop/tick/spark/stamp`, haptic, guncang saat aksi ditolak (memveto pilihan sendiri, urutan penuh), kotak pemenang bercahaya, kotak kalah meredup.

### Ponsel (390 px)
Busur lebih sempit dan tinggi (ujung tidak bertabrakan dengan kotak), medali 40 px, nama dipotong, kotak 66–76 px; token + tombol tahan di footer.

### Aksesibilitas
Kursi dan kotak adalah tombol berlabel lengkap (sikap, perolehan, ramalan, suaramu, veto); token punya label; angka 1–9 = kotak, V = token veto; pengumuman `aria-live` untuk tiap aksi dan hasil; `prefers-reduced-motion` menghitung tanpa animasi terbang.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'voting', label, kicker, title, prompt,
  ballot_type: 'single' | 'ranked' | 'weighted' | 'veto' | 'approval',
  quorum: { min } | { ratio } | number,
  weighting: { <actor_id | user_id>: number },
  tie_breaker: 'chair' | 'status_quo' | 'weight' | 'revote' | { rule, option_id },
  rank_depth?: number, challenge_allowed?: boolean,
  user: { id, name, role, max_approvals? },
  options: [{ id, kicker?, label, description?, glyph?, status_quo? }],
  actors: [{
    id, name, role, initials?,
    lean: option_id | [option_id…],   // yang diucapkan (urutan untuk ranked, set untuk approval)
    certainty: 0..1, hidden?: boolean, present?: boolean,
    vote?: option_id | [option_id…],  // yang sebenarnya dilakukan saat hitung (opsional)
    veto?: option_id,                 // ballot veto
    sway?: { <opsi pilihan ketua>: <opsi yang diikuti> }
  }],
  discussion_state: { arguments: [{ actor_id, option_id?, text }] }
}
```
Konten tidak menentukan warna, posisi, atau bentuk: warna & glyph opsi diberikan platform berdasarkan urutan (glyph boleh dipilih dari set resmi).

## 5. Keluaran (skema)

```json
{
  "module_type": "voting",
  "feature_type": "voting",
  "action_data": {
    "votes": [{ "actor_id": "ketua", "option_id": "drainase", "veto": "tanggul" }, { "actor_id": "warga", "option_id": "drainase" }],
    "result_option_id": "drainase",
    "rule": "majority",
    "quorum_met": true,
    "confirmed": true
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Tambahan non-wajib (tidak mengubah field Confluence): `ranking` / `approved` / `weight` / `veto` per suara sesuai ballot, `challenged: true` (dengan `confirmed: false`) saat hasil digugat, `tie_break` bila seri dipecahkan.

## 6. Contoh konten di repo
- `src/experience/content/voting/platform.js` — placeholder: weighted, 6 aktor (bobot, aktor ayun, tertutup, pembalik, absen), gugatan diizinkan.
- `src/experience/content/voting/startup.js` — startup: tim pendiri mengurutkan channel pertumbuhan (ranked/Borda, kuorum 60%, seri → status quo).
- `src/experience/content/voting/kota.js` — tata kelola kota: kebijakan banjir dengan veto per fraksi, kuorum 5/7, gugatan diizinkan.

## 7. Peta kode
- `src/experience/modules/voting/manifest.js` — manifest registry.
- `Surface.jsx` — tata bahasa suara, seret token, keyboard, fase (ballot → count → result → done), keluaran.
- `model.js` — normalisasi, sway, ballot ramalan vs sebenarnya, tally per aturan, kuorum, pemecah seri, skema keluaran.
- `Chamber.jsx` — geometri kursi/kotak, meja kayu (SVG), kursi, kotak suara.
- `voting.css` — ruang, medali, kotak, chip, pita, gelembung.

## 8. Batasan & pertanyaan terbuka
- **Propose option** belum dibangun: butuh keputusan apakah opsi usulan berasal dari daftar cadangan konten atau teks bebas, dan bagaimana aktor simulasi bereaksi padanya.
- **Challenge**: modul hanya mencatat gugatan (`confirmed: false, challenged: true`); putaran berikutnya adalah tanggung jawab orkestrasi arena.
- Multiplayer nyata: model sudah memisahkan ballot per aktor; arena perlu mengisi `vote` aktor manusia dari server dan menahan hitung sampai semua masuk.
- `sway` hanya bereaksi pada pilihan pertama ketua; rantai pengaruh antar-aktor (A ikut B) belum dimodelkan.
- Ranked memakai Borda, bukan IRV; bila arena butuh eliminasi bertahap, aturannya perlu ditambahkan di `model.js#tally`.
- Enum `rule` Confluence tidak punya `veto`; ballot veto dikeluarkan sebagai `majority` + `veto` per suara. Perlu konfirmasi backend.
