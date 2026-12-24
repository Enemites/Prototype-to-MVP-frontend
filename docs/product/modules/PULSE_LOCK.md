---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Pulse Lock"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354506/Pulse+Lock
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Konsol Denyut — desain platform untuk Pulse Lock

Modul `pulse-lock` (kind `input`, status `experimental`, urutan 31, module_type `pulse_lock`). Nama desain: **Konsol Denyut**. Belum dipasang di dok arena.

## 1. Peran & mekanisme (dari Confluence)

Pulse Lock mengubah **waktu, sinkronisasi, dan ritme** menjadi interaksi: masalahnya bukan hanya *apa* yang dipilih, tetapi *kapan* beberapa lajur yang bergerak diselaraskan sebelum berkomitmen. Primitive: `lane` (arus tekanan/aktor/proses), `pulse` (penanda yang berubah di dalam lajur), `target_window` (rentang ideal), `lock_action` (membekukan satu atau beberapa lajur), `sync_score`, `failure_reason` (late, early, missed lane, conflicting lane, unstable sync).

Siklus: lajur & jendela tampil → user mengamati denyut → mengunci satu/beberapa lajur → skor sinkron dihitung → umpan balik bersih/kasar/awal/terlambat/goyah → hasil kunci memengaruhi risiko hilir.

Batas (catatan backend): hanya dipakai bila waktu/penyelarasan memang inti konten. Untuk pilihan biasa, Selection lebih jelas.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Jalur ritme (gaya gim musik) | Not meluncur ke garis target, tekan saat lewat | Sangat dikenal, ritmis | Satu garis target untuk semua lajur → tidak ada "jendela per lajur"; terasa gim musik, bukan simulasi; berat untuk refleks |
| B. Cincin brankas | Tiap lajur = cincin konsentris dengan jarum berputar, kunci saat jarum di busur target | Metafora "kunci" kuat | Cincin dalam terlalu kecil di 390 px; sulit membaca banyak lajur sekaligus; label lajur tidak muat |
| **C. Konsol denyut (dipilih)** | Tiap lajur = alur kuningan; manik bercahaya berayun seperti bandul dengan tempo sendiri; jendela terang per lajur; pad besar per lajur di zona jempol + "Kunci semua" | Banyak lajur terbaca sekaligus (baris sejajar), jendela per lajur, early/late terbaca dari arah ayunan, cocok ponsel, mode bantuan alami (perlambat / langkah) | Butuh loop animasi tanpa render React per frame |

C dipilih karena paling setia pada primitive Confluence (lajur independen + jendela target + aksi kunci satu/semua) dan karena bentuk baris sejajar membuat "membaca beberapa tekanan sekaligus" benar-benar terlihat. Peningkatan atas konsep Confluence: **aturan antar-lajur** (coupling & konflik) dari konten sehingga *urutan* mengunci menjadi keputusan, **meter sinkron langsung** (ramalan skor bila semua dikunci sekarang), **sumbu jendela misi** yang baru berjalan setelah kunci pertama (fase mengamati tanpa tekanan), dan **mode bantuan** sebagai fallback aksesibilitas.

## 3. Desain

### Anatomi layar
- **Konsol**: meja instrumen hangat (#2c2622) dengan bingkai kayu & sekrup kuningan.
- **Strip instrumen**: lampu metronom (berkedip tiap ketukan; bunyi `tick` saat jendela misi berjalan), **sumbu jendela misi** (ketukan tersisa, percik di ujung), **meter "Sinkron sekarang"** (0–100, tanda ambang bersih).
- **Lajur**: label kertas krem (medali glyph, kicker, nama, bobot, tombol angka) · alur dengan garis skala 10% · **jendela** hijau (inti 35% lebih terang) yang menyala saat manik di dalamnya · **manik** oranye bercahaya dengan ekor arah gerak (hijau saat di jendela) · label ujung (`ends`, mis. "dibekukan ↔ melebar") · cap hasil di kanan.
- **Aturan**: chip biru = coupling ("Kunci Scope → Energi tim: tempo ×0,75 · jendela ×1,2"), chip kuning = konflik ("Helikopter × Konvoi: jeda ≥ 1,5 ketuk · −30").
- **Kartu putusan** (kertas): cincin skor, `sync_label`, alasan gagal, teks akibat dari konten, **akibat hilir** ("Risiko demo gagal 58 → 40"), chip per lajur.
- **Footer (zona jempol)**: pad besar per lajur + pad oranye "Kunci semua"; setelah semua terselesaikan: "Ulangi · sisa n" + tahan untuk mengunci hasil.

### Gestur
- **Amati**: denyut sudah berayun sejak awal; sumbu belum berjalan.
- **Kunci lajur**: tekan pad (dieksekusi pada `pointerdown`, bukan `click`, agar tidak ada jeda) atau tombol **1–9**. Tiap pad punya lampu kecil yang menyala hijau saat manik lajurnya di jendela, sehingga pad bisa dimainkan tanpa melihat alur.
- **Kunci semua**: pad "Kunci semua" atau **L** — membekukan semua lajur terbuka pada saat yang sama.
- **Ulangi**: setelah putusan, bila percobaan tersisa (`max_attempts`) — tombol atau **R**.
- **Putuskan**: tahan (HoldToCommit; Enter/Space ditahan).
- **Mode Langkah**: tahan bilah "Tahan untuk memajukan waktu" atau **→** / **.** (bisa ditahan).

### Penilaian (adil)
- Posisi manik `x = 0,5 − 0,5·cos(2π·fase)`; tempo per lajur = 1/`period` siklus per ketukan. Perubahan tempo (coupling, mode) tidak membuat manik melompat (akumulator fase).
- Jarak ternormalisasi `d = |x − pusat| / (lebar/2)`: **Tepat** d ≤ 0,35 (100) · **Bersih** d ≤ 1 (99–75) · **Nyaris** d ≤ 1,8 (74–35) · **Meleset** (34–0).
- **Toleransi latensi**: kunci dinilai pada momen terbaik dalam −60…+30 ms di sekitar tekanan (kecuali mode Langkah yang eksak). Manik dibekukan di posisi yang dinilai.
- **Awal/terlambat** dibaca dari arah ayunan: manik yang belum mencapai pusat = terlalu awal; yang sudah lewat = terlambat.
- `sync_score` = rata-rata berbobot skor lajur (lajur terlewat = 0) setelah penalti konflik.
- Label (prioritas): ada lajur terlewat → `missed lane`; ada konflik → `conflicting lane`; semua di jendela → `clean lock` (≥ ambang) / `rough lock`; hanya "nyaris" dan skor ≥ 70 → `rough lock`; selain itu awal & terlambat bercampur → `unstable sync`, hanya awal → `early lock`, hanya terlambat → `late lock`.

### State
Mengamati → jendela misi berjalan (kunci pertama) → semua lajur terkunci **atau** sumbu habis (lajur terbuka = terlewat) → putusan (bisa diulang) → dikunci (cap "Terkunci", `onComplete`).

### Umpan balik
Jendela menyala saat manik masuk; capit menutup pada manik, garis putus-putus dari pusat jendela ke manik menunjukkan selisih; cap Tepat/Bersih/Nyaris/Meleset + skor + "terlalu awal/terlambat"; coupling yang terpicu memunculkan chip biru di lajur sasaran; pad mitra konflik diberi cincin merah yang terkuras selama jeda wajib. Bunyi `up`/`spark` (bersih), `drop` (nyaris), `down` (meleset), `alarm` (konflik/sumbu habis), `stamp` (komit); haptic pendek.

### Ponsel (390 px)
Label & cap di satu baris di atas alur lebar penuh; pad di footer (zona jempol) dalam satu baris dengan lampu jendela; hint lajur & glyph pad disembunyikan, label ujung tetap. Saat kunci pertama (atau ganti mode) konsol digulir ke atas pad; kartu putusan digulir ke pandangan saat muncul.

### Aksesibilitas & fallback refleks
- **Tempo bermain** (meta di kepala halaman): **Normal** · **Tenang** (tempo ×0,5, jendela ×1,25) · **Langkah** (waktu hanya maju saat user melangkah; tanpa refleks cepat sama sekali; masuk/keluar jendela diumumkan lewat `aria-live`). Mengganti mode di tengah percobaan memulai ulang percobaan itu tanpa memakan jatah. Mode tercatat di keluaran (`assist_mode`), skor tidak dipotong.
- Sumbu baru berjalan setelah kunci pertama → tidak ada tekanan waktu saat membaca.
- Lajur = `listitem` dengan label lengkap (rentang jendela, hint); pad ber-`aria-label`; hasil kunci & putusan diumumkan `aria-live`.
- `prefers-reduced-motion`: ekor manik, percik sumbu, dan pegas dimatikan; denyut tetap bergerak karena ia isi tugasnya, dengan saran memakai mode Langkah.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'pulse-lock', label, kicker, title, prompt,
  // Parameters
  tempo_bpm: 60,            // ketukan per menit (mode Normal)
  mission_beats: 14,        // ketukan tersedia setelah kunci pertama
  max_attempts: 3,
  allow_lock_all: true,
  // Content
  lanes: [{                 // 2–6 lajur
    id, kicker?, label, glyph?: '<kunci set resmi>', hint?, ends?: ['ujung kiri', 'ujung kanan'],
    period: 2.8,            // ketukan untuk satu ayunan pulang-pergi (1,2–8)
    phase: 0.1,             // posisi awal dalam siklus (0–1)
    window: { at: 0.7, width: 0.18, drift?: 0.1, drift_period?: 8 },  // 0–1 sepanjang alur
    weight?: 1
  }],
  // Rules
  couplings?: [{ when: '<lane>', lane: '<lane>', tempo?: 0.75, window?: 1.2, note }],
  conflicts?: [{ lanes: ['<a>', '<b>'], gap_beats: 1.5, penalty: 30, note }],
  thresholds?: { clean: 80 },
  stake?: { label, unit, value, invert? },
  outcomes: { clean|rough|early|late|unstable|missed|conflict: { text, delta } }
}
```

## 5. Keluaran (skema)

```json
{
  "module_type": "pulse_lock",
  "feature_type": "experimental_candidate",
  "action_data": {
    "locked_lanes": ["scope", "team", "demo"],
    "sync_score": 82,
    "sync_label": "clean lock",
    "missed_lanes": [],
    "failure_reason": null,
    "lane_results": [
      { "lane_id": "scope", "locked": true, "quality": "perfect", "timing": "centre", "offset": 0.012, "score": 100, "locked_at_beat": 1.42 }
    ],
    "lock_order": ["scope", "team", "demo"],
    "lock_all_used": false,
    "attempts": 1,
    "assist_mode": "none",
    "downstream": { "stake": "Risiko demo gagal", "from": 58, "delta": -18, "to": 40 }
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```
Empat field pertama persis seperti Confluence; sisanya tambahan untuk audit (`failure_reason`: `early_lock` · `late_lock` · `missed_lane` · `conflicting_lane` · `unstable_sync` · `null`). `onChange` (bila diberikan) menerima `action_data` yang sama saat putusan muncul.

## 6. Contoh konten di repo
- `src/experience/content/pulse-lock/platform.js` — placeholder (Aliran α/β/γ), satu coupling, satu jendela bergeser.
- `src/experience/content/pulse-lock/demo.js` — startup: H-1 demo day, lajur `scope`/`team`/`demo` (sesuai contoh Confluence), dua coupling yang membuat urutan penting.
- `src/experience/content/pulse-lock/konvoi.js` — logistik bencana: empat arus (heli, konvoi, gudang, relawan), konflik heli × konvoi (satu pemandu radio), bobot konvoi 1,5, akibat hilir dalam KK.

## 7. Peta kode
- `src/experience/modules/pulse-lock/manifest.js` — manifest registry.
- `Surface.jsx` — loop rAF (posisi ditulis langsung ke DOM, React hanya untuk peristiwa), penguncian, coupling, konflik, sumbu, mode bantuan, keyboard, putusan, komit.
- `model.js` — normalisasi pack, jam bandul, juri (toleransi, awal/terlambat), meter proyeksi, label, skema keluaran.
- `pulse-lock.css` — konsol, alur, jendela, manik, capit, pad, cap, kartu putusan.

## 8. Batasan & pertanyaan terbuka
- Gerak bandul membuat jendela di tengah alur lebih sulit (manik paling cepat) daripada di ujung; konten mengatur kesulitan lewat `at`, `width`, `period`. Belum ada validasi otomatis bahwa jendela "adil" (mis. waktu di dalam jendela ≥ 150 ms).
- Penalti konflik dan coupling bersifat linear/sederhana; interaksi antar-lajur yang lebih kaya harus dihitung world model.
- Mode bantuan tidak memotong skor; backend memutuskan sendiri apakah `assist_mode` memengaruhi penilaian.
- Belum ada mode dok arena; modul tampil sebagai momen layar penuh.
- Pengguna pembaca layar dapat bermain lewat mode Langkah + pengumuman, tetapi belum ada isyarat audio per lajur saat masuk jendela.
