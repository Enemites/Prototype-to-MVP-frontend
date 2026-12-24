---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Crisis Interrupt"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354485/Crisis+Interrupt
    confluence_version: 3
---

# Sirene — desain platform untuk Crisis Interrupt

Modul `crisis-interrupt` (module_type `crisis_interrupt`, kind `overlay`, status `experimental`, urutan 51). Nama desain: **Sirene**. Di Lab modul ini tampil di atas adegan tuan rumah kecil; di arena ia bisa dipasang sebagai lapisan (mode `arena` / `dock`) di atas medan modul lain.

## 1. Peran & mekanisme (dari Confluence)

Crisis Interrupt **memecah ritme**: misi sedang berjalan, lalu sistem menyuntikkan perubahan mendadak yang memaksa user merespons di bawah tekanan. Yang dilatih: prioritisasi cepat, memilih respons, sadar akibat.

Primitive: `interrupt_event` (apa yang berubah), `urgency` (timer, tingkat, eskalasi, jendela respons), `response_options` (langkah yang tersedia), `response_cost` (apa yang dipakai / dipertaruhkan), `immediate_effect` (dampak jangka pendek yang terlihat), `deferred_effect` (akibat yang muncul nanti).

Siklus: (1) misi berjalan → (2) interupsi masuk → (3) user memilih satu respons dari set terbatas → (4) UI mengunci respons dan menampilkan umpan balik langsung → (5) arena mencatat respons sebagai reaksi yang dikunci → (6) modul berikut memakai respons itu sebagai konteks.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Modal peringatan | Kotak dialog merah dengan tombol respons dan hitung mundur | Murah, jelas | Terasa seperti pop-up "klik jawaban"; arena di belakang mati, tidak ada akibat yang terlihat; memutus imersi alih-alih memecah ritme |
| B. Roda darurat | Respons di dial yang diputar sebelum jarum waktu habis | Taktil | Biaya dan akibat tertunda tidak punya tempat; label panjang tidak muat; berbeda dari dok krisis yang sudah dipakai shell live |
| **C. Sirene di atas arena (dipilih)** | Adegan misi yang hidup; interupsi menjatuhkan rintangan ke lintasan, ruangan memerah, dok krisis naik menutupi sebagian arena; kartu respons krem besar, timer terkuras, tahan untuk mengunci | Satu tata bahasa dengan `Crisis` di `kit/Shell.jsx` (user tidak belajar dua kali); akibat diramal **di arena** sebelum memutuskan (meter, koin, nasib rintangan, penanda "nanti"); tekanan nyata: ragu = eskalasi + vital terkikis | Butuh adegan tuan rumah; di ponsel arena dan dok tidak muat sekaligus (diatasi dengan baris ramalan di dok) |

C dipilih karena paling dekat dengan tujuan "simulasi, bukan tombol dijawab LLM": interupsi adalah peristiwa **di dunia** (token berhenti, rintangan jatuh, lampu stasiun berkedip merah), bukan pertanyaan. Dibanding dok `Crisis` di shell, modul mandiri menambah apa yang diminta Confluence tetapi belum ada di dok itu: tingkat urgensi + eskalasi, biaya respons yang terlihat sebagai koin, akibat langsung vs tertunda, dan tiket reaksi yang diteruskan.

## 3. Desain

### Anatomi layar
- **Kepala** (ModuleStage): chip fase (Misi berjalan → Interupsi → Reaksi tercatat), kicker, judul, prompt; meter urgensi di kanan.
- **Arena tuan rumah** (`Scene`): status + tujuan misi; lintasan misi dengan stasiun blok 3/4 berlampu, token misi, garis putus-putus yang berjalan; baris meter vital (tabung dengan zona bahaya berarsir) dan baki sumber daya (koin).
- **Dok interupsi** (`Dock`) naik menimpa tepi bawah arena: chip kicker, meter urgensi 4 batang, timer dengan tanda eskalasi, sisa detik; peristiwa (glyph, judul, konteks, isyarat eskalasi) di kiri; kartu respons di kanan; baris ramalan di bawah kartu.
- **Zona jempol** (footer): satu tombol tahan untuk mengunci; setelahnya chip akibat langsung + "Main lagi".

### Tata bahasa / gestur
- **Tenang** (±2,6 dtk, `inject_after`): token berjalan menuju stasiun berikut. Tombol kecil "Picu sekarang" untuk yang tidak sabar.
- **Interupsi**: sirene + getar, arena bergetar, pita alarm, vignet merah; token berhenti, rintangan jatuh dengan pegas ke lintasan sebelum stasiun yang terkena, gelembung isu krem muncul; dok naik dan menerima fokus.
- **Lihat** (hover / fokus / ketuk / tombol 1–N): meter menampilkan segmen ramalan (hijau = baik, arsir merah = buruk) dan jarum biru di nilai tujuan; koin yang akan dipakai terangkat berbingkai sinyal; cincin rintangan berwarna sesuai nada akibat; penanda "nanti · …" putus-putus muncul di stasiun tempat akibat tertunda akan datang; baris ramalan menulis chip akibat.
- **Pilih** = ketuk kartu (ketuk lagi / Esc untuk melepas). Berganti pilihan dicatat (`changed_before_commit`, `considered_response_ids`).
- **Kunci** = tahan (650 ms, atau tahan ⏎/spasi).
- **Waktu habis**: kartu yang sedang dipilih dikunci; bila belum ada, `default_response_id` dijalankan (tertulis di dok sejak awal: "Waktu habis = …"). Ditandai `timed_out`.

### State
`calm → interrupt → done`. Di `interrupt`, waktu berjalan; setiap eskalasi yang terlewati menaikkan tingkat urgensi dan menerapkan `bleed` ke vital (angka merah melayang di meter). Kartu yang biayanya melebihi sumber daya dikunci otomatis oleh platform dengan alasan ("Sumber Y tidak cukup (butuh 3, ada 2)"); konten bisa menambah alasan lewat `disabled_state`.

### Umpan balik & juice
Sirene + getar saat masuk dan saat eskalasi; detik terakhir berwarna sinyal; kartu terangkat dengan pegas saat dipilih; kartu terkunci bergoyang + bunyi turun; saat dikunci: cap "Terkunci" / "Waktu habis" menghantam tiket, meter bergerak ke nilai baru, koin terpakai memudar, rintangan berubah (✓ hijau / jam kuning / segitiga merah), token melaju, tertahan, atau terdorong mundur sesuai nada akibat; penanda "nanti" menjadi padat.

### Ponsel (390 px)
Arena ringkas (meter 2×2, koin satu baris, label stasiun pendek); saat interupsi masuk halaman bergulir ke dok; kartu 2×2 dengan deskripsi 2 baris (kartu terpilih menampilkan akibat cepat); baris ramalan di bawah kartu menggantikan arena yang tergulir; tombol tahan selalu di zona jempol.

### Aksesibilitas
Dok `role="alertdialog"` berlabel judul & konteks, menerima fokus saat masuk; timer `role="timer"`; kartu adalah tombol dengan `aria-pressed`, `aria-disabled` dan label lengkap (biaya, alasan terkunci); wilayah `aria-live` mengumumkan interupsi, pilihan, eskalasi, "lima detik lagi", dan hasil. Keyboard: 1–N pilih, Esc lepas, tahan ⏎/spasi kunci. `prefers-reduced-motion`: tanpa getar layar, pita, cincin, dan pegas — perubahan tampil instan; waktu tidak berubah (tekanan waktu adalah mekanismenya; lihat Batasan).

## 4. Kontrak paket konten (AI-side)

Paket hanya data. Field:

| Kelompok | Field | Isi |
| --- | --- | --- |
| Parameter | `urgency.level` | `low` · `medium` · `high` · `critical` saat interupsi masuk |
| | `urgency.seconds` | jendela respons (≥ 4) |
| | `urgency.escalations[]` | `{ after, level, cue, bleed: { vital_id: delta } }` |
| | `inject_after` | detik tenang sebelum interupsi (adegan Lab) |
| | `default_response_id` | respons bila waktu habis tanpa pilihan |
| Konten | `mission` | `{ label, objective, stations[], at }` |
| | `interrupt_event` | `{ id, kicker, tag, title, body, at_station, glyph }` |
| | `response_options[]` | `{ id, kicker, label, description, hint, risk?, glyph }` |
| | `vitals[]` | `{ id, label, unit, value, min, max, danger, invert? }` (di arena diberikan arena) |
| | `resources[]` | `{ id, label, have, glyph }` |
| Aturan | `response_cost` | `{ response_id: { resource_id: n } }` |
| | `immediate_effect` | `{ response_id: { vital_id: delta } }` |
| | `deferred_effect` | `{ response_id: { id, label, text, at_station, effect } }` |
| | `outcome` | `{ response_id: { tone: good·warn·bad, text } }` (nada diturunkan dari efek bila kosong) |
| | `disabled_state` | `{ response_id: alasan }` |

Glyph dipilih dari set resmi `kit/glyphs.js`. Normalizer juga menerima bentuk entri krisis kit (`options` + `effects`/`after`), jadi skrip krisis shell bisa dipakai ulang.

## 5. Keluaran (skema)

```json
{
  "module_type": "crisis_interrupt",
  "feature_type": "experimental_candidate",
  "action_data": {
    "event_id": "reviewer-proof-now",
    "selected_response_id": "freeze-scope",
    "response_label": "Freeze scope",
    "urgency_level": "high",
    "immediate_effect": { "focus": 12, "speed": -6 },
    "response_cost": { "hours": 2 },
    "deferred_effect": { "id": "scope-backlog", "label": "Fitur tertunda menumpuk", "at_station": "Uji pengguna", "effect": { "speed": -5 } },
    "outcome_tone": "good",
    "timed_out": false,
    "response_time_ms": 5240,
    "window_seconds": 20,
    "escalation_count": 0,
    "escalation_effect": {},
    "changed_before_commit": false,
    "considered_response_ids": ["freeze-scope"]
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

Lima field pertama di `action_data` persis milik Confluence; `urgency_level` adalah tingkat **saat dikunci** (ragu bisa menaikkannya). Sisanya tambahan platform untuk modul berikut dan world model: biaya, akibat tertunda (konteks yang diteruskan), waktu respons, eskalasi yang terjadi dan dampaknya, serta deliberasi.

## 6. Contoh konten di repo

- `crisis-interrupt-platform` — placeholder murni; Respons C dikunci otomatis karena biaya melebihi sumber daya.
- `crisis-interrupt-reviewer` — produk & tim: reviewer minta bukti sekarang (contoh Confluence: freeze scope / pecah tim / tanya batas / terus jalan), satu eskalasi.
- `crisis-interrupt-longsor` — logistik: konvoi vaksin, longsor menutup jalan (putar / tembus / intai / tunggu), dua eskalasi dari sedang ke kritis.

## 7. Peta kode

- `src/experience/modules/crisis-interrupt/manifest.js` — manifest (registry)
- `src/experience/modules/crisis-interrupt/Surface.jsx` — siklus, timer, gestur, keluaran; mode lab vs arena/dock
- `src/experience/modules/crisis-interrupt/Scene.jsx` — adegan tuan rumah (lintasan, rintangan, token, meter, koin)
- `src/experience/modules/crisis-interrupt/Dock.jsx` — dok interupsi, meter urgensi, tiket reaksi
- `src/experience/modules/crisis-interrupt/model.js` — normalisasi, tekanan/eskalasi, nilai ramalan, `action_data`
- `src/experience/modules/crisis-interrupt/crisis-interrupt.css` — gaya modul
- `src/experience/content/crisis-interrupt/*.js` — paket konten

## 8. Batasan & pertanyaan terbuka

- Confluence belum memutuskan apakah interupsi adalah modul mandiri, lapisan di atas fitur lain, atau peristiwa runtime arena yang membungkus fitur input lain. Mock ini mendukung dua yang pertama (Lab mandiri; mode `arena`/`dock` = dok saja). Membungkus modul input lain di dalam dok belum dibuat.
- Dok `Crisis` di shell live (kit) tetap versi tertanam; belum menampilkan urgensi, biaya, dan akibat tertunda. Menyatukan keduanya adalah perubahan kit (di luar cakupan modul ini).
- `deferred_effect` hanya dicatat dan diteruskan; modul berikut / world model yang memutuskan kapan ia benar-benar terjadi.
- Tekanan waktu adalah mekanismenya; untuk WCAG 2.2.1 arena sebaiknya menyediakan pengaturan "waktu longgar" (mis. pengali detik) di tingkat platform.
- Getar diblokir peramban sebelum user menyentuh halaman; interupsi pertama bisa tanpa getar.
