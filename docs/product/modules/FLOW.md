---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Flow"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223298/Flow
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Bengkel Mesin — desain platform untuk Flow

Modul `flow` (kind `input`, status `defined`, urutan 29, `types: flow · flow_input · flow_output`). Nama desain: **Bengkel Mesin**. Bisa dipasang di dok keputusan arena (`dock: true`).

## 1. Peran & mekanisme (dari Confluence)

Flow dipakai untuk **keputusan struktural**: menyusun, melengkapi, menghubungkan, mengoptimalkan, memperbaiki, atau mendesain ulang proses/sistem. User bekerja pada **hubungan antar elemen**, bukan memilih satu opsi. Primitive-nya:

```
nodes + connections + constraints -> user modifies structure -> system evaluates structure
```

Flow punya dua peran:
- **Output**: AI menampilkan struktur awal (diagram yang perlu dipahami, dilengkapi, atau dikoreksi). Ini belum berarti user memutuskan apa pun.
- **Input**: user mengubah struktur itu: tambah/hapus node, sambung/putus, ubah urutan, ganti tipe node, perbaiki bottleneck, sederhanakan mekanisme.

Field logika: `nodes`, `edges`, `node_types` (source, process, decision, output, blocker), `edge_types` (sequence, dependency, cause, route), `rules`, `constraints`, `evaluation`. Batas: tidak harus diagram bebas (boleh ada node terkunci, titik awal tetap, template); berbeda dari Drag and Drop, yang memindahkan resource ke lokasi, sementara Flow mengubah struktur hubungan.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Kanvas diagram bebas (gaya editor flowchart) | Kotak dan panah bebas, user menata posisi sendiri | Paling fleksibel, akrab bagi analis | Beban kognitif tinggi (menata tata letak, bukan berpikir struktur); terasa seperti alat kerja, bukan simulasi; buruk di 390 px |
| B. Daftar langkah berurutan (drag-urut) | Struktur = daftar yang diurutkan ulang | Ringan, mudah di ponsel | Tidak bisa mewakili cabang, ketergantungan, atau putaran; hanya mencakup "reorder" dari daftar operasi Confluence |
| **C. Bengkel mesin (dipilih)** | Struktur = mesin kecil di lantai diorama; platform yang menata letak, user hanya menyambung/menyisipkan/memutus; tuas **Uji jalan** mengalirkan barang lewat pipa | Semua operasi Confluence punya gestur fisik; akibat terlihat (peti menumpuk di stasiun macet, hambatan memercik, depo terisi); ramalan bayangan sebelum melepas; konten-agnostik (palet, pasien, kredit) | Mesin aliran deterministik harus cukup sederhana agar bisa dibaca; struktur besar (> ~12 node) mulai padat |

C dipilih karena menjawab tujuan produk: rasa simulasi dan biaya kognitif rendah. Tata letak otomatis menghapus pekerjaan "menggambar", jadi perhatian user tertuju pada **hubungan**. Uji jalan mengubah evaluasi abstrak menjadi kejadian yang terlihat.

## 3. Desain

### Anatomi layar
- **Lantai diorama** (gradasi cokelat hangat, titik grid) dibagi menjadi **jalur lapis**: Sumber → Tahap 1…n → Tujuan. Mendatar di desktop, menurun di ponsel (< 620 px). Stasiun meluncur ke tempat baru setelah tiap ubahan (tween 420 ms).
- **Stasiun 3/4 per `node_type`**: sumber = silo, proses = bengkel bergigi (jendela menyala sesuai utilisasi), cabang = menara sinyal, tujuan = depo/gedung, hambatan = palang. Rambu glyph dari set resmi, gembok untuk node terkunci, label "BARU" untuk node buatan user, angka mono (`kap`, `diterima/kebutuhan`, antrean).
- **Sambungan per `edge_type`**: pipa konveyor (sequence), jalan (route), sumbu (cause), kabel sinyal putus-putus (dependency, tidak membawa barang tetapi menahan target sampai sumbernya jalan). Tebal pipa sesuai debit; label debit setelah uji.
- **Gelembung masalah** di atas stasiun: terlepas, buntu, macet, tertahan, menunggu, berputar, kurang, kosong, terpenuhi.
- **Papan uji** (aside): skor dengan ambang lulus, sampai/antre/hilang, lalu lampu per **aturan**, **batasan**, dan **sasaran uji**. Menyorot lampu yang merah membuat pelakunya menyala di papan dan yang lain meredup.
- **Footer**: urungkan/kembalikan, **baki komponen** (`content.parts` dengan kapasitas dan biaya, sisa anggaran, jumlah node), tuas **Uji jalan**, tombol tahan untuk mengunci.

### Tata bahasa / gestur
- **Sambung**: tarik nozzle ⊕ di stasiun ke stasiun lain (menempel dalam radius 74). Mengetuk ⊕ tanpa menarik masuk ke mode ketuk-sambung.
- **Sisip / ubah urutan**: seret stasiun ke atas pipa (A→B menjadi A→X→B; tempat lamanya dijembatani). Bila dilepas di atas stasiun lain, stasiun itu disambungkan.
- **Tambah node**: seret komponen dari baki ke pipa (sisip), ke stasiun (pasang setelahnya), atau ke lantai (lepas). Bisa juga diketuk lalu ketuk tujuan.
- **Putus**: gores memotong pipa.
- **Ketuk = inspektur**: ganti jenis node, lepas node, Sambung, Pindah ke pipa; untuk pipa: jenis sambungan dan Putus.
- **Ditolak sebelum terjadi**: aturan `hard` (forbid, acyclic) serta batasan anggaran/maks. node membuat bayangan merah dengan alasan, lalu stasiun bergetar disertai bunyi `thud`.
- **Mode keluaran** (`parameters.mode: 'output'`): hanya lihat dan uji. Bila `editable`, tombol **Ambil alih** mengubahnya menjadi masukan.
- **Kunci**: setelah setidaknya satu uji jalan atas struktur terakhir, tahan tombol (HoldToCommit). Struktur yang gagal tetap boleh dikunci dan tercatat `valid: false`.

### State
Struktur awal AI → (ambil alih) → menyunting (bayangan ramalan selama di tangan) → uji jalan berjalan (muka aliran merambat per lapis, 0,46 s per lapis) → hasil uji (cap **MESIN BEKERJA** / **BELUM BEKERJA · n MASALAH**, lampu menetap) → ubahan baru membuat hasil usang (wajib uji lagi) → terkunci.

### Umpan balik & juice
Bayangan ramalan di dekat jari: label aksi, `skor 60% → 85%`, `sampai 12 → 18`. Percikan hijau/merah di titik lepas, kabel hantu emas atau merah dengan semut berjalan, stasiun menyala saat aliran tiba, peti menumpuk di depan stasiun macet, hambatan memercik. Bunyi `lift/tick/drop/thud/spark/power/lights/stamp/commit`, haptic pendek, toast singkat.

### Ponsel (390 px)
Tata letak menurun, papan selebar minimal 440 unit (stasiun tidak menciut), gulir vertikal. Gulir otomatis saat menyeret mendekati tepi hanya aktif setelah jari masuk ke papan, jadi seretan dari baki tidak menggulir papan. Baki dan tombol di zona jempol. Pada mode keluaran, Ambil alih dan Uji jalan berbagi satu baris dan tombol tahan mendapat baris penuh di bawahnya. Petunjuk gestur disembunyikan. Semua gestur punya jalur ketuk lewat inspektur.

### Aksesibilitas
Stasiun dan pipa adalah `role=button` yang bisa difokus dengan Tab, dengan label lengkap (jenis, kunci, debit, masalah). Enter memilih. **C** = sambung, **M** = pindah ke pipa, Delete = lepas/putus, Esc = batal, Ctrl/⌘+Z = urungkan. Pengumuman lewat `aria-live`. Cap hasil memakai `role=status`. `prefers-reduced-motion` mematikan tween, muka aliran, percikan, dan animasi tuas.

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'flow', label, kicker, title, prompt,
  parameters: { mode: 'input' | 'output', editable: true, unit: 'palet/hari', default_edge: 'route' },
  content: {
    budget_unit: 'jt',
    parts: [{ id, label, type, capacity?, rate?, need?, cost?, max?, glyph?, note? }],
    messages: { pass, fail },
  },
  node_types: [{ key: 'source'|'process'|'decision'|'output'|'blocker', label: 'nama domain' }],
  edge_types: [{ key: 'sequence'|'route'|'cause'|'dependency', label: 'nama domain' }],
  nodes: [{ id, label, type, rate? /*source*/, capacity? /*process*/, need? /*output*/, locked?, glyph?, note? }],
  edges: [{ id, from, to, type, weight? /*pembagian cabang*/, locked? }],
  rules: [{ id, kind: 'no_orphan'|'no_dead_end'|'branches'|'acyclic'|'forbid'|'reach', from?, to?, type?, label, hard? }],
  constraints: { budget?, max_nodes?, max_steps?, order?: [{ before, after, label }] },
  evaluation: {
    feedback: 'run' | 'live' | 'none',
    pass: 0.8,
    goals: [{ id, kind: 'need'|'no_bottleneck'|'no_blocked'|'no_waiting'|'reach', label }],
    weights?: { <check_id>: number },
  },
}
```

Model aliran (milik platform, deterministik): sumber memancarkan `rate`; proses meneruskan sampai `capacity` dan sisanya mengantre (macet); cabang membagi aliran menurut `weight`; tujuan mengumpulkan lalu dibandingkan dengan `need`; hambatan menelan semua yang tiba; sambungan `dependency` menahan target sampai sumbernya aktif. `hard: true` artinya ditolak saat menyambung, sedangkan aturan biasa hanya dinilai. Payload arena lama (`canvas.nodes/edges`, `canvas.mode`, `module_type: flow_input|flow_output`) dinormalisasi oleh `engine.js#normalize`.

## 5. Keluaran (skema)

```json
{
  "module_type": "flow",
  "feature_type": "flow",
  "action_data": {
    "nodes": [{ "id": "qc", "label": "Quality Check", "type": "process", "capacity": 140, "origin": "ai" }],
    "edges": [{ "id": "r1", "from": "pabrik", "to": "gudang", "type": "route" }],
    "operations": ["add_node", "reorder", "connect", "disconnect", "remove"],
    "valid": true,
    "confirmed": true,
    "operation_log": [{ "op": "connect", "from": "bagi", "to": "bdg", "type": "route", "edge": "e_…" }],
    "mode": { "presented": "input", "final": "input" },
    "evaluation": { "score": 100, "pass": true, "delivered": 100, "supply": 120, "checks": [{ "id": "r_orphan", "kind": "no_orphan", "ok": true }] }
  },
  "captured_at": "2026-11-10T00:00:00.000Z"
}
```

`operations` adalah daftar unik operasi sesuai urutan pertama kali dipakai: `connect`, `disconnect`, `add_node`, `remove`, `reorder`, `change_type`, `change_edge_type`. `valid` = semua aturan dan batasan lulus (sasaran uji tidak ikut). Bila struktur keluaran dikonfirmasi tanpa diubah, hasilnya `operations: []` dan `mode.final: 'output'`. Mode dok: `onChange` mengirim objek yang sama dengan `partial: true` dan `confirmed: false` sebelum uji jalan, ditambah `canvas_state` (nodes, edges, viewport) untuk arena; `onPreview` mengirim ramalan struktur yang sedang di tangan.

## 6. Contoh konten di repo
- `src/experience/content/flow/platform.js`: placeholder (Sumber A, Proses P1/P2, Cabang C, Hambatan H, Verifikasi V, Tujuan 1/2), mode masukan, aturan forbid + acyclic keras, batasan urutan, anggaran kredit.
- `src/experience/content/flow/rantai-pasok.js`: rantai pasok Lebaran (pabrik → gudang → sortir → hub → toko Jakarta/Bandung). Sortir manual macet, jembatan ditutup, QC dan transit tergeletak lepas; mode masukan, edge `route`.
- `src/experience/content/flow/igd.js`: kesehatan, alur pasien IGD malam Minggu. Datang sebagai **keluaran** (struktur AI, hanya lihat + uji), dapat diambil alih. Ada ketergantungan laboratorium → ruang tindakan dan hambatan "Antre spesialis".

Diverifikasi dengan Playwright (1440×900 dan iPhone 13), gestur nyata sampai komit. Platform, rantai pasok, dan IGD (diambil alih) skornya 100% dengan `valid: true`. IGD tanpa diubah (hanya lihat) menghasilkan `operations: []`, `mode.final: 'output'`. Tidak ada galat halaman atau konsol.

## 7. Peta kode
- `src/experience/modules/flow/manifest.js`: manifest registry.
- `Surface.jsx`: state (riwayat/urungkan), satu pipa pointer untuk semua gestur, ketuk dan keyboard, ramalan bayangan, uji jalan, mode lab/dok, komit.
- `engine.js`: normalisasi pack/payload, analisis aliran, evaluasi aturan/batasan/sasaran, operasi graf (connect, disconnect, addNode, removeNode, moveNode, retype, setEdgeType), skema keluaran, teks masalah.
- `layout.js`: tata letak berlapis (h/v), perutean pipa, uji jarak/potong, port masuk/keluar.
- `Stations.jsx`: kulit stasiun per jenis, pipa per jenis sambungan, tumpukan peti, gelembung masalah.
- `Panels.jsx`: papan uji (lampu), baki komponen, inspektur.
- `flow.css`: lantai, stasiun, tuas, baki, cap, responsif, reduced-motion.

## 8. Batasan & pertanyaan terbuka
- Model aliran adalah keadaan tunak satu putaran (tanpa waktu antre nyata). Bila world model butuh dinamika per jam atau stokastik, hasil uji sebaiknya dihitung ulang di sisi arena.
- Struktur besar (> ~12 node atau > 6 lapis) memadat di desktop dan memanjang di ponsel. Belum ada zoom atau pan bebas.
- Posisi node tidak bisa diatur user (sengaja). Bila arena ingin "desain bebas", perlu mode tata letak manual.
- `weight` cabang hanya bisa diatur oleh AI, belum oleh user (belum ada gestur bagi rasio).
- Di ponsel, inspektur yang baru terbuka bisa menutupi stasiun tetangga. Ketuk lantai atau tombol tutup untuk menutupnya.
- Cap hasil uji diletakkan di atas papan dan bisa menutupi stasiun sumber sesaat setelah uji jalan.
