// PLATFORM · manifest of the Crisis Interrupt module (read by the registry).
import platform from '../../content/crisis-interrupt/platform';
import reviewer from '../../content/crisis-interrupt/reviewer';
import longsor from '../../content/crisis-interrupt/longsor';

export default {
  id: 'crisis-interrupt',
  order: 51,
  kind: 'overlay',
  status: 'experimental',
  types: ['crisis_interrupt'],
  label: 'Crisis Interrupt',
  name: 'Sirene',
  summary: 'Misi sedang berjalan, lalu dunia berubah: satu peristiwa mendadak, jam yang terkuras, kartu respons terbatas — arena meramal akibatnya, tahan untuk mengunci.',
  confluence: { title: 'Crisis Interrupt', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39354485/Crisis+Interrupt' },
  doc: 'docs/product/modules/CRISIS_INTERRUPT.md',
  platform: [
    'Adegan tuan rumah: lintasan misi (stasiun blok 3/4 berlampu, token berjalan), meter vital berbentuk tabung, sumber daya sebagai koin',
    'Siklus: misi tenang → interupsi masuk (token berhenti, rintangan jatuh ke lintasan, pita alarm, ruangan memerah, getar + sirene) → dok naik menutupi arena',
    'Dok interupsi dengan tata bahasa Crisis di shell live: lempeng gelap bertepi sinyal, peristiwa di kiri, kartu krem besar di kanan, timer yang terkuras',
    'Urgensi: tingkat (rendah · sedang · tinggi · kritis) dengan eskalasi di timer; ragu = urgensi naik dan vital terkikis (bleed) di depan mata',
    'Lihat sebelum memutuskan (hover / fokus / ketuk / tombol 1–N): jarum biru + segmen ramalan di meter, koin yang dipertaruhkan terangkat, nasib rintangan, penanda “nanti” di stasiun berikut',
    'Biaya melebihi sumber daya → kartu terkunci otomatis dengan alasan; ditolak dengan getar + bunyi',
    'Tahan untuk mengunci (zona jempol, ⏎/spasi); waktu habis → respons bawaan konten dijalankan dan ditandai timed_out',
    'Setelah dikunci: cap, meter bergerak, koin terpakai, token lanjut/tertahan/mundur sesuai nada akibat, tiket reaksi meneruskan akibat tertunda ke modul berikut',
    'Keluaran crisis_interrupt sesuai Confluence + waktu respons, eskalasi, deliberasi; mode arena/dock: dok saja dengan onChange/onPreview',
  ],
  content: [
    'Misi berjalan: label, tujuan, stasiun, posisi sekarang',
    'interrupt_event: id, kicker, tag, judul, konteks, stasiun yang terkena, glyph',
    'urgency: tingkat awal, detik jendela respons, eskalasi (setelah n detik → tingkat, isyarat, bleed per vital)',
    'response_options: kicker, label, deskripsi, akibat cepat (hint), glyph',
    'response_cost per respons (sumber daya) · resources yang dimiliki',
    'immediate_effect & deferred_effect (label, teks, stasiun, dampak) · outcome (nada + teks)',
    'default_response_id bila waktu habis · vitals (di arena diberikan arena sendiri)',
  ],
  packs: [platform, reviewer, longsor],
  load: () => import('./Surface.jsx'),
};
