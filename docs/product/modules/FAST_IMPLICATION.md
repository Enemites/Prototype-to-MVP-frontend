---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Fast Implication"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223361/Fast+Implication
    confluence_version: 5
---

# Bisikan — Fast Implication

Lab: `/lab?m=fast-implication`. Modul ini memakai komponen yang sudah berjalan di arena, dibungkus adaptor yang menerima skema Confluence dan menghasilkan keluaran Confluence.

## Peran & mekanisme

Output berupa petunjuk singkat tentang konsekuensi potensial **sebelum** pemain mengonfirmasi, supaya ia berhenti sejenak dan menimbang. Bukan jawaban lengkap.

## Analisis

Dipertimbangkan: (1) tooltip peringatan — mudah diabaikan; (2) dialog konfirmasi "yakin?" — mengganggu dan menggurui; (3) **bisikan di kartu yang diangkat**: catatan serif bertanda ◆ yang muncul saat sebuah opsi diangkat, ditambah tingkat, cakupan, dan keyakinan. Dipilih (3), adaptor atas `Whisper` yang sudah dipakai arena untuk modul `fast_implication`.

## Desain

- **Anatomi:** kartu opsi krem; kartu yang diangkat naik dan memunculkan bisikan; baris status menampilkan tingkat, cakupan, dan keyakinan.
- **Gestur:** ketuk untuk mengangkat, tahan untuk memutuskan.
- **Data deliberasi:** jika pemain mengganti pilihan setelah membaca bisikan, `user_revised_after_hint` bernilai true dan ditandai di bawah tombol tahan.
- **Ponsel:** kartu bertumpuk satu kolom.

## Kontrak paket konten

```js
{ id, module: 'fast-implication', label, kicker, title, context, non_spoiler_rule,
  pending_actions: [{ id, kicker, label, description, predicted_effect, severity_hint: 'safe' | 'warning' | 'risky' | 'critical', confidence, scope: [string] }] }
```
Konten wajib menulis `predicted_effect` sebagai arah, bukan angka pasti (`non_spoiler_rule`).

## Keluaran

```json
{ "module_type": "fast_implication", "feature_type": "fast_implication",
  "action_data": { "pending_action_id": "lock", "hint_displayed": true, "severity_hint": "warning", "user_revised_after_hint": true },
  "captured_at": "…" }
```

## Contoh konten di repo

| Paket | Domain |
| --- | --- |
| `fast-implication-platform` | Placeholder |
| `fast-implication-keamanan` | Respons insiden siber |
| `fast-implication-pertanian` | Keputusan musim tanam |

## Peta kode

`modules/fast-implication/Surface.jsx` · `stage/Narrative.jsx` (`Whisper`) · `content/fast-implication/*`

## Batasan & pertanyaan terbuka

- Di arena, bisikan masih muncul di dalam kartu modul keputusan lain (bukan modul berdiri sendiri).
