// PLATFORM · manifest of the Adjustable Bar module (adapter over the arena split bar).
import platform from '../../content/adjustable-bar/platform';
import startup from '../../content/adjustable-bar/startup';
import rumahsakit from '../../content/adjustable-bar/rumahsakit';

export default {
  id: 'adjustable-bar',
  order: 25,
  kind: 'input',
  status: 'defined',
  types: ['adjustable_bar'],
  label: 'Adjustable Bar',
  name: 'Meja Pembagian',
  summary: 'Geser batasnya untuk membagi anggaran atau tenaga. Akibat tiap bagian terlihat sambil kamu menggeser.',
  confluence: { title: 'Adjustable Bar', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288858/Adjustable+Bar' },
  doc: 'docs/product/modules/ADJUSTABLE_BAR.md',
  dock: true,
  platform: [
    'Bar terbagi dengan pembatas yang ditarik (bukan slider form); pos lain menyesuaikan bila ada budget_rule',
    'Akibat tiap pos tampil langsung di bawah bar; ramalan ke arena saat menarik',
    'Zona tegang/kritis dari thresholds; peringatan di tombol tahan',
    'Keluaran sesuai skema adjustable_bar (values, budget_valid, threshold_warnings)',
  ],
  content: ['Variabel: label, petunjuk akibat, min/max/step, nilai awal', 'Satuan, budget_rule (sum + limit), thresholds, effect_curve', 'Judul, konteks, kalimat perintah'],
  packs: [platform, startup, rumahsakit],
  load: () => import('./Surface.jsx'),
};
