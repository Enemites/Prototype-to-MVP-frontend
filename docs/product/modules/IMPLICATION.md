---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Implication"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354432/Implication
    confluence_version: 6
---

# Riak Akibat — Implication

Lab: `/lab?m=implication`. Modul ini memakai komponen yang sudah berjalan di arena, dibungkus adaptor yang menerima skema Confluence dan menghasilkan keluaran Confluence.

## Peran & mekanisme

Output yang menunjukkan konsekuensi nyata dari action yang sudah dikonfirmasi, agar pemain melihat hubungan keputusan → perubahan → tekanan berikutnya.

## Analisis

Dipertimbangkan: (1) paragraf narasi — hangat tetapi lambat; (2) tabel sebelum/sesudah — jelas tetapi kering; (3) **riak**: rantai sebab yang dimainkan satu per satu, lalu angka yang bergerak, lalu tingkat dan sifat pemulihan, lalu kartu "tekanan berikutnya". Dipilih (3), adaptor atas `Outcome` di `stage/Narrative.jsx` yang sudah dipakai arena, ditambah `severity`, `reversibility`, `follow_up_pressure`.

## Desain

- **Koreografi:** judul → rantai (berjeda 0,28 dtk per mata rantai) → chip variabel ▲/▼ → alasan → chip tingkat dan pemulihan → kartu krem tekanan berikutnya.
- **Gestur:** "Lanjut" (atau Enter/spasi) untuk mengakui.
- **Ponsel:** rantai membungkus ke baris berikutnya.

## Kontrak paket konten

```js
{ id, module: 'implication', label, kicker, source_action: { id, label }, headline, why,
  causal_chain: [string], affected_variables: [{ id, label, value, delta, min?, max?, unit?, good: 'up' | 'down' }],
  severity: 'low' | 'medium' | 'high' | 'critical', reversibility: 'reversible' | 'partial' | 'irreversible', follow_up_pressure }
```

## Keluaran

```json
{ "module_type": "implication", "feature_type": "implication",
  "action_data": { "source_action_id": "b2_promo", "affected_variables": ["traction", "runway"], "severity": "high", "reversible": false, "displayed": true },
  "captured_at": "…" }
```

## Contoh konten di repo

| Paket | Domain |
| --- | --- |
| `implication-platform` | Placeholder |
| `implication-startup` | Setelah perang harga |
| `implication-kesehatan` | Setelah menarik perawat ke IGD |

## Peta kode

`modules/implication/Surface.jsx` · `stage/Narrative.jsx` (`Outcome`) · `content/implication/*`

## Batasan & pertanyaan terbuka

- `reversible` di keluaran bernilai true hanya untuk `reversibility: "reversible"`; nilai `partial` dicatat sebagai false.
- Di arena, akibat tetap dirender oleh layar Outcome yang sama.
