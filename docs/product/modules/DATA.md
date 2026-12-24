---
created: 2026-11-10
last_updated: 2026-11-10
version: 1
sources:
  - name: "Data"
    url: https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354411/Data
    confluence_version: 3
---

# Instrumen Meja — Data

Lab: `/lab?m=data`. Modul ini memakai komponen yang sudah berjalan di arena, dibungkus adaptor yang menerima skema Confluence dan menghasilkan keluaran Confluence.

## Peran & mekanisme

Output yang menampilkan state, perubahan, perbandingan, atau nilai arena sebagai konteks keputusan modul lain.

## Analisis

Dipertimbangkan: (1) dashboard banyak grafik — informatif tetapi berat dibaca; (2) satu angka besar — ringan tetapi kehilangan tren; (3) **instrumen di meja**: satu instrumen per data point (angka besar, garis, batang, tabel) dengan label keadaan bersemantik warna, bisa diketuk untuk sumber dan kesegaran. Dipilih (3) karena paling rendah beban kognitif. Ini adaptor atas `stage/Readout.jsx` yang sudah ada di arena, ditambah `state_label`, `source`, `freshness`, `visibility_rule`.

## Desain

- **Anatomi:** grid instrumen; tiap instrumen menampilkan judul, label keadaan berdenyut, dan visual satu seri.
- **Gestur:** ketuk untuk membuka sumber, kesegaran, dan catatan; "Lanjut" untuk mengakui.
- **Koreografi:** instrumen masuk berurutan.
- **Ponsel:** satu kolom.

## Kontrak paket konten

```js
{ id, module: 'data', label, kicker, title, context, display_mode?, visibility_rule: 'all' | 'partial',
  data_points: [{ id, title, display_mode: 'metric' | 'line_chart' | 'bar_chart' | 'table' | 'meter',
                  value?, delta?, unit?, series?: [{ label, value }], rows?, columns?,
                  state_label: 'stable' | 'warning' | 'critical' | 'unknown' | 'predicted',
                  source: 'arena' | 'ai' | 'simulation' | 'history', freshness, note?, hidden? }] }
```

## Keluaran

```json
{ "module_type": "data", "feature_type": "data",
  "action_data": { "displayed_data_ids": ["signup", "burn"], "display_mode": "custom", "user_interacted": true },
  "captured_at": "…" }
```

## Contoh konten di repo

| Paket | Domain |
| --- | --- |
| `data-platform` | Placeholder |
| `data-startup` | Metrik mingguan startup |
| `data-sungai` | Siaga banjir BPBD |

## Peta kode

`modules/data/Surface.jsx` · `stage/Readout.jsx` · `content/data/*`

## Batasan & pertanyaan terbuka

- Mode `map` dan `timeline` dari Confluence belum punya instrumen sendiri.
- Di arena, data masih dirender oleh `Readout` langsung sebagai instrumen samping.
