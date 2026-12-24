---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Adjustable Bar"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288858/Adjustable+Bar
    confluence_version: 3
---

# Meja Pembagian — Adjustable Bar

Lab: `/lab?m=adjustable-bar`. Modul ini memakai komponen yang sudah berjalan di arena, dibungkus adaptor yang menerima skema Confluence dan menghasilkan keluaran Confluence.

## Peran & mekanisme

Input berbasis jumlah: pemain menakar nilai, proporsi, intensitas, atau distribusi sumber daya. Pertanyaannya "berapa banyak", bukan "yang mana". Primitive: variabel → atur → lihat akibat → konfirmasi.

## Analisis

Tiga konsep ditimbang: (1) slider per variabel, paling mudah tetapi terasa seperti formulir; (2) kenop/dial ala mixing desk, taktil tetapi sulit dibandingkan antar-pos; (3) **satu bar terbagi dengan pembatas yang ditarik** — setiap tarikan memindahkan nilai dari satu pos ke pos sebelahnya, sehingga trade-off terlihat secara fisik. Konsep (3) dipakai karena sudah teruji di arena (`decisions/SplitBar.jsx`) dan paling jelas untuk `budget_rule` bertipe jumlah. Modul ini adalah **adaptor**: memetakan skema Confluence ke bar yang sudah ada.

## Desain

- **Anatomi:** judul serif + konteks, bar terbagi warna per pos dengan label dan petunjuk akibat, nilai mono, tombol tahan di zona jempol.
- **Gestur:** tarik pembatas; ketuk pos untuk fokus; tahan untuk memutuskan.
- **State:** belum disentuh (tombol tahan terkunci), sedang ditarik (ramalan dikirim ke arena lewat `onPreview`), zona tegang/kritis (catatan di bawah tombol).
- **Ponsel:** bar memenuhi lebar, pembatas bertarget sentuh besar.
- **Aksesibilitas:** pembatas dapat difokus dan digeser dengan panah.

## Kontrak paket konten

```js
{ id, module: 'adjustable-bar', label, kicker, title, context, prompt,
  unit, budget_rule: { type: 'sum', limit }, effect_curve: 'linear' | 'diminishing' | 'exponential_risk' | 'custom',
  variables: [{ id, label, hint, min, max, step, default, unit?, thresholds?: { tense: [lo, hi], critical: [lo, hi] } }] }
```
Payload arena lama (`bars`, `mode`, `total`) tetap diterima.

## Keluaran

```json
{ "module_type": "adjustable_bar", "feature_type": "adjustable_bar",
  "action_data": { "values": [{ "variable_id": "marketing", "value": 400, "unit": "jt" }], "budget_valid": true, "threshold_warnings": [{ "variable_id": "reserve", "zone": "tense" }], "confirmed": true },
  "captured_at": "…" }
```

## Contoh konten di repo

| Paket | Domain |
| --- | --- |
| `adjustable-bar-platform` | Placeholder |
| `adjustable-bar-startup` | Anggaran kuartal startup (sama dengan beat Runway) |
| `adjustable-bar-rumahsakit` | Perawat jaga shift malam |

## Peta kode

`modules/adjustable-bar/Surface.jsx` (adaptor `toBars`, `outputOf`) · `decisions/SplitBar.jsx` (bar terbagi) · `content/adjustable-bar/*`

## Batasan & pertanyaan terbuka

- `effect_curve` belum mengubah bentuk ramalan; ramalan dihitung oleh arena (`forecast`).
- Mode bebas (tanpa `budget_rule`) memakai bar yang sama tanpa penyesuaian otomatis.
