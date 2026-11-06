---
created: 2026-11-06
last_updated: 2026-11-06
version: 3
sources:
  - name: "Modular Arena"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8683549/Modular+Arena
    confluence_version: 9
  - name: "Five Horseman of Arena"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/3833858/Five+Horseman+of+Arena
    confluence_version: 7
  - name: "The Function Flow"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/7405570/The+Function+Flow
    confluence_version: 13
  - name: "Arena Structure"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/20316161/Arena+Structure
    confluence_version: 6
  - name: "Experience Layer"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/8683577/Experience+Layer
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
  - name: "Spatial Interaction"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354453/Spatial+Interaction
    confluence_version: 6
  - name: "Technical Pipe Operation"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55967746/Technical+Pipe+Operation
    confluence_version: 2
  - name: "AI Node"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/55345216/AI+Node
    confluence_version: 5
---

# Meja Situasi — Konsep Experience Arena

Dokumen ini menjelaskan konsep UI/UX baru arena: apa yang dilihat dan dilakukan pemain, kenapa bentuknya begitu, dan data apa yang *boleh* (bukan wajib) dikirim backend/world model agar pengalaman ini hidup. Konsep Confluence dipakai sebagai acuan domain; logika backend, algoritma adaptif, dan aturan penilaian tetap di luar cakupan.

## 1. Masalah yang dipecahkan

UI lama terasa seperti formulir: dropdown domain, input angka level, modul ditumpuk sebagai `<fieldset>`, akibat keputusan ditampilkan sebagai `key: value`. Pemain merasa sedang "mengklik lalu menunggu AI menjawab", bukan memegang kendali atas dunia yang hidup.

Target konsep baru:

- **Terasa seperti game dan simulasi**, bukan chat atau kuis.
- **Biaya kognitif interaksi sangat rendah.** Konten boleh berat, cara memainkannya ringan.
- **Kurva adiktif tapi jujur.** Ketagihan datang dari rasa penasaran dan penguasaan, bukan dari manipulasi.
- **Dinamis.** Layout tidak mengasumsikan template layar tetap, karena AI dan world model yang menentukan isi setiap layar.

## 2. Metafora: Meja Situasi

Pemain duduk di depan meja kendali sebuah dunia, misalnya startup, grid listrik, atau pelabuhan. Dunia digambarkan dengan **instrumen**, **orang-orang**, **benang masalah**, dan **kabar** yang terus berjalan. Pilihan hadir sebagai **kartu kertas** di atas meja gelap. Benda yang bisa dipegang selalu berbentuk kertas, sedangkan dunianya selalu gelap. Kontras ini membuat pemain langsung tahu mana yang bisa disentuh tanpa perlu instruksi.

## 3. Grammar interaksi — sama untuk setiap modul

```
BACA  →  ANGKAT  →  RASAKAN  →  PUTUSKAN  →  RIAK
```

| Langkah | Yang terjadi | Kenapa |
| --- | --- | --- |
| **Baca** | Dispatch (serif) + instrumen data. | Dunia "bicara", bukan sistem yang memberi soal. |
| **Angkat** | Tap/hover sebuah pilihan. Tidak ada yang terkunci. | Eksplorasi gratis. Data pre-decision (inspect, ganti pilihan) tercatat dengan natural. |
| **Rasakan** | Instrumen menampilkan *ghost range* (perkiraan ± ketidakpastian), cincin mood orang ikut bergeser, dan bisikan (fast implication) muncul. | Pemain melihat akibat sebelum berkomitmen. Di sinilah rasa simulasi lahir. |
| **Putuskan** | **Tahan** ±0,65 detik (atau tahan ⏎). Kartu juga bisa dilempar ke atas. | Satu gestur yang hampir tanpa pikir, tetapi punya bobot. Tap tidak sengaja tidak pernah menjadi keputusan. |
| **Riak** | Instrumen berdetak ke nilai baru, sel berkilat, orang bereaksi, lalu rantai sebab-akibat tampil satu per satu. | Akibat terasa sebagai kejadian di dunia, bukan paragraf jawaban. |

Karena grammar-nya selalu sama, pemain cukup mempelajarinya sekali. Modul baru dari AI tidak menambah beban belajar.

## 4. Five Horseman → apa yang dilihat pemain

| Horseman | Bentuk di UI |
| --- | --- |
| **Function Flow** (modul) | *Dock* keputusan di zona jempol dan instrumen di meja. Lihat §5. |
| **Problem Generator** | Lobi berisi dossier. "Bagikan satu situasi" untuk mulai tanpa memilih, "Rakit sendiri" untuk domain dan tingkat panas. |
| **Exp Generator** | Debrief: busur arena, sebelum → sesudah, Exp, dan bukti kompetensi berstatus *menunggu evaluator* (tidak pernah dikarang di klien). |
| **Experience Layer** | Stempel peristiwa layar penuh, perbandingan sosial yang halus, dan catatan mentor di kertas. Lihat §7. |
| **Control** | *Sumbu* (fuse): garis yang terbakar mengelilingi seluruh viewport dan pil hitung mundur. Jika habis, **dunia yang memutuskan**. |

## 5. Modul Function Flow → bentuk interaksi

Layout disusun dari peran modul, bukan dari urutan layar (`composeScreen` di `src/experience/model.js`):

- **narrative** (`text_output`, `implication`) → dispatch berhuruf serif
- **instruments** (`data`, `flow_output`) → readout di samping dispatch
- **decisions** (semua modul input) → dock di bawah, dengan satu gestur commit
- **whispers** (`fast_implication`) → bisikan miring

| Modul | Bentuk baru | Output kanonis (tidak berubah) |
| --- | --- | --- |
| Selection | Kartu di tangan. 1–4 untuk mengangkat, tahan untuk memutuskan, lempar ke atas untuk memainkan. Mode single/multi/ranked. | `selected_option_ids, selection_mode, changed_before_confirm, confirmed` |
| Swipe | Dek kertas fisik. Geser ke kiri/kanan/atas (atau tombol panah), stempel arah muncul saat condong, undo satu ketukan. | `processed_items, undo_count, confirmed` |
| Adjustable Bar | Mode `linked`: **satu bilah dibelah pembatas** sehingga total tidak mungkin salah dan pemain hanya memikirkan proporsi. Mode bebas: fader mixer. | `values` |
| Drag & Drop | Papan token (orang/uang/MW) ke zona berkapasitas. Bisa diseret, atau ketuk token lalu ketuk zona. | `assignments[{item_id, zone_id, quantity}]` |
| Text Input | "Pernyataan ke ruangan": lembar kertas serif dengan chip pembuka kalimat untuk melawan halaman kosong, plus petunjuk ciri jawaban kuat (tanpa menilai di klien). | `response, word_count, edit_count` |
| Flow | Jalur proses kiri→kanan: ganti nama di tempat, sisipkan langkah (+), hapus (×). | `canvas_state, action_type` |
| Data | Instrumen satu seri, garis tipis, hover untuk nilai, metrik besar. | — |
| Implication | Panel **Akibat**: judul, rantai sebab→akibat, chip delta, "kenapa". | — |

## 6. Arena Structure dibuat terlihat

- **Structural direction** (`REVEAL`, `ESCALATE`, `COMPLICATE`, `STABILIZE`, `RESOLVE`, `BRANCH`) → *potongan adegan* 2 detik antar-siklus: kata arah sebagai watermark raksasa, headline serif, dan subline. Bisa dilewati dengan ketukan.
- **Challenge threads** → rel kiri "Benang": bar panas 1–4, label *baru* berwarna sinyal, dicoret saat ditutup.
- **Pressure curve** → monitor denyut di top bar. Amplitudo dan tempo mengikuti tekanan, dan vignette layar ikut memanas (`--p`).
- **Ending** → debrief diawali stempel tipe ending (sukses/kompromi/runtuh), lalu busur arena dengan momen penentu.

## 7. Experience Layer — aturan tampilan

- **Stempel** (CRITICAL, COMEBACK, FIRST BLOOD, RAMPAGE, FLAWLESS, …): layar penuh, gaya cap tinta, layar bergetar (dinonaktifkan untuk `prefers-reduced-motion`), lalu tersimpan sebagai medali di top bar. **Hanya muncul jika ada event** dan tidak pernah dijadwalkan.
- **Perbandingan sosial**: panel kecil di pojok yang hilang sendiri, selalu agregat/persentil, dan tidak pernah menyebut nama.
- **Support**: catatan mentor di kertas (persona per domain). Muncul saat pemain lama diam atau setelah keputusan buruk.
- Prioritas: Control (sumbu) > stempel > lainnya. Event ditahan selama transisi/briefing, dan event lama dibuang saat siklus berganti.

## 8. Kurva adiktif (dan batas etisnya)

| Mekanisme | Implementasi |
| --- | --- |
| Mulai tanpa friksi | "Main sekarang" langsung membuka briefing, tanpa daftar. Lobi menyediakan tombol acak. |
| Variabilitas | Hasil = perkiraan ± ketidakpastian, dan kadang ada "Tidak terduga…". Ada kabar ambien yang menggeser dunia. |
| Kompetensi terasa | Ghost range lalu nilai nyata: pemain belajar membaca dunia dan perkiraannya makin tepat. |
| Momen puncak | Stempel yang benar-benar earned, plus busur arena di debrief. |
| Loop terbuka | Benang yang belum ditutup "menunggumu di arena berikutnya". Ada pertanyaan "Bagaimana kalau…" dengan jalur alternatif. |
| Progresi | Dossier terkunci ("Selesaikan 2 arena", "Capai Level 4") sebagai pengait, bukan tembok. |

Batasnya: tidak ada notifikasi palsu, tidak ada hukuman karena berhenti, tidak ada streak yang membuat cemas, dan tidak ada skor yang dikarang di klien. Mode demo diberi label jelas *Simulasi demo* / *tidak resmi*.

## 9. Sistem visual

- **Palet**: meja grafit hangat `#0d0d0c`, tinta tulang `#ede8dd`, kartu kertas `#ece6d8`. Warna sinyal hanya punya makna: vermilion `#ff5b1f` = tekanan/bahaya, mint `#62ffb6` (warna brand) = pulih/positif, amber = waspada, baja = informasi. **Hanya hal yang berubah yang menyala.**
- **Tipografi**: Newsreader = suara dunia, Archivo (wdth 62–125) = antarmuka + peristiwa game, IBM Plex Mono = instrumen.
- **Gerak**: pegas fisik, durasi pendek, stagger saat riak. Semuanya dimatikan atau dipercepat untuk reduced motion.
- **Suara**: disintesis dengan Web Audio (tanpa aset), bisa dimatikan. Kertas saat mengangkat, dentum saat memutuskan, cap saat stempel.

## 10. Data opsional yang bisa dikirim backend / world model

UI tetap berjalan dengan DTO saat ini. Field di bawah ini **memperkaya** pengalaman bila tersedia. Jika tidak dikirim, elemennya tidak muncul dan tidak ada yang dikarang.

```jsonc
// screen_context
{ "title": "...", "description": "...", "headline": "Harga −30%.", "subline": "...",
  "structural_direction": "ESCALATE" }

// state vector (arenaState.current_state_vector) — angka biasa juga diterima
{ "runway": { "value": 7, "label": "Runway", "unit": "bln", "min": 0, "max": 12,
              "danger": { "below": 3 }, "invert": false } }

// selection option
{ "id": "burn", "label": "...", "kicker": "A · Agresif", "description": "...",
  "hint": "fast implication", "tags": ["−Rp 1,1 M"],
  "forecast": { "runway": [-2.1, -1.1] },        // rentang ghost per vital
  "moods":    { "board": 0.35 } }                // geser mood pemangku kepentingan

// arenaState
{ "stakeholders": [{ "id": "board", "name": "Dewan", "initials": "DW", "mood": 0.1 }],
  "challenge_threads": [{ "thread_id": "...", "title": "...", "status": "open", "pressure_level": "HIGH" }],
  "ending": { "ending_type": "TRADEOFF_RESOLUTION", "title": "...", "reason": "..." } }

// experience event: type CRITICAL|COMEBACK|... → stempel,
// service social_comparison → perbandingan, service support (+persona) → mentor
```

Payload modul lain juga bisa membawa `stance_chips`/`signals` (text input), `meta` per item (swipe), `role`/`initials` per item dan `capacity`/`hint`/`tone` per zona (drag & drop), serta `hint` per bar (adjustable bar).

## 11. Operasi Langsung — "Kota yang Menyala"

Grammar di §3 membuat keputusan terasa berbobot, tetapi tetap *turn-based*. Fase live adalah simulasi berjalan yang dioperasikan pemain secara langsung. Fase ini menggabungkan **Spatial Interaction** (unit, rute, rencana, deploy) dan **Technical Pipe Operation** (graph, aliran, connect/bend/overclock, build/request). Bentuknya **peta hidup**, bukan diagram teknis.

### Prinsip desain

1. **Dunia dibaca tanpa angka.** Setiap distrik terdiri dari bangunan dengan jendela menyala. Listrik cukup berarti kota terang; listrik kurang membuat jendela padam satu per satu. Pemadaman bergilir terlihat sebagai sektor gelap yang berputar, rumah sakit berdenyut merah saat kurang daya, dan LED data center berubah amber saat kualitas daya turun.
2. **Waktu terasa.** Antara 18.00 dan 21.00 peta bergeser dari jingga senja ke malam biru. Panel surya meredup, dan lampu kota serta kabel yang berpendar menjadi sumber cahaya utama. Jam berbentuk lintasan matahari, lalu bulan.
3. **Mesin terlihat bekerja.** PLTU mengepulkan asap sesuai output, turbin gas berputar dan punya cincin start-up, waduk menyusut saat air dipakai, dan sungai mengalir. Kabel punya tiang dan paket energi yang bergerak (kepadatan dan kecepatan = beban). Kabel kelebihan beban memerah dan memercik, gardu panas bersinar dengan halo, dan gardu yang trip berasap.
4. **Satu jarum, satu cakrawala.** *Jarum keseimbangan* (pasokan vs beban) menggantikan dinding angka. *Cakrawala* adalah ramalan 18.00–21.00: arsir merah menandai celah yang akan datang. Menyorot perintah apa pun menampilkan **garis bayangan** yang memperlihatkan bagaimana celah itu berubah. Pemain merasakan dulu, baru memutuskan, di dunia yang hidup.
5. **Perintah di objeknya.** Ketuk objek untuk membuka **menu radial** berisi maksimal 3 kelopak dengan bahasa awam (Nyalakan, Hemat air, Kirim kru, Dorong, Lewati penstabil, Padam bergilir, Minta hemat). Kartu info muncul di samping objek, bukan di panel samping.
6. **Gestur fisik.** Tarik dari gardu untuk membangun saluran: muncul pratinjau biaya dan waktu, target valid menyala hijau, lalu konstruksi tergambar perlahan di peta. Seret baterai dari kotak alat ke gardu. Seret truk kru ke gardu, dan kru yang berjaga merawat gardu itu sendiri. Setiap perintah meninggalkan **riak** di titik tujuannya.
7. **Dunia punya agenda sendiri.** Matahari terbenam, gelombang panas, waduk habis, industri bisa menolak, proteksi grid memutus beban otomatis, dan **badai petir bergerak melintasi peta** serta menyambar kabel yang dilaluinya. Masalah muncul dari keadaan sistem, termasuk routing pemain sendiri.
8. **Narasi AI = interupsi dengan sorotan.** Dunia dijeda, objek terdampak disorot, dan panel krisis berlabuh di bawah sehingga peta tetap terlihat. Setiap opsi menampilkan garis bayangan di cakrawala, dan pemain menahan tombol untuk memerintahkan. Sumbu waktu nyatanya 25 detik.
9. **Pengaman kognitif.** Coachmark tampil di antarmuka asli saat pertama kali. Bahaya memperlambat waktu ke 1×, kegagalan menjeda dunia, dan spasi selalu bisa menjeda.

**Kontrak live (untuk world model server):** UI hanya me-*render* snapshot tick (`nodes` dengan `skin`, `pipes`, `units`, `storm`, `hist`, `freq/supply/load/trust/cost`) dan mengirim *instruksi*. Format log instruksi mengikuti Output Internal di Confluence (`connect`, `disconnect`, `bend`, `overclock`, `build_node`, `request_node`, `nav`, `plan_step`, `operation`). Renderer bekerja per **arketipe + skin** (producer/hub/filter/consumer/depot × coal/gas/hydro/solar/battery/substation/housing/hospital/datacenter/industry). Domain lain cukup menambah skin, misalnya gudang/kurir/toko untuk logistik.

Batasan saat ini: solver demo (`ops/opsModel.js`) masih spesifik untuk grid. Generalisasi per domain adalah tugas world model di backend.

## 12. Peta kode

| Lokasi | Isi |
| --- | --- |
| `src/experience/xp.css` | Token dan primitif visual (scoped di `.xp-root`) |
| `src/experience/model.js` | Fungsi murni: tekanan, format, komposisi layar per peran |
| `src/experience/ArenaStage.jsx` | Meja situasi (source-agnostic) |
| `src/experience/stage/*` | Instrumen, rel, dispatch/akibat, overlay (transisi, sumbu, Experience Layer, briefing) |
| `src/experience/decisions/*` | Dock + modul input + `HoldToCommit` |
| `src/experience/Lobby.jsx`, `Debrief.jsx` | Masuk dan keluar arena |
| `src/experience/sim/*` | **Demo** world model + 2 skenario (Runway, Grid Senja) |
| `src/experience/live/useLiveWorld.js` | Adapter backend modular-arena → bentuk world yang sama |
| `src/experience/ops/opsModel.js`, `useOpsSim.js` | Model tick demo + runtime (jeda, kecepatan, interupsi, asisten bahaya) |
| `src/experience/ops/World.jsx` | Peta hidup: medan senja/malam, skin entitas, kabel, kru, badai |
| `src/experience/ops/Hud.jsx`, `forecast.js` | Jarum keseimbangan, jam matahari, cakrawala + ramalan, radial, kotak alat, coachmark, panel krisis |

Rute: `/arena` (lobi), `/arena?play=runway|grid` (demo tanpa login), `/arena?id=…` (arena live, butuh login).

## 13. Aksesibilitas

Semua gestur punya alternatif: keyboard (1–4, panah, tahan ⏎, Z untuk undo, Esc), tombol, dan ketuk-lalu-ketuk untuk drag & drop. Delta tidak pernah disampaikan hanya lewat warna (selalu ada ▲/▼ dan tanda). Tersedia `aria-live` untuk dispatch dan akibat, `role="timer"` untuk sumbu, dan dukungan reduced motion.

## 14. Pertanyaan terbuka untuk tim

1. Apakah world model bisa mengembalikan `forecast` per opsi (rentang, bukan angka tunggal)? Ini fitur yang paling menentukan rasa simulasi.
2. Siapa pemilik persona mentor per domain, Experience Layer atau Problem Generator?
3. Apakah benang yang belum selesai benar-benar dibawa ke arena berikutnya (loop terbuka lintas sesi)?
4. Halaman Profil dan Leaderboard masih memakai gaya lama dan perlu dimigrasikan ke sistem visual ini.
5. Apakah world model server bisa men-stream snapshot tick (±1–2 Hz) lewat WebSocket arena yang sudah ada, dan menerima instruksi live di luar siklus layar?
6. Bagaimana EMF/EFR membaca fase live? Usulan: setiap instruksi menjadi decision event, plus ringkasan fase (frekuensi terendah, % terlayani, latensi respons terhadap peringatan).
