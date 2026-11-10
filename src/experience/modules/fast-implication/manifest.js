// PLATFORM · manifest of the Fast Implication module (adapter over the arena whisper).
import platform from '../../content/fast-implication/platform';
import keamanan from '../../content/fast-implication/keamanan';
import pertanian from '../../content/fast-implication/pertanian';

export default {
  id: 'fast-implication',
  order: 43,
  kind: 'output',
  status: 'defined',
  types: ['fast_implication'],
  label: 'Fast Implication',
  name: 'Bisikan',
  summary: 'Petunjuk singkat akibat sebelum memutuskan: arah, bukan jawaban.',
  confluence: { title: 'Fast Implication', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223361/Fast+Implication' },
  doc: 'docs/product/modules/FAST_IMPLICATION.md',
  platform: ['Bisikan muncul saat kartu diangkat (sebelum konfirmasi), bergaya catatan serif bertanda ◆', 'Tingkat petunjuk (aman–kritis), cakupan, dan keyakinan', 'Mencatat apakah pemain berubah pikiran setelah bisikan', 'Keluaran sesuai skema fast_implication'],
  content: ['pending_actions: label, deskripsi, predicted_effect (tanpa spoiler)', 'severity_hint, confidence, scope', 'non_spoiler_rule, judul, konteks'],
  packs: [platform, keamanan, pertanian],
  load: () => import('./Surface.jsx'),
};
