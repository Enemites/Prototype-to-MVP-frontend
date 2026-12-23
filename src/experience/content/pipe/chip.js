// CONTENT (example) · closing timing on the datapath of a small RISC-V IoT SoC.
// Three kinds of net cross the block: data (input pad → input register / SRAM
// → ALU → output register / comparator → output pins), clock (PLL → clock-tree
// buffer → clock gate → leaf inverter → 2,048 flip-flops) and power (always-on
// LDO → the VDD_CORE strap). Velocity reads as timing (slack, propagation), purity
// as signal integrity, volume as drive current, capacity as fan-out / drive,
// the budget as the block's power envelope. Drawn on the platform's
// `schematic` motif: symbols with pins on an IC layout canvas, Manhattan nets.

export default {
  id: 'pipe-chip',
  module: 'pipe',
  label: 'Desain sirkuit chip',
  kicker: 'Desain sirkuit chip · timing closure',
  title: 'NX-R1: tutup timing datapath sebelum ECO freeze',
  brief: 'Chip sensor ini harus selesai malam ini. Jaga sinyalnya sampai ke setiap pin tepat waktu.',
  seed: 41,
  motif: 'schematic',
  // title block of the sheet and the timing corner; the platform draws the canvas
  design: { name: 'NX-R1 · core_dp', process: '22 nm ULP', rev: 'B1', corner: 'SS · 0,72 V · 125 °C', sheet: '3/7' },
  // slack shown on nets: (arrival − required) × scale, in ps; propagation per lag step
  timing: { unit: 'ps', scale: 120, step: 21 },
  mission: 'Sampaikan sinyal ke setiap pin sebelum 22.00.',
  zones: { source: 'Pad & PLL', middle: ['Register & clock', 'Datapath', 'Retiming'], sink: 'Pin keluaran' },
  // the hero needle speaks the domain: delivered velocity → the clock the block closes at
  gauge: {
    label: 'Fmax tercapai',
    from: 'velocity',
    base: 0,
    scale: 1.72,
    unit: 'GHz',
    decimals: 2,
    lo: 0.8,
    hi: 2.2,
    left: 'LAMBAT',
    right: 'TARGET',
    bands: [
      [0.8, 1.3, '#ff5b1f'],
      [1.3, 1.5, '#ffc24b'],
      [1.5, 2.2, '#62ffb6'],
    ],
  },
  verdicts: { good: 'Timing tertutup. ECO freeze tanpa waiver.', mixed: 'ECO freeze jalan, dengan waiver timing.', bad: 'ECO freeze ditunda: timing gagal.' },
  coach: [
    { k: 'Jarum Fmax', v: 'Clock tertinggi yang lolos di semua pin. Hijau = 1,50 GHz ke atas.' },
    { k: 'Pin & probe', v: 'Tiap pin keluaran punya probe gelombang. Gelombang penuh = pin terlayani; gelembung memberi tahu yang kurang: drive, timing, atau integritas sinyal.' },
    { k: 'Net', v: 'Data, clock, dan daya punya warna lapisan sendiri. Lebar kawat = drive, /32 = lebar bus, pulsa kotak = sinyal yang lewat. Label ps = slack: merah berarti telat. Lonjakan glitch = integritas turun; pendar oranye = panas.' },
    { k: 'Tangan', v: 'Tarik net dari pin kanan sebuah simbol, tahan untuk upsize driver, sayat untuk memutus, seret kartu ke net untuk menyisipkan sel.' },
  ],
  // 14.00 → 22.00, four minutes a step
  clock: { format: 'time', start: 840, per: 4 },
  duration: 120,
  budget: 1000,
  vocab: {
    flow: 'Sinyal',
    volume: 'Drive',
    velocity: 'Timing',
    purity: 'Integritas sinyal',
    unit: 'mA',
    scale: 4,
    budget: 'Anggaran daya',
    budgetUnit: 'mW',
    service: 'Pin lolos',
    verbs: { bend: 'Rute pintas', overclock: 'Upsize driver' },
    roles: { source: 'Pad / PLL / LDO', relay: 'Sel logika', buffer: 'Memori', transformer: 'Register', sink: 'Pin keluaran' },
  },
  // `kind` tells the schematic motif how to draw a net: data = bus, clock = 1-bit spine, power = strap
  flows: [
    { id: 'data', label: 'Data', slot: 0, kind: 'data' },
    { id: 'clk', label: 'Clock', slot: 2, kind: 'clock' },
    { id: 'pwr', label: 'Daya', slot: 3, kind: 'power' },
  ],
  nodes: [
    { id: 'din', name: 'Pad DIN[31:0]', role: 'source', origin: 'natural', flow: 'data', rate: 16, purity: 0.72, glyph: 'zap', skin: 'pad_in', tag: 'DIN' },
    { id: 'pll', name: 'PLL 1,6 GHz', role: 'source', origin: 'infrastructure', flow: 'clk', rate: 10, purity: 0.9, glyph: 'activity', skin: 'clockgen' },
    { id: 'aon', name: 'LDO 0,8 V', role: 'source', origin: 'infrastructure', flow: 'pwr', rate: 8, purity: 0.84, glyph: 'battery', skin: 'ldo' },
    { id: 'rin', name: 'Register input', role: 'transformer', origin: 'built', capacity: 20, gain: 0.5, hold: 1, glyph: 'layers', skin: 'register' },
    { id: 'sram', name: 'Makro SRAM 16 KB', role: 'buffer', origin: 'built', capacity: 8, storage: 48, fill: 0.5, glyph: 'database', skin: 'sram_macro' },
    { id: 'ctree', name: 'Buffer pohon clock', role: 'relay', origin: 'built', capacity: 16, glyph: 'network', skin: 'buf' },
    { id: 'alu', name: 'ALU 32-bit', role: 'relay', origin: 'built', capacity: 26, glyph: 'cpu', skin: 'alu' },
    { id: 'icg', name: 'Clock gating (ICG)', role: 'relay', origin: 'built', capacity: 14, glyph: 'filter', skin: 'and' },
    { id: 'rout', name: 'Register keluaran', role: 'transformer', origin: 'built', capacity: 18, gain: 0.45, hold: 1, glyph: 'layers', skin: 'dff' },
    { id: 'cmp', name: 'Komparator A>B', role: 'relay', origin: 'built', capacity: 10, glyph: 'scale', skin: 'comparator' },
    { id: 'inv', name: 'Inverter daun clock', role: 'relay', origin: 'built', capacity: 14, glyph: 'activity', skin: 'not' },
    { id: 'dout', name: 'Pin DOUT[31:0]', role: 'sink', origin: 'natural', vital: true, need: { rate: 8, purity: 0.86, speed: 0.82, flow: 'data' }, glyph: 'target', skin: 'pad_out', tag: 'DOUT[31:0]' },
    { id: 'irq', name: 'Pin IRQ', role: 'sink', origin: 'natural', need: { rate: 4, purity: 0.75, speed: 0.76, flow: 'data' }, glyph: 'siren', skin: 'pin_out', tag: 'IRQ' },
    { id: 'ffs', name: '2.048 flip-flop · CLK', role: 'sink', origin: 'natural', need: { rate: 7, purity: 0.86, speed: 0.9, flow: 'clk' }, glyph: 'activity', skin: 'pin_out', tag: 'CLK → FF' },
    { id: 'vdd', name: 'Domain VDD_CORE', role: 'sink', origin: 'natural', need: { rate: 6, purity: 0.8, speed: 0.6, flow: 'pwr' }, glyph: 'battery', skin: 'pin_out', tag: 'VDD_CORE' },
  ],
  pipes: [
    { from: 'din', to: 'rin', capacity: 18, lag: 3 },
    { from: 'din', to: 'sram', capacity: 12, lag: 2 },
    { from: 'pll', to: 'ctree', capacity: 16, lag: 2 },
    { from: 'rin', to: 'alu', capacity: 22, lag: 2 },
    { from: 'sram', to: 'alu', capacity: 14, lag: 2 },
    { from: 'ctree', to: 'icg', capacity: 14, lag: 2 },
    // the critical path: named so a crisis can insert a register on it
    { id: 'crit', from: 'alu', to: 'rout', capacity: 18, lag: 3 },
    { from: 'alu', to: 'cmp', capacity: 8, lag: 2 },
    { from: 'icg', to: 'inv', capacity: 14, lag: 2 },
    { from: 'rout', to: 'dout', capacity: 12, lag: 2 },
    { from: 'cmp', to: 'irq', capacity: 6, lag: 2 },
    { from: 'inv', to: 'ffs', capacity: 12, lag: 2 },
    { from: 'aon', to: 'vdd', capacity: 14, lag: 4 },
  ],
  build: [
    { kind: 'transformer', name: 'Register pipeline', glyph: 'layers', skin: 'dff', cost: 110, calibration: 2, capacity: 22, gain: 0.4, hold: 1 },
    { kind: 'buffer', name: 'FIFO SRAM', glyph: 'database', skin: 'sram_macro', cost: 90, calibration: 2, capacity: 20, storage: 80 },
    { kind: 'relay', name: 'Buffer repeater', glyph: 'network', skin: 'buf', cost: 50, calibration: 1, capacity: 24 },
  ],
  requests: [
    { id: 'pll2', name: 'IP PLL kedua', role: 'source', flow: 'clk', rate: 8, purity: 0.88, glyph: 'activity', skin: 'clockgen', odds: 0.8, wait: 10, note: 'Vendor IP menjawab dalam 10 langkah.' },
    { id: 'din2', name: 'Port sensor SPI', role: 'source', flow: 'data', rate: 10, purity: 0.8, glyph: 'zap', skin: 'pin_in', odds: 0.7, wait: 12, minService: 0.6, note: 'Tim SoC hanya membuka port bila pin lolos ≥ 60%.' },
  ],
  costs: { connect: 40, overclock: 3 },
  script: [
    { t: 16, lead: 10, mark: 'crosstalk', kind: 'purity', node: 'din', value: 0.45, text: 'Bus tetangga mulai bersilang dengan DIN: integritas sinyal pad akan turun.', after: 'Crosstalk di DIN[31:0]. Integritas sinyal pad turun ke 45%.', tone: 'caution', warn: true },
    { t: 30, lead: 8, mark: 'jitter', kind: 'purity', node: 'pll', value: 0.8, text: 'Suplai PLL berderau: jitter clock akan naik.', after: 'Jitter PLL naik: integritas clock turun ke 80%.', tone: 'caution', warn: true },
    // the world model stops the clock and asks one question
    {
      t: 46,
      kind: 'crisis',
      kicker: 'Timing',
      title: 'Pelanggaran setup time di jalur kritis.',
      body: 'STA pasca-routing di corner SS: jalur ALU → register keluaran telat 38 ps. Pin DOUT kini menuntut timing ≥ 1,10, tanpa perbaikan, data terkunci salah di flip-flop.',
      focus: 'rout',
      effects: [
        { kind: 'need', node: 'dout', need: { speed: 1.1 } },
        { kind: 'pipeBetween', from: 'alu', to: 'rout', patch: { lag: 4, heat: 55 } },
      ],
      options: [
        {
          id: 'pipeline',
          kicker: 'Bangun',
          label: 'Sisipkan register pipeline',
          description: 'Register baru di tengah jalur kritis (−110 mW). Kalibrasi 2 langkah; tiap tahap kembali lolos setup.',
          hint: 'Paling aman: timing tertutup dan sinyal diretiming, tapi latensi bertambah satu siklus dan daya terpakai.',
          effects: [{ kind: 'need', node: 'dout', need: { speed: 0.8 } }],
          actions: [{ type: 'build', kind: 'transformer', onPipe: 'crit' }],
          after: 'Register pipeline disisipkan di jalur kritis.',
        },
        {
          id: 'upsize',
          kicker: 'Dorong',
          label: 'Upsize driver ×1',
          description: 'Driver jalur kritis diperbesar satu tingkat: sinyal tiba lebih cepat, tapi net yang sudah panas terus memanas.',
          hint: 'Setup lolos seketika, selama net itu tidak kepanasan. Turunkan lagi sebelum terlambat.',
          actions: [{ type: 'overclock', from: 'alu', to: 'rout', level: 1 }],
          after: 'Driver jalur kritis di-upsize ×1.',
        },
        {
          id: 'reroute',
          kicker: 'Rute ulang',
          label: 'Belokkan lewat forwarding',
          description: 'Separuh data melompati register keluaran lewat net forwarding: lebih cepat, tanpa retiming.',
          hint: 'Timing membaik, tapi integritas sinyal di DOUT turun. Glitch bisa lolos ke pin.',
          actions: [{ type: 'bend', from: 'alu', to: 'rout', share: 0.5 }],
          after: 'Separuh data kini dibelokkan melewati register keluaran.',
        },
      ],
    },
    { t: 62, kind: 'purity', node: 'pll', value: 0.9, after: 'Filter suplai PLL dipasang. Jitter kembali normal.', tone: 'good' },
    { t: 70, lead: 10, mark: 'CTS', kind: 'need', node: 'ffs', need: { purity: 0.9 }, text: 'Sintesis pohon clock ulang: skew harus ≤ 12 ps, clock dituntut lebih bersih.', after: 'Flip-flop kini menuntut integritas clock ≥ 90%.', tone: 'bad', warn: true },
    { t: 86, lead: 6, mark: 're-lock', kind: 'outage', node: 'pll', duration: 6, text: 'PLL akan re-lock setelah perubahan frekuensi.', after: 'PLL re-lock: clock berhenti 6 langkah.', warn: true, critical: true, sound: 'thud' },
    { t: 104, mark: 'freeze', kind: 'need', node: 'dout', need: { speed: 0.82 }, after: 'ECO freeze. Netlist dibekukan.', tone: 'good' },
  ],
  objectives: [
    { id: 'o1', kind: 'service', value: 0.8, label: 'Pin lolos ≥ 80%' },
    { id: 'o2', kind: 'vital', label: 'Pin DOUT tak pernah kosong' },
    { id: 'o3', kind: 'budget', value: 0, label: 'Anggaran daya tidak minus' },
  ],
  after: [
    { id: 'kosong', if: { 'summary.vitalStarved': true }, tone: 'bad', say: 'Pin utama sempat tidak mengirim apa pun. Rilisnya ditunda.', why: 'Pin keluaran data pernah kehilangan sinyalnya.' },
    { id: 'siap', if: { 'summary.serviceAvg': { min: 0.83 } }, tone: 'good', say: 'Chipnya dikirim ke pabrik malam ini.', why: 'Sinyal tiba tepat waktu di setiap pin.' },
    { id: 'catatan', if: { 'summary.serviceAvg': { min: 0.77 } }, tone: 'mixed', say: 'Chipnya dikirim, dengan dua catatan perbaikan.', why: 'Beberapa sinyal masih tiba sedikit terlambat.' },
    { id: 'ulang', tone: 'bad', say: 'Rilis chipnya mundur seminggu.', why: 'Terlalu banyak sinyal tiba terlambat.' },
  ],
};
