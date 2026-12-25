// PLATFORM · manifest of the Stake Wager module (read by the registry).
import platform from '../../content/stake-wager/platform';
import maritim from '../../content/stake-wager/maritim';
import riset from '../../content/stake-wager/riset';

export default {
  id: 'stake-wager',
  order: 22,
  kind: 'input',
  status: 'experimental',
  types: ['stake_wager'],
  label: 'Stake Wager',
  name: 'Meja Taruhan',
  summary: 'Seberapa yakin kamu? Makin tinggi kamu memasang, makin besar untung dan ruginya.',
  confluence: { title: 'Stake Wager', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223463/Stake+Wager' },
  doc: 'docs/product/modules/STAKE_WAGER.md',
  platform: [
    'Meja taruhan: kain hijau botol dalam bingkai kayu di bawah satu lampu, pita level dicetak emas',
    'Satu gestur: dorong tumpukan chip ke depan. Jarak = keyakinan, pita = level taruhan (pengali), tinggi tumpukan = risk budget',
    'Ketuk pita untuk melompat; panah / PageUp / PageDown / Home / End untuk keyboard; detent bunyi + getar saat melewati pita',
    'Ramalan langsung: tumpukan "jika benar" dan "jika salah", nilai harapan pada keyakinanmu, garis impas putus-putus biru',
    'Peringatan kalibrasi saat keyakinan di bawah garis impas level yang dipilih',
    'Chip alasan (opsional / wajib) dari konten; tidak ada kolom teks sebagai interaksi utama',
    'Pasang: tumpukan dihentak, cap "Dipasang", nilai terkunci; skor tidak diubah (data kalibrasi)',
    'Mode dok arena: kain + untung-rugi saja, onChange/onPreview tanpa tombol sendiri',
  ],
  content: [
    'Pertanyaan, kicker, judul, keputusan yang dipertaruhkan (decision)',
    'evidence: bukti beserta kekuatannya (kuat / sedang / lemah / melawan)',
    'stake_options: label, rentang keyakinan, rentang risk budget, reward_multiplier, penalty_multiplier',
    'risk_budget: nama sumber daya, satuan, batas; confidence: batas & titik awal',
    'justification: daftar alasan, wajib atau tidak; timing (sebelum/sesudah keputusan), revisable',
  ],
  packs: [platform, maritim, riset],
  load: () => import('./Surface.jsx'),
  loadNext: () => import('./Next.jsx'), // Lab only, until it is approved for the arena
  dock: true,
};
