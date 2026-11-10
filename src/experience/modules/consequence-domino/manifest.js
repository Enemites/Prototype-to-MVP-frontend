// PLATFORM · manifest of the Consequence Domino module (read by the registry).
import platform from '../../content/consequence-domino/platform';
import demoScope from '../../content/consequence-domino/demo-scope';
import konvoi from '../../content/consequence-domino/konvoi-bantuan';

export default {
  id: 'consequence-domino',
  order: 30,
  kind: 'input',
  status: 'experimental',
  types: ['consequence_domino'],
  label: 'Consequence Domino',
  name: 'Rantai Domino',
  summary: 'Ramal reaksi berantai sebuah keputusan: tegakkan domino akibat, pin sambungan yang kamu yakini, lalu jatuhkan domino pertama dan lihat rantai yang sebenarnya.',
  confluence: { title: 'Consequence Domino', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223485/Consequence+Domino' },
  doc: 'docs/product/modules/CONSEQUENCE_DOMINO.md',
  platform: [
    'Meja kayu di bawah satu lampu: domino pertama berlapis lak (sumber), alur ceruk bernomor, pelat "akhir rantai" yang tertutup sampai rantai jatuh',
    'Domino tulang krem dengan sisi 3/4; posisi di alur dilukis sebagai pip di separuh bawah',
    'Gestur: ketuk = tegakkan di ceruk berikutnya · seret = taruh/tukar di ceruk mana pun · ketuk domino di alur = kembali ke meja · ← → memindah',
    'Pin kuningan di tiap sambungan = causal_link ("yakin A menyebabkan B"); keyakinan rantai dibaca dari pin',
    'Tahan untuk menjatuhkan domino pertama: rantai sebenarnya berjalan domino demi domino — hijau tepat, kuning posisi lain, oranye tak didukung (terdorong), kenyataan tertulis di bawah tiap ceruk',
    'Lencana sambungan: kuat · terbalik · ada yang terlewat · tak didukung · pin patah',
    'Laporan rantai sebenarnya dengan alasan per langkah, akibat terlewat, dan kalibrasi keyakinan vs ketepatan',
    'Umpan balik parsial opsional: pengecoh yang ditegakkan goyah sebelum komit',
    'Ponsel: alur vertikal, meja domino di zona ibu jari tepat di atas tombol tahan',
  ],
  content: [
    'Kicker, judul, pertanyaan pembuka',
    'source_action: keputusan/peristiwa yang memulai rantai',
    'domino_cards: akibat benar + pengecoh (diacak), kicker, label, detail, tag',
    'chain_length, partial_feedback',
    'hidden_rule: expected_order dan why (alasan tiap langkah & mengapa pengecoh tak didukung)',
    'impact_summary: judul, teks, chip dampak di ujung rantai',
  ],
  packs: [platform, demoScope, konvoi],
  load: () => import('./Surface.jsx'),
};
