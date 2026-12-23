// CONTENT (example) · Disaster-relief logistics — rerouting an aid convoy.
// Pure data: names, rules, explanations. The platform draws everything.

export default {
  id: 'consequence-domino-konvoi-bantuan',
  module: 'consequence-domino',
  label: 'Logistik bencana',
  kicker: 'Logistik · tanggap darurat banjir',
  title: 'Konvoi lewat jalur gunung. Apa akibatnya?',
  prompt: 'Jembatan utama putus, jadi 12 truk bantuan memutar lewat pegunungan. Susun lima akibatnya. Domino yang tidak tersambung akan goyah.',

  chain_length: 5,
  partial_feedback: true,

  source_action: {
    id: 'reroute_convoy',
    kicker: 'Keputusan',
    label: 'Alihkan konvoi ke jalur gunung',
    detail: 'Jarak bertambah 140 km, tanjakan panjang, satu jalur untuk dua arah.',
  },
  domino_cards: [
    { id: 'delay_rises', kicker: 'Waktu', label: 'Tiba 9 jam lebih lambat', detail: 'Konvoi tertahan di tanjakan dan antre bergantian di jalur satu arah.' },
    { id: 'fuel_drops', kicker: 'BBM', label: 'Solar habis lebih cepat', detail: 'Truk bermuatan penuh menanjak; konsumsi naik hampir dua kali.' },
    { id: 'donor_surge', kicker: 'Donasi', label: 'Donasi online melonjak', detail: 'Berita banjir viral pada hari yang sama.' },
    { id: 'reserve_depot', kicker: 'Depo', label: 'Depo cadangan harus dibuka', detail: 'Titik isi ulang di Kota Atas dibuka darurat untuk truk dan genset posko.' },
    { id: 'water_short', kicker: 'Posko', label: 'Air bersih posko menipis', detail: 'Stok air di Posko Lembah turun di bawah kebutuhan satu hari.' },
    { id: 'bridge_fixed', kicker: 'Jembatan', label: 'Jembatan cepat diperbaiki', detail: 'Tim zeni memasang jembatan bailey.' },
    { id: 'airdrop_called', kicker: 'Udara', label: 'Helikopter air diminta', detail: 'Posko meminta pasokan air lewat udara untuk menutup celah sampai konvoi tiba.' },
  ],

  hidden_rule: {
    expected_order: ['fuel_drops', 'delay_rises', 'reserve_depot', 'water_short', 'airdrop_called'],
    why: {
      fuel_drops: 'Tanjakan panjang dengan muatan penuh langsung menguras solar. Akibat pertama yang terukur.',
      delay_rises: 'Truk harus berhenti hemat bahan bakar dan bergantian di jalur sempit; jadwal mundur sembilan jam.',
      reserve_depot: 'Solar menipis dan jarak bertambah: tanpa depo cadangan, konvoi tidak sampai.',
      water_short: 'Selama konvoi tertahan, posko terus memakai air. Stok jatuh di bawah satu hari.',
      airdrop_called: 'Celah air hanya bisa ditutup dari udara sampai truk tiba.',
      donor_surge: 'Donasi memang naik, tetapi penyebabnya liputan berita.',
      bridge_fixed: 'Perbaikan jembatan adalah keputusan lain; ia tidak ditimbulkan oleh pengalihan.',
    },
  },

  impact_summary: {
    kicker: 'Hari ke-2',
    title: 'Bantuan tiba, dengan biaya',
    text: 'Konvoi sampai di Posko Lembah pukul 04.10. Dua sorti helikopter menutup celah air; anggaran BBM minggu ini habis di hari ketiga.',
    chips: [
      { label: 'Waktu tiba', delta: '+9 jam', tone: 'bad' },
      { label: 'Stok BBM', delta: '−38%', tone: 'bad' },
      { label: 'Warga terlayani', delta: '2.400', tone: 'good' },
    ],
  },
};
