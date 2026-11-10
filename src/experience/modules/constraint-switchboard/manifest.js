// PLATFORM · manifest of the Constraint Switchboard module (read by the registry).
import platform from '../../content/constraint-switchboard/platform';
import rilis from '../../content/constraint-switchboard/rilis';
import konvoi from '../../content/constraint-switchboard/konvoi';

export default {
  id: 'constraint-switchboard',
  order: 26,
  kind: 'input',
  status: 'experimental',
  types: ['constraint_switchboard'],
  label: 'Constraint Switchboard',
  name: 'Panel Sekring',
  summary: 'Balik sakelar batasan dan lihat ruang layak berubah seketika: meteran bergeser, lampu opsi menyala atau padam, konflik memercik — lalu kunci konfigurasinya.',
  confluence: { title: 'Constraint Switchboard', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813143/Constraint+Switchboard' },
  doc: 'docs/product/modules/CONSTRAINT_SWITCHBOARD.md',
  platform: [
    'Lemari sekring baja hangat di bawah satu lampu: pita label krem, tuas yang menjepret naik (ON) / turun (OFF), LED status',
    'Satu verba: balik sakelar — ketuk, seret tuas naik/turun, tombol 1–9, ↑ ↓ pada sakelar yang difokus; Esc kembali ke posisi awal',
    'Lima toggle_state dari satu tata bahasa: enabled, disabled, forced (penjepit merah "Wajib"), locked (label gembok), unavailable (pelat penutup)',
    'Pembacaan langsung: meteran skala kertas per metrik (jarum = sekarang, segitiga = tanpa batasan, pita hijau = target, arsir = bahaya), delta vs tanpa batasan',
    'Papan annunciator "ruang layak": opsi menyala atau padam dengan alasan (padam oleh / butuh), hitungan menyala',
    'Ramalan sebelum membalik (hover / fokus): jarum putus-putus biru, lampu "akan padam / akan menyala", konflik baru, lampu target berubah',
    'Konflik: LED berkedip + percik ⚡ bernomor pada sakelar yang bentrok; panel "trip" (policy block) atau dicatat (policy record); ruang layak kosong selalu trip',
    'Lampu target misi, beban panel (max_enabled), slip kertas akibat; tahan untuk mengunci → cap "Dikunci", keluaran constraint_switchboard',
    'Ponsel: strip pembacaan lengket di atas, papan lampu 2 kolom, sakelar di zona jempol',
  ],
  content: [
    'Kicker, judul, prompt; objective: label, deskripsi, targets (metric, min / max)',
    'metrics: label, short, unit, base (dunia tanpa batasan), min, max, good up/down, danger',
    'constraints: kicker, label, on_text, off_text',
    'options (ruang layak): label, detail',
    'toggle_state: enabled / disabled / locked / forced / unavailable + alasan',
    'effects: tradeoff_delta tiap batasan saat aktif, per metrik',
    'conflicts: set batasan yang tidak bisa dipenuhi bersama + alasan; feasibility: blocked_by / needs per opsi',
    'Parameter: conflict_policy (block / record), max_enabled, empty_space_reason',
  ],
  packs: [platform, rilis, konvoi],
  load: () => import('./Surface.jsx'),
};
