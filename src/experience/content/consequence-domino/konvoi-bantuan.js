// CONTENT (example) · Disaster-relief logistics — rerouting an aid convoy.
// Pure data: names, rules, explanations. The platform draws everything.

export default {
  id: 'consequence-domino-konvoi-bantuan',
  module: 'consequence-domino',
  label: 'Logistik bencana',
  kicker: 'Logistik · tanggap darurat banjir',
  title: 'Konvoi lewat jalur gunung. Apa akibatnya?',
  prompt: 'Jembatan utama putus, jadi 12 truk bantuan memutar lewat pegunungan.',

  quiz: true,
  chain_length: 4,

  source_action: {
    id: 'reroute_convoy',
    kicker: 'Keputusan',
    label: 'Truk lewat jalur gunung',
    detail: 'Jarak bertambah 140 km, tanjakan panjang, satu jalur untuk dua arah.',
  },
  domino_cards: [
    { id: 'delay_rises', kicker: 'Waktu', label: 'Truk telat 9 jam', detail: 'Konvoi tertahan di tanjakan dan antre bergantian di jalur satu arah.' },
    { id: 'fuel_drops', kicker: 'BBM', label: 'Solar habis lebih cepat', detail: 'Truk bermuatan penuh menanjak; konsumsi naik hampir dua kali.' },
    { id: 'donor_surge', kicker: 'Donasi', label: 'Donasi melonjak', detail: 'Berita banjir viral pada hari yang sama.' },
    { id: 'water_short', kicker: 'Posko', label: 'Air di posko menipis', detail: 'Stok air di Posko Lembah turun di bawah kebutuhan satu hari.' },
    { id: 'bridge_fixed', kicker: 'Jembatan', label: 'Jembatan cepat diperbaiki', detail: 'Tim zeni memasang jembatan bailey.' },
    { id: 'airdrop_called', kicker: 'Udara', label: 'Helikopter air dipanggil', detail: 'Posko meminta pasokan air lewat udara untuk menutup celah sampai konvoi tiba.' },
  ],

  hidden_rule: {
    expected_order: ['fuel_drops', 'delay_rises', 'water_short', 'airdrop_called'],
    why: {
      fuel_drops: 'Muatan penuh di tanjakan panjang menguras solar.',
      delay_rises: 'Truk harus berhenti mengisi dan antre di jalan sempit.',
      water_short: 'Selama truk belum datang, posko terus memakai air.',
      airdrop_called: 'Cuma dari udara air bisa sampai lebih dulu.',
      donor_surge: 'Donasi memang naik, karena beritanya.',
      bridge_fixed: 'Jembatannya diperbaiki tim lain, dan baru minggu depan.',
    },
  },

  impact_summary: {
    kicker: 'Hari ke-2',
    title: 'Bantuan sampai pukul empat pagi',
    text: 'Konvoi sampai di Posko Lembah pukul 04.10. Dua sorti helikopter menutup celah air; anggaran BBM minggu ini habis di hari ketiga.',
    chips: [
      { label: 'Telat', delta: '9 jam', tone: 'bad' },
      { label: 'Solar', delta: '−38%', tone: 'bad' },
      { label: 'Warga terbantu', delta: '2.400', tone: 'good' },
    ],
  },
  after: [
    { id: 'pas', if: { 'summary.missed': 0 }, tone: 'good', say: 'Kamu melihat helikopternya sejak truk pertama berbelok.', why: 'Satu jembatan putus berakhir jadi soal air minum.' },
    { id: 'hampir', if: { 'summary.missed': { max: 2 } }, tone: 'mixed', say: 'Kamu hampir melihat semuanya sebelum terjadi.', why: 'Satu jembatan putus berakhir jadi soal air minum.' },
    { id: 'kejutan', tone: 'mixed', say: 'Rantainya berbelok ke tempat yang tidak terduga.', why: 'Satu jembatan putus berakhir jadi soal air minum.' },
  ],
};
