// PLATFORM · manifest of the Visual Mission Board module (read by the registry).
import platform from '../../content/mission-board/platform';
import rilis from '../../content/mission-board/rilis';
import banjir from '../../content/mission-board/banjir';

export default {
  id: 'mission-board',
  order: 53,
  kind: 'overlay',
  status: 'experimental',
  types: ['visual_mission_board'],
  label: 'Visual Mission Board',
  name: 'Meja Situasi',
  summary: 'Situasi misi sebagai diorama: zona, aktor, sinyal dan token di satu meja; yang diminta sekarang disorot lampu, tiap langkah memajukan waktu satu ketukan.',
  confluence: { title: 'Visual Mission Board', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39223442/Visual+Mission+Board' },
  doc: 'docs/product/modules/VISUAL_MISSION_BOARD.md',
  platform: [
    'Meja diorama (register Pabrik Hidup): zona = petak timbul dengan tanah sendiri (jalan, sungai + jembatan, halaman, ladang, kota, sirkuit), jalan servis dengan lampu & lalu lintas',
    'Aktor = figur 3/4 berdasarkan kunci (tim, markas, bot, kendaraan, server, lawan, warga, depo, stasiun) dengan keadaan terbaca: normal · tertekan · lumpuh',
    'Sinyal = gelembung isu (di aktor) atau suar (di zona): peringatan, penghambat, peluang, petunjuk, peristiwa datang (ETA), ketergantungan; yang tersembunyi tertutup kabut',
    'Yang diminta sekarang: catatan krem tersemat + lampu di zona + label "DIMINTA" di bendanya; tombol pada catatan langsung membuka langkahnya',
    'Pilih benda → hanya aksi milik benda itu (kartu krem: kata kerja, akibat per tekanan, apa yang dituntaskan/dibuka, apa yang mendarat karena waktu maju)',
    'Token: seret dari baki ke sasaran yang menyala, atau ketuk token lalu ketuk sasaran (keyboard: Enter lalu Tab ke sasaran)',
    'Ramalan sebelum bertindak: jarum & meter hantu biru, gelembung bercentang, jalur gerak putus-putus, cincin merah "akan mendarat", penanda akhir giliran',
    'Waktu: tiap langkah = satu ketukan; peristiwa yang ditunggu mendarat saat ETA tercapai (dibagi dua bila dilindungi); senja makin gelap tiap ketukan',
    'Batalkan gratis sampai diputuskan; tahan untuk mengakhiri giliran → sisa ketukan berjalan di papan, kronik giliran, lalu keluaran tercatat',
    'Ponsel: lot 2 kolom, inspektur sebagai lembar di zona jempol, ketuk kartu sekali = ramalan, dua kali = mainkan',
  ],
  content: [
    'Judul, kicker, prompt, misi, dan yang diminta (judul, isi, focus_id)',
    'parameters: max_moves, min_moves, ground (terrain · blueprint · circuit)',
    'zones: label, petunjuk, ground (road · water · yard · field · urban · circuit)',
    'actors: label, peran, zone_id, skin, side (own · ally · neutral · rival)',
    'signals: label, kind, zone_id atau actor_id, severity 1–3, hidden, eta, on_land (delta, down, text), detail',
    'tokens: label, glyph, count, hint · links: from, to, label, hidden',
    'pressure: 1–3 trek (id, label, value, max, better, limit)',
    'actions: verb platform + label, on, token?, delta, resolves, reveals, move_to, delay, text',
    'rules.objectives: act_on · resolve · reveal · keep · pressure · moves (required?)',
  ],
  packs: [platform, rilis, banjir],
  load: () => import('./Surface.jsx'),
};
