// PLATFORM · manifest of the Data module (adapter over the arena readouts).
import platform from '../../content/data/platform';
import startup from '../../content/data/startup';
import sungai from '../../content/data/sungai';

export default {
  id: 'data',
  order: 40,
  kind: 'output',
  status: 'defined',
  types: ['data'],
  label: 'Data',
  name: 'Instrumen Meja',
  summary: 'Baca satu gambar data, lalu jawab satu pertanyaan tentangnya.',
  confluence: { title: 'Data', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354411/Data' },
  doc: 'docs/product/modules/DATA.md',
  platform: ['Instrumen per data point: angka besar, garis, batang, atau tabel; satu seri per instrumen', 'Label keadaan (stabil, waspada, kritis, belum pasti, ramalan) dengan warna semantik', 'Ketuk untuk melihat sumber dan kesegaran; "Lanjut" sebagai pengakuan', 'Keluaran sesuai skema data (displayed_data_ids, display_mode, user_interacted)'],
  content: ['Data point: judul, mode tampil, nilai/seri, satuan, delta', 'state_label, source, freshness, catatan', 'visibility_rule, judul, konteks'],
  packs: [platform, startup, sungai],
  load: () => import('./Surface.jsx'),
  loadNext: () => import('./Next.jsx'), // Lab only, until it is approved for the arena
};
