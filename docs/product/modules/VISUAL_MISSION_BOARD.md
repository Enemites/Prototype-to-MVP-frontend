---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: Visual Mission Board
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223442/Visual+Mission+Board
    confluence_version: 3
---

# Visual Mission Board — "Meja Situasi"

Status: **eksperimental** (sesuai Confluence: _experimental candidate_). `module_type`: `visual_mission_board`. Jenis di Lab: overlay & peristiwa, urutan 53.

## Peran & mekanisme

Meja Situasi adalah permukaan berkonteks tinggi: seluruh situasi misi — misi, aktor, taruhan, bagian yang bergerak, dan **yang diminta sekarang** — tampil sebagai benda di satu diorama. Pemain membaca papan, memilih satu benda, hanya melihat aksi yang dimungkinkan benda itu, lalu melakukan aksi lokal; papan langsung menunjukkan akibatnya (tekanan, risiko, yang terbuka, yang akan mendarat). Giliran diakhiri dengan satu gestur tahan.

Primitif Confluence dipakai apa adanya: `zone`, `actor`, `signal`, `token`, `pressure`, `action`. Platform menambahkan satu aturan waktu yang membuatnya terasa seperti simulasi, bukan formulir: **tiap langkah = satu ketukan**, dan sinyal `pending` mendarat ketika ETA-nya tercapai.

Siklus (mengikuti Confluence):

1. Sistem memancarkan keadaan papan (paket konten).
2. Pemain memilih benda atau zona.
3. UI hanya menampilkan aksi kontekstual benda itu.
4. Pemain menerapkan aksi (kartu atau token).
5. Papan memperbarui umpan balik lokal: keadaan benda, tekanan, risiko, yang terbuka, konsekuensi tertunda.
6. Pemain memutuskan giliran bila sasaran wajib terpenuhi.

## Analisis

Tiga konsep yang ditimbang:

1. **Dasbor situasi** — kartu ringkasan per zona + daftar aksi. Murah dibuat, tetapi persis "klik tombol yang dijawab LLM"; hubungan antarbagian tidak terlihat, beban kognitif tinggi.
2. **Peta taktis abstrak** — node & garis di kanvas kosong. Hubungan terlihat, tetapi dingin dan generik; tidak memberi rasa dunia yang hidup.
3. **Diorama meja (dipilih)** — saudara langsung modul live Pabrik Hidup: zona adalah petak timbul dengan tanah sendiri, aktor adalah figur 3/4 yang keadaannya terbaca (lampu menyala, berkedip, padam), sinyal adalah gelembung isu ala SimCity, token adalah keping krem yang diseret ke papan. Yang diminta disorot satu lampu dan dijelaskan di catatan krem yang tersemat.

Alasan memilih (3): mekanisme Confluence tetap utuh (pilih → aksi kontekstual → umpan balik → putuskan), tetapi dibaca dalam sekejap seperti melihat meja permainan; konsekuensi diramal sebelum bertindak dan terlihat sesudahnya; sama untuk domain apa pun karena konten hanya memilih kunci (kulit aktor, jenis tanah, glyph). Risiko "jadi wadah fitur lain" (catatan backend Confluence) dikendalikan dengan membatasi kosakata kata kerja ke daftar milik platform.

## Desain

### Anatomi

- **Kepala**: chip "Papan misi", kicker, judul serif, prompt, baris misi, chip `Ketukan n/maks`.
- **Catatan "Yang diminta sekarang"**: kertas krem tersemat (judul, isi, tombol sasaran `◎ <benda> · <zona>`); berubah menjadi "✓ Sudah dijawab".
- **Instrumen**: satu jarum untuk tekanan utama, meter ramping untuk tekanan lain (garis batas, jarum/pita hantu biru, segitiga "akhir giliran"), daftar **Sasaran · akhir giliran** (memakai `Missions` dari kit).
- **Papan diorama**: lot zona (tanah `road · water · yard · field · urban · circuit`), jalan servis berlampu dengan lalu lintas, pohon & rumput; panas zona (rona oranye + 3 lampu kecil) dari masalah terbuka; tautan ketergantungan sebagai kabel/jalan dengan semut berjalan (kuning bila salah satu ujung tertekan, merah tersilang bila diputus).
- **Aktor**: kulit `team · hq · bot · vehicle · server · rival · crowd · depot · station`, warna pihak `own · ally · neutral · rival`; keadaan normal / tertekan (jendela berkedip, LED kuning) / lumpuh (lampu padam, meeple roboh, truk terendam).
- **Sinyal**: gelembung di atas aktor, atau suar bertiang di zona (pembatas jalan untuk penghambat, kerucut untuk peringatan, bendera untuk peluang); badge ETA; kabut + tanda tanya bila tersembunyi; centang hijau bila tuntas, api oranye bila mendarat.
- **Penanda aksi** yang tetap di papan: keping token, kubah pelindung biru, badge naikkan/potong/tahan (+n ketukan).
- **Baki token** dan **lintasan giliran** (ketukan, kartu langkah yang sudah dimainkan, apa yang mendarat kapan, hantu langkah berikutnya, tombol Batalkan).
- **Inspektur**: panel samping (desktop) atau lembar bawah (ponsel) berisi nama benda, keadaannya, dan hanya kartu aksi miliknya.

### Gestur

- **Pilih**: ketuk/klik benda atau lot. Desktop membuka panel inspektur pada benda yang diminta sejak awal.
- **Ramal**: hover/fokus kartu aksi (desktop), ketuk pertama kartu (ponsel), atau bawa token di atas sasaran → jarum hantu, gelembung bercentang, jalur gerak putus-putus, cincin merah "akan mendarat".
- **Mainkan**: klik kartu / ketuk kedua (ponsel), atau seret token dari baki dan jatuhkan di sasaran yang menyala emas. Ketuk token = token di tangan, lalu ketuk sasaran.
- **Batalkan**: tombol di lintasan giliran atau Ctrl/⌘+Z; gratis sampai diputuskan.
- **Putuskan**: tahan tombol (atau tahan Enter/Spasi) → sisa ketukan berjalan satu per satu di papan.

### State

`plan` (menyusun langkah, semua bisa dibatalkan) → `run` (waktu berjalan: tiap ketukan ~0,9 dtk, sinyal mendarat dengan gempa kecil, alarm, angka naik) → `done` (kronik giliran di panel, ringkasan tekanan & sasaran di kaki, tombol Main lagi; keluaran dikirim ±1,3 dtk kemudian).

Aturan platform (engine): satu aksi sekali pakai; aksi token memakan satu token; sinyal tersembunyi hanya menerima `reveal/inspect`; sinyal tuntas/mendarat/lewat tidak menerima aksi; aktor lumpuh tidak bisa diperintah; perlindungan membagi dua dampak yang mendarat dan mencegah lumpuh; peluang tanpa `on_land` lewat saat ETA; tekanan dijepit ke `[0, max]`.

### Umpan balik

Bunyi per arketipe kata kerja (keping jatuh, potong, pindai, naikkan, kilau pelindung), getar pendek, angka delta yang naik dari benda, chip akibat pada kartu, senja yang makin gelap tiap ketukan (jendela menyala), panas zona yang berdenyut, cincin ping pada yang diminta, label "DIMINTA" yang mengambang. Penolakan (sasaran salah, aksi tidak sah) = getar + guncang + alasan dibacakan.

### Ponsel (390 px)

Lot 2 kolom; baris depan yang padat dibuat berundak agar papan nama tidak bertabrakan; nama panjang dipendekkan. Inspektur adalah lembar di zona jempol; memilih benda menggulir benda itu ke sepertiga atas layar; setelah aksi dimainkan lembar menutup sendiri agar akibat terlihat dan tombol tahan terjangkau. Tanpa gulir horizontal.

### Aksesibilitas

Setiap aktor, sinyal, dan lot adalah tombol yang bisa difokus dengan label lengkap (jenis, keadaan, ETA, "yang diminta sekarang", "sasaran token"). Token: Enter = di tangan, Tab ke sasaran, Enter = taruh; Esc membatalkan. Kartu aksi membacakan delta, efek, dan alasan bila terkunci. Wilayah `aria-live` mengumumkan tiap langkah dan pendaratan. `prefers-reduced-motion`: animasi hidup mati, ketukan dipercepat.

## Kontrak paket konten

Data murni di `src/experience/content/mission-board/<slug>.js`:

| Bidang | Isi |
| --- | --- |
| `id`, `module`, `label`, `kicker`, `title`, `prompt` | identitas & teks kepala |
| `parameters` | `max_moves` (ketukan per giliran), `min_moves`, `ground` (`terrain · blueprint · circuit`) |
| `content.mission` | kalimat misi |
| `content.ask` | `title`, `body`, `focus_id` (benda yang diminta sekarang) |
| `content.pressure[]` | `id, label, short, value, max, better ('low'·'high'), limit` — 1–3 trek |
| `content.zones[]` | `id, label, hint, ground` |
| `content.actors[]` | `id, label, role, zone_id, skin, side` |
| `content.signals[]` | `id, label, kind (warning·blocker·opportunity·clue·pending·dependency·pressure), zone_id | actor_id, severity 1–3, hidden?, eta?, on_land? {delta, down, text}, detail` |
| `content.tokens[]` | `id, label, glyph (kunci set glyph resmi), count, hint` |
| `content.links[]` | `id, from, to, label, hidden?` |
| `content.actions[]` | `id, verb, on, label, token?, delta, resolves[], reveals[], move_to?, delay?, text` |
| `rules.objectives[]` | `id, kind (act_on·resolve·reveal·keep·pressure·moves), target/pressure, min/max/value, label, required?` |

Kata kerja milik platform: `assign_token, reinforce, validate, scale` (taruh) · `protect, block` (lindungi) · `escalate` (naikkan) · `cut` (potong) · `move, reroute, route` (gerak) · `hold` (tahan) · `reveal, inspect` (baca). Konten memilih kata kerja dan menulis labelnya sendiri; tidak pernah memberi koordinat, warna, atau gambar.

## Keluaran

Sesuai bentuk Confluence (`action_data` = langkah utama: yang menjawab `ask.focus_id`, atau langkah terakhir), ditambah seluruh giliran:

```json
{
  "module_type": "visual_mission_board",
  "feature_type": "experimental_candidate",
  "action_data": {
    "selected_object_id": "risk-ping",
    "selected_object_type": "signal",
    "action": "assign_token",
    "token_id": "qa-shield",
    "target_zone_id": "delivery-lane",
    "board_state_delta": { "risk": -8, "focus": 6 }
  },
  "moves": [{ "order": 1, "action_id": "shield-ping", "selected_object_id": "risk-ping", "...": "…" }],
  "board_result": {
    "pressure_before": { "risk": 58, "focus": 46 },
    "pressure_after": { "risk": 56, "focus": 42 },
    "resolved_signal_ids": ["risk-ping"],
    "landed_signal_ids": ["demo-call"],
    "missed_signal_ids": ["early-win"],
    "revealed_ids": [],
    "actors_down": [],
    "objectives": [{ "id": "o-ask", "met": true, "required": true }]
  },
  "confirmed": true,
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

`board_state_delta` adalah perubahan langsung dari aksi itu; dampak yang mendarat karena waktu tercatat di `board_result`. Di mode `dock`, `onChange` menerima keluaran parsial (`partial: true` bila sasaran wajib belum terpenuhi) dan `onPreview` menerima ramalan langkah yang sedang dilihat.

## Contoh di repo

- `mission-board-platform` — tanpa domain (Zona α/β/γ, Aktor 1–5, Sinyal A–D, Token X/Y): desain interaksi murni.
- `mission-board-rilis` — startup/tim produk: rilis v3 pukul 17.00; mereproduksi contoh Confluence (`risk-ping · assign_token · qa-shield · delivery-lane · risk −8 / focus +6`), dengan demo klien yang datang, tes rapuh, sertifikat gateway tersembunyi.
- `mission-board-banjir` — logistik tanggap bencana: konvoi obat ke Posko Lembah, jembatan retak, hujan lebat datang dalam dua ketukan, jalan kebun yang hanya diketahui warga.

## Peta kode

| Berkas | Isi |
| --- | --- |
| `src/experience/modules/mission-board/manifest.js` | manifest (dibaca registry) |
| `…/engine.js` | normalisasi paket, aturan papan murni (`replay`, `apply`, `tick`, `endTurn`, `legal`, sasaran, `outputOf`) |
| `…/layout.js` | tata letak papan tanpa koordinat dari konten (baris lebar / 2 kolom ponsel) |
| `…/Diorama.jsx` | meja, lot zona & tanahnya, tautan, defs |
| `…/Figures.jsx` | kulit aktor, gelembung, suar, keping, kubah, badge, papan nama |
| `…/Panels.jsx` | catatan yang diminta, jarum, meter, lintasan giliran, baki, inspektur, kartu aksi |
| `…/Surface.jsx` | komposisi, gestur (pilih, seret, ramal, batalkan, tahan), fase giliran, keluaran |
| `…/mission-board.css` | gerak & bingkai khusus modul |
| `src/experience/content/mission-board/*.js` | paket konten |

## Batasan

- Satu giliran per sesi modul; giliran berikut (sinyal dengan ETA di luar giliran) tetap tercatat terbuka di keluaran, tetapi belum dimainkan.
- Aturan sengaja sederhana dan deterministik (delta tetap, perlindungan = setengah); world model yang menentukan akibat nyata sesudahnya.
- Lebih dari ±6 zona atau ±3 aktor per zona mulai padat di ponsel (aktor berlebih pindah ke baris belakang, papan nama dipendekkan).
- Pertanyaan arsitektur dari Confluence (fitur mandiri vs pembungkus fitur lain) belum diputuskan; mock ini memperlakukannya sebagai fitur mandiri dengan kosakata aksi tertutup.
