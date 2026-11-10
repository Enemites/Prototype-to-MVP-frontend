// PLATFORM · manifest of the Flow module (read by the registry).
import platform from '../../content/flow/platform';
import rantaiPasok from '../../content/flow/rantai-pasok';
import igd from '../../content/flow/igd';

export default {
  id: 'flow',
  order: 29,
  kind: 'input',
  status: 'defined',
  types: ['flow', 'flow_input', 'flow_output'],
  label: 'Flow',
  name: 'Bengkel Mesin',
  summary: 'Rakit ulang mesin proses: sambung, sisip, putus, ganti jenis — lalu tarik tuas uji jalan dan lihat alirannya menyala atau macet.',
  confluence: { title: 'Flow', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223298/Flow' },
  doc: 'docs/product/modules/FLOW.md',
  platform: [
    'Tata letak otomatis berlapis (sumber → tahap → tujuan), mendatar di desktop dan menurun di ponsel; stasiun meluncur ke tempat baru setelah tiap ubahan',
    'Stasiun diorama 3/4 per node_type (sumber = silo, proses = bengkel bergigi, cabang = menara sinyal, tujuan = depo, hambatan = palang) + rambu glyph dari set resmi',
    'Sambungan per edge_type: pipa konveyor (sequence), jalan (route), sumbu (cause), kabel sinyal (dependency, menahan target sampai sumbernya jalan)',
    'Gestur: tarik ⊕ = sambung (menempel ke stasiun terdekat), seret stasiun ke pipa = sisip/ubah urutan, seret komponen dari baki = tambah node, gores pipa = putus, ketuk = inspektur (ganti jenis, lepas, jenis sambungan)',
    'Ramalan bayangan selama di tangan: label aksi, alasan penolakan, skor dan jumlah yang sampai sebelum → sesudah',
    'Mesin aliran deterministik (kapasitas, antrean, pembagian cabang, hambatan, ketergantungan, putaran) + evaluasi aturan/batasan/sasaran',
    'Tuas Uji jalan: muka aliran merambat lapis demi lapis, stasiun menyala, peti menumpuk di stasiun macet, hambatan memercik, depo terisi, cap MESIN BEKERJA / BELUM BEKERJA',
    'Papan uji: lampu per aturan, batasan, sasaran; sorot lampu → pelakunya menyala di papan',
    'Mode keluaran (hanya lihat + uji) → Ambil alih → mode masukan; urungkan, kembalikan, tahan untuk mengunci',
    'Papan ketik (Tab, Enter, C = sambung, Delete), aria-live, prefers-reduced-motion; mode dock untuk arena',
    'Keluaran sesuai skema flow (nodes, edges, operations, valid, confirmed) + log operasi dan hasil uji',
  ],
  content: [
    'parameters: mode (input | output), editable, unit, default_edge',
    'node_types / edge_types: nama domain untuk tiap jenis platform',
    'nodes: label, type, rate (sumber), capacity (proses), need (tujuan), locked, glyph, note',
    'edges: from, to, type, weight (pembagian cabang), locked',
    'content.parts: komponen yang boleh ditambah (label, type, capacity, cost, glyph, note) + budget_unit + pesan lulus/gagal',
    'rules: no_orphan, no_dead_end, branches, acyclic, forbid(from,to), reach — hard = ditolak saat menyambung',
    'constraints: budget, max_nodes, max_steps, order (before → after)',
    'evaluation: feedback (run | live | none), pass, goals (need, no_bottleneck, no_blocked, no_waiting, reach), weights',
  ],
  packs: [platform, rantaiPasok, igd],
  load: () => import('./Surface.jsx'),
  dock: true,
};
