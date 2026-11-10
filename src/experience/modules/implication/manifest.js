// PLATFORM · manifest of the Implication module (adapter over the arena outcome).
import platform from '../../content/implication/platform';
import startup from '../../content/implication/startup';
import kesehatan from '../../content/implication/kesehatan';

export default {
  id: 'implication',
  order: 42,
  kind: 'output',
  status: 'defined',
  types: ['implication'],
  label: 'Implication',
  name: 'Riak Akibat',
  summary: 'Akibat nyata setelah keputusan: rantai sebab, variabel yang bergerak, tingkat, dan tekanan berikutnya.',
  confluence: { title: 'Implication', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354432/Implication' },
  doc: 'docs/product/modules/IMPLICATION.md',
  platform: ['Rantai sebab → akibat yang dimainkan satu per satu', 'Variabel yang berubah dengan arah dan besar perubahan', 'Tingkat (ringan–kritis) dan sifat pemulihan', 'Kartu krem "tekanan berikutnya"; "Lanjut" sebagai pengakuan', 'Keluaran sesuai skema implication'],
  content: ['source_action, headline, causal_chain', 'affected_variables (nilai, delta, arah baik)', 'severity, reversibility, follow_up_pressure, why'],
  packs: [platform, startup, kesehatan],
  load: () => import('./Surface.jsx'),
};
