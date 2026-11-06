// LIVE OPS world model (demo). A tick-based system simulation that stands in
// for the server-side world model (AI Node spec: deterministic, tick-based).
// One tick = one game minute. The UI never computes outcomes itself in live
// mode; it renders snapshots and sends instructions. Here, for the demo, the
// same contract is fulfilled locally.
//
// Primitive (Technical Pipe Operation + Spatial Interaction):
//   graph(nodes + pipes) + units → instruction → tick → state change

import { clamp } from '../model';
import { linkCurve, samples } from './geometry';

const lerpCurve = (pts, t) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    }
  }
  return pts.at(-1)[1];
};

export const clockOf = (state, t = state.t) => {
  const m = state.startMin + Math.floor(t);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
};

/* ------------------------------------------------------------------ */
/* Scenario: Grid Senja — peak hours 18.00 → 21.00                    */
/* ------------------------------------------------------------------ */
export function gridOpsSetup(prev = {}) {
  // Map space: 1400 × 700. West is the sea, east is the city.
  const nodes = {
    pltu: { id: 'pltu', kind: 'source', skin: 'coal', label: 'PLTU Suralaya', short: 'PLTU', fuel: 'Batubara', x: 250, y: 175, cap: 900, ramp: 14, cost: 0.5, status: 'online' },
    plta: { id: 'plta', kind: 'source', skin: 'hydro', label: 'PLTA Saguling', short: 'PLTA', fuel: 'Hidro', x: 610, y: 140, cap: 300, ramp: 80, cost: 0.15, status: 'online', reservoir: 600, reservoirMax: 600, conserve: false },
    plts: { id: 'plts', kind: 'source', skin: 'solar', label: 'PLTS Cirata', short: 'PLTS', fuel: 'Surya', x: 320, y: 520, cap: 260, ramp: 999, cost: 0.05, status: 'online', solar: [[0, 260], [20, 150], [42, 0]] },
    pltg: { id: 'pltg', kind: 'source', skin: 'gas', label: 'PLTG Muara', short: 'PLTG', fuel: 'Gas', x: 570, y: 600, cap: 450, ramp: 60, cost: 1.45, status: 'offline', startDelay: 8 },
    gi1: { id: 'gi1', kind: 'bus', skin: 'substation', label: 'Gardu Cawang', short: 'Cawang', x: 760, y: 255, cap: 760, heat: 12, slot: { x: 690, y: 345 } },
    gi2: { id: 'gi2', kind: 'bus', skin: 'substation', label: 'Gardu Gandul', short: 'Gandul', x: 790, y: 470, cap: 860, heat: 10, slot: { x: 690, y: 545 } },
    svc: { id: 'svc', kind: 'proc', skin: 'filter', label: 'Penstabil daya', short: 'Penstabil', x: 990, y: 190, cap: 420 },
    rs: { id: 'rs', kind: 'sink', skin: 'hospital', label: 'RS & layanan vital', short: 'Rumah sakit', x: 1215, y: 95, curve: [[0, 110], [180, 110]], vital: true, weight: 3 },
    dc: { id: 'dc', kind: 'sink', skin: 'datacenter', label: 'Data center & bank', short: 'Data center', x: 1270, y: 250, curve: [[0, 190], [180, 190]], purityReq: 0.95, weight: 1.5 },
    home: { id: 'home', kind: 'sink', skin: 'housing', label: 'Perumahan Jakarta Selatan', short: 'Perumahan', x: 1190, y: 450, curve: [[0, 540], [40, 650], [90, 760], [140, 720], [180, 620]], sheddable: true, weight: 1 },
    ind: { id: 'ind', kind: 'sink', skin: 'industry', label: 'Kawasan industri Cilegon', short: 'Industri', x: 1060, y: 612, curve: [[0, 400], [180, 400]], sheddable: true, flexible: true, willingness: 0.66, weight: 0.8 },
    depot: { id: 'depot', kind: 'depot', skin: 'depot', label: 'Posko kru', short: 'Posko', x: 905, y: 540 },
  };
  for (const n of Object.values(nodes)) {
    if (n.kind === 'source') Object.assign(n, { out: n.status === 'online' ? (n.solar ? n.solar[0][1] : n.id === 'pltu' ? 780 : n.id === 'plta' ? 120 : 0) : 0, left: 0 });
    if (n.kind === 'sink') Object.assign(n, { demand: 0, served: 0, shed: false, dr: 'none', drLeft: 0, purity: 1 });
    if (n.kind === 'bus') Object.assign(n, { status: 'online', load: 0, inflow: 0 });
  }
  const P = (id, from, to, cap, extra = {}) => ({ id, from, to, cap, active: true, overclock: false, flow: 0, heat: 0, building: 0, tripped: 0, ...extra });
  const pipes = {
    pltu_gi1: P('pltu_gi1', 'pltu', 'gi1', 650),
    pltu_gi2: P('pltu_gi2', 'pltu', 'gi2', 380),
    plta_gi1: P('plta_gi1', 'plta', 'gi1', 160),
    plta_gi2: P('plta_gi2', 'plta', 'gi2', 220),
    plts_gi2: P('plts_gi2', 'plts', 'gi2', 300),
    pltg_gi2: P('pltg_gi2', 'pltg', 'gi2', 460),
    tie: P('tie', 'gi2', 'gi1', 320, { tie: true }),
    gi1_svc: P('gi1_svc', 'gi1', 'svc', 480, { bendable: true, bent: false }),
    svc_rs: P('svc_rs', 'svc', 'rs', 220),
    svc_dc: P('svc_dc', 'svc', 'dc', 280),
    gi1_home: P('gi1_home', 'gi1', 'home', 420),
    gi2_home: P('gi2_home', 'gi2', 'home', 520),
    gi2_ind: P('gi2_ind', 'gi2', 'ind', 560),
  };
  // Lines the player may build (drag from node to node).
  const buildable = [
    { id: 'gi2_svc', from: 'gi2', to: 'svc', cap: 300, delay: 12, label: 'Saluran GI-2 → SVC' },
    { id: 'gi1_ind', from: 'gi1', to: 'ind', cap: 260, delay: 12, label: 'Saluran GI-1 → Industri' },
  ];
  const units = {
    k1: { id: 'k1', label: 'K1', name: 'Kru Andi', x: 885, y: 566, queue: [], task: null, speed: 40, heading: 0 },
    k2: { id: 'k2', label: 'K2', name: 'Kru Rina', x: 925, y: 566, queue: [], task: null, speed: 40, heading: 0 },
  };
  const pool = [
    { id: 'battery', kind: 'deploy', label: 'Baterai 200 MW', hint: 'Seret ke GI · kalibrasi 10 mnt · Rp 1,2 M', cap: 200, energy: 220, delay: 10, targets: ['gi1', 'gi2'], once: true },
    { id: 'bali', kind: 'request', label: 'Interkoneksi Jawa–Bali', hint: 'Ajukan · butuh persetujuan · ±20 mnt', cap: 300, delay: 20, chance: 0.6, once: true },
  ];

  const state = {
    t: 0,
    startMin: 18 * 60,
    duration: 180,
    nodes,
    pipes,
    buildable,
    units,
    pool,
    used: {},
    freq: prev.freq ?? 49.92,
    trust: prev.trust ?? 62,
    cost: prev.cost ?? 2.4,
    reserve: 0,
    minFreq: prev.freq ?? 49.92,
    lowTicks: 0,
    ufls: 0,
    heatwave: 1,
    energyDemand: 0,
    energyServed: 0,
    vitalShortTicks: 0,
    costSum: 0,
    ended: null,
    events: [],
    log: [],
    budget: 0,
    hist: [],
    storm: null,
    stormWarned: false,
  };

  // The narrative decision before this phase sets the initial conditions.
  if (prev.choice === 'peaker') Object.assign(nodes.pltg, { status: 'online', out: 200 });
  if (prev.choice === 'shed') nodes.home.shed = true;
  if (prev.choice === 'demand') Object.assign(nodes.ind, { dr: 'active', drLeft: 70 });
  if (prev.choice === 'hold') state.freq = Math.min(state.freq, 49.74);
  // Settle one tick so the paused first frame already shows flows and lights.
  const settled = tick(state, () => 0.5);
  Object.assign(settled, { t: 0, hist: [], events: [], minFreq: state.freq, freq: state.freq, trust: state.trust, energyDemand: 0, energyServed: 0, costSum: 0, vitalShortTicks: 0, lowTicks: 0, ufls: 0 });
  return settled;
}

export const GRID_TIMELINE = [
  { t: 22, kind: 'pin', node: 'plts', text: 'Matahari terbenam. PLTS menuju nol.', tone: 'caution' },
  { t: 48, kind: 'heatwave', value: 1.07, node: 'home', text: 'BMKG: suhu malam 33°C. AC menyala serentak.', tone: 'bad' },
  { t: 65, kind: 'interrupt', id: 'trip' },
  { t: 84, kind: 'storm_warning', node: 'pltu', text: 'BMKG: sel badai petir bergerak dari barat, tiba ±19.40. Saluran yang dilewati bisa tersambar.', tone: 'caution' },
  { t: 100, kind: 'storm' },
  { t: 125, kind: 'pin', node: 'ind', text: 'Industri menelepon: jadwal produksi malam dimulai 20.30.', tone: 'info' },
  { t: 135, kind: 'interrupt', id: 'hospital' },
];

/* Crisis interrupts: the AI's narrative decisions arrive *inside* a running
   world, and each option is an order that changes the simulation. */
export const GRID_INTERRUPTS = {
  trip: {
    focus: 'pltu',
    kicker: 'Gangguan · 19.05',
    title: 'Unit 3 PLTU trip.',
    body: '280 MW hilang dalam sekejap dan jarum mulai turun. Dunia dijeda — beri perintah pertamamu.',
    apply: (s) => {
      s.nodes.pltu.cap = 620;
      s.nodes.pltu.out = Math.min(s.nodes.pltu.out, 620);
      s.freq -= 0.12;
    },
    options: [
      { id: 'gas', kicker: 'Daya', label: 'Nyalakan PLTG', description: 'Sinkron dalam 8 menit. Mahal, tapi cepat.', actions: [{ type: 'start_source', id: 'pltg' }], hint: 'Biaya per jam naik tajam.' },
      { id: 'dr', kicker: 'Kolaborasi', label: 'Minta industri turun beban', description: 'Kompensasi untuk geser produksi. Mereka bisa menolak.', actions: [{ type: 'request_dr', id: 'ind' }], hint: 'Bergantung kesediaan industri.' },
      { id: 'shed', kicker: 'Disiplin', label: 'Pemadaman bergilir', description: 'Potong 35% beban perumahan, bergiliran per zona.', actions: [{ type: 'shed', id: 'home', on: true }], hint: 'Grid aman. Warga marah.' },
    ],
  },
  hospital: {
    focus: 'rs',
    kicker: 'Darurat · 20.15',
    title: 'Genset RS Harapan Kita gagal.',
    body: 'ICU sepenuhnya bergantung pada jaringan. Kebutuhan rumah sakit naik 70 MW — dan harus stabil.',
    apply: (s) => {
      s.nodes.rs.curve = [[0, 110], [134, 110], [136, 180], [180, 180]];
    },
    options: [
      { id: 'prioritize', kicker: 'Prioritas', label: 'Lepas data center', description: 'Bank pindah ke UPS. Semua daya SVC untuk RS.', actions: [{ type: 'disconnect', id: 'svc_dc' }], hint: 'Bank tidak akan senang.' },
      { id: 'overclock', kicker: 'Dorong', label: 'Dorong saluran ke penstabil', description: '+35% kapasitas saluran Cawang → penstabil. Kabel memanas.', actions: [{ type: 'overclock', id: 'gi1_svc', on: true }], hint: 'Bisa trip jika terlalu lama.' },
      { id: 'bypass', kicker: 'Pintas', label: 'Lewati penstabil', description: 'Aliran langsung tanpa penstabil. Lebih banyak daya, kualitas turun.', actions: [{ type: 'bend', id: 'gi1_svc', on: true }], hint: 'Data center butuh daya bersih.' },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Instructions                                                        */
/* ------------------------------------------------------------------ */
const shock = (s, text) => {
  s.freq -= 0.1;
  s.trust -= 0.6;
  s.events.push({ kind: 'feed', text, tone: 'bad' });
};

export function applyAction(prev, a) {
  const s = structuredClone(prev);
  s.events = [];
  const at = clockOf(s);
  const log = (entry) => s.log.push({ ...entry, at });
  const n = a.id ? s.nodes[a.id] : null;
  const p = a.id ? s.pipes[a.id] : null;
  switch (a.type) {
    case 'start_source':
      if (n?.status === 'offline') {
        n.status = 'starting';
        n.left = n.startDelay ?? 5;
        n.total = n.left;
        log({ action_type: 'operation', operation: 'start', target_node_id: n.id });
        s.events.push({ kind: 'feed', text: `${n.label}: urutan start dimulai (${n.left} mnt).`, tone: 'info' });
      }
      break;
    case 'stop_source':
      if (n && n.status !== 'offline') {
        n.status = 'offline';
        n.out = 0;
        log({ action_type: 'operation', operation: 'stop', target_node_id: n.id });
      }
      break;
    case 'conserve':
      if (n) {
        n.conserve = !n.conserve;
        log({ action_type: 'operation', operation: n.conserve ? 'conserve_on' : 'conserve_off', target_node_id: n.id });
      }
      break;
    case 'overclock':
      if (p) {
        p.overclock = a.on ?? !p.overclock;
        log({ action_type: 'overclock', target_id: p.id, enabled: p.overclock });
      }
      break;
    case 'bend':
      if (p?.bendable) {
        p.bent = a.on ?? !p.bent;
        log({ action_type: 'bend', pipe_id: p.id, bypass_node_id: 'svc', enabled: p.bent });
      }
      break;
    case 'disconnect':
      if (p && p.active) {
        if (p.flow > 20) shock(s, `Guncangan: saluran ${s.nodes[p.from]?.short} → ${s.nodes[p.to]?.short} diputus saat membawa ${Math.round(p.flow)} MW.`);
        p.active = false;
        log({ action_type: 'disconnect', pipe_id: p.id });
      }
      break;
    case 'connect':
      if (p && !p.active && !p.building) {
        p.active = true;
        p.tripped = 0;
        log({ action_type: 'connect', pipe_id: p.id, from_node_id: p.from, to_node_id: p.to });
      }
      break;
    case 'build_pipe': {
      const b = s.buildable.find((x) => x.from === a.from && x.to === a.to);
      if (b && !s.pipes[b.id]) {
        s.pipes[b.id] = { id: b.id, from: b.from, to: b.to, cap: b.cap, active: false, overclock: false, flow: 0, heat: 0, building: b.delay, total: b.delay, tripped: 0, built: true };
        s.budget += 0.4;
        log({ action_type: 'connect', from_node_id: b.from, to_node_id: b.to, pipe_id: b.id, construction_min: b.delay });
        s.events.push({ kind: 'feed', text: `Konstruksi ${b.label} dimulai (${b.delay} mnt).`, tone: 'info' });
      }
      break;
    }
    case 'shed':
      if (n?.sheddable) {
        n.shed = a.on ?? !n.shed;
        log({ action_type: 'operation', operation: n.shed ? 'shed_load' : 'restore_load', target_node_id: n.id });
        s.events.push({ kind: 'feed', text: n.shed ? `${n.label}: pemadaman bergilir aktif.` : `${n.label}: pasokan dipulihkan.`, tone: n.shed ? 'caution' : 'good' });
      }
      break;
    case 'request_dr':
      if (n?.flexible && n.dr !== 'pending' && n.dr !== 'active') {
        n.dr = 'pending';
        n.drLeft = 3;
        log({ action_type: 'operation', operation: 'request_demand_response', target_node_id: n.id, interaction: 'bilateral' });
        s.events.push({ kind: 'feed', text: `${n.label} menimbang permintaanmu…`, tone: 'info' });
      }
      break;
    case 'deploy': {
      const item = s.pool.find((x) => x.id === a.item);
      const target = s.nodes[a.to];
      if (item && target && !s.used[item.id] && item.targets?.includes(a.to)) {
        s.used[item.id] = true;
        const id = `bat_${a.to}`;
        s.nodes[id] = { id, kind: 'source', skin: 'battery', label: `Baterai ${target.short}`, short: 'Baterai', fuel: 'Baterai', x: target.slot.x, y: target.slot.y, cap: item.cap, ramp: 999, cost: 0.35, status: 'calibrating', left: item.delay, total: item.delay, energy: item.energy, energyMax: item.energy, out: 0 };
        s.pipes[`${id}_${a.to}`] = { id: `${id}_${a.to}`, from: id, to: a.to, cap: item.cap, active: true, overclock: false, flow: 0, heat: 0, building: 0, tripped: 0 };
        s.budget += 1.2;
        log({ action_type: 'build_node', node_type: 'storage', label: 'battery', attach_to: a.to, resource_cost: { cash: 1.2 }, calibration_delay_min: item.delay });
        s.events.push({ kind: 'feed', text: `Baterai dipasang di ${target.label}. Kalibrasi ${item.delay} mnt.`, tone: 'info' });
      }
      break;
    }
    case 'request_node': {
      const item = s.pool.find((x) => x.id === a.item);
      if (item && !s.used[item.id]) {
        s.used[item.id] = 'pending';
        s.requests = [...(s.requests ?? []), { id: item.id, left: item.delay, chance: item.chance }];
        log({ action_type: 'request_node', node_type: 'natural_world', label: item.id, approval_status: 'pending' });
        s.events.push({ kind: 'feed', text: `Permintaan ${item.label} dikirim. Menunggu persetujuan.`, tone: 'info' });
      }
      break;
    }
    case 'dispatch_crew': {
      const t = s.nodes[a.id];
      const idle = Object.values(s.units).filter((u) => !u.task && !u.queue.length);
      const pool = idle.length ? idle : Object.values(s.units);
      const u = pool.sort((x, y) => Math.hypot(x.x - t.x, x.y - t.y) - Math.hypot(y.x - t.x, y.y - t.y))[0];
      if (u && t) {
        u.queue = [t.id];
        u.task = null;
        log({ action_type: 'nav', node_id: u.id, target_position: t.id, then: 'repair' });
        s.events.push({ kind: 'feed', text: `${u.name} berangkat ke ${t.label}.`, tone: 'info' });
      }
      break;
    }
    case 'nav': {
      const u = s.units[a.unit];
      const t = s.nodes[a.target];
      if (u && t) {
        u.queue = a.queue ? [...u.queue, t.id] : [t.id];
        if (!a.queue) u.task = null;
        log({ action_type: a.queue ? 'plan_step' : 'nav', node_id: u.id, target_position: t.id });
      }
      break;
    }
    default:
      break;
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Tick                                                                */
/* ------------------------------------------------------------------ */
export function tick(prev, rand = Math.random) {
  if (prev.ended) return prev;
  const s = structuredClone(prev);
  s.events = [];
  s.t += 1;
  const N = s.nodes;
  const P = Object.values(s.pipes);

  // Timed processes.
  for (const n of Object.values(N)) {
    if ((n.status === 'starting' || n.status === 'calibrating') && --n.left <= 0) {
      n.status = 'online';
      s.events.push({ kind: 'feed', text: `${n.label} online.`, tone: 'good', node: n.id });
    }
    if (n.dr === 'pending' && --n.drLeft <= 0) {
      const ok = n.willingness > 0.5 && rand() < 0.35 + n.willingness * 0.6;
      n.dr = ok ? 'active' : 'rejected';
      n.drLeft = ok ? 60 : 0;
      n.willingness = Math.max(0, n.willingness - 0.18);
      s.events.push({ kind: 'feed', text: ok ? `${n.label} setuju turun beban 45% selama 60 mnt.` : `${n.label} menolak. Kontrak produksi mereka terlalu ketat.`, tone: ok ? 'good' : 'bad', node: n.id, pin: true });
    } else if (n.dr === 'active' && --n.drLeft <= 0) {
      n.dr = 'none';
      s.events.push({ kind: 'feed', text: `${n.label} kembali ke beban penuh.`, tone: 'caution', node: n.id });
    }
  }
  for (const p of P) {
    if (p.building > 0 && --p.building <= 0) {
      p.active = true;
      s.events.push({ kind: 'feed', text: `Saluran baru ${N[p.from]?.short} → ${N[p.to]?.short} beroperasi.`, tone: 'good' });
    }
    if (p.tripped > 0 && --p.tripped <= 0) {
      p.active = true;
      p.heat = 40;
      s.events.push({ kind: 'feed', text: `Saluran ${N[p.from]?.short ?? p.from} → ${N[p.to]?.short ?? p.to} tersambung kembali.`, tone: 'info' });
    }
  }
  for (const r of s.requests ?? []) {
    if (r.left > 0 && --r.left <= 0) {
      const ok = rand() < r.chance;
      s.used[r.id] = ok ? true : 'rejected';
      if (ok) {
        N.bali = { id: 'bali', kind: 'source', skin: 'interconnect', label: 'Interkoneksi Jawa–Bali', short: 'Bali', fuel: 'Impor', x: 1340, y: 40, cap: 300, ramp: 40, cost: 0.9, status: 'online', out: 0, left: 0 };
        s.pipes.bali_gi1 = { id: 'bali_gi1', from: 'bali', to: 'gi1', cap: 300, active: true, overclock: false, flow: 0, heat: 0, building: 0, tripped: 0 };
      }
      s.events.push({ kind: 'feed', text: ok ? 'Interkoneksi Jawa–Bali disetujui. 300 MW tersedia.' : 'Permintaan interkoneksi ditolak: Bali juga di puncak beban.', tone: ok ? 'good' : 'bad', pin: ok, node: ok ? 'bali' : undefined });
    }
  }

  // Demand.
  const sinks = Object.values(N).filter((n) => n.kind === 'sink');
  for (const k of sinks) {
    let d = lerpCurve(k.curve, s.t);
    if (k.id === 'home') d *= s.heatwave * (s.ufls > 0 ? 0.8 : 1);
    if (k.shed) d *= 0.65;
    if (k.dr === 'active') d *= 0.55;
    if (k.id === 'ind' && s.ufls2 > 0) d *= 0.8;
    k.demand = d * (1 + (rand() - 0.5) * 0.02);
  }
  if (s.ufls > 0) s.ufls -= 1;

  // Capacity available this tick (with ramps, solar, reservoir, energy).
  const pipeCap = (p) => (p.active && !p.building ? p.cap * (p.overclock ? 1.35 : 1) : 0);
  const sources = Object.values(N).filter((n) => n.kind === 'source');
  const avail = {};
  for (const g of sources) {
    let cap = g.status === 'online' ? g.cap : 0;
    if (g.solar) cap = Math.min(cap, lerpCurve(g.solar, s.t));
    if (g.reservoir != null) cap = g.reservoir <= 0 ? 0 : Math.min(cap, g.conserve ? 140 : cap);
    if (g.energy != null) cap = g.energy <= 0 ? 0 : cap;
    const outPipes = P.filter((p) => p.from === g.id && N[p.to]?.status !== 'tripped');
    cap = Math.min(cap, outPipes.reduce((a, p) => a + pipeCap(p), 0));
    avail[g.id] = { cap, ramped: Math.min(cap, g.out + g.ramp) };
  }

  // Merit-order dispatch (automatic generation control).
  const D = sinks.reduce((a, k) => a + k.demand, 0) * 1.03;
  const order = ['plts', 'plta', 'pltu', 'bali', 'bat_gi1', 'bat_gi2', 'pltg'];
  let need = D;
  for (const id of order) {
    const g = N[id];
    if (!g) continue;
    const take = Math.max(0, Math.min(avail[id].ramped, need));
    g.out = take;
    need -= take;
  }
  for (const g of sources) if (!order.includes(g.id)) g.out = 0;

  // Source → bus.
  const buses = Object.values(N).filter((n) => n.kind === 'bus');
  for (const b of buses) b.inflow = 0;
  for (const p of P) p.flow = 0;
  for (const g of sources) {
    const outs = P.filter((p) => p.from === g.id && pipeCap(p) > 0 && N[p.to]?.status !== 'tripped');
    const total = outs.reduce((a, p) => a + pipeCap(p), 0);
    for (const p of outs) {
      p.flow = total ? (g.out * pipeCap(p)) / total : 0;
      N[p.to].inflow += p.flow;
    }
    if (g.reservoir != null) g.reservoir = Math.max(0, g.reservoir - g.out / 60);
    if (g.energy != null) g.energy = Math.max(0, g.energy - g.out / 60);
  }

  // Bus/proc → sinks: each sink requests from its incoming paths.
  const svc = N.svc;
  const bend = s.pipes.gi1_svc;
  const svcThrough = bend.bent ? Infinity : svc.cap;
  const requests = {};
  for (const k of sinks) {
    const ins = P.filter((p) => p.to === k.id && pipeCap(p) > 0);
    const caps = ins.map((p) => {
      if (p.from !== 'svc') return pipeCap(p);
      const feeders = P.filter((q) => q.to === 'svc' && pipeCap(q) > 0);
      return Math.min(pipeCap(p), feeders.reduce((a, q) => a + pipeCap(q), 0));
    });
    const tot = caps.reduce((a, b) => a + b, 0);
    ins.forEach((p, i) => (requests[p.id] = tot ? Math.min(caps[i], (k.demand * caps[i]) / tot) : 0));
  }
  // SVC throughput limit and feeding.
  const svcOut = P.filter((p) => p.from === 'svc' && pipeCap(p) > 0);
  let svcReq = svcOut.reduce((a, p) => a + (requests[p.id] ?? 0), 0);
  if (svcReq > svcThrough) {
    const f = svcThrough / svcReq;
    for (const p of svcOut) requests[p.id] *= f;
    svcReq = svcThrough;
  }
  const svcIn = P.filter((p) => p.to === 'svc' && pipeCap(p) > 0);
  const svcInCap = svcIn.reduce((a, p) => a + pipeCap(p), 0);
  for (const p of svcIn) requests[p.id] = svcInCap ? (svcReq * pipeCap(p)) / svcInCap : 0;

  // Bus grants, with the tie line moving surplus between buses.
  const busReq = Object.fromEntries(buses.map((b) => [b.id, P.filter((p) => p.from === b.id && !p.tie).reduce((a, p) => a + (requests[p.id] ?? 0), 0)]));
  const tie = s.pipes.tie;
  tie.flow = 0;
  if (pipeCap(tie) > 0 && N.gi1.status !== 'tripped' && N.gi2.status !== 'tripped') {
    const sur2 = N.gi2.inflow - busReq.gi2;
    const sur1 = N.gi1.inflow - busReq.gi1;
    if (sur2 > 0 && sur1 < 0) {
      const m = Math.min(sur2, -sur1, pipeCap(tie));
      N.gi2.inflow -= m;
      N.gi1.inflow += m;
      tie.flow = m;
    } else if (sur1 > 0 && sur2 < 0) {
      const m = Math.min(sur1, -sur2, pipeCap(tie));
      N.gi1.inflow -= m;
      N.gi2.inflow += m;
      tie.flow = -m;
    }
  }
  // Vital loads are protected first (priority feeders), the rest share what is left.
  const vitalPart = (p) => {
    if (N[p.to]?.vital) return requests[p.id] ?? 0;
    if (p.to !== 'svc') return 0;
    const vitalReq = svcOut.filter((q) => N[q.to]?.vital).reduce((a, q) => a + (requests[q.id] ?? 0), 0);
    return svcReq > 0 ? ((requests[p.id] ?? 0) * vitalReq) / svcReq : 0;
  };
  const granted = {};
  for (const b of buses) {
    let left = b.status === 'tripped' ? 0 : Math.min(b.inflow, b.cap * 1.12);
    const outs = P.filter((q) => q.from === b.id && !q.tie);
    const vital = outs.map(vitalPart);
    const vitalSum = vital.reduce((a, v) => a + v, 0);
    const fv = vitalSum > 0 ? Math.min(1, left / vitalSum) : 0;
    left -= vitalSum * fv;
    const rest = outs.map((q, i) => (requests[q.id] ?? 0) - vital[i]);
    const restSum = rest.reduce((a, v) => a + v, 0);
    const fr = restSum > 0 ? Math.min(1, left / restSum) : 0;
    outs.forEach((q, i) => (granted[q.id] = vital[i] * fv + rest[i] * fr));
    b.load = outs.reduce((a, q) => a + granted[q.id], 0);
  }
  let svcGot = svcIn.reduce((a, p) => a + (granted[p.id] ?? 0), 0);
  for (const p of [...svcOut].sort((a, b) => Number(!!N[b.to]?.vital) - Number(!!N[a.to]?.vital))) {
    granted[p.id] = Math.min(requests[p.id] ?? 0, svcGot);
    svcGot -= granted[p.id];
  }
  for (const p of P) if (!p.tie && N[p.from]?.kind !== 'source') p.flow = granted[p.id] ?? 0;

  for (const k of sinks) {
    const ins = P.filter((p) => p.to === k.id);
    k.served = ins.reduce((a, p) => a + (granted[p.id] ?? 0), 0);
    const viaSvc = ins.filter((p) => p.from === 'svc').reduce((a, p) => a + (granted[p.id] ?? 0), 0);
    k.purity = k.served > 0 ? (viaSvc > 0 && bend.bent ? 0.86 : viaSvc > 0 ? 1 : 0.97) : 1;
  }

  // Heat and trips.
  for (const b of buses) {
    if (b.status === 'tripped') continue;
    const u = b.load / b.cap;
    b.heat = clamp(b.heat + (u > 0.84 ? (u - 0.84) * 36 : -2.5), 0, 120);
    if (b.heat >= 100) {
      b.status = 'tripped';
      b.heat = 100;
      s.freq -= 0.18;
      s.events.push({ kind: 'feed', text: `${b.label} TRIP karena panas berlebih. Kirim kru untuk memulihkan.`, tone: 'bad', node: b.id, pin: true, critical: true });
    } else if (b.heat > 60 && !b.warned) {
      b.warned = true;
      s.events.push({ kind: 'feed', text: `${b.label} suhu ${Math.round(b.heat)}°. Kurangi beban atau kirim kru.`, tone: 'caution', node: b.id, pin: true, warn: true });
    } else if (b.heat < 40) b.warned = false;
  }
  for (const p of P) {
    if (!p.active || p.building) continue;
    // Heat only builds when a line runs above its nominal rating (overclock).
    const u = Math.abs(p.flow) / (p.cap || 1);
    p.heat = clamp(p.heat + (u > 1 ? (u - 1) * 90 + 0.8 : -2), 0, 120);
    if (p.heat >= 100) {
      p.active = false;
      p.tripped = 10;
      p.heat = 60;
      s.freq -= 0.08;
      s.events.push({ kind: 'feed', text: `Saluran ${N[p.from]?.short} → ${N[p.to]?.short} putus karena kelebihan beban. Tersambung lagi dalam 10 mnt.`, tone: 'bad', pin: true, node: p.to, warn: true });
    }
  }

  // Weather: a storm cell crosses the map; lines under it can be struck.
  if (s.storm) {
    let struckThisTick = false;
    const st = s.storm;
    st.x += st.vx;
    st.y += st.vy;
    for (const p of P) {
      p.inStorm = false;
      if (!p.active || p.building) continue;
      const a = N[p.from];
      const b = N[p.to];
      if (!a || !b) continue;
      const hit = samples(linkCurve(a, b), 40).some((pt) => Math.hypot(pt.x - st.x, pt.y - st.y) < st.r);
      p.inStorm = hit;
      if (hit && !struckThisTick && !(p.immune > s.t) && rand() < 0.022) {
        struckThisTick = true;
        const crewNear = Object.values(s.units).some((u) => [a, b].some((n) => n.kind === 'bus' && Math.hypot(n.x - u.x, n.y + 26 - u.y) < 8));
        p.active = false;
        p.tripped = crewNear ? 3 : 7;
        p.struck = s.t;
        p.immune = s.t + p.tripped + 8;
        s.freq -= 0.05;
        s.events.push({ kind: 'feed', text: `Petir menyambar saluran ${a.short} → ${b.short}. Terputus ${p.tripped} mnt${crewNear ? ' (kru di dekatnya mempercepat pemulihan)' : ''}.`, tone: 'bad', node: b.id, pin: true, warn: true, strike: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } });
      }
    }
    if (st.x - st.r > 1500) {
      s.storm = null;
      for (const p of P) p.inStorm = false;
      s.events.push({ kind: 'feed', text: 'Badai berlalu ke timur.', tone: 'good' });
    }
  }

  // Crews: move, then repair.
  for (const u of Object.values(s.units)) {
    if (u.task) {
      const n = N[u.task.node];
      u.task.left -= 1;
      if (n.heat != null) n.heat = Math.max(0, n.heat - 6);
      if (u.task.left <= 0) {
        if (n.status === 'tripped') {
          n.status = 'online';
          n.heat = 25;
          s.events.push({ kind: 'feed', text: `${u.name} memulihkan ${n.label}.`, tone: 'good', node: n.id });
        } else if (u.stationed !== n.id) s.events.push({ kind: 'feed', text: `${u.name} selesai di ${n.label}.`, tone: 'good' });
        u.task = null;
      }
      continue;
    }
    const target = u.queue[0] && N[u.queue[0]];
    if (!target) {
      // Stationed crews act on their own: a hot or tripped substation under
      // them becomes their goal (sensor → goal, like an AI Node).
      const here = Object.values(N).find((n) => n.kind === 'bus' && Math.hypot(n.x - u.x, n.y + 26 - u.y) < 6);
      if (here && (here.status === 'tripped' || here.heat > 30)) {
        const total = here.status === 'tripped' ? 10 : 6;
        u.task = { type: 'repair', node: here.id, left: total, total };
        if (u.stationed !== here.id || here.status === 'tripped') s.events.push({ kind: 'feed', text: `${u.name} berjaga dan mulai bekerja di ${here.label}.`, tone: 'info' });
        u.stationed = here.id;
      }
      continue;
    }
    const dx = target.x - u.x;
    const dy = target.y + 26 - u.y;
    const d = Math.hypot(dx, dy);
    if (d <= u.speed) {
      u.x = target.x;
      u.y = target.y + 26;
      u.queue.shift();
      if (target.kind === 'bus' && (target.status === 'tripped' || target.heat > 25)) u.task = { type: 'repair', node: target.id, left: target.status === 'tripped' ? 10 : 6, total: target.status === 'tripped' ? 10 : 6 };
    } else {
      u.x += (dx / d) * u.speed;
      u.y += (dy / d) * u.speed;
      u.heading = Math.atan2(dy, dx);
    }
  }

  // System state.
  const served = sinks.reduce((a, k) => a + k.served, 0);
  const demand = sinks.reduce((a, k) => a + k.demand, 0);
  // Load behind a tripped substation is an outage, not a generation deficit:
  // it hurts trust but does not pull system frequency down.
  let isolated = 0;
  for (const b of buses) if (b.status === 'tripped') for (const q of P.filter((x) => x.from === b.id && !x.tie)) isolated += requests[q.id] ?? 0;
  s.isolated = isolated;
  const short = demand > 0 ? Math.max(0, demand - isolated - served) / demand : 0;
  const target = 50.02 - 1.8 * short + (rand() - 0.5) * 0.03;
  s.freq += (target - s.freq) * 0.35;
  s.minFreq = Math.min(s.minFreq, s.freq);
  // Under-frequency load shedding: the world protects itself, in stages.
  if (s.freq < 49.7 && s.ufls === 0) {
    s.ufls = 12;
    s.trust -= 2.5;
    s.events.push({ kind: 'feed', text: 'UFLS tahap 1: proteksi otomatis memutus 20% beban perumahan.', tone: 'bad', node: 'home', pin: true, critical: true });
  }
  if (s.freq < 49.62 && !(s.ufls2 > 0)) {
    s.ufls2 = 12;
    s.trust -= 1.5;
    s.events.push({ kind: 'feed', text: 'Pemutusan otomatis tahap 2: 20% beban industri ikut diputus.', tone: 'bad', node: 'ind', pin: true, critical: true });
  }
  if (s.ufls2 > 0) s.ufls2 -= 1;
  s.lowTicks = s.freq < 49.58 ? s.lowTicks + 1 : 0;

  const vital = N.rs;
  const vitalShort = vital.demand > 0 ? Math.max(0, vital.demand - vital.served) / vital.demand : 0;
  if (vitalShort > 0.02) s.vitalShortTicks += 1;
  const homeShort = N.home.demand > 0 ? Math.max(0, N.home.demand - N.home.served) / N.home.demand : 0;
  s.trust += -vitalShort * 2.2 - homeShort * 0.9 - (N.home.shed ? 0.06 : 0) - (N.dc.purity < N.dc.purityReq ? 0.07 : 0) - (s.pipes.svc_dc && !s.pipes.svc_dc.active ? 0.04 : 0) + (short < 0.01 ? 0.05 : 0);
  s.trust = clamp(s.trust, 0, 100);

  const genCost = sources.reduce((a, g) => a + g.out * g.cost, 0) / 250;
  s.cost = genCost + P.filter((p) => p.overclock && p.active).length * 0.15 + (N.ind.dr === 'active' ? 0.35 : 0);
  s.costSum += s.cost;
  s.reserve = sources.reduce((a, g) => a + avail[g.id].cap, 0) - sources.reduce((a, g) => a + g.out, 0);
  s.energyDemand += demand / 60;
  s.energyServed += served / 60;

  const capNow = sources.reduce((a, g) => a + avail[g.id].cap, 0);
  s.hist.push({ t: s.t, d: demand, sv: served, cap: capNow, f: s.freq });
  if (s.hist.length > 240) s.hist.shift();
  s.supply = sources.reduce((a, g) => a + g.out, 0);
  s.load = demand;

  if (s.lowTicks >= 3) {
    s.ended = 'blackout';
    s.events.push({ kind: 'feed', text: 'BLACKOUT. Frekuensi jatuh di bawah batas — sistem proteksi memisahkan jaringan.', tone: 'bad', critical: true });
  } else if (s.t >= s.duration) s.ended = 'time';
  return s;
}

export function summarize(s) {
  return {
    ended: s.ended,
    minFreq: s.minFreq,
    servedPct: s.energyDemand ? (100 * s.energyServed) / s.energyDemand : 100,
    vitalShortMin: s.vitalShortTicks,
    avgCost: s.t ? s.costSum / s.t : s.cost,
    capex: s.budget,
    final: { freq: s.freq, reserve: s.reserve, trust: s.trust, cost: s.cost },
    actions: s.log.length,
  };
}

/** Short, honest previews shown before an instruction is sent. */
export function previewOf(s, a) {
  const n = a.id && s.nodes[a.id];
  const p = a.id && s.pipes[a.id];
  switch (a.type) {
    case 'start_source':
      return `+${n.cap} MW dalam ${n.startDelay} mnt · ±Rp ${((n.cap * 0.6 * n.cost) / 250).toFixed(1)} M/jam`;
    case 'stop_source':
      return 'Kapasitas hilang segera';
    case 'conserve':
      return n.conserve ? 'Kembali ke output penuh — waduk terkuras lebih cepat' : 'Batasi 140 MW — waduk bertahan lebih lama';
    case 'overclock':
      return p.overclock ? 'Kembali normal, panas turun' : `+35% kapasitas (${Math.round(p.cap * 1.35)} MW) · panas ×2 · bisa trip`;
    case 'bend':
      return p.bent ? 'Kembali lewat SVC: daya bersih, kapasitas terbatas' : 'Lewati SVC: kapasitas lebih besar, kualitas daya turun ke 86%';
    case 'disconnect':
      return p.flow > 20 ? `Shock: ${Math.round(p.flow)} MW terputus mendadak` : 'Saluran diputus';
    case 'connect':
      return 'Saluran tersambung kembali';
    case 'shed':
      return n.shed ? 'Pulihkan pasokan penuh' : '−35% beban, kepercayaan warga turun perlahan';
    case 'request_dr':
      return `Industri −45% beban 60 mnt jika setuju · kesediaan ${Math.round(n.willingness * 100)}%`;
    default:
      return '';
  }
}
