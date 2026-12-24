---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Prompt Suggestion Popup"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813122/Prompt+Suggestion+Popup
    confluence_version: 3
  - name: "Function Flow Modules"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354370/Function+Flow+Modules
    confluence_version: 16
---

# Bisikan Tepi — desain platform untuk Prompt Suggestion Popup

Modul `prompt-suggestion` (kind `overlay`, status `experimental`, urutan 50, tipe `prompt_suggestion_popup`). Nama desain: **Bisikan Tepi**. Saat user tertahan di sebuah permukaan keputusan, **satu catatan krem kecil** menempel ke objek yang relevan dengan seutas benang. User menyeretnya ke sasaran untuk memakai, melemparnya ke samping untuk membuang, melipatnya jadi tab untuk nanti, atau membaliknya untuk melihat alasannya. Bisikan tidak pernah memutuskan: memakai = menjadikannya langkah user sendiri, lalu user tetap menahan untuk berkomitmen.

Karena ini overlay, Lab menampilkannya **menempel pada host nyata**: peta cabang (keputusan) atau slip Kawat dari Text Input (teks). Satu keluarga dengan **Kawat** (`docs/product/modules/TEXT_INPUT.md`): kertas krem, pin, cap, tinta, dan diorama yang sama.

## 1. Peran & mekanisme (dari Confluence)

Mekanisme bantuan kontekstual: muncul ketika user sudah berada di permukaan keputusan dan mungkin butuh bantuan membingkai langkah berikutnya, mempertajam pertanyaan, atau memilih langkah yang lebih bersih. **Bukan menjawab untuk user**; menawarkan 1–3 langkah sambil menjaga agensi.

Primitive: `trigger_context` (hesitation, contradiction, missing evidence, repeated failure, unresolved branch) · `target` · `suggestion` · `rationale` · `cost_or_tradeoff` · `user_response` (accept, reject, defer, inspect).

Siklus: user sampai di permukaan keputusan → sistem mendeteksi konteks → popup muncul **dekat objek/aksi yang relevan** → user menerima, menolak, menunda, atau memeriksa → bila diterima, saran menjadi aksi normal user (output milik user) → bila ditolak, **tidak dipaksakan berulang** kecuali situasinya berubah. Popup harus kontekstual & sementara, **bukan menu kanan permanen**. Pagar: saran tidak boleh menghapus tanggung jawab user untuk memilih, membingkai, atau membenarkan langkah.

## 2. Analisis: konsep yang dipertimbangkan

| Konsep | Ide | Kekuatan | Kelemahan |
| --- | --- | --- | --- |
| A. Gelembung chat asisten | Balon "Mau saran?" dengan tombol Ya/Tidak | Akrab | Persis "chatbot yang mengomel"; terlepas dari sasaran; mendorong user menyerahkan keputusan |
| B. Mercusuar + kipas token | Lampu berdenyut di sasaran; ketuk → 1–3 token terkipas, tahan token untuk memakai | Taktil, tenang | Denyut terus-menerus tetap mengganggu; alasan & harga sulit dibaca di token kecil; menolak tidak punya gestur yang memuaskan |
| **C. Bisikan Tepi (dipilih)** | Catatan krem berpin, terikat benang ke sasaran. **Seret ke sasaran = pakai**, **lempar = buang**, **Nanti/Esc = lipat jadi tab**, **Kenapa? = balik kartu** | Setiap `user_response` punya gestur fisik sendiri; benang membuat konteks tak terbantahkan; harga & pratinjau terbaca sebelum memakai; menolak itu memuaskan dan final; tab "nanti" menghormati user tanpa hilang | Butuh host nyata untuk didemokan; seret di ponsel harus punya tombol kembar |

C dipilih karena menjawab dua risiko utama sekaligus: **mengomel** (satu bisikan, hanya setelah pemicu, dibuang = diam) dan **mengambil alih** (memakai hanya mengubah sasaran menjadi "Langkahmu"; komitmen tetap gestur tahan milik host). Ia juga paling "simulasi": saran punya harga yang terlihat pada angka host (risiko 55% → 25%, tiba 5 → 7 jam), bukan sekadar teks.

## 3. Desain

### Anatomi layar (Lab)
1. **Kepala** (`ModuleStage`): chip *Putuskan/Diputuskan*, judul & prompt dari paket, dan **status ajudan** di kanan atas: *ajudan mengamati · berbisik · bisikan dipakai · disimpan · ajudan diam*. User selalu tahu ada bantuan tanpa diganggu.
2. **Host keputusan** (`Crossroads.jsx`): diorama 3/4 — gudang asal (kiri), gedung tujuan (kanan), 2–4 jalan bercabang. **Kabut** di atas cabang = sedikitnya bukti (`evidence: ok | partial | missing`). Cabang terpilih menyala kuning dan bergerak; cabang yang ditempeli bisikan bergaris bayangan biru; gelembung **?** di sasaran (jadi **…** bila ditunda, ✓ hijau bila dipakai). Di bawahnya kartu opsi krem (label, sub, angka `metrics`, chip bukti).
3. **Host teks**: slip Kawat (Text Input) lengkap dengan cap fungsi, tinta tanda, dan target tafsir.
4. **Bisikan**: kartu krem miring dengan pin oranye, benang putus-putus dari soket sasaran ke pin. Isi: *Bisikan · {pemicu}*, saran (serif), **harga** (`cost_or_tradeoff`), **pratinjau "bila dipakai"** (angka lama → baru, atau pembuka kalimat yang akan disisipkan), tombol *Pakai · Nanti · Buang · Kenapa?*, petunjuk gestur. Bila ada 2–3 saran: tumpukan kartu di belakang + ‹ 1/3 ›.
5. **Aside** (desktop lebar): *Aturan bisikan* & legenda gestur — pagar platform dibuat terlihat.
6. **Kaki**: ramalan host ("Bila diputuskan: Koridor utara · risiko hadang 25% · tiba 7 jam · dengan langkahmu: …") + tahan-untuk-memutuskan milik host.

### Pemicu (platform mengamati, konten menyetel)
- `select_target` — user memilih sasaran yang memicu (mis. cabang tanpa bukti) → muncul setelah `delay_ms` (jeda "ragu" singkat, bukan instan).
- `idle` — tidak ada interaksi selama `idle_ms`. Untuk host teks, slip kosong yang belum disentuh menunggu 2× lebih lama (halaman kosong belum tentu ragu).
- `switch` — bolak-balik pilihan ≥ `switches` kali.
- `rewrite` — menulis-hapus berulang ≥ `rewrites` kali (`repeated_failure`/ragu saat menulis).
- Satu bisikan per situasi. Tidak pernah merebut fokus keyboard; hanya menggulir agar terlihat (`nearest`).

### Tata bahasa / gestur → `user_response`
| Gestur | Tombol kembar | Respons | Akibat di tempat |
| --- | --- | --- | --- |
| Seret kartu ke sasaran (kartu mengecil, sasaran bergaris biru, angka bayangan) lalu lepas | **Pakai** | `accepted` | Kartu masuk ke sasaran → chip hijau **Langkahmu** (bisa dibatalkan ×); angka sasaran berubah dengan coretan nilai lama; sasaran ikut terpilih. Host teks: pembuka disisipkan di akhir, ditandai tinta ungu, kursor siap — user menulis sisanya |
| Lempar ke samping (> 120 px atau cepat) | **Buang** | `rejected` | Kartu terbang berputar; catatan "tidak diulang kecuali situasinya berubah"; ajudan diam |
| — | **Nanti** / Esc | `deferred` | Kartu terlipat jadi tab "1 bisikan disimpan" di sudut sasaran; ketuk untuk membuka lagi |
| — | **Kenapa?** | `inspected` | Kartu terbalik: kenapa muncul (pemicu + sasaran), `rationale`, "yang kamu lepas", dan pengingat "Tetap keputusanmu" |

### Umpan balik & juice
Muncul: pegas dari arah sasaran + `sfx.tick` & haptik 4 ms (lembut, tidak ada alarm). Angkat `sfx.lift`; masuk zona sasaran `sfx.tick`; pakai `sfx.stamp` + haptik; buang `sfx.swipe`; nanti `sfx.drop`; batal `sfx.down`. Komitmen host: pion berjalan sepanjang cabang terpilih dengan jejak cahaya, gedung tujuan menyala (`sfx.lights`), kalimat hasil muncul di tempat.

### Ponsel (390 px)
Diorama versi tinggi (cabang lebih renggang, label 18 px), kartu opsi bertumpuk, bisikan **ringkas** (font 16.5 px, "Kenapa?" menjadi ikon, satu baris tombol ≥ 40 px) yang muncul tepat di bawah sasaran — dekat zona jempol, di atas tombol tahan. Seret ke atas = pakai; semua gestur punya tombol kembar.

### Aksesibilitas
Kartu bisikan `role="dialog"` berlabel saran; tombol berlabel ("Pakai saran ini di Koridor utara", "Saran berikutnya"); status ajudan `aria-live="polite"`; kartu opsi `aria-pressed` dalam `radiogroup`; Esc = nanti; `prefers-reduced-motion` mematikan kabut, langkah berbaris, pegas & perjalanan pion (langsung ke hasil).

## 4. Kontrak paket konten (AI-side)

```js
{
  id, module: 'prompt-suggestion', label, kicker, title, prompt,
  host: {                                   // permukaan yang ditempeli
    kind: 'decision',
    origin: { label, sub }, destination: { label, sub },
    metrics: [ { id, label, unit, better: 'low|high' } ],        // ≤ 3
    options: [ { id, label, sub, values: { <metric>: n }, evidence: 'ok|partial|missing' } ],  // 2–4
    commit_label,
  } | {
    kind: 'text', …field Text Input (prompt, placeholder, expected_response_type, minimum_depth,
    validation_rule, interpretation_target, recipient, slip), commit_label,
  },
  trigger_context: 'hesitation|contradiction|missing_evidence|repeated_failure|unresolved_branch',
  trigger: { on: ['select_target','idle','switch','rewrite'], idle_ms, delay_ms, switches, rewrites },
  target: { id, label },                    // objek tempat bisikan menempel
  suggestions: [                            // 1–3
    { id, suggestion, rationale, cost_or_tradeoff, converted_action,
      effect: { values: { <metric>: delta }, evidence } | { insert: 'pembuka kalimat ' } },
  ],
  rules: { max_suggestions: 3, repeat_after_reject: 'context_change', user_commits: true },
}
```

Normalisasi menerima paket Lab atau payload arena (`{ payload: { data } }`, `{ payload }`, atau datar); `suggestion` tunggal (string/objek) juga diterima. Konten tidak membawa warna, bentuk, atau gambar — kabut, cabang, kartu, dan gedung milik platform.

## 5. Keluaran (skema)

```json
{
  "module_type": "prompt_suggestion_popup",
  "feature_type": "experimental_candidate",
  "action_data": {
    "trigger_context": "missing_evidence",
    "target_id": "decision-branch-3",
    "suggestion_id": "check-region",
    "user_response": "accepted",
    "converted_action": "gather_evidence",
    "response_trail": [
      { "suggestion_id": null, "response": "shown", "reason": "select_target", "at_ms": 2409 },
      { "suggestion_id": "check-region", "response": "accepted", "at_ms": 4286 }
    ],
    "shown_after_ms": 2408,
    "host": { "kind": "decision", "choice": "decision-branch-3" },
    "confirmed": true
  },
  "captured_at": "2026-11-10T16:23:01.493Z"
}
```

Lima field pertama `action_data` persis Confluence. `user_response` = keadaan bisikan saat komitmen host: `accepted · rejected · deferred · inspected` (Confluence), ditambah nilai platform `ignored` (muncul, tidak dijawab) dan `not_shown` (pemicu tak pernah terjadi). `converted_action` hanya terisi bila `accepted`. Ekstensi: `response_trail` (urutan lengkap termasuk `shown`, `inspected`, `undone`), `shown_after_ms`, `host` (`choice` atau `text` + `own_words_ratio` = porsi kata milik user), `confirmed`. Setiap respons juga memanggil `onChange(output + partial: true)` untuk arena yang mendengarkan.

## 6. Contoh konten di repo

| Paket | Domain | Host | Yang ditunjukkan |
| --- | --- | --- | --- |
| `prompt-suggestion-platform` | tanpa konten (Opsi A/B/C, Wilayah α, Aktor 1/2) | keputusan | `missing_evidence` saat memilih Opsi C; 2 saran; seret-pakai (desktop), nanti → tab → pakai (ponsel) |
| `prompt-suggestion-convoy` | logistik di bawah ancaman (konvoi obat ke Pos Timur) | keputusan | 3 saran (intai, pisah konvoi, tunda); balik kartu lalu lempar-buang; user memilih jalur lain sendiri |
| `prompt-suggestion-line` | teknik/manufaktur (lini 3 berhenti) | teks (slip Kawat) | `hesitation` saat menulis pertanyaan; pakai = pembuka disisipkan, user menyelesaikan; `own_words_ratio` |

## 7. Peta kode

- `src/experience/modules/prompt-suggestion/manifest.js` — registrasi (kind `overlay`, tanpa dok).
- `Surface.jsx` — pengamat pemicu, status bisikan, respons, benang (`Thread`), kartu opsi, host teks, komitmen.
- `Whisper.jsx` — kartu bisikan: seret/lempar, tumpukan, balik, varian ringkas, `exitOf` per respons.
- `Crossroads.jsx` — diorama cabang (kabut bukti, sorot, bayangan, gelembung, pion berjalan); memakai primitif gambar dari `../text-input/Scene.jsx`.
- `model.js` — `normalize`, `applyEffect`, `outputOf`, label pemicu & bukti.
- `prompt-suggestion.css` — gaya lokal modul (juga memuat `../text-input/text-input.css` untuk slip).
- Konten: `src/experience/content/prompt-suggestion/{platform,convoy,line}.js`.

## 8. Batasan & pertanyaan terbuka

- Confluence masih menimbang apakah ini fitur, pola UI, atau lapisan bantuan runtime. Desain ini sengaja **bisa dipakai sebagai lapisan**: host apa pun cukup memberi soket sasaran + cara menerapkan `effect`. Di arena belum ada lapisan overlay bersama untuk memasangnya di atas modul lain (perubahan bersama yang diusulkan, lihat laporan).
- "Situasi berubah" setelah ditolak (`repeat_after_reject: 'context_change'`) belum dimodelkan di Lab: perubahan konteks datang dari world model (paket baru dengan `trigger_context`/target lain).
- Efek saran pada host keputusan berupa delta angka & bukti yang diramal konten; world model tetap memutuskan akibat nyata.
- Host teks menyisipkan pembuka di akhir tulisan (tidak pernah menghapus kalimat user); bila user sudah menulis potongan, pembuka disambung dengan titik.
- Saat kartu diseret di atas sasaran, angka bayangan di kartu sasaran sebagian tertutup kartu yang mengecil; pratinjau yang sama tetap terbaca di kartu bisikan.
