// PLATFORM · manifest of the Prompt Suggestion Popup module (read by the registry).
import platform from '../../content/prompt-suggestion/platform';
import convoy from '../../content/prompt-suggestion/convoy';
import line from '../../content/prompt-suggestion/line';

export default {
  id: 'prompt-suggestion',
  order: 50,
  kind: 'overlay',
  status: 'experimental',
  types: ['prompt_suggestion_popup'],
  label: 'Prompt Suggestion Popup',
  name: 'Bisikan Tepi',
  summary: 'Saat kamu tertahan, satu catatan kecil menempel di sasaran: seret untuk memakai, lempar untuk membuang — kamu tetap yang memutuskan.',
  confluence: { title: 'Prompt Suggestion Popup', url: 'https://novaxarena.atlassian.net/wiki/spaces/KAN/pages/39813122/Prompt+Suggestion+Popup' },
  doc: 'docs/product/modules/PROMPT_SUGGESTION_POPUP.md',
  platform: [
    'Pengamat pemicu lokal: ragu (diam), memilih sasaran yang buktinya kurang, bolak-balik pilihan, menulis-hapus berulang',
    'Catatan krem “bisikan” yang menempel ke sasaran dengan benang dan pin; satu bisikan sekaligus, tumpukan 1–3 saran',
    'Gestur: seret ke sasaran = pakai, lempar ke samping = buang, Nanti/Esc = lipat jadi tab, Kenapa? = balik kartu',
    'Pratinjau sebelum memakai: angka sasaran lama → baru, jalur bayangan di peta, sasaran bergaris putus-putus saat diseret',
    'Pakai = jadi “Langkahmu” di sasaran (bisa dibatalkan); keputusan tetap lewat tahan-untuk-memutuskan',
    'Pagar: tidak muncul sebelum pemicu, dibuang = tidak diulang, tak pernah merebut fokus, status ajudan terlihat',
    'Dua host demo: peta cabang diorama (keputusan) dan slip Kawat dari Text Input (teks), dengan rasio kalimat milik sendiri',
    'Keluaran prompt_suggestion_popup (+ jejak respons, waktu muncul, pilihan/teks host)',
  ],
  content: [
    'trigger_context (hesitation, contradiction, missing_evidence, repeated_failure, unresolved_branch) + trigger (on, idle_ms, delay_ms)',
    'target: id + label objek yang ditempeli',
    'suggestions 1–3: suggestion, rationale, cost_or_tradeoff, converted_action, effect (delta angka/bukti atau pembuka kalimat)',
    'host: decision (origin, destination, metrics, options) atau text (skema Text Input)',
    'rules: max_suggestions, repeat_after_reject, user_commits',
  ],
  packs: [platform, convoy, line],
  load: () => import('./Surface.jsx'),
};
