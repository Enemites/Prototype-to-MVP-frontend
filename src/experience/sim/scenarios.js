// DEMO CONTENT — authored fixtures that stand in for the Problem Generator
// and the world model while the backend engine is not wired. The stage only
// reads the world shape; replacing this file with a live source changes
// nothing in the UI.

import { rangesFromEffects, sumEffects, clamp } from '../model';

const opt = (o) => ({ ...o, forecast: rangesFromEffects(o.effects) });

/** Selection beat: options carry their own effects + consequence story. */
function selection(id, prompt, options, extra = {}) {
  const opts = options.map(opt);
  return {
    module: {
      module_instance_id: id,
      module_type: 'selection',
      payload: {
        prompt,
        selection_mode: 'single',
        options: opts.map(({ id: oid, kicker, label, description, hint, tags, forecast, moods }) => ({
          id: oid,
          kicker,
          label,
          description,
          hint,
          tags,
          forecast,
          moods,
        })),
        ...extra,
      },
    },
    forecast(output, world) {
      const o = opts.find((x) => output?.selected_option_ids?.includes(x.id));
      if (!o) return null;
      const effects = typeof o.dynamic === 'function' ? sumEffects(o.effects, o.dynamic(world)) : o.effects;
      return { vitals: rangesFromEffects(effects), moods: o.moods ?? {} };
    },
    resolve(output, world) {
      const o = opts.find((x) => output?.selected_option_ids?.includes(x.id)) ?? opts.find((x) => x.fallback) ?? opts.at(-1);
      const effects = typeof o.dynamic === 'function' ? sumEffects(o.effects, o.dynamic(world)) : o.effects;
      return {
        choice: o.label,
        choiceId: o.id,
        effects,
        moods: o.moods,
        next: o.next,
        open: o.open,
        close: o.close,
        feed: o.feed,
        ...o.outcome,
      };
    },
  };
}

/* ======================================================================
   SCENARIO 1 — RUNWAY (startup)
   ====================================================================== */

const runway = {
  id: 'runway',
  domain: 'startup',
  domainLabel: 'Startup',
  codename: 'KIRIMIN',
  title: 'Runway',
  tagline: 'Tujuh bulan uang tersisa. Rival baru raise tiga kali lipat.',
  tension: ['Tumbuh cepat', 'Tetap hidup'],
  heat: 3,
  minutes: 8,
  live: true,
  role: 'CEO · startup logistik tahap seed',
  skills: ['Prioritisasi di bawah tekanan', 'Alokasi sumber daya', 'Komunikasi pemangku kepentingan'],
  brief: [
    'Kamu memimpin Kirimin — aplikasi yang menghubungkan 1.200 UMKM dengan kurir lokal.',
    'Uang di bank cukup untuk tujuh bulan. Pagi ini, rival terbesarmu mengumumkan pendanaan baru.',
    'Setiap keputusan menggeser dunia. Tidak ada jawaban benar — hanya konsekuensi.',
  ],
  clock: { unit: 'Minggu', start: 1, step: 2 },
  tick: { runway: -0.25 },
  vitals: [
    { id: 'runway', label: 'Runway', unit: 'bln', value: 7, min: 0, max: 12, decimals: 1, danger: { below: 3 } },
    { id: 'traction', label: 'Traksi', unit: 'idx', value: 34, min: 0, max: 100, decimals: 0, danger: { below: 15 } },
    { id: 'quality', label: 'Kualitas', unit: 'idx', value: 52, min: 0, max: 100, decimals: 0, danger: { below: 30 } },
    { id: 'morale', label: 'Moral tim', unit: 'idx', value: 68, min: 0, max: 100, decimals: 0, danger: { below: 35 } },
    { id: 'heat', label: 'Tekanan pasar', unit: 'idx', value: 61, min: 0, max: 100, decimals: 0, danger: { above: 80 }, invert: true },
  ],
  stakeholders: [
    { id: 'board', name: 'Dewan', role: 'Ingin pertumbuhan', initials: 'DW', mood: 0.1 },
    { id: 'team', name: 'Tim produk', role: 'Ingin fondasi', initials: 'TP', mood: 0.3 },
    { id: 'customers', name: 'Pelanggan', role: 'Ingin layanan stabil', initials: 'PL', mood: 0 },
    { id: 'investor', name: 'Investor', role: 'Ingin efisiensi', initials: 'IV', mood: 0.2 },
  ],
  threads: [
    { id: 't_rival', title: 'Gudangku raise 3x lipat', pressure: 'HIGH', origin: 'initial' },
    { id: 't_sync', title: 'Bug sinkronisasi stok gudang', pressure: 'MEDIUM', origin: 'initial' },
    { id: 't_board', title: 'Rapat dewan dalam 48 jam', pressure: 'MEDIUM', origin: 'initial' },
  ],
  advisor: {
    name: 'Bu Ratna',
    role: 'Mentor · eks-COO',
    idle: [
      'Diam juga keputusan. Biasanya yang paling mahal.',
      'Tidak ada pilihan yang bersih di sini. Pilih kotoran yang paling bisa kamu bersihkan nanti.',
      'Coba tanya: kalau ini salah, seberapa cepat aku tahu?',
      'Founder yang menunggu informasi sempurna biasanya menunggu sampai kasnya habis.',
    ],
    bad: [
      'Keputusan tadi… berani. Sangat berani.',
      'Warren Buffett juga pernah rugi. Bedanya, dia tidak berhenti di situ.',
      'Bekas luka ini nanti jadi cerita yang bagus di podcast.',
    ],
    good: [
      'Rapi. Dewan suka angka yang bergerak ke arah yang benar.',
      'Itu langkah orang yang sudah pernah terbakar.',
    ],
  },
  chatter: [
    { text: 'Slack #sales: “ada yang sudah lihat promo Gudangku?”', tone: 'bad', drift: { heat: 2 } },
    { text: '14 UMKM baru mendaftar dari Bandung', tone: 'good', drift: { traction: 1 } },
    { text: 'Grup WA kurir: “aplikasi lemot lagi, bos”', tone: 'bad', drift: { quality: -1 } },
    { text: 'Email investor: “Bisa call 15 menit minggu ini?”', tone: 'info' },
    { text: 'Jira: 3 bug baru berlabel P2', tone: 'neutral' },
    { text: '@umkmjaya memuji fitur lacak resi di X', tone: 'good' },
    { text: 'Kalender: 1:1 dengan Raka bergeser lagi', tone: 'neutral', drift: { morale: -1 } },
    { text: 'Dashboard: uptime 99,2% minggu ini', tone: 'info' },
    { text: 'Gudangku pasang billboard di Jl. Sudirman', tone: 'bad', drift: { heat: 1 } },
  ],
  start: 'b1',
  beats: {
    b1: {
      direction: 'REVEAL',
      headline: 'Tujuh bulan.',
      subline: 'Itu sisa napas Kirimin. Rival kamu baru saja raise tiga kali lipat.',
      title: 'Apa langkah pertamamu?',
      dispatch:
        'Pertumbuhan melambat dua minggu terakhir. Pagi ini Gudangku mengumumkan Seri A — tiga kali lipat dari seluruh uang yang pernah kamu kumpulkan. Dewan ingin melihat pertumbuhan. Tim engineering ingin dua bulan tenang untuk membereskan fondasi. Kamu tidak bisa memberi keduanya.',
      instruments: [
        {
          module_instance_id: 'b1_signups',
          module_type: 'data',
          payload: {
            title: 'Pendaftar mingguan',
            visualization_type: 'line_chart',
            unit: 'UMKM',
            chart: {
              x_key: 'label',
              y_key: 'value',
              data: [88, 96, 112, 131, 140, 138, 129, 124].map((value, i) => ({ label: `M-${8 - i}`, value })),
            },
          },
        },
        {
          module_instance_id: 'b1_burn',
          module_type: 'data',
          payload: { title: 'Burn bulanan', visualization_type: 'metric', value: 'Rp 410 jt', delta: '+6% MoM', tone: 'bad' },
        },
      ],
      decision: selection('b1_move', 'Mainkan satu kartu.', [
        {
          id: 'burn',
          kicker: 'A · Agresif',
          label: 'Bakar untuk tumbuh',
          description: 'Tiga kali lipatkan iklan berbayar dan gratis ongkir selama enam minggu.',
          hint: 'Traksi naik cepat. Tapi siapa yang menjawab tiket support saat volume naik?',
          tags: ['−Rp 1,1 M', '6 minggu'],
          effects: { runway: -1.6, traction: 18, quality: -6, morale: -7, heat: -8 },
          moods: { board: 0.35, team: -0.3, customers: 0.1, investor: 0.15 },
          next: 'b2g',
          open: [{ id: 't_support', title: 'Lonjakan tiket support', pressure: 'HIGH', origin: 'user_decision' }],
          close: ['t_board'],
          feed: [{ text: 'Iklan tayang di 6 kota. CPC naik 22%.', tone: 'info' }],
          outcome: {
            headline: 'Mesin pertumbuhan menyala. Dan mulai panas.',
            why: 'Iklan membawa pengguna lebih cepat daripada kemampuan produk untuk melayani mereka.',
            chain: ['Iklan 3x', 'Pendaftar +40%', 'Server & support kewalahan', 'Tiket menumpuk'],
          },
        },
        {
          id: 'fortify',
          kicker: 'B · Fondasi',
          label: 'Sprint reliabilitas',
          description: 'Bekukan fitur baru enam minggu. Bereskan sinkronisasi stok, uptime, dan onboarding.',
          hint: 'Produk membaik. Tapi pasar tidak menunggumu selesai bersih-bersih.',
          tags: ['6 minggu', 'tanpa fitur baru'],
          effects: { runway: -0.9, traction: -5, quality: 16, morale: 7, heat: 9 },
          moods: { board: -0.3, team: 0.4, customers: 0.2, investor: -0.1 },
          next: 'b2r',
          close: ['t_sync', 't_board'],
          open: [{ id: 't_churn', title: 'Gudangku mendekati klien besarmu', pressure: 'HIGH', origin: 'state_shift' }],
          feed: [{ text: 'Bug sinkronisasi stok ditutup. Tim merayakan dengan martabak.', tone: 'good' }],
          outcome: {
            headline: 'Fondasi mengeras. Pasar bergerak tanpamu.',
            why: 'Kualitas naik, tapi momentum yang hilang memberi ruang bagi rival yang baru kaya.',
            chain: ['Fitur dibekukan', 'Bug beres', 'Rival agresif masuk', 'Klien besar dilirik'],
          },
        },
        {
          id: 'bridge',
          kicker: 'C · Napas',
          label: 'Bridge dari angel',
          description: 'Kumpulkan Rp 2,5 M dari angel lama dengan valuasi datar.',
          hint: 'Runway lebih panjang, ekuitas lebih tipis — dan tiga minggu waktumu habis untuk pitching.',
          tags: ['+Rp 2,5 M', 'dilusi 8%'],
          effects: { runway: 2.8, traction: -2, quality: -1, morale: -4, heat: 5 },
          moods: { board: -0.1, team: -0.1, customers: 0, investor: 0.3 },
          next: 'b2r',
          close: ['t_board'],
          open: [{ id: 't_dd', title: 'Due diligence angel', pressure: 'MEDIUM', origin: 'user_decision' }],
          feed: [{ text: 'Term sheet ditandatangani. Dana cair 14 hari lagi.', tone: 'good' }],
          outcome: {
            headline: 'Napas lebih panjang. Fokus lebih pendek.',
            why: 'Uang masuk, tapi CEO yang sibuk pitching berarti keputusan produk tertunda.',
            chain: ['Pitching 3 minggu', 'Dana masuk', 'Keputusan produk tertunda', 'Rival bergerak'],
          },
        },
        {
          id: 'ally',
          kicker: 'D · Aliansi',
          label: 'Bermitra dengan 3PL',
          description: 'Integrasi dengan jaringan gudang nasional. Distribusi instan, tapi mereka memegang kendali harga.',
          hint: 'Jangkauan langsung melebar. Ketergantungan juga.',
          tags: ['bagi hasil 18%', '4 minggu'],
          effects: { runway: -0.5, traction: 10, quality: -3, morale: -1, heat: -4 },
          moods: { board: 0.2, team: -0.1, customers: 0.05, investor: 0.1 },
          next: 'b2g',
          close: ['t_board'],
          open: [
            { id: 't_dep', title: 'Ketergantungan pada mitra 3PL', pressure: 'MEDIUM', origin: 'dependency' },
            { id: 't_support', title: 'Lonjakan tiket support', pressure: 'HIGH', origin: 'state_shift' },
          ],
          feed: [{ text: 'Integrasi API 3PL live di 11 gudang.', tone: 'info' }],
          outcome: {
            headline: 'Jangkauan melebar dalam semalam.',
            why: 'Mitra membawa volume — termasuk volume masalah yang belum siap kamu tangani.',
            chain: ['Integrasi 3PL', 'Order naik', 'Integrasi rapuh', 'Tiket naik'],
          },
        },
      ]),
    },

    b2g: {
      direction: 'COMPLICATE',
      headline: 'Tiket ×3.',
      subline: 'Volume naik lebih cepat daripada kemampuan tim menjawabnya.',
      title: 'Triase antrean pagi ini.',
      dispatch:
        'Pukul 07.40. Antrean support berisi 212 tiket, dan lima di antaranya baru saja dieskalasi langsung ke kamu. Tim support cuma dua orang. Setiap tiket yang kamu tangani sendiri adalah satu jam yang tidak kamu pakai untuk hal lain.',
      countdown: 45,
      decision: swipeDecision(
        'b2g_triage',
        'Geser kanan untuk tangani, kiri untuk tunda, atas untuk beri kompensasi.',
        [
          { id: 'handle', label: 'Tangani', dir: 'right', tone: 'good' },
          { id: 'defer', label: 'Tunda', dir: 'left', tone: 'caution' },
          { id: 'compensate', label: 'Kompensasi', dir: 'up', tone: 'info' },
        ],
        [
          {
            id: 'sinar',
            label: 'PT Sinar Logistik',
            meta: 'Klien terbesar · 12% revenue',
            description: '40 resi hilang dari dashboard mereka sejak semalam.',
            fx: {
              handle: { effects: { quality: 2, morale: -2 }, moods: { customers: 0.15 } },
              defer: { effects: { heat: 4 }, moods: { customers: -0.2 } },
              compensate: { effects: { runway: -0.15 }, moods: { customers: 0.1 } },
            },
          },
          {
            id: 'bu_ani',
            label: 'Toko Bu Ani',
            meta: 'UMKM · pelanggan sejak 2023',
            description: 'Notifikasi WhatsApp terkirim dobel ke semua pembelinya. Ia mengancam review bintang satu.',
            fx: {
              handle: { effects: { morale: -1, quality: 1 } },
              defer: { effects: { heat: 2 }, moods: { customers: -0.05 } },
              compensate: { effects: { runway: -0.05 }, moods: { customers: 0.05 } },
            },
          },
          {
            id: 'maju',
            label: 'Maju Jaya Group',
            meta: 'Lead enterprise · Rp 900 jt/thn',
            description: 'Minta SLA tertulis 99,5% sebelum tanda tangan bulan depan.',
            fx: {
              handle: { effects: { traction: 4, morale: -3 }, moods: { board: 0.1 } },
              defer: { effects: { traction: -3 }, moods: { board: -0.1 } },
              compensate: { effects: { runway: -0.1, traction: 1 } },
            },
          },
          {
            id: 'kurir',
            label: 'Kurir mitra',
            meta: '≈30% armada',
            description: 'Aplikasi crash di Android 9. Kurir menolak order sore.',
            fx: {
              handle: { effects: { quality: 4, morale: -2 } },
              defer: { effects: { quality: -3, heat: 2 } },
              compensate: { effects: { runway: -0.1, morale: 1 } },
            },
          },
          {
            id: 'investor',
            label: 'Investor',
            meta: 'Angel · pemegang 6%',
            description: 'Minta update metrik mingguan. Hari ini.',
            fx: {
              handle: { effects: { morale: -1 }, moods: { investor: 0.15 } },
              defer: { moods: { investor: -0.2 } },
              compensate: { effects: { runway: -0.02 }, moods: { investor: 0.05 } },
            },
          },
        ],
        (counts) => ({
          next: 'b3',
          close: counts.handle >= 3 ? ['t_support'] : [],
          headline:
            counts.defer >= 3
              ? 'Antrean tidak hilang saat ditunda. Ia berbunga.'
              : counts.handle >= 3
                ? 'Api terbesar padam. Tim kelelahan.'
                : 'Kamu membeli waktu dengan uang.',
          why: `${counts.handle} ditangani, ${counts.defer} ditunda, ${counts.compensate} diberi kompensasi.`,
          chain:
            counts.defer >= 3
              ? ['Tiket ditunda', 'Pelanggan menunggu', 'Review buruk', 'Tekanan pasar naik']
              : ['Triase cepat', 'Klien kunci aman', 'Jam tim tersedot', 'Moral menipis'],
        })
      ),
    },

    b2r: {
      direction: 'ESCALATE',
      headline: 'Harga −30%.',
      subline: 'Gudangku memakai uang barunya untuk satu hal: membeli pangsa pasar.',
      title: 'Bagaimana kamu merespons perang harga?',
      dispatch:
        'Promo Gudangku tayang di semua grup WhatsApp UMKM. Dua klien terbesarmu sudah ditelepon sales mereka. Kamu tidak akan menang perang uang melawan tim dengan dana tiga kali lebih besar — tapi diam juga bukan strategi.',
      countdown: 50,
      instruments: [
        {
          module_instance_id: 'b2r_churn',
          module_type: 'data',
          payload: {
            title: 'Risiko churn per segmen',
            visualization_type: 'bar_chart',
            unit: '%',
            chart: {
              x_key: 'label',
              y_key: 'value',
              data: [
                { label: 'UMKM kecil', value: 42 },
                { label: 'UMKM menengah', value: 27 },
                { label: 'Kurir mitra', value: 18 },
                { label: 'Enterprise', value: 11 },
              ],
            },
          },
        },
      ],
      decision: selection('b2r_move', 'Mainkan satu kartu.', [
        {
          id: 'match',
          kicker: 'A · Lawan',
          label: 'Ikut potong harga',
          description: 'Diskon 25% selama tiga bulan untuk semua klien.',
          hint: 'Kamu membeli loyalitas dengan uang yang tidak kamu punya.',
          tags: ['−Rp 1,3 M', '3 bulan'],
          effects: { runway: -1.8, traction: 6, heat: -10, morale: -2 },
          moods: { customers: 0.3, board: -0.2, investor: -0.25 },
          next: 'b3',
          close: ['t_churn'],
          outcome: {
            headline: 'Pelanggan bertahan. Kas berdarah.',
            why: 'Harga rendah menahan churn, tapi setiap transaksi kini memperpendek runway.',
            chain: ['Diskon 25%', 'Churn tertahan', 'Margin negatif', 'Runway terkikis'],
          },
        },
        {
          id: 'value',
          kicker: 'B · Nilai',
          label: 'Tahan harga, tambah nilai',
          description: 'Luncurkan rekonsiliasi stok otomatis — gratis untuk semua klien.',
          hint: 'Hanya berhasil jika produkmu memang sudah lebih baik dari mereka.',
          tags: ['2 minggu', 'butuh kualitas'],
          effects: { runway: -0.3, heat: -4, morale: 3, traction: 2 },
          dynamic: (w) => ({ traction: (w.v.quality ?? 50) > 60 ? 8 : 0, heat: (w.v.quality ?? 50) > 60 ? -4 : 3 }),
          moods: { team: 0.2, customers: 0.15 },
          next: 'b3',
          close: ['t_churn'],
          outcome: {
            headline: 'Kamu bertarung di medan yang kamu pilih.',
            why: 'Fitur yang benar-benar menyelesaikan masalah lebih sulit ditiru daripada diskon.',
            chain: ['Fitur rilis', 'Klien mencoba', 'Selisih kualitas terlihat', 'Harga tertahan'],
          },
        },
        {
          id: 'lock',
          kicker: 'C · Benteng',
          label: 'Kunci enterprise',
          description: 'Tawarkan kontrak 12 bulan dengan SLA ke 15 klien terbesar.',
          hint: 'Revenue lebih stabil. UMKM kecil mungkin merasa ditinggalkan.',
          tags: ['15 klien', 'kontrak 12 bln'],
          effects: { runway: 0.6, traction: -4, heat: 3, morale: -2 },
          moods: { customers: -0.1, board: 0.2, investor: 0.2 },
          next: 'b3',
          open: [{ id: 't_umkm', title: 'UMKM kecil merasa ditinggal', pressure: 'MEDIUM', origin: 'user_decision' }],
          close: ['t_churn'],
          outcome: {
            headline: 'Benteng berdiri. Halaman depan terbuka.',
            why: 'Revenue enterprise terkunci, sementara segmen kecil menjadi target empuk rival.',
            chain: ['Kontrak 12 bln', 'Revenue stabil', 'Fokus pindah', 'UMKM kecil goyah'],
          },
        },
      ]),
    },

    b3: {
      direction: 'STABILIZE',
      headline: 'Kuartal baru.',
      subline: 'Satu kesempatan untuk membagi uang dengan benar.',
      title: 'Bagi Rp 1,2 M untuk 90 hari ke depan.',
      dispatch:
        'CFO menyiapkan anggaran kuartal. Setiap rupiah di satu tempat adalah rupiah yang tidak ada di tempat lain. Geser pembatas pada bilah — dunia akan menunjukkan perkiraannya sebelum kamu memutuskan.',
      decision: allocationDecision(),
      comparison: true,
    },

    b3s: {
      direction: 'COMPLICATE',
      headline: 'Hari 1 dari 90.',
      subline: 'Gudangku masuk dari timur dengan uang tiga kali lipat.',
      title: 'Pegang pasarmu. Rebut yang belum dimiliki siapa pun.',
      dispatch:
        'Peta pasar dibentangkan di meja. Setiap kota yang kamu pegang menyumbang pangsa; setiap kota yang lepas menyumbang ke Gudangku. Waktu berjalan sendiri — jeda kapan pun untuk berpikir.',
      decision: spatialDecision(),
    },

    b4: {
      direction: 'REVEAL',
      headline: 'Jumat, 23.10.',
      subline: 'Server mati. Deal enterprise ditandatangani Senin pagi.',
      title: 'Kamu punya enam orang. Tempatkan mereka.',
      dispatch:
        'Database utama tumbang saat puncak order malam. Di saat yang sama, tim legal Maju Jaya mengirim 40 halaman revisi kontrak yang harus dijawab sebelum Senin. Tim sudah bekerja sebelas jam hari ini.',
      countdown: 60,
      decision: crewDecision(),
    },

    b5: {
      direction: 'RESOLVE',
      headline: 'Ruang dewan.',
      subline: 'Satu pertanyaan sebelum mereka memutuskan.',
      title: '“Kenapa kami harus percaya rencana 90 harimu?”',
      dispatch:
        'Ketua dewan meletakkan laporanmu di meja. Semua angka sudah mereka baca. Yang ingin mereka dengar sekarang adalah cara kamu berpikir.',
      decision: statementDecision(),
    },
  },
  ending(v) {
    if (v.runway <= 0) return { type: 'FAILURE_COLLAPSE', title: 'Kas habis.', reason: 'Runway menyentuh nol sebelum pertumbuhan menutup biaya.' };
    if (v.runway >= 4 && v.quality >= 55 && v.traction >= 42)
      return { type: 'SUCCESS_RESOLUTION', title: 'Kirimin selamat — dan tumbuh.', reason: 'Runway aman, produk kuat, traksi bergerak. Dewan memperpanjang mandatmu.' };
    return { type: 'TRADEOFF_RESOLUTION', title: 'Selamat, dengan bekas luka.', reason: 'Kirimin bertahan, tapi setiap kemenangan dibayar dengan sesuatu yang lain.' };
  },
  failure: (v) => v.runway <= 0,
};

function swipeDecision(id, prompt, actions, items, summarize) {
  const totals = (output) => {
    const counts = Object.fromEntries(actions.map((a) => [a.id, 0]));
    const parts = [];
    for (const p of output?.processed_items ?? []) {
      const item = items.find((i) => i.id === p.item_id);
      const fx = item?.fx?.[p.action];
      counts[p.action] = (counts[p.action] ?? 0) + 1;
      if (fx) parts.push(fx);
    }
    return {
      counts,
      effects: sumEffects(...parts.map((x) => x.effects)),
      moods: sumEffects(...parts.map((x) => x.moods)),
    };
  };
  return {
    module: {
      module_instance_id: id,
      module_type: 'swipe',
      payload: {
        prompt,
        actions: actions.map(({ id: aid, label, dir, tone }) => ({ id: aid, label, dir, tone })),
        items: items.map(({ id: iid, label, meta, description, fx }) => ({
          id: iid,
          label,
          meta,
          description,
          forecast: Object.fromEntries(
            Object.entries(fx).map(([a, f]) => [a, { vitals: rangesFromEffects(f.effects, 0.2), moods: f.moods ?? {} }])
          ),
        })),
        reversibility: true,
      },
    },
    forecast(output) {
      const t = totals(output);
      return { vitals: rangesFromEffects(t.effects, 0.2), moods: t.moods };
    },
    resolve(output) {
      const t = totals(output);
      // Items left untouched when the fuse burns are treated as deferred.
      const untouched = items.length - (output?.processed_items?.length ?? 0);
      if (untouched > 0) {
        t.counts.defer = (t.counts.defer ?? 0) + untouched;
        t.effects = sumEffects(t.effects, { heat: untouched * 2 });
      }
      return { choice: 'Triase antrean', effects: t.effects, moods: t.moods, ...summarize(t.counts) };
    },
  };
}

function allocationDecision() {
  const total = 1200;
  const fx = (v) => {
    const m = v.marketing ?? 0;
    const e = v.engineering ?? 0;
    const s = v.support ?? 0;
    const r = v.reserve ?? 0;
    return {
      effects: {
        traction: ((m - 300) / 300) * 8 + 2,
        quality: ((e - 300) / 300) * 8 + 1,
        morale: ((s - 200) / 200) * 4 + (e < 200 ? -3 : 0),
        heat: -((m - 300) / 300) * 4,
        runway: ((r - 200) / 200) * 0.7 - 0.4,
      },
      moods: {
        board: ((m - 300) / 300) * 0.2,
        team: ((e - 300) / 300) * 0.25,
        customers: ((s - 200) / 200) * 0.2,
        investor: ((r - 200) / 200) * 0.2,
      },
    };
  };
  return {
    module: {
      module_instance_id: 'b3_budget',
      module_type: 'adjustable_bar',
      payload: {
        prompt: 'Tarik pembatas untuk membagi anggaran.',
        mode: 'linked',
        total,
        unit: 'jt',
        bars: [
          { id: 'marketing', label: 'Pemasaran', hint: 'Traksi ↑ · tekanan pasar ↓', min: 0, max: total, step: 50, default: 400 },
          { id: 'engineering', label: 'Engineering', hint: 'Kualitas ↑', min: 0, max: total, step: 50, default: 400 },
          { id: 'support', label: 'Support', hint: 'Moral ↑ · pelanggan ↑', min: 0, max: total, step: 50, default: 200 },
          { id: 'reserve', label: 'Cadangan', hint: 'Runway ↑', min: 0, max: total, step: 50, default: 200 },
        ],
      },
    },
    forecast(output) {
      const f = fx(output?.values ?? {});
      return { vitals: rangesFromEffects(f.effects, 0.25), moods: f.moods };
    },
    resolve(output) {
      const v = output?.values ?? {};
      const f = fx(v);
      const top = Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0];
      const label = { marketing: 'pemasaran', engineering: 'engineering', support: 'support', reserve: 'cadangan' }[top] ?? 'semua lini';
      return {
        choice: 'Anggaran kuartal',
        effects: f.effects,
        moods: f.moods,
        next: 'b3s',
        headline: `Anggaran terkunci. Taruhan terbesarmu: ${label}.`,
        why: 'Anggaran adalah strategi yang ditulis dalam angka. Dunia membaca prioritasmu dari sini.',
        chain: ['Anggaran dibagi', `Fokus: ${label}`, 'Tim menyesuaikan', 'Efek terasa 4–6 minggu'],
      };
    },
  };
}

function crewDecision() {
  const crew = [
    { id: 'raka', label: 'Raka', role: 'Backend', initials: 'RK', outage: 3, deal: 0.5 },
    { id: 'sinta', label: 'Sinta', role: 'Frontend', initials: 'SN', outage: 1, deal: 0.5 },
    { id: 'dimas', label: 'Dimas', role: 'DevOps', initials: 'DM', outage: 3, deal: 0 },
    { id: 'laras', label: 'Laras', role: 'Sales', initials: 'LR', outage: 0, deal: 3 },
    { id: 'yoga', label: 'Yoga', role: 'Support', initials: 'YG', outage: 1, deal: 1 },
    { id: 'you', label: 'Kamu', role: 'CEO', initials: 'KM', outage: 1, deal: 3 },
  ];
  const score = (assignments) => {
    let outage = 0;
    let deal = 0;
    let rest = 0;
    let working = 0;
    for (const a of assignments ?? []) {
      const c = crew.find((x) => x.id === a.item_id);
      if (!c) continue;
      if (a.zone_id === 'outage') (outage += c.outage), working++;
      if (a.zone_id === 'deal') (deal += c.deal), working++;
      if (a.zone_id === 'rest') rest++;
    }
    const effects = { morale: rest * 3 - working * 1.2 };
    const moods = {};
    if (outage >= 5) Object.assign(effects, { quality: 6, heat: -3 }), (moods.customers = 0.2);
    else if (outage >= 3) Object.assign(effects, { quality: 1, heat: 2 });
    else Object.assign(effects, { quality: -10, heat: 8 }), (moods.customers = -0.3);
    if (deal >= 5) Object.assign(effects, { traction: 10, runway: 1.2 }), (moods.board = 0.3);
    else if (deal >= 3) Object.assign(effects, { traction: 3, runway: 0.4 });
    else Object.assign(effects, { traction: -4 }), (moods.board = -0.2);
    moods.team = rest >= 2 ? 0.15 : -0.15;
    return { outage, deal, rest, effects, moods };
  };
  return {
    module: {
      module_instance_id: 'b4_crew',
      module_type: 'drag_and_drop',
      payload: {
        prompt: 'Seret orang ke tempat yang paling butuh mereka — atau ketuk orang, lalu ketuk zona.',
        items: crew.map(({ id, label, role, initials }) => ({ id, label, role, initials, quantity: 1 })),
        zones: [
          { id: 'outage', label: 'Padamkan server', hint: 'Butuh skill infrastruktur', capacity: 4, tone: 'bad' },
          { id: 'deal', label: 'Selamatkan deal', hint: 'Butuh negosiator', capacity: 3, tone: 'info' },
          { id: 'rest', label: 'Istirahat', hint: 'Simpan tenaga untuk Senin', capacity: 6, tone: 'good' },
        ],
        default_assignments: [],
      },
    },
    forecast(output) {
      const s = score(output?.assignments);
      return { vitals: rangesFromEffects(s.effects, 0.25), moods: s.moods };
    },
    resolve(output) {
      const s = score(output?.assignments);
      const outageOk = s.outage >= 5;
      const dealOk = s.deal >= 5;
      return {
        choice: 'Penempatan tim',
        effects: s.effects,
        moods: s.moods,
        next: 'b5',
        close: dealOk ? ['t_rival'] : [],
        open: outageOk ? [] : [{ id: 't_down', title: 'Downtime 9 jam · kepercayaan retak', pressure: 'CRITICAL', origin: 'decision_consequence' }],
        headline: outageOk && dealOk ? 'Dua api, dua kemenangan. Senin datang dengan tenang.' : outageOk ? 'Server hidup. Kontrak menggantung.' : dealOk ? 'Deal aman. Server mati sampai subuh.' : 'Tim tersebar terlalu tipis.',
        why: `Skor infrastruktur ${s.outage}/5, negosiasi ${s.deal}/5, ${s.rest} orang beristirahat.`,
        chain: outageOk ? ['DevOps + Backend turun', 'Database pulih 02.10', 'Order kembali normal', 'Pelanggan lega'] : ['Tim infrastruktur kurang', 'Pemulihan lambat', 'Order gagal semalaman', 'Review buruk'],
      };
    },
  };
}

function statementDecision() {
  const clarity = (text = '') => {
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const numbers = /\d/.test(text) ? 1 : 0;
    const tradeoff = /korban|tidak akan|berhenti|tunda|risiko|trade/i.test(text) ? 1 : 0;
    const time = /hari|minggu|bulan|kuartal/i.test(text) ? 1 : 0;
    return clamp(Math.min(1, words / 55) * 0.4 + numbers * 0.2 + tradeoff * 0.25 + time * 0.15);
  };
  const fx = (c) => ({
    effects: { morale: 2 + c * 3, heat: -c * 3 },
    moods: { board: (c - 0.45) * 0.9, investor: (c - 0.45) * 0.6 },
  });
  return {
    module: {
      module_instance_id: 'b5_board',
      module_type: 'text_input',
      payload: {
        prompt: 'Jawab dewan dengan kalimatmu sendiri.',
        placeholder: 'Mulai dari yang paling penting…',
        min_length: 40,
        max_length: 600,
        stance_chips: ['Prioritas saya adalah ', 'Yang saya korbankan: ', 'Dalam 30 hari kita akan ', 'Risiko terbesar: ', 'Ukurannya sederhana: '],
        signals: ['Angka konkret', 'Trade-off yang jujur', 'Garis waktu'],
      },
    },
    forecast(output) {
      const f = fx(clarity(output?.response));
      return { vitals: rangesFromEffects(f.effects, 0.2), moods: f.moods };
    },
    resolve(output) {
      const c = clarity(output?.response);
      const f = fx(c);
      return {
        choice: 'Jawaban untuk dewan',
        effects: f.effects,
        moods: f.moods,
        next: null,
        close: ['t_board', 't_dd'],
        headline: c > 0.7 ? 'Ruangan hening. Lalu ketua dewan mengangguk.' : c > 0.4 ? 'Dewan mencatat. Belum sepenuhnya yakin.' : 'Dewan saling pandang.',
        why: c > 0.7 ? 'Angka, trade-off, dan garis waktu — tiga hal yang membuat rencana terdengar nyata.' : 'Rencana tanpa angka atau pengorbanan terdengar seperti harapan, bukan strategi.',
        chain: ['Jawabanmu', c > 0.55 ? 'Kejelasan tinggi' : 'Kejelasan sedang', c > 0.55 ? 'Kepercayaan dewan ↑' : 'Dewan ragu', 'Mandat 90 hari'],
      };
    },
  };
}

/* ======================================================================
   SCENARIO 2 — GRID SENJA (energy)
   ====================================================================== */

const grid = {
  id: 'grid',
  domain: 'energy',
  domainLabel: 'Energi',
  codename: 'JAWA-BALI 2',
  title: 'Grid Senja',
  tagline: 'Gelombang panas, matahari terbenam, dan tiga jam operasi langsung di jaringan yang hidup.',
  tension: ['Lampu tetap menyala', 'Biaya tetap waras'],
  heat: 4,
  minutes: 7,
  live: true,
  role: 'Dispatcher kepala · pusat kendali regional',
  skills: ['Keputusan di bawah waktu', 'Trade-off biaya vs. keandalan', 'Prioritas layanan vital', 'Membaca sistem yang bergerak'],
  brief: [
    'Kamu memegang kendali dispatch untuk 11 juta pelanggan.',
    'Suhu 38°C. Semua orang menyalakan AC. Dan dalam 20 menit, panel surya berhenti menyuplai.',
    'Frekuensi grid adalah denyut nadi sistem. Jika turun di bawah 49,6 Hz — pemadaman otomatis.',
  ],
  clock: { unit: 'Pukul', start: 17, step: 1, format: (n) => `${String(n).padStart(2, '0')}.00` },
  tick: { reserve: -12 },
  vitals: [
    { id: 'freq', label: 'Frekuensi', unit: 'Hz', value: 49.92, min: 49, max: 51, decimals: 2, danger: { below: 49.6 } },
    { id: 'reserve', label: 'Cadangan', unit: 'MW', value: 180, min: 0, max: 600, decimals: 0, danger: { below: 80 } },
    { id: 'trust', label: 'Kepercayaan', unit: 'idx', value: 62, min: 0, max: 100, decimals: 0, danger: { below: 35 } },
    { id: 'cost', label: 'Biaya', unit: 'M/jam', value: 2.4, min: 0, max: 8, decimals: 1, danger: { above: 5.5 }, invert: true },
  ],
  stakeholders: [
    { id: 'vital', name: 'Layanan vital', role: 'RS, air, transport', initials: 'LV', mood: 0.2 },
    { id: 'industry', name: 'Industri', role: 'Pabrik & smelter', initials: 'IN', mood: 0 },
    { id: 'citizens', name: 'Warga', role: '11 juta pelanggan', initials: 'WG', mood: 0.1 },
    { id: 'ministry', name: 'Kementerian', role: 'Ingin biaya terkendali', initials: 'KM', mood: 0.1 },
  ],
  threads: [
    { id: 'g_heat', title: 'Gelombang panas 38°C', pressure: 'HIGH', origin: 'initial' },
    { id: 'g_unit2', title: 'Unit 2 PLTU dalam perawatan', pressure: 'MEDIUM', origin: 'initial' },
  ],
  advisor: {
    name: 'Pak Hendro',
    role: 'Dispatcher senior · 28 tahun',
    idle: [
      'Grid tidak peduli rapatmu. Ia hanya peduli pasokan sama dengan beban.',
      'Waktu terbaik menyalakan peaker adalah lima menit yang lalu.',
      'Saya pernah lihat frekuensi 49,5. Tidak mau lihat lagi.',
    ],
    bad: ['Tenang. Grid ini pernah selamat dari dispatcher yang lebih buruk. Termasuk saya.', 'Catat ini. Besok jadi bahan pelatihan.'],
    good: ['Denyutnya stabil. Bagus.', 'Itu dispatch yang bersih.'],
  },
  chatter: [
    { text: 'BMKG: suhu tertinggi 38,4°C tercatat di Surabaya', tone: 'bad' },
    { text: 'Gardu Cawang: trafo 3 suhu tinggi', tone: 'bad', drift: { reserve: -6 } },
    { text: 'Call center: 1.240 laporan dalam 10 menit', tone: 'bad', drift: { trust: -1 } },
    { text: 'PLTA Saguling: debit air normal', tone: 'good' },
    { text: 'Twitter: #listrikpadam mulai trending', tone: 'bad', drift: { trust: -1 } },
    { text: 'Operator PLTG Muara: unit siap start dalam 8 menit', tone: 'info' },
  ],
  start: 'e1',
  beats: {
    e1: {
      clock: 'Pukul 17.52',
      direction: 'REVEAL',
      headline: 'Pukul 17.52.',
      subline: 'Beban naik 9% dalam 20 menit. Matahari terbenam — panel surya berhenti menyuplai.',
      title: 'Beban puncak datang. Apa langkah pertamamu?',
      dispatch:
        'Layar SCADA memerah di tiga subsistem. Cadangan berputar tinggal 180 MW — cukup untuk satu gangguan kecil, tidak untuk dua. Telepon dari kementerian berdering, tapi kamu tahu: dalam 40 detik, keputusanmu lebih penting daripada jawabanmu.',
      countdown: 40,
      instruments: [
        {
          module_instance_id: 'e1_load',
          module_type: 'data',
          payload: {
            title: 'Beban sistem',
            visualization_type: 'line_chart',
            unit: 'GW',
            chart: {
              x_key: 'label',
              y_key: 'value',
              data: [21.2, 21.6, 22.1, 22.9, 23.8, 24.6, 25.1].map((value, i) => ({ label: `17.${String(i * 9).padStart(2, '0')}`, value })),
            },
          },
        },
      ],
      decision: selection('e1_move', 'Mainkan satu kartu.', [
        {
          id: 'shed',
          kicker: 'A · Disiplin',
          label: 'Pemadaman bergilir',
          description: 'Umumkan sekarang. Dua jam per zona, layanan vital dikecualikan.',
          hint: 'Grid aman. Warga tidak akan berterima kasih.',
          tags: ['−900 MW beban', 'zona 1–6'],
          effects: { freq: 0.25, reserve: 120, trust: -14, cost: -0.3 },
          moods: { citizens: -0.35, industry: -0.1, ministry: 0.1 },
          next: 'e2',
          outcome: { headline: 'Denyut grid kembali. Kota menjadi gelap bergiliran.', why: 'Mengurangi beban adalah cara tercepat dan termurah — dibayar dengan kepercayaan publik.', chain: ['Pengumuman', 'Zona 1 padam', 'Frekuensi pulih', 'Keluhan membanjir'] },
        },
        {
          id: 'peaker',
          kicker: 'B · Daya',
          label: 'Nyalakan PLTG peaker',
          description: 'Tiga unit gas cepat. Sinkron dalam delapan menit.',
          hint: 'Lampu tetap menyala. Tagihan gas tidak.',
          tags: ['+450 MW', 'Rp 2,2 M/jam'],
          effects: { freq: 0.15, reserve: 90, cost: 2.2, trust: 2 },
          moods: { ministry: -0.2, citizens: 0.1 },
          next: 'e2',
          outcome: { headline: 'Gas menyala. Kota tidak tahu betapa dekatnya tadi.', why: 'Pasokan ditambah, keandalan terjaga — dengan harga per jam yang menyakitkan.', chain: ['Start 3 unit', 'Sinkron 8 menit', 'Frekuensi stabil', 'Biaya melonjak'] },
        },
        {
          id: 'demand',
          kicker: 'C · Kolaborasi',
          label: 'Minta industri turun beban',
          description: 'Aktifkan program demand response: smelter dan pabrik baja geser produksi.',
          hint: 'Murah dan cerdas — jika mereka benar-benar patuh.',
          tags: ['−600 MW', 'kompensasi'],
          effects: { freq: 0.12, reserve: 60, cost: 0.8, trust: 4 },
          moods: { industry: -0.25, citizens: 0.15, ministry: 0.1 },
          next: 'e2',
          outcome: { headline: 'Industri mengalah. Kali ini.', why: 'Beban digeser dari yang paling bisa menunggu ke yang paling tidak bisa.', chain: ['Sinyal DR', 'Smelter turun', 'Beban bergeser', 'Industri mencatat hutang budi'] },
        },
        {
          id: 'hold',
          kicker: 'D · Tahan',
          label: 'Tahan dan pantau',
          description: 'Jangan bereaksi berlebihan. Lihat 15 menit ke depan.',
          hint: 'Kadang beban turun sendiri. Kadang tidak.',
          tags: ['tanpa biaya', 'berisiko'],
          effects: { freq: -0.16, reserve: -70, trust: 0, cost: 0 },
          moods: { vital: -0.2 },
          next: 'e2',
          open: [{ id: 'g_freq', title: 'Frekuensi turun mendekati batas', pressure: 'CRITICAL', origin: 'decision_consequence' }],
          outcome: { headline: 'Beban tidak turun sendiri.', why: 'Menunggu adalah keputusan juga — dan grid menagihnya dalam hertz.', chain: ['Menunggu', 'Beban terus naik', 'Cadangan terkikis', 'Frekuensi turun'] },
        },
      ]),
    },
    e2: {
      clock: 'Pukul 18.00–21.00',
      direction: 'ESCALATE',
      headline: 'Tiga jam terpanjang.',
      subline: 'Beban puncak datang. Kali ini kamu memegang jaringannya langsung — dan dunia tidak berhenti berputar.',
      title: 'Jaga Jawa–Bali menyala sampai 21.00.',
      dispatch: 'Keputusanmu barusan sudah mengubah kondisi awal jaringan. Mulai sekarang waktu berjalan: beban naik, matahari terbenam, mesin bisa gagal. Jeda kapan pun kamu butuh berpikir.',
      live: true,
      decision: opsDecision(),
    },
    e3: {
      clock: 'Pukul 21.15',
      direction: 'COMPLICATE',
      headline: 'Pukul 21.15.',
      subline: 'Puncak lewat, tapi jaringan masih rapuh. Lima permintaan prioritas, kapasitas untuk dua.',
      title: 'Siapa yang dipulihkan lebih dulu?',
      dispatch: 'Telepon masuk bersamaan. Setiap permintaan sah. Tidak semuanya bisa dipenuhi malam ini — cadangan yang tersisa adalah hasil dari tiga jam terakhir.',
      countdown: 40,
      decision: swipeDecision(
        'e3_priority',
        'Geser kanan untuk prioritaskan, kiri untuk tunda.',
        [
          { id: 'priority', label: 'Prioritaskan', dir: 'right', tone: 'good' },
          { id: 'defer', label: 'Tunda', dir: 'left', tone: 'caution' },
        ],
        [
          { id: 'rs', label: 'RS Harapan Kita', meta: 'Genset tinggal 3 jam', description: 'Ruang ICU dan cuci darah bergantung pada genset yang mulai panas.', fx: { priority: { effects: { reserve: -25, trust: 4 }, moods: { vital: 0.3 } }, defer: { effects: { trust: -8 }, moods: { vital: -0.4 } } } },
          { id: 'steel', label: 'Pabrik baja Cilegon', meta: 'Kontrak 300 MW', description: 'Tungku yang dingin mendadak bisa rusak permanen. Kerugian Rp 40 M.', fx: { priority: { effects: { reserve: -60, cost: 0.3 }, moods: { industry: 0.3 } }, defer: { effects: { cost: 0.4 }, moods: { industry: -0.3 } } } },
          { id: 'mall', label: 'Mal Kota', meta: 'Konser 20.000 orang', description: 'Promotor menelepon langsung. Penonton sudah di dalam.', fx: { priority: { effects: { reserve: -30, trust: 1 }, moods: { citizens: 0.1 } }, defer: { effects: { trust: -2 } } } },
          { id: 'water', label: 'Stasiun pompa air', meta: '1,2 juta warga', description: 'Tanpa pompa, air bersih berhenti mengalir dalam 6 jam.', fx: { priority: { effects: { reserve: -20, trust: 5 }, moods: { vital: 0.2, citizens: 0.2 } }, defer: { effects: { trust: -6 }, moods: { citizens: -0.3 } } } },
          { id: 'bank', label: 'Data center bank', meta: 'UPS 4 jam', description: 'Sistem pembayaran nasional. Mereka punya cadangan — tapi tidak suka memakainya.', fx: { priority: { effects: { reserve: -35 }, moods: { ministry: 0.15 } }, defer: { effects: { trust: -1 }, moods: { ministry: -0.1 } } } },
        ],
        (counts) => ({
          next: null,
          close: ['g_heat'],
          headline: counts.priority > 3 ? 'Kamu mencoba menyelamatkan semua. Cadangan menipis.' : 'Malam bergeser. Kamu memilih siapa yang menunggu.',
          why: `${counts.priority} diprioritaskan, ${counts.defer} ditunda. Triase adalah keputusan moral yang ditulis dalam megawatt.`,
          chain: ['Lima permintaan', 'Triase', counts.priority > 3 ? 'Cadangan terkuras' : 'Cadangan terjaga', 'Malam berlalu'],
        })
      ),
    },
  },
  ending(v) {
    if (v.freq < 49.6) return { type: 'FAILURE_COLLAPSE', title: 'Blackout regional.', reason: 'Frekuensi jatuh melewati batas. Sistem proteksi memutus jaringan otomatis.' };
    if (v.trust >= 55 && v.cost <= 5) return { type: 'SUCCESS_RESOLUTION', title: 'Kota tidur dengan lampu menyala.', reason: 'Frekuensi stabil, biaya terkendali, kepercayaan publik terjaga.' };
    return { type: 'TRADEOFF_RESOLUTION', title: 'Grid selamat. Tagihan menunggu.', reason: 'Lampu menyala, tapi harganya akan dibicarakan di rapat besok pagi.' };
  },
  failure: (v) => v.freq < 49.6,
};

/** Live phase (Technical Pipe Operation): the result of a running simulation, not a lookup. */
function opsDecision() {
  const LABEL = {
    connect: 'Pipa disambung',
    disconnect: 'Pipa diputus',
    bend: 'Bypass stabilizer',
    overclock: 'Beban dipaksa',
    build_node: 'Unit baru dipasang',
    request_node: 'Pasokan diminta',
    valve: 'Katup diatur',
  };
  return {
    live: true,
    module: {
      module_instance_id: 'e2_ops',
      module_type: 'tech_pipe_operation',
      // the content pack would arrive inline from the world model; here: a mock id
      payload: {
        pack: 'pipe-grid',
        live: {
          freq: { from: 'service', base: 49.45, scale: 0.6 },
          cost: { from: 'spent', ref: 0, scale: 0.0025, rel: true },
        },
      },
    },
    forecast: () => null,
    resolve(output, world) {
      const sm = output?.summary;
      if (!sm) return { choice: 'Operasi puncak', effects: {}, next: 'e3', headline: 'Malam berlalu tanpa perintah.', why: 'Jaringan berjalan dengan sendirinya.', chain: [] };
      const v = world.v;
      const svc = sm.serviceAvg;
      const rs = sm.sinks.rs?.sat ?? svc;
      const blackout = svc < 0.32;
      const freq = blackout ? 49.5 : Math.min(50.05, 49.45 + 0.6 * svc);
      const seen = new Set();
      const steps = [];
      for (const a of output.action_data?.actions ?? []) {
        const label = LABEL[a.action_type];
        if (label && !seen.has(label)) {
          seen.add(label);
          steps.push(label);
        }
      }
      return {
        exact: true,
        choice: 'Operasi puncak beban',
        effects: {
          freq: freq - v.freq,
          reserve: Math.round((sm.service - 0.7) * 140) - sm.shocks * 15,
          trust: Math.round((rs - 0.7) * 22 + (svc - 0.75) * 26),
          cost: sm.spent / 400,
        },
        moods: {
          vital: rs > 0.8 ? 0.25 : -0.35,
          citizens: (sm.sinks.kota?.sat ?? svc) - 0.75,
          ministry: sm.spent < 300 ? 0.15 : -0.2,
          industry: (sm.sinks.ind?.sat ?? svc) > 0.7 ? 0.1 : -0.25,
        },
        next: blackout ? null : 'e3',
        close: blackout ? [] : ['g_unit2', 'g_freq'],
        open: blackout ? [] : svc < 0.75 ? [{ id: 'g_outage', title: 'Warga menuntut penjelasan pemadaman', pressure: 'HIGH', origin: 'decision_consequence' }] : [],
        headline: blackout
          ? 'Jaringan runtuh di tengah puncak.'
          : svc > 0.85
            ? 'Tiga jam, dan kota hampir tidak merasakan apa-apa.'
            : svc > 0.7
              ? 'Kota tetap menyala — dengan beberapa lubang gelap.'
              : 'Grid bertahan. Banyak rumah tidak.',
        why: `Rata-rata ${Math.round(svc * 100)}% kebutuhan terlayani · ${sm.shocks} guncangan · Rp ${Math.round(sm.spent)} jt dibelanjakan.`,
        chain: [...steps.slice(0, 3), blackout ? 'Blackout' : 'Puncak terlewati'],
      };
    },
  };
}

/** Live phase (Spatial Interaction): a market war on a map. */
function spatialDecision() {
  const LABEL = { instruction: 'Perintah lapangan', plan: 'Rencana berlapis', deployment: 'Tim baru diturunkan', model: 'Doktrin dipasang' };
  return {
    live: true,
    module: {
      module_instance_id: 'b3s_map',
      module_type: 'spatial_interaction',
      payload: {
        pack: 'spatial-kirimin',
        live: {
          traction: { from: 'share', ref: 0.33, scale: 60, rel: true },
          runway: { from: 'resource', ref: 380, scale: 0.008, rel: true },
          heat: { from: 'enemyShare', ref: 0.15, scale: 50, rel: true },
        },
      },
    },
    forecast: () => null,
    resolve(output) {
      const sm = output?.summary;
      if (!sm) return { choice: 'Perang wilayah', effects: {}, next: 'b4', headline: 'Pasar bergerak tanpa kamu.', why: '', chain: [] };
      const ad = output.action_data ?? {};
      const kinds = [
        ad.instructions?.length && 'instruction',
        ad.plans?.length && 'plan',
        ad.deployments?.length && 'deployment',
        ad.models?.length && 'model',
      ].filter(Boolean);
      const won = sm.share >= sm.enemyShare;
      return {
        exact: true,
        choice: 'Perang wilayah 90 hari',
        effects: {
          traction: Math.round((sm.share - sm.shareStart) * 60),
          runway: Math.round((sm.resource - 380) * 0.008 * 10) / 10,
          heat: Math.round((sm.enemyShare - 0.15) * 50),
          morale: won ? 4 : -6,
        },
        moods: { board: won ? 0.25 : -0.3, customers: sm.share > 0.4 ? 0.15 : -0.1, team: sm.lostUnits ? -0.15 : 0.1, investor: sm.resource > 250 ? 0.15 : -0.2 },
        next: 'b4',
        open: won ? [] : [{ id: 't_lost_market', title: 'Gudangku memimpin pasar regional', pressure: 'HIGH', origin: 'decision_consequence' }],
        headline: won ? `Kirimin memegang ${Math.round(sm.share * 100)}% pasar.` : `Gudangku memimpin ${Math.round(sm.enemyShare * 100)}% pasar.`,
        why: `${sm.sites} kota dipegang · ${sm.regions} pasar dikuasai · kas tersisa Rp ${Math.round(sm.resource)} jt.`,
        chain: [...kinds.map((k) => LABEL[k]), won ? 'Pasar bertahan' : 'Pasar tergerus'],
      };
    },
  };
}

export const SCENARIOS = [runway, grid];

/** Dossiers visible in the lobby. Locked ones are progression hooks. */
export const DOSSIERS = [
  { id: 'runway', playable: true },
  { id: 'grid', playable: true },
  {
    id: 'port',
    playable: false,
    codename: 'TANJUNG',
    title: 'Pelabuhan Mogok',
    domainLabel: 'Krisis',
    tagline: '3.000 kontainer tertahan. Serikat pekerja menunggu jawabanmu.',
    tension: ['Kapal bergerak', 'Pekerja didengar'],
    heat: 4,
    minutes: 8,
    lock: 'Selesaikan 2 arena',
  },
  {
    id: 'cash',
    playable: false,
    codename: 'BOCOR',
    title: 'Kas Bocor',
    domainLabel: 'Keuangan',
    tagline: 'Rp 4 M hilang dari laporan kuartal. Audit dimulai Senin.',
    tension: ['Transparansi', 'Stabilitas'],
    heat: 5,
    minutes: 12,
    lock: 'Capai Level 4',
  },
];

export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
