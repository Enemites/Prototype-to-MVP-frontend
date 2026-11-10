// PLATFORM · manifest of the Voting module (read by the registry).
import platform from '../../content/voting/platform';
import startup from '../../content/voting/startup';
import kota from '../../content/voting/kota';

export default {
  id: 'voting',
  order: 21,
  kind: 'input',
  status: 'defined',
  types: ['voting'],
  label: 'Voting',
  name: 'Ruang Sidang',
  summary: 'Keputusan kolektif: baca sikap tiap kursi, jatuhkan tokenmu, buka kotak suara — aturan yang memutuskan.',
  confluence: { title: 'Voting', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39387159/Voting' },
  doc: 'docs/product/modules/VOTING.md',
  platform: [
    'Ruang sidang: meja setengah lingkaran kayu di bawah satu lampu, kursi = medali kuningan dengan inisial',
    'Chip condong + cincin keyakinan per kursi; kursi tertutup bertanda "?", kursi absen redup',
    'Kotak suara ilustrasi 3/4 per opsi; kolom chip = perolehan, kolom putus-putus biru = ramalan dari ucapan dewan',
    'Lima aturan hitung dari satu tata bahasa: single (mayoritas), weighted, approval, ranked (Borda), veto',
    'Garis mayoritas, cek kuorum, pemecah seri (ketua / status quo / bobot / putaran ulang), X merah untuk veto',
    'Gestur: ketuk kursi = baca sikap · ketuk/seret token ke kotak = memberi suara · tahan = buka kotak · terima / gugat',
    'Aktor ayun bereaksi langsung pada suaramu ("ikut kamu"); saat hitung, aktor yang berbalik ditandai',
    'Hitung dramatis: chip terbang dari tiap kursi satu per satu, pita hasil dicap',
    'Keluaran sesuai skema voting (votes, result_option_id, rule, quorum_met, confirmed)',
  ],
  content: [
    'Pertanyaan, kicker, judul',
    'actors: nama, peran, inisial, condong (lean), keyakinan, tertutup, hadir, suara sebenarnya (vote), veto, sway',
    'options: label, kicker, glyph dari set resmi, status quo',
    'ballot_type, quorum, weighting, tie_breaker, rank_depth, challenge_allowed',
    'discussion_state: argumen tiap aktor sebelum voting',
  ],
  packs: [platform, startup, kota],
  load: () => import('./Surface.jsx'),
};
