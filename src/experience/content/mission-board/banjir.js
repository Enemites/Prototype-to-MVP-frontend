// CONTENT · humanitarian logistics mission (spatial / supply chain).

export default {
  id: 'mission-board-banjir',
  module: 'mission-board',
  label: 'Koridor bantuan',
  module_type: 'visual_mission_board',
  kicker: 'Logistik · tanggap bencana',
  title: 'Bagaimana obat sampai ke Posko Lembah?',
  prompt: 'Banjir memutus jalan utama, dan obatnya harus tiba sebelum gelap. Kamu sempat tiga langkah.',
  parameters: {
    max_moves: 3,
    min_moves: 1,
    ground: 'terrain',
  },
  content: {
    mission: 'Pasokan posko ≥ 50 tanpa kehilangan konvoi.',
    ask: {
      title: 'Jembatan Kali retak.',
      body: 'Satu-satunya jembatan ke lembah retak di pilar tengah. Konvoi 1 menunggu perintah di gudang.',
      focus_id: 'bridge-crack',
    },
    pressure: [
      { id: 'risk', label: 'Risiko koridor', short: 'risiko', value: 64, max: 100, better: 'low', limit: 45 },
      { id: 'supply', label: 'Pasokan posko', short: 'pasokan', value: 32, max: 100, better: 'high', limit: 50 },
    ],
    zones: [
      { id: 'gudang', label: 'Gudang Kabupaten', ground: 'yard', hint: 'Titik muat' },
      { id: 'pesisir', label: 'Jalan Pesisir', ground: 'road', hint: 'Jalan memutar, 2 jam' },
      { id: 'kali', label: 'Jembatan Kali', ground: 'water', hint: 'Jalan pintas, 40 menit' },
      { id: 'lembah', label: 'Posko Lembah', ground: 'field', hint: '1.200 pengungsi' },
    ],
    actors: [
      { id: 'konvoi-1', label: 'Konvoi 1', role: 'truk obat · 6 ton', zone_id: 'gudang', skin: 'vehicle', side: 'own' },
      { id: 'konvoi-2', label: 'Konvoi 2', role: 'truk air bersih', zone_id: 'pesisir', skin: 'vehicle', side: 'own' },
      { id: 'pantau', label: 'Pos Pantau Cuaca', role: 'radar hujan', zone_id: 'pesisir', skin: 'station', side: 'neutral' },
      { id: 'sar', label: 'Tim SAR', role: '12 orang · perahu', zone_id: 'kali', skin: 'team', side: 'own' },
      { id: 'posko', label: 'Posko Kesehatan', role: 'dokter jaga', zone_id: 'lembah', skin: 'hq', side: 'own' },
      { id: 'warga', label: 'Warga Lembah', role: 'pengungsi', zone_id: 'lembah', skin: 'crowd', side: 'neutral' },
    ],
    signals: [
      { id: 'bridge-crack', label: 'Jembatan retak', kind: 'blocker', zone_id: 'kali', severity: 3, detail: 'Retak di pilar tengah. Truk 6 ton berisiko tinggi melintas tanpa penguatan.' },
      {
        id: 'storm',
        label: 'Hujan lebat',
        kind: 'pending',
        actor_id: 'konvoi-2',
        severity: 3,
        eta: 2,
        detail: 'Radar: sel hujan lebat tiba di pesisir dalam dua langkah. Jalan pesisir bisa tergenang.',
        on_land: { delta: { risk: 12, supply: -6 }, down: 'konvoi-2', text: 'Hujan lebat: Konvoi 2 terjebak genangan di pesisir.' },
      },
      { id: 'meds-low', label: 'Stok obat menipis', kind: 'warning', actor_id: 'posko', severity: 2, detail: 'Antibiotik cukup untuk 6 jam. Diare mulai menyebar.' },
      { id: 'kebun', label: 'Jalan kebun?', kind: 'clue', zone_id: 'lembah', severity: 1, hidden: true, detail: 'Warga menyebut jalan kebun sawit dari gudang. Truk kecil bisa lewat.' },
    ],
    tokens: [
      { id: 'sandbag', label: 'Karung Pasir', glyph: 'boxes', count: 2, hint: 'Penguat & tanggul' },
      { id: 'scout', label: 'Pemandu Lokal', glyph: 'pin', count: 1, hint: 'Membaca medan' },
      { id: 'medkit', label: 'Muatan Medis', glyph: 'health', count: 1, hint: 'Obat via perahu SAR' },
    ],
    links: [
      { id: 'r-kali', from: 'konvoi-1', to: 'sar', label: 'jalan pintas' },
      { id: 'r-pesisir', from: 'konvoi-2', to: 'posko', label: 'jalan memutar' },
      { id: 'r-kebun', from: 'konvoi-1', to: 'warga', label: 'jalan kebun', hidden: true },
    ],
    actions: [
      { id: 'sand-bridge', verb: 'assign_token', token: 'sandbag', on: 'bridge-crack', label: 'Perkuat pilar dengan karung pasir', delta: { risk: -14 }, resolves: ['bridge-crack'], text: 'Pilar diperkuat; jembatan bisa dilintasi pelan.' },
      { id: 'sar-bridge', verb: 'validate', on: 'bridge-crack', label: 'Minta SAR uji beban jembatan', delta: { risk: -8, supply: -2 }, resolves: ['bridge-crack'], text: 'SAR menguji jembatan dengan beban ringan.' },
      { id: 'send-k1', verb: 'move', on: 'konvoi-1', move_to: 'lembah', label: 'Kirim Konvoi 1 lewat jembatan', delta: { supply: 22, risk: 10 }, text: 'Konvoi 1 melintasi Jembatan Kali.' },
      { id: 'reroute-k1', verb: 'reroute', on: 'konvoi-1', move_to: 'pesisir', label: 'Alihkan Konvoi 1 ke pesisir', delta: { supply: 6, risk: 2 }, text: 'Konvoi 1 mengambil jalan memutar.' },
      { id: 'shelter-k2', verb: 'protect', on: 'konvoi-2', label: 'Tambatkan Konvoi 2 di dataran tinggi', delta: { supply: -4 }, text: 'Konvoi 2 berlindung; hujan hanya memperlambat.' },
      { id: 'dike', verb: 'block', token: 'sandbag', on: 'pesisir', label: 'Tanggul karung di pesisir', delta: { risk: -6 }, text: 'Tanggul darurat menahan genangan.' },
      { id: 'boat-meds', verb: 'assign_token', token: 'medkit', on: 'meds-low', label: 'Kirim obat lewat perahu SAR', delta: { supply: 14, risk: 4 }, resolves: ['meds-low'], text: 'Perahu SAR membawa antibiotik ke posko.' },
      { id: 'ask-locals', verb: 'reveal', token: 'scout', on: 'kebun', label: 'Tanya pemandu lokal', delta: { supply: 2 }, reveals: ['kebun', 'r-kebun'], text: 'Pemandu memastikan: jalan kebun bisa dilalui truk kecil.' },
      { id: 'open-kebun', verb: 'route', on: 'kebun', label: 'Buka jalan kebun', delta: { supply: 16, risk: -6 }, resolves: ['kebun'], text: 'Truk kecil mulai lewat jalan kebun.' },
      { id: 'raise-bpbd', verb: 'escalate', on: 'storm', label: 'Minta BPBD tutup jalan pesisir', delta: { risk: -4, supply: -6 }, resolves: ['storm'], text: 'BPBD menutup jalan pesisir; Konvoi 2 diam aman.' },
    ],
  },
  rules: {
    objectives: [
      { id: 'o-ask', kind: 'act_on', target: 'bridge-crack', label: 'Putuskan soal jembatan', required: true },
      { id: 'o-supply', kind: 'pressure', pressure: 'supply', min: 50, label: 'Pasokan posko paling rendah 50' },
      { id: 'o-keep', kind: 'keep', target: 'konvoi-2', label: 'Konvoi 2 tidak terjebak' },
    ],
  },
  after: [
    { id: 'terjebak', if: { 'board_result.actors_down': { has: 'konvoi-2' } }, tone: 'bad', say: 'Konvoi 2 terjebak genangan sampai pagi.', why: 'Hujan tiba saat truknya masih di jalan pesisir.' },
    { id: 'kebun', if: { 'board_result.resolved_signal_ids': { has: 'kebun' } }, tone: 'good', say: 'Truk kecil lewat kebun sawit tiap setengah jam.', why: 'Posko tidak lagi bergantung pada satu jembatan yang retak.' },
    { id: 'sampai', if: { 'board_result.pressure_after.supply': { min: 50 }, 'board_result.pressure_after.risk': { max: 45 } }, tone: 'good', say: 'Obat tiba sebelum gelap, dan jembatannya bertahan.', why: 'Kamu memastikan jalannya aman dulu, baru mengirim muatan berat.' },
    { id: 'jembatan', if: { 'board_result.pressure_after.supply': { min: 50 } }, tone: 'mixed', say: 'Obat tiba. Jembatannya tidak bisa dipakai lagi.', why: 'Truk enam ton melintas sebelum pilarnya cukup kuat.' },
    { id: 'kurang', tone: 'bad', say: 'Obat yang tiba hanya cukup sampai subuh.', why: 'Jalannya sudah diurus, tetapi muatan yang berangkat belum cukup untuk 1.200 orang.' },
  ],
};
