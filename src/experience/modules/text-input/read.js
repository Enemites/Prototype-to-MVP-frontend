// PLATFORM · Text Input — how the platform reads what the user writes.
//
// Pure functions only. The platform never grades meaning (that is the world
// model's job after commit); it reads *signals* that a writer can see and act
// on while writing: how deep the text is, which interpretation targets show a
// cue, what function the text has (answer, question, …) and whether a
// validation rule still blocks the send.

export const TYPES = ['answer', 'question', 'explanation', 'hypothesis', 'reflection', 'clarification'];

export const TYPE_LABEL = {
  answer: 'Jawaban',
  question: 'Pertanyaan',
  explanation: 'Penjelasan',
  hypothesis: 'Hipotesis',
  reflection: 'Refleksi',
  clarification: 'Klarifikasi',
};

/** Depth levels owned by the platform; content picks one (and may raise min_words). */
export const DEPTH = {
  brief: { i: 0, label: 'Singkat', words: 4, reasons: 0, sentences: 1, note: 'satu kalimat cukup' },
  reasoned: { i: 1, label: 'Beralasan', words: 15, reasons: 1, sentences: 1, note: 'butuh alasan' },
  deep: { i: 2, label: 'Mendalam', words: 40, reasons: 2, sentences: 3, note: 'butuh penalaran eksplisit' },
};

/* ── language cues (platform; Indonesian first, a little English) ──────── */
// No lookbehind (older iOS Safari cannot parse it): the left word boundary is
// checked by hand in findAll/count.
const W = (list) => new RegExp(`(?:${list.join('|')})(?![\\p{L}])`, 'giu');
export const CUES = {
  reason: W(['karena', 'sebab', 'sehingga', 'maka', 'akibatnya', 'oleh karena itu', 'agar', 'supaya', 'jadi', 'artinya', 'berarti', 'because', 'therefore', 'so that']),
  contrast: W(['tapi', 'tetapi', 'namun', 'meski', 'meskipun', 'walau', 'walaupun', 'padahal', 'risiko\\w*', 'berisiko', 'korban\\w*', 'mengorbankan', 'pengorbanan', 'trade-?off', 'konsekuensi', 'tidak akan', 'berhenti', 'tunda\\w*', 'menunda', 'melepas', 'biaya\\w*', 'kehilangan']),
  number: /\d[\d.,]*\s*(?:%|persen|jt|juta|m|miliar|rb|ribu|k|x|kali|jam|hari)?|(?:satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|separuh|setengah|seratus|ratusan|ribuan|puluhan)(?![\p{L}])/giu,
  time: W(['\\d+\\s*(?:detik|menit|jam|hari|minggu|pekan|bulan|kuartal|tahun)', 'detik', 'menit', 'jam', 'hari', 'minggu', 'pekan', 'bulan', 'kuartal', 'tahun', 'besok', 'lusa', 'malam ini', 'pagi', 'sore', 'shift', 'q[1-4]', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'sebelum', 'sesudah', 'setelah', 'tenggat', 'deadline']),
  question: /\?|(?:apa|apakah|mengapa|kenapa|bagaimana|berapa|siapa|kapan|di mana|dimana|bisakah|haruskah)(?![\p{L}])/giu,
  test: W(['uji', 'menguji', 'tes', 'cek', 'periksa', 'memeriksa', 'ukur', 'mengukur', 'bandingkan', 'membandingkan', 'buktikan', 'membuktikan', 'bukti', 'data', 'log', 'sampel', 'lihat apakah', 'kalau benar', 'jika benar']),
  action: W(['akan', 'kita', 'saya akan', 'lakukan', 'tambah\\w*', 'pindah\\w*', 'alihkan', 'buka', 'tutup', 'kirim', 'panggil', 'hentikan', 'mulai']),
};

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reOfWords = (words) => (words?.length ? new RegExp(words.map((w) => esc(String(w).toLowerCase())).join('|'), 'giu') : null);

export const wordsOf = (t) => (t.trim() ? t.trim().split(/\s+/).filter(Boolean) : []);
const sentencesOf = (t) => t.split(/[.!?…]+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= 3);
const isL = (c) => !!c && /[\p{L}\d]/u.test(c);
const count = (re, t) => findAll(re, t).length;

/** Expand [a,b) to whole words so a cue inside "mengorbankan" marks the word. */
function expand(t, a, b) {
  const isW = (c) => !!c && /[\p{L}\d-]/u.test(c);
  while (a > 0 && isW(t[a - 1])) a--;
  while (b < t.length && isW(t[b])) b++;
  return [a, b];
}

function findAll(re, t) {
  const out = [];
  if (!re) return out;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(t))) {
    if (!m[0]) {
      re.lastIndex++;
      continue;
    }
    // left boundary: a cue must start a word (a "?" or a digit may follow anything)
    if (/\p{L}/u.test(m[0][0]) && isL(t[m.index - 1])) continue;
    let end = m.index + m[0].length;
    while (end > m.index + 1 && /[\s.,;:]/.test(t[end - 1])) end--;
    out.push(expand(t, m.index, end));
  }
  return out;
}

/* ── pack normalization: Lab pack or arena payload, both work ──────────── */

const LEGACY_SIGNAL = [
  [/angka|data|jumlah|metrik|ukur/i, 'number'],
  [/trade|korban|risiko|biaya/i, 'contrast'],
  [/waktu|tenggat|hari|jadwal/i, 'time'],
  [/alasan|karena|sebab/i, 'reason'],
  [/uji|bukti|tes/i, 'test'],
  [/tanya|pertanyaan/i, 'question'],
];

const SKINS = new Set(['hall', 'tower', 'ward', 'post', 'lab', 'office']);

/**
 * Accepts either a Lab content pack (Confluence AI-side fields) or the arena
 * payload the world model sends today ({prompt, placeholder, min_length,
 * max_length, stance_chips, signals}). Returns one internal shape.
 */
export function normalize(raw = {}) {
  const p = raw?.payload?.data ?? raw?.payload ?? raw ?? {};
  const vr = p.validation_rule ?? {};
  const depthRaw = p.minimum_depth ?? (p.min_length >= 40 ? 'reasoned' : p.min_length ? 'brief' : 'brief');
  const depthKey = typeof depthRaw === 'string' ? depthRaw : depthRaw?.level ?? 'reasoned';
  const depth = DEPTH[depthKey] ? depthKey : 'reasoned';
  const minWords = Math.max(DEPTH[depth].words, (typeof depthRaw === 'object' && depthRaw?.min_words) || 0);
  let targets = p.interpretation_target;
  if (!Array.isArray(targets)) targets = targets ? [targets] : [];
  if (!targets.length && Array.isArray(p.signals))
    targets = p.signals.map((label, i) => ({ id: `s${i}`, label, detect: LEGACY_SIGNAL.find(([re]) => re.test(label))?.[1] }));
  targets = targets.slice(0, 5).map((t, i) => {
    const o = typeof t === 'string' ? { label: t } : t;
    const detect = [].concat(o.detect ?? []).filter((k) => CUES[k]);
    return { id: o.id ?? `t${i}`, label: o.label ?? `Sasaran ${i + 1}`, hint: o.hint ?? '', scaffold: o.scaffold ?? '', ask: o.ask ?? '', ideas: o.ideas ?? [], glyph: o.glyph, detect, cues: o.cues ?? [], re: reOfWords(o.cues) };
  });
  const fu = p.follow_up_policy;
  const follow = typeof fu === 'string' ? { allowed: fu !== 'never' && fu !== 'none', max_questions: 1 } : { allowed: !!fu?.allowed, max_questions: fu?.max_questions ?? 1, note: fu?.note };
  const expected = TYPES.includes(p.expected_response_type) ? p.expected_response_type : 'answer';
  const rel = vr.relevance ?? (p.relevance_terms ? { terms: p.relevance_terms } : null);
  return {
    prompt: p.prompt ?? '',
    expected,
    depth,
    minWords,
    minChars: vr.min_chars ?? p.min_length ?? 0,
    maxChars: vr.max_chars ?? p.max_length ?? 600,
    required: vr.required !== false,
    relevance: rel?.terms?.length ? { re: reOfWords(rel.terms), mode: rel.mode === 'block' ? 'block' : 'warn', terms: rel.terms } : null,
    targets,
    follow,
    recipient: { name: p.recipient?.name ?? 'Penerima', role: p.recipient?.role ?? '', skin: SKINS.has(p.recipient?.skin) ? p.recipient.skin : 'office' },
    slip: { kind: p.slip?.kind ?? 'Kawat', from: p.slip?.from ?? 'Kamu', number: p.slip?.number ?? '0427' },
    placeholder: p.placeholder ?? 'Tulis dengan kalimatmu sendiri…',
    scaffolds: (p.scaffolds ?? p.stance_chips ?? []).slice(0, 6),
    clock: p.clock ?? null,
    topics: (p.topics ?? []).map((t) => ({ id: t.id, re: reOfWords(t.cues) })),
  };
}

/* ── reading the text ──────────────────────────────────────────────────── */

/** Which function does the text have? Strong markers override the expected type. */
export function detectType(text, expected) {
  const t = text.toLowerCase();
  if (!t.trim()) return expected;
  if (/(?:^|[^\p{L}])(maksud(nya)?|yang dimaksud|klarifikasi|tolong jelaskan|apakah artinya|maksud anda)(?![\p{L}])/u.test(t)) return 'clarification';
  if (/(?:^|[^\p{L}])(saya sadar|saya belajar|seharusnya saya|pola saya|kesalahan saya|ke depan saya|saya cenderung|saya terlalu|saya keliru)(?![\p{L}])/u.test(t)) return 'reflection';
  if (/(?:^|[^\p{L}])(dugaan|saya duga|menduga|hipotesis|kemungkinan besar|mungkin karena|bisa jadi|seandainya|jika benar|kalau benar)(?![\p{L}])/u.test(t)) return 'hypothesis';
  if (/\?\s*$/.test(t.trim()) || /\?\s+\S/.test(t)) return 'question';
  if (expected === 'question' || expected === 'answer') return expected;
  if (count(CUES.reason, t) > 0) return 'explanation';
  return expected;
}

function depthOf(text, model) {
  const w = wordsOf(text).length;
  const reasons = count(CUES.reason, text);
  const sentences = Math.max(w ? 1 : 0, sentencesOf(text).length);
  const meets = (k) => {
    const d = DEPTH[k];
    const words = k === model.depth ? model.minWords : d.words;
    if (w < words) return false;
    if (k === 'brief') return true;
    // explicit reasoning, or enough text that reasoning is likely there
    return (reasons >= d.reasons && sentences >= d.sentences) || w >= words * 1.8;
  };
  const level = meets('deep') ? 2 : meets('reasoned') ? 1 : meets('brief') ? 0 : -1;
  const raw = Math.min(1, w / 48) * 0.72 + Math.min(1, reasons / 2) * 0.18 + Math.min(1, sentences / 3) * 0.1;
  const floor = level >= 0 ? (level + 1) / 3 - 0.02 : 0;
  const ceil = level < 2 ? (level + 2) / 3 - 0.04 : 1;
  return { words: w, reasons, sentences, level, score: Math.max(floor, Math.min(ceil, raw)) };
}

/**
 * Read the draft: depth, cues per target (with marks to highlight), detected
 * type, validation state, and the forecast of how the recipient will receive it.
 */
export function readText(text, model, chosenType) {
  const depth = depthOf(text, model);
  const marks = [];
  const hits = model.targets.map((tg, i) => {
    let ranges = [];
    for (const k of tg.detect) ranges = ranges.concat(findAll(CUES[k], text));
    ranges = ranges.concat(findAll(tg.re, text));
    for (const [a, b] of ranges) marks.push({ a, b, i });
    return ranges.length > 0;
  });
  // overlap: first come, first served
  marks.sort((x, y) => x.a - y.a || y.b - x.b);
  const clean = [];
  for (const m of marks) if (!clean.length || m.a >= clean[clean.length - 1].b) clean.push(m);

  const detected = detectType(text, model.expected);
  const type = chosenType ?? detected;
  const covered = hits.filter(Boolean).length;
  const coverage = model.targets.length ? covered / model.targets.length : 1;
  const chars = text.trim().length;
  const offTopic = model.relevance && depth.words >= 6 && findAll(model.relevance.re, text).length === 0;

  const need = DEPTH[model.depth];
  let block = null;
  if (model.required && !chars) block = { k: 'empty', text: 'Tulis jawabanmu dulu' };
  else if (chars > model.maxChars) block = { k: 'long', text: `Terlalu panjang. Pangkas ${chars - model.maxChars} karakter` };
  else if (depth.words < model.minWords || chars < model.minChars) {
    const left = Math.max(model.minWords - depth.words, 0);
    block = { k: 'short', text: left > 0 ? `${left} kata lagi` : `${model.minChars - chars} karakter lagi` };
  } else if (depth.level < need.i) block = { k: 'depth', text: need.i === 2 ? 'Butuh penalaran: tambah “karena…”, “sehingga…”' : 'Tambahkan alasanmu: “karena…”' };
  else if (offTopic && model.relevance.mode === 'block') block = { k: 'off', text: 'Belum menyinggung konteks pertanyaan' };

  const missing = model.targets.filter((_, i) => !hits[i]);
  const offType = type !== model.expected;
  const followUp = model.follow.allowed && !block && (missing.length > 0 || offType || depth.level < need.i);

  return { depth, hits, marks: clean, detected, type, covered, coverage, chars, offTopic, block, ready: !block, missing, offType, followUp };
}

/** Confluence output for Text Input (+ optional platform extensions). */
export function outputOf(model, text, r, extra) {
  return {
    module_type: 'text',
    feature_type: 'text_input',
    action_data: {
      text: text.trim(),
      response_type: r.type,
      revision_count: extra.revisions,
      confirmed: !!extra.confirmed,
      // platform extensions — what the client could already see
      expected_response_type: model.expected,
      word_count: r.depth.words,
      depth_level: r.depth.level >= 0 ? Object.keys(DEPTH)[r.depth.level] : null,
      interpretation_hits: model.targets.filter((_, i) => r.hits[i]).map((t) => t.id),
      scaffolds_used: extra.scaffolds,
      follow_up_expected: r.followUp,
    },
    summary: { topics: model.topics.filter((t) => findAll(t.re, text).length).map((t) => t.id), parts: model.targets.filter((_, i) => r.hits[i]).map((t) => t.id) },
    captured_at: new Date().toISOString(),
  };
}
