// PLATFORM · manifest of the Bot Council module (read by the registry).
import platform from '../../content/bot-council/platform';
import payment from '../../content/bot-council/payment';
import convoy from '../../content/bot-council/convoy';

export default {
  id: 'bot-council',
  order: 32,
  kind: 'input',
  status: 'experimental',
  types: ['bot_council'],
  label: 'Bot Council',
  name: 'Meja Dewan',
  summary: 'Beberapa penasihat tidak sepakat. Dengarkan alasannya, lalu ikuti salah satu.',
  confluence: { title: 'Bot Council', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39288914/Bot+Council' },
  doc: 'docs/product/modules/BOT_COUNCIL.md',
  platform: [
    'Ruang dewan 3/4: penasihat digambar platform dari kunci persona (penjaga, pembangun, analis, bendahara, pengintai, pembela, ahli strategi, skeptis) di balik meja kayu, jendela bercahaya di belakang',
    'Lampu bankir di tiap meja = keyakinan; deret koin mint/bara = rekam jejak (tepat / meleset); plakat kuningan = nama',
    'Gestur: ketuk penasihat = dengarkan (kartu kertas terbuka) → tantang (lampu berkedip, keyakinan bergeser) → sematkan bukti sebagai alasan → seret stempel kuningan ke meja yang diikuti (atau tombol Ikuti / tombol F) → tahan untuk memutuskan',
    'Usap plakat ke bawah = tolak (plakat terbalik "Ditolak", sosok bersandar redup); chip "gabung" muncul di meja yang punya sintesis dengan pilihanmu, tali emas mengikat dua meja',
    'Peta klaim: satu sumbu per metrik, token tiap penasihat (cincin = keyakinan); garis emas = putusanmu, cincin biru putus-putus = "jika diikuti" saat menyorot/menyeret',
    'Tolak semua dan Tunda sebagai langkah seluruh meja; aturan: minimal penasihat didengar, alasan wajib',
    'Setelah diputuskan: cap "Diputuskan", tiap penasihat bereaksi di gelembungnya, keluaran bot_council dicatat',
    'Ponsel: satu gelembung bicara di atas ruang dengan ekor ke kursi, aksi utama di bilah bawah; papan ketik (←/→, Enter, F, X, Esc), aria-label lengkap, prefers-reduced-motion; mode dock untuk arena',
  ],
  content: [
    'Kicker, judul, prompt (situasi yang diperdebatkan)',
    'advisors: id, nama, peran, persona, stance, argument, bias_or_priority, evidence (pendukung / kelemahan), risk_note, suggested_action',
    'confidence (0–1), track_record (tepat / total), claims per metrik, challenge (pertanyaan, jawaban, keyakinan sesudahnya), reaction (diikuti / ditolak)',
    'claim_metrics: id, label, satuan, higher_is_better (di arena bisa memakai vitals)',
    'syntheses: pasangan penasihat yang bisa digabung, label, stance, klaim gabungan',
    'parameters (tampilkan keyakinan / rekam jejak / klaim) dan rules (allowed_decisions, require_reason, min_inspected)',
  ],
  packs: [platform, payment, convoy],
  load: () => import('./Surface.jsx'),
  loadNext: () => import('./Next.jsx'), // Lab only, until it is approved for the arena
  dock: true,
};
