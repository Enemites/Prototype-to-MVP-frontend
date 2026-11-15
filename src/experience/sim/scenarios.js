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
  scene: { setting: 'startup', cast: [{ who: 'board', pose: 'crossed', x: 480, s: 0.88, flip: true }, { who: 'team', pose: 'worry', x: 330, s: 0.82 }, { who: 'you', pose: 'talk', x: 170, s: 1.06 }] },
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
      scene: { setting: 'board', cast: [{ who: 'board', pose: 'point', x: 440, s: 1, flip: true }, { who: 'team', pose: 'shrug', x: 210, s: 0.94 }] },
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
      scene: { setting: 'startup', cast: [{ who: 'you', pose: 'phone', x: 200, s: 1.05 }, { who: 'customers', pose: 'worry', x: 445, s: 0.95, flip: true }] },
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
      scene: { setting: 'street', cast: [{ who: 'customers', pose: 'shrug', x: 240, s: 1 }, { who: 'investor', pose: 'crossed', x: 455, s: 0.9, flip: true }] },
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
      scene: { setting: 'office', cast: [{ who: { id: 'cfo', name: 'CFO', role: 'keuangan' }, pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 200, s: 1 }] },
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
      scene: { setting: 'warehouse', cast: [{ who: { id: 'eks', name: 'Tim Ekspansi', role: 'regu lapangan' }, pose: 'walk', x: 240, s: 1, march: true }, { who: { id: 'kurir', name: 'Kurir Kirimin', role: 'kurir' }, pose: 'walk', x: 430, s: 0.9, march: true }] },
      subline: 'Gudangku masuk dari timur dengan uang tiga kali lipat.',
      title: 'Pegang pasarmu. Rebut yang belum dimiliki siapa pun.',
      dispatch:
        'Peta pasar dibentangkan di meja. Setiap kota yang kamu pegang menyumbang pangsa; setiap kota yang lepas menyumbang ke Gudangku. Waktu berjalan sendiri — jeda kapan pun untuk berpikir.',
      decision: spatialDecision(),
    },

    b4: {
      direction: 'REVEAL',
      headline: 'Jumat, 23.10.',
      scene: { setting: 'control', cast: [{ who: { id: 'raka', name: 'Raka', role: 'Backend' }, pose: 'desk', x: 190, s: 0.95 }, { who: { id: 'dimas', name: 'Dimas', role: 'DevOps' }, pose: 'worry', x: 330, s: 0.9 }, { who: 'you', pose: 'phone', x: 480, s: 1.05, flip: true }] },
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
      scene: { setting: 'board', cast: [{ who: { id: 'chair', name: 'Ketua dewan', role: 'ketua dewan komisaris' }, pose: 'point', x: 430, s: 1.05, flip: true }, { who: 'you', pose: 'idle', x: 200, s: 0.95 }] },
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

/**
 * Swipe beat. `opts.untouched`: what a card left when the fuse burns counts as
 * ({ action, effects } per card; default: deferred, market heat +2);
 * `opts.choice`: the log label.
 */
function swipeDecision(id, prompt, actions, items, summarize, opts = {}) {
  const untouchedAs = opts.untouched ?? { action: 'defer', effects: { heat: 2 } };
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
      // Items left untouched when the fuse burns count as the beat says (deferred by default).
      const untouched = items.length - (output?.processed_items?.length ?? 0);
      if (untouched > 0) {
        t.counts[untouchedAs.action] = (t.counts[untouchedAs.action] ?? 0) + untouched;
        const per = Object.fromEntries(Object.entries(untouchedAs.effects ?? {}).map(([k, v]) => [k, v * untouched]));
        t.effects = sumEffects(t.effects, per);
      }
      return { choice: opts.choice ?? 'Triase antrean', effects: t.effects, moods: t.moods, ...summarize(t.counts) };
    },
  };
}

/** Split a fixed total across bars (adjustable_bar, linked). fx(values) → { effects, moods }. */
function splitDecision({ id, prompt, total, unit, bars, fx, choice, next, summarize }) {
  return {
    module: { module_instance_id: id, module_type: 'adjustable_bar', payload: { prompt, mode: 'linked', total, unit, bars } },
    forecast(output) {
      const f = fx(output?.values ?? {});
      return { vitals: rangesFromEffects(f.effects, 0.25), moods: f.moods };
    },
    resolve(output) {
      const v = output?.values ?? {};
      const f = fx(v);
      const top = Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0];
      return { choice, effects: f.effects, moods: f.moods, next, ...summarize(v, bars.find((b) => b.id === top)?.label?.toLowerCase() ?? 'semua pos') };
    },
  };
}

/**
 * Place people in zones (drag_and_drop). Each person brings a score per zone;
 * `score({ zone: total }, restCount)` → { effects, moods, ... } for the result.
 */
function teamDecision({ id, prompt, crew, zones, score, choice, next, summarize }) {
  const totals = (assignments) => {
    const sum = Object.fromEntries(zones.map((z) => [z.id, 0]));
    let placed = 0;
    for (const a of assignments ?? []) {
      const c = crew.find((x) => x.id === a.item_id);
      if (!c || !(a.zone_id in sum)) continue;
      sum[a.zone_id] += c.skill?.[a.zone_id] ?? 0;
      placed++;
    }
    return { sum, placed, ...score(sum, (assignments ?? []).filter((a) => a.zone_id === 'rest').length) };
  };
  return {
    module: {
      module_instance_id: id,
      module_type: 'drag_and_drop',
      payload: {
        prompt,
        items: crew.map(({ id: cid, label, role, initials }) => ({ id: cid, label, role, initials, quantity: 1 })),
        zones,
        default_assignments: [],
      },
    },
    forecast(output) {
      const t = totals(output?.assignments);
      return { vitals: rangesFromEffects(t.effects, 0.25), moods: t.moods };
    },
    resolve(output) {
      const t = totals(output?.assignments);
      return { choice, effects: t.effects, moods: t.moods, next, ...summarize(t) };
    },
  };
}

/** Answer in your own words (text_input). clarity(text) → 0..1; fx(c) → { effects, moods }. */
function speechDecision({ id, prompt, placeholder, chips, signals, clarity, fx, choice, next, summarize }) {
  // signals: [{ label, cues?, detect? }]: the writer sees each light up as their answer covers it
  return {
    module: {
      module_instance_id: id,
      module_type: 'text_input',
      payload: { prompt, placeholder, min_length: 40, max_length: 600, stance_chips: chips, signals: signals.map((x) => x.label), interpretation_target: signals },
    },
    forecast(output) {
      const f = fx(clarity(output?.response));
      return { vitals: rangesFromEffects(f.effects, 0.2), moods: f.moods };
    },
    resolve(output) {
      const c = clarity(output?.response);
      const f = fx(c);
      return { choice, effects: f.effects, moods: f.moods, next, ...summarize(c) };
    },
  };
}

/** A rough read of how clear an answer is: length, numbers, and the kinds of words that make it concrete. */
const clarityOf = (text = '', parts) => {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  let c = Math.min(1, words / 55) * parts.len;
  if (parts.numbers && /\d/.test(text)) c += parts.numbers;
  for (const [rx, w] of parts.words ?? []) if (rx.test(text)) c += w;
  return clamp(c);
};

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
  scene: { setting: 'control', cast: [{ who: 'you', pose: 'desk', x: 250, s: 1.06 }, { who: 'mentor', pose: 'crossed', x: 455, s: 0.94, flip: true }] },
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
      scene: { setting: 'control', cast: [{ who: 'you', pose: 'phone', x: 240, s: 1.05 }, { who: 'mentor', pose: 'point', x: 450, s: 0.95, flip: true }] },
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
      scene: { setting: 'control', cast: [{ who: { id: 'crew', name: 'Regu lapangan', role: 'regu lapangan' }, pose: 'phone', x: 460, s: 0.95, flip: true }, { who: 'you', pose: 'desk', x: 230, s: 1.05 }] },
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
      scene: { setting: 'street', cast: [{ who: 'citizens', pose: 'worry', x: 210, s: 1 }, { who: 'vital', pose: 'phone', x: 445, s: 0.95, flip: true }] },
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

/* ======================================================================
   SCENARIO 3 — PELABUHAN MOGOK (crisis)
   ====================================================================== */

const port = {
  id: 'port',
  domain: 'crisis',
  domainLabel: 'Krisis',
  codename: 'TANJUNG',
  title: 'Pelabuhan Mogok',
  tagline: '3.000 kontainer tertahan. Serikat pekerja menunggu jawabanmu.',
  tension: ['Kapal bergerak', 'Pekerja didengar'],
  heat: 4,
  minutes: 8,
  role: 'Kepala operasi · Terminal Peti Kemas Tanjung Sari',
  skills: ['Negosiasi di bawah tekanan', 'Menimbang kepentingan yang bertabrakan', 'Membaca orang, bukan hanya angka', 'Komunikasi krisis'],
  scene: { setting: 'gate', cast: [{ who: 'union', pose: 'sign', sign: 'UPAH & K3', x: 450, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 190, s: 1.06 }] },
  brief: [
    'Kamu memimpin operasi Terminal Peti Kemas Tanjung Sari.',
    'Tiga hari lalu, 1.400 pekerja bongkar muat berhenti. Derek diam, 3.000 kontainer tertahan, dan kapal terus berdatangan.',
    'Serikat menuntut upah dan keselamatan kerja. Pemilik kargo menuntut kapalnya bergerak. Keduanya punya alasan.',
  ],
  clock: { unit: 'Hari', start: 3, step: 1 },
  tick: { queue: 2, cash: -0.6 },
  vitals: [
    { id: 'flow', label: 'Arus barang', unit: '%', value: 18, min: 0, max: 100, decimals: 0, danger: { below: 12 } },
    { id: 'queue', label: 'Antrean kapal', unit: 'kapal', value: 14, min: 0, max: 40, decimals: 0, danger: { above: 28 }, invert: true },
    { id: 'workers', label: 'Kepercayaan pekerja', unit: 'idx', value: 31, min: 0, max: 100, decimals: 0, danger: { below: 20 } },
    { id: 'cash', label: 'Kas terminal', unit: 'M', value: 16, min: 0, max: 40, decimals: 1, danger: { below: 5 } },
  ],
  stakeholders: [
    { id: 'union', name: 'Serikat pekerja', role: '1.400 anggota', initials: 'SP', mood: -0.3 },
    { id: 'lines', name: 'Perusahaan pelayaran', role: 'Kapal menunggu', initials: 'PL', mood: -0.2 },
    { id: 'shippers', name: 'Pemilik kargo', role: 'Barang tertahan', initials: 'PK', mood: -0.1 },
    { id: 'ministry', name: 'Kementerian', role: 'Ingin pelabuhan jalan', initials: 'KM', mood: 0 },
  ],
  threads: [
    { id: 'p_strike', title: 'Mogok hari ke-3', pressure: 'HIGH', origin: 'initial' },
    { id: 'p_reefer', title: 'Kontainer pendingin: daya tinggal 48 jam', pressure: 'HIGH', origin: 'initial' },
    { id: 'p_media', title: 'Media meliput dari gerbang', pressure: 'MEDIUM', origin: 'initial' },
  ],
  advisor: {
    name: 'Bu Sekar',
    role: 'Mediator senior · 25 tahun di meja runding',
    idle: [
      'Orang yang mogok jarang marah soal uang saja. Biasanya soal tidak didengar.',
      'Setiap jam kamu diam, rumor di gerbang menulis versinya sendiri.',
      'Tanya dirimu: apa yang bisa kamu janjikan, dan benar-benar kamu tepati?',
    ],
    bad: ['Kepercayaan dibangun pakai sendok, dihabiskan pakai sekop.', 'Tidak apa. Meja runding cepat lupa kalau langkah berikutnya jujur.'],
    good: ['Itu yang mereka tunggu: diperlakukan sebagai orang, bukan sebagai biaya.', 'Bagus. Sekarang kamu punya yang lebih berharga dari waktu: kredibilitas.'],
  },
  chatter: [
    { text: 'Grup WA serikat: “jangan percaya janji lisan”', tone: 'bad', drift: { workers: -1 } },
    { text: 'Syahbandar: dua kapal lagi masuk antrean malam ini', tone: 'bad', drift: { queue: 1 } },
    { text: 'TV lokal siaran langsung dari gerbang utama', tone: 'info' },
    { text: 'Asosiasi eksportir minta audiensi dengan kementerian', tone: 'bad' },
    { text: 'Warung di depan gerbang memberi kopi gratis untuk pekerja', tone: 'neutral' },
    { text: 'Operator derek senior: “kami cuma ingin pulang dengan selamat”', tone: 'info', drift: { workers: 1 } },
    { text: 'Pelabuhan tetangga menawarkan diskon sandar 30%', tone: 'bad', drift: { queue: -1, cash: -0.2 } },
  ],
  start: 'p1',
  beats: {
    p1: {
      clock: 'Hari 3 · 06.10',
      direction: 'REVEAL',
      headline: 'Hari ke-3.',
      scene: { setting: 'gate', cast: [{ who: { id: 'orator', name: 'Orator serikat', role: 'serikat pekerja' }, pose: 'megaphone', x: 420, s: 1.05, flip: true }, { who: { id: 'w1', name: 'Pekerja dermaga', role: 'buruh pelabuhan' }, pose: 'sign', sign: 'DENGAR KAMI', x: 240, s: 0.84 }, { who: { id: 'w2', name: 'Operator derek', role: 'operator derek' }, pose: 'cheer', x: 575, s: 0.8, flip: true }] },
      subline: 'Derek diam sejak Senin. Empat belas kapal menunggu di luar alur.',
      title: 'Apa langkah pertamamu?',
      dispatch:
        'Ratusan pekerja berkumpul di gerbang utama sejak subuh. Perwakilan serikat menolak bicara lewat telepon: mereka ingin bertemu langsung. Di sisi lain, tiga perusahaan pelayaran mengancam memindahkan rute ke pelabuhan tetangga mulai pekan depan.',
      countdown: 45,
      instruments: [
        {
          module_instance_id: 'p1_queue',
          module_type: 'data',
          payload: {
            title: 'Kapal menunggu',
            visualization_type: 'line_chart',
            unit: 'kapal',
            chart: { x_key: 'label', y_key: 'value', data: [5, 8, 11, 14].map((value, i) => ({ label: `Hari ${i}`, value })) },
          },
        },
        {
          module_instance_id: 'p1_loss',
          module_type: 'data',
          payload: { title: 'Kerugian per hari', visualization_type: 'metric', value: 'Rp 2,1 M', delta: 'naik tiap hari', tone: 'bad' },
        },
      ],
      decision: selection('p1_move', 'Mainkan satu kartu.', [
        {
          id: 'talk',
          kicker: 'A · Dengar',
          label: 'Datang ke gerbang sendiri',
          description: 'Temui perwakilan serikat di tenda mereka. Tanpa pengacara, tanpa kamera.',
          hint: 'Tidak ada kapal yang bergerak hari ini. Tapi untuk pertama kalinya, mereka mau duduk.',
          tags: ['hari ini', 'tanpa janji'],
          effects: { workers: 14, flow: 2, queue: 1, cash: -0.4 },
          moods: { union: 0.35, lines: -0.1, ministry: 0.1 },
          next: 'p2',
          open: [{ id: 'p_talks', title: 'Perundingan dibuka', pressure: 'MEDIUM', origin: 'user_decision' }],
          feed: [{ text: 'Perwakilan serikat: “akhirnya ada yang datang”', tone: 'good' }],
          outcome: {
            headline: 'Tenda di gerbang menjadi meja runding.',
            why: 'Datang tanpa pengawalan mengirim pesan yang tidak bisa dikirim lewat surat: kamu menganggap mereka serius.',
            chain: ['Datang langsung', 'Serikat mau bicara', 'Tuntutan jadi jelas', 'Kapal masih menunggu'],
          },
        },
        {
          id: 'replace',
          kicker: 'B · Paksa',
          label: 'Datangkan operator pengganti',
          description: 'Kontrak 200 operator derek dari luar daerah. Terminal jalan lagi besok pagi.',
          hint: 'Kapal bergerak cepat. Gerbang bisa berubah jadi garis bentrok.',
          tags: ['+200 operator', 'Rp 1,8 M'],
          effects: { flow: 22, queue: -5, workers: -24, cash: -1.8 },
          moods: { union: -0.5, lines: 0.3, shippers: 0.2, ministry: -0.15 },
          next: 'p2',
          open: [{ id: 'p_clash', title: 'Ketegangan di gerbang', pressure: 'CRITICAL', origin: 'user_decision' }],
          feed: [{ text: 'Bus operator pengganti dihadang di jalan masuk', tone: 'bad' }],
          outcome: {
            headline: 'Derek bergerak. Gerbang memanas.',
            why: 'Mengganti pekerja yang mogok membuka arus barang, dan mengubah sengketa upah menjadi soal harga diri.',
            chain: ['Operator pengganti', 'Derek jalan', 'Serikat merasa dikhianati', 'Gerbang memanas'],
          },
        },
        {
          id: 'corridor',
          kicker: 'C · Jalur darurat',
          label: 'Minta jalur kemanusiaan',
          description: 'Usulkan ke serikat: hanya kontainer pendingin dan obat yang dibongkar, sisanya tetap mogok.',
          hint: 'Kargo paling rapuh selamat. Kapal lain tetap antre.',
          tags: ['kargo darurat', 'butuh persetujuan'],
          effects: { flow: 8, workers: 6, cash: -0.3 },
          moods: { union: 0.15, shippers: 0.2, lines: -0.05 },
          next: 'p2',
          close: ['p_reefer'],
          feed: [{ text: 'Serikat setuju membongkar kargo obat dan pendingin', tone: 'good' }],
          outcome: {
            headline: 'Kontainer pendingin bergerak. Sisanya menunggu.',
            why: 'Serikat setuju karena permintaannya masuk akal: tidak ada yang mau disalahkan atas obat yang rusak.',
            chain: ['Jalur darurat', 'Serikat setuju', 'Kargo rapuh selamat', 'Antrean tetap panjang'],
          },
        },
        {
          id: 'wait',
          kicker: 'D · Tahan',
          label: 'Tunggu pemerintah turun tangan',
          description: 'Biarkan kementerian yang memanggil serikat. Kamu menjaga jarak.',
          hint: 'Tidak ada risiko hari ini. Hanya kapal yang terus berdatangan.',
          tags: ['tanpa biaya', 'pasif'],
          effects: { queue: 4, flow: -4, workers: -6, cash: -0.8 },
          moods: { union: -0.15, lines: -0.25, ministry: -0.1 },
          next: 'p2',
          open: [{ id: 'p_reroute', title: 'Pelayaran mengancam pindah rute', pressure: 'HIGH', origin: 'decision_consequence' }],
          outcome: {
            headline: 'Diam terbaca sebagai tidak peduli.',
            why: 'Menunggu pihak lain menyelesaikan masalahmu memberi waktu bagi semua pihak untuk mengeras.',
            chain: ['Menunggu', 'Kapal bertambah', 'Serikat mengeras', 'Pelayaran bersiap pindah'],
          },
        },
      ]),
    },

    p2: {
      clock: 'Hari 3 · 14.00',
      direction: 'COMPLICATE',
      headline: 'Satu dermaga.',
      scene: { setting: 'port', cast: [{ who: 'lines', pose: 'phone', x: 200, s: 1 }, { who: 'shippers', pose: 'worry', x: 450, s: 0.95, flip: true }] },
      subline: 'Supervisor bisa menjalankan satu dermaga. Semua orang ingin giliran pertama.',
      title: 'Siapa yang dapat dermaga hari ini?',
      dispatch:
        'Supervisor dan sebagian kecil operator yang tidak ikut mogok bisa menjalankan satu dermaga. Lima permintaan masuk dalam satu jam. Setiap kapal yang kamu bongkar membuat kapal lain menunggu lebih lama.',
      countdown: 45,
      decision: swipeDecision(
        'p2_berth',
        'Geser kanan untuk bongkar, kiri untuk tahan, atas untuk alihkan ke pelabuhan lain.',
        [
          { id: 'unload', label: 'Bongkar', dir: 'right', tone: 'good' },
          { id: 'hold', label: 'Tahan', dir: 'left', tone: 'caution' },
          { id: 'divert', label: 'Alihkan', dir: 'up', tone: 'info' },
        ],
        [
          {
            id: 'reefer',
            label: 'MV Samudra Beku',
            meta: 'Udang beku · 120 kontainer',
            description: 'Genset kontainer tinggal 30 jam. Setelah itu, seluruh muatan busuk.',
            fx: {
              unload: { effects: { flow: 4, queue: -1, cash: 0.3 }, moods: { shippers: 0.2 } },
              hold: { effects: { cash: -0.6 }, moods: { shippers: -0.3 } },
              divert: { effects: { queue: -1, flow: -1 }, moods: { lines: -0.1, shippers: 0.05 } },
            },
          },
          {
            id: 'medicine',
            label: 'Kontainer obat rumah sakit',
            meta: 'Vaksin & insulin · 6 kontainer',
            description: 'Distributor farmasi menelepon setiap jam. Rumah sakit mulai menghitung stok.',
            fx: {
              unload: { effects: { flow: 1, workers: 3 }, moods: { ministry: 0.2, union: 0.1 } },
              hold: { effects: { workers: -2 }, moods: { ministry: -0.3 } },
              divert: { moods: { ministry: -0.1 } },
            },
          },
          {
            id: 'coffee',
            label: 'Eksportir kopi Gayo',
            meta: 'Kontrak ekspor · tenggat 5 hari',
            description: 'Kalau kapal ini telat, pembeli di Rotterdam membatalkan kontrak senilai Rp 14 M.',
            fx: {
              unload: { effects: { flow: 3, cash: 0.4 }, moods: { shippers: 0.25 } },
              hold: { moods: { shippers: -0.25 } },
              divert: { effects: { queue: -1 }, moods: { shippers: 0.05 } },
            },
          },
          {
            id: 'liner',
            label: 'MV Nusa Raya',
            meta: 'Pelayaran besar · 900 kontainer',
            description: 'Kapal terbesar di antrean. Pemiliknya mengancam memindahkan semua rutenya jika tidak dibongkar minggu ini.',
            fx: {
              unload: { effects: { flow: 6, queue: -2, workers: -3 }, moods: { lines: 0.3, union: -0.1 } },
              hold: { effects: { queue: 1 }, moods: { lines: -0.3 } },
              divert: { effects: { queue: -2, cash: -0.5 }, moods: { lines: -0.15 } },
            },
          },
          {
            id: 'cars',
            label: 'Kapal mobil impor',
            meta: 'Showroom menunggu · 400 unit',
            description: 'Muatannya bisa menunggu. Dealernya tidak sabar: unitnya sudah terjual ke pembeli.',
            fx: {
              unload: { effects: { flow: 2, workers: -2 } },
              hold: { moods: { shippers: -0.05 } },
              divert: { effects: { queue: -1 }, moods: { shippers: -0.05 } },
            },
          },
        ],
        (counts) => ({
          next: 'p3',
          close: (counts.unload ?? 0) >= 2 ? ['p_reefer'] : [],
          headline:
            (counts.unload ?? 0) >= 4
              ? 'Dermaga bekerja melewati batas. Begitu juga orang-orangnya.'
              : (counts.divert ?? 0) >= 3
                ? 'Kapal pergi ke pelabuhan tetangga. Sebagian mungkin tidak kembali.'
                : 'Yang paling rapuh lebih dulu. Yang lain menunggu.',
          why: `${counts.unload ?? 0} dibongkar, ${counts.hold ?? 0} ditahan, ${counts.divert ?? 0} dialihkan.`,
          chain:
            (counts.divert ?? 0) >= 3
              ? ['Kapal dialihkan', 'Antrean berkurang', 'Pelayaran mencoba pelabuhan lain', 'Rute bisa pindah']
              : ['Satu dermaga', 'Prioritas ditentukan', 'Kargo rapuh selamat', 'Antrean tetap ada'],
        }),
        { choice: 'Giliran dermaga', untouched: { action: 'hold', effects: { queue: 1 } } }
      ),
    },

    p3: {
      clock: 'Hari 4 · 09.00',
      direction: 'STABILIZE',
      headline: 'Meja runding.',
      scene: { setting: 'board', cast: [{ who: 'union', pose: 'crossed', x: 445, s: 1, flip: true }, { who: 'you', pose: 'clipboard', x: 200, s: 1 }] },
      subline: 'Serikat menyodorkan empat tuntutan. Direksi memberimu Rp 6 M untuk tawaran pertama.',
      title: 'Bagi Rp 6 M untuk tawaran pertamamu.',
      dispatch:
        'Serikat akan membaca prioritasmu dari angkanya, bukan dari kata-katamu. Geser pembatas pada bilah: dunia menunjukkan perkiraannya sebelum kamu menyodorkan tawaran.',
      decision: splitDecision({
        id: 'p3_offer',
        prompt: 'Tarik pembatas untuk membagi paket.',
        total: 6000,
        unit: 'jt',
        bars: [
          { id: 'wage', label: 'Kenaikan upah', hint: 'Kepercayaan pekerja ↑ · kas ↓', min: 0, max: 6000, step: 250, default: 2000 },
          { id: 'safety', label: 'Keselamatan kerja', hint: 'Kepercayaan ↑↑ · arus barang ↑', min: 0, max: 6000, step: 250, default: 1500 },
          { id: 'status', label: 'Status karyawan tetap', hint: 'Serikat ↑ · kas ↓', min: 0, max: 6000, step: 250, default: 1000 },
          { id: 'reserve', label: 'Cadangan kas', hint: 'Kas ↑', min: 0, max: 6000, step: 250, default: 1500 },
        ],
        fx: (v) => {
          const w = v.wage ?? 0;
          const s = v.safety ?? 0;
          const t = v.status ?? 0;
          const r = v.reserve ?? 0;
          return {
            effects: {
              workers: ((w - 1500) / 1500) * 5 + ((s - 1000) / 1000) * 6 + ((t - 1000) / 1000) * 3 + 4,
              flow: ((w + s - 2500) / 2500) * 5 + 6,
              queue: -((w + s - 2500) / 2500) * 2 - 2,
              cash: ((r - 1500) / 1500) * 1.5 - 1.2,
            },
            moods: {
              union: ((w + s + t - 4000) / 4000) * 0.4 + 0.1,
              ministry: ((s - 1000) / 1000) * 0.1,
              lines: ((w + s - 2500) / 2500) * 0.1,
            },
          };
        },
        choice: 'Tawaran pertama',
        next: 'p4',
        summarize: (v, label) => ({
          close: ['p_talks'],
          headline: `Tawaran disodorkan. Bobot terbesar: ${label}.`,
          why: 'Serikat tidak hanya membaca jumlahnya, tapi urutannya: apa yang kamu dahulukan menunjukkan apa yang kamu dengar.',
          chain: ['Paket dibagi', `Fokus: ${label}`, 'Serikat menimbang', 'Jawaban besok pagi'],
        }),
      }),
    },

    p4: {
      clock: 'Hari 4 · 23.40',
      direction: 'REVEAL',
      headline: 'Malam, 23.40.',
      scene: { setting: 'gate', cast: [{ who: { id: 'lastri', name: 'Bu Lastri', role: 'HR · dipercaya serikat' }, pose: 'talk', x: 210, s: 1.05 }, { who: { id: 'crowd', name: 'Massa pekerja', role: 'buruh pelabuhan' }, pose: 'megaphone', x: 450, s: 0.95, flip: true }] },
      subline: 'Provokasi di gerbang. Genset kontainer pendingin mulai gagal.',
      title: 'Kamu punya enam orang. Tempatkan mereka.',
      dispatch:
        'Kabar bohong beredar bahwa perundingan batal. Massa mulai mendorong pagar gerbang utama. Di dermaga 3, dua genset kontainer pendingin mati dan harus disambung ulang malam ini. Semua orang sudah terjaga sejak subuh.',
      countdown: 60,
      decision: teamDecision({
        id: 'p4_night',
        prompt: 'Seret orang ke tempat yang paling butuh mereka, atau ketuk orang lalu ketuk zona.',
        crew: [
          { id: 'wayan', label: 'Pak Wayan', role: 'Operator derek senior', initials: 'WY', skill: { gate: 2, dock: 3 } },
          { id: 'ratih', label: 'Ratih', role: 'Keselamatan kerja', initials: 'RT', skill: { gate: 1, dock: 2 } },
          { id: 'dedi', label: 'Dedi', role: 'Keamanan', initials: 'DD', skill: { gate: 1, dock: 1 } },
          { id: 'fikri', label: 'Fikri', role: 'Humas', initials: 'FK', skill: { gate: 2, dock: 0 } },
          { id: 'lastri', label: 'Bu Lastri', role: 'HR · dipercaya serikat', initials: 'LS', skill: { gate: 3, dock: 0 } },
          { id: 'you', label: 'Kamu', role: 'Kepala operasi', initials: 'KM', skill: { gate: 3, dock: 1 } },
        ],
        zones: [
          { id: 'gate', label: 'Tenangkan gerbang', hint: 'Butuh wajah yang dipercaya', capacity: 4, tone: 'bad' },
          { id: 'dock', label: 'Selamatkan dermaga 3', hint: 'Butuh tangan teknis', capacity: 3, tone: 'info' },
          { id: 'rest', label: 'Istirahat', hint: 'Perundingan lagi jam sembilan', capacity: 6, tone: 'good' },
        ],
        score: (sum, rest) => {
          const effects = {};
          const moods = {};
          if (sum.gate >= 5) Object.assign(effects, { workers: 8 }), (moods.union = 0.2);
          else if (sum.gate >= 3) Object.assign(effects, { workers: 1 });
          else Object.assign(effects, { workers: -14, queue: 2 }), (moods.union = -0.3), (moods.ministry = -0.2);
          if (sum.dock >= 4) Object.assign(effects, { flow: 5, cash: 0.8 }), (moods.shippers = 0.2);
          else Object.assign(effects, { cash: -1.5 }), (moods.shippers = -0.25);
          if (rest >= 1) effects.workers = (effects.workers ?? 0) + 1;
          return { effects, moods };
        },
        choice: 'Penempatan malam',
        next: 'p5',
        summarize: ({ sum, rest }) => {
          const gateOk = sum.gate >= 5;
          const dockOk = sum.dock >= 4;
          return {
            close: gateOk ? ['p_clash'] : [],
            open: gateOk ? [] : [{ id: 'p_scuffle', title: 'Dorong-dorongan di gerbang', pressure: 'CRITICAL', origin: 'decision_consequence' }],
            headline: gateOk && dockOk ? 'Gerbang tenang, genset menyala. Malam yang panjang berakhir baik.' : gateOk ? 'Gerbang tenang. Dua kontainer pendingin tidak tertolong.' : dockOk ? 'Kargo selamat. Gerbang pecah jadi dorong-dorongan.' : 'Malam ini semuanya terlambat sedikit.',
            why: `Kepercayaan di gerbang ${sum.gate}/5, tenaga teknis di dermaga ${sum.dock}/4, ${rest} orang beristirahat.`,
            chain: gateOk ? ['Wajah yang dikenal datang', 'Rumor diluruskan', 'Massa mundur', 'Perundingan tetap jalan'] : ['Gerbang kekurangan orang', 'Rumor menyebar', 'Pagar didorong', 'Polisi datang'],
          };
        },
      }),
    },

    p5: {
      clock: 'Hari 5 · 10.00',
      direction: 'RESOLVE',
      headline: 'Konferensi pers.',
      scene: { setting: 'press', cast: [{ who: 'you', pose: 'talk', x: 320, s: 1.05 }, { who: 'union', pose: 'crossed', x: 530, s: 0.82, flip: true }] },
      subline: 'Serikat, kamera, dan kementerian mendengar jawaban yang sama.',
      title: '“Kapan pelabuhan ini kembali normal?”',
      dispatch:
        'Ruang rapat terminal penuh. Wartawan di depan, perwakilan serikat di sisi kiri, staf kementerian di belakang. Apa pun yang kamu katakan akan dikutip, dan diingat oleh 1.400 orang di luar sana.',
      decision: speechDecision({
        id: 'p5_press',
        prompt: 'Jawab dengan kalimatmu sendiri.',
        placeholder: 'Mulai dari yang paling penting…',
        chips: ['Kami mendengar ', 'Mulai besok, ', 'Yang tidak bisa kami janjikan: ', 'Keselamatan pekerja ', 'Dalam 7 hari, '],
        signals: [
          { label: 'Pengakuan', cues: ['dengar', 'mendengar', 'pekerja', 'keselamatan', 'keluarga', 'maaf', 'hormat'] },
          { label: 'Janji yang bisa ditepati', cues: ['janji', 'berjanji', 'komitmen', 'akan', 'mulai'] },
          { label: 'Garis waktu', detect: 'time' },
        ],
        clarity: (text) =>
          clarityOf(text, {
            len: 0.35,
            numbers: 0.15,
            words: [
              [/dengar|pekerja|keselamatan|keluarga|maaf|hormat/i, 0.2],
              [/janji|komitmen|akan|mulai/i, 0.15],
              [/hari|minggu|jam|besok|senin|selasa|rabu|kamis|jumat/i, 0.15],
            ],
          }),
        fx: (c) => ({
          effects: { workers: (c - 0.4) * 20, flow: 4 + c * 10, queue: -3 - c * 4 },
          moods: { union: (c - 0.45) * 0.9, ministry: (c - 0.45) * 0.5, lines: (c - 0.4) * 0.4 },
        }),
        choice: 'Jawaban di depan kamera',
        next: null,
        summarize: (c) => ({
          close: ['p_strike', 'p_media'],
          headline: c > 0.7 ? 'Serikat menerima. Derek bergerak lagi besok pagi.' : c > 0.4 ? 'Serikat menunggu bukti. Sebagian derek bergerak.' : 'Ruangan riuh. Gerbang tetap tertutup.',
          why: c > 0.7 ? 'Pengakuan, janji yang bisa ditepati, dan tanggal: tiga hal yang membuat orang mau kembali bekerja.' : 'Jawaban tanpa pengakuan atau tanggal terdengar seperti menunda, bukan menyelesaikan.',
          chain: ['Jawabanmu', c > 0.55 ? 'Didengar sebagai jujur' : 'Didengar sebagai mengulur', c > 0.55 ? 'Serikat melunak' : 'Serikat menunggu', 'Hari ke-5'],
        }),
      }),
    },
  },
  ending(v) {
    if (v.cash <= 0) return { type: 'FAILURE_COLLAPSE', title: 'Terminal lumpuh.', reason: 'Kas habis sebelum derek bergerak. Pelayaran memindahkan rutenya ke pelabuhan tetangga.' };
    if (v.queue >= 40) return { type: 'FAILURE_COLLAPSE', title: 'Alur pelayaran tersumbat.', reason: 'Antrean kapal melewati batas aman. Syahbandar menutup alur masuk.' };
    if (v.flow >= 50 && v.workers >= 50) return { type: 'SUCCESS_RESOLUTION', title: 'Kapal bergerak, pekerja didengar.', reason: 'Arus barang pulih dan serikat kembali bekerja dengan kesepakatan yang mereka percaya.' };
    return { type: 'TRADEOFF_RESOLUTION', title: 'Derek bergerak, luka tertinggal.', reason: 'Pelabuhan jalan lagi, tapi kepercayaan di gerbang masih harus dibangun ulang.' };
  },
  failure: (v) => v.cash <= 0 || v.queue >= 40,
};

/* ======================================================================
   SCENARIO 4 — KAS BOCOR (finance)
   ====================================================================== */

const cash = {
  id: 'cash',
  domain: 'finance',
  domainLabel: 'Keuangan',
  codename: 'BOCOR',
  title: 'Kas Bocor',
  tagline: 'Rp 4 M hilang dari laporan kuartal. Audit dimulai Senin.',
  tension: ['Transparansi', 'Stabilitas'],
  heat: 5,
  minutes: 9,
  role: 'CFO interim · Pasar Raya Group (60 toko)',
  skills: ['Menelusuri bukti dengan tenang', 'Transparansi di bawah tekanan', 'Menjaga operasional tetap jalan', 'Akuntabilitas'],
  scene: { setting: 'office', cast: [{ who: 'you', pose: 'worry', x: 250, s: 1.06 }, { who: 'mentor', pose: 'crossed', x: 455, s: 0.9, flip: true }] },
  brief: [
    'Kamu baru tiga minggu menjadi CFO interim Pasar Raya Group.',
    'Kemarin malam kamu menemukannya: Rp 4 M keluar dari rekening bank, tapi tidak pernah tercatat di buku besar.',
    'Audit eksternal dimulai Senin. Bank meninjau kovenan pinjaman bulan ini. Dan seseorang di gedung ini mungkin tahu lebih banyak darimu.',
  ],
  clock: { unit: 'Hari', start: 1, step: 1 },
  tick: { trust: -1, legal: 2 },
  vitals: [
    { id: 'trace', label: 'Jejak dana', unit: '%', value: 8, min: 0, max: 100, decimals: 0 },
    { id: 'legal', label: 'Risiko hukum', unit: 'idx', value: 34, min: 0, max: 100, decimals: 0, danger: { above: 75 }, invert: true },
    { id: 'trust', label: 'Kepercayaan', unit: 'idx', value: 56, min: 0, max: 100, decimals: 0, danger: { below: 30 } },
    { id: 'morale', label: 'Moral tim', unit: 'idx', value: 52, min: 0, max: 100, decimals: 0, danger: { below: 28 } },
    { id: 'cash', label: 'Kas', unit: 'M', value: 38, min: 0, max: 80, decimals: 1, danger: { below: 12 } },
  ],
  stakeholders: [
    { id: 'board', name: 'Dewan komisaris', role: 'Ingin kepastian', initials: 'DK', mood: 0 },
    { id: 'auditor', name: 'Auditor eksternal', role: 'Mulai Senin', initials: 'AU', mood: 0 },
    { id: 'team', name: 'Tim finance', role: '14 orang', initials: 'TF', mood: 0.1 },
    { id: 'bank', name: 'Bank kreditur', role: 'Pinjaman Rp 120 M', initials: 'BK', mood: 0.1 },
  ],
  threads: [
    { id: 'c_gap', title: 'Rp 4 M tidak tercatat di laporan Q3', pressure: 'HIGH', origin: 'initial' },
    { id: 'c_audit', title: 'Audit eksternal mulai Senin', pressure: 'MEDIUM', origin: 'initial' },
    { id: 'c_covenant', title: 'Kovenan bank ditinjau bulan ini', pressure: 'MEDIUM', origin: 'initial' },
  ],
  advisor: {
    name: 'Pak Johan',
    role: 'Eks-auditor forensik · 22 tahun',
    idle: [
      'Uang tidak pernah benar-benar hilang. Ia pindah. Tugasmu menemukan ke mana.',
      'Yang paling berbahaya di audit bukan selisihnya, tapi kesan bahwa kamu menyembunyikannya.',
      'Ikuti tanda tangannya, bukan ceritanya.',
    ],
    bad: ['Itu akan muncul di catatan auditor. Siapkan penjelasannya dari sekarang.', 'Mundur selangkah. Orang yang panik menimpa jejaknya sendiri.'],
    good: ['Rapi. Jejak yang bersih lebih meyakinkan daripada seribu kata.', 'Itu langkah orang yang tidak punya apa-apa untuk disembunyikan.'],
  },
  chatter: [
    { text: 'Slack #finance: “siapa yang pegang akses approval vendor?”', tone: 'info' },
    { text: 'Email bank: “mohon laporan kas mingguan, terima kasih”', tone: 'neutral' },
    { text: 'Grup WA karyawan: rumor PHK di kantor pusat', tone: 'bad', drift: { morale: -1 } },
    { text: 'Log ERP: tiga login di luar jam kerja minggu lalu', tone: 'bad', drift: { trace: 1 } },
    { text: 'Toko Bekasi: penjualan akhir pekan naik 6%', tone: 'good', drift: { cash: 0.3 } },
    { text: 'Pemasok sayur: “pembayaran bisa dipercepat?”', tone: 'neutral' },
  ],
  start: 'c1',
  beats: {
    c1: {
      clock: 'Kamis · 21.30',
      direction: 'REVEAL',
      headline: 'Rp 4 M.',
      scene: { setting: 'office', cast: [{ who: 'you', pose: 'worry', x: 300, s: 1.08 }] },
      subline: 'Ada di rekening koran. Tidak ada di buku besar.',
      title: 'Apa langkah pertamamu?',
      dispatch:
        'Kantor sudah sepi. Selisihnya bukan salah ketik: Rp 4,02 M keluar dalam sebelas transfer selama empat bulan, semuanya disetujui dengan akses yang sah. Kamu belum tahu akses siapa.',
      countdown: 45,
      instruments: [
        {
          module_instance_id: 'c1_out',
          module_type: 'data',
          payload: {
            title: 'Transfer tak tercatat per bulan',
            visualization_type: 'bar_chart',
            unit: 'M',
            chart: {
              x_key: 'label',
              y_key: 'value',
              data: [
                { label: 'Jun', value: 0.4 },
                { label: 'Jul', value: 0.9 },
                { label: 'Agu', value: 1.2 },
                { label: 'Sep', value: 1.5 },
              ],
            },
          },
        },
        {
          module_instance_id: 'c1_gap',
          module_type: 'data',
          payload: { title: 'Selisih', visualization_type: 'metric', value: 'Rp 4,02 M', delta: 'naik tiap bulan', tone: 'bad' },
        },
      ],
      decision: selection('c1_move', 'Mainkan satu kartu.', [
        {
          id: 'disclose',
          kicker: 'A · Terbuka',
          label: 'Lapor ke komisaris malam ini',
          description: 'Kirim memo singkat ke ketua komisaris dan komite audit: apa yang kamu temukan, dan apa yang belum kamu tahu.',
          hint: 'Tidak ada yang bisa menuduhmu menutupi. Tapi berita buruk tanpa jawaban membuat orang cemas.',
          tags: ['malam ini', 'tanpa jawaban'],
          effects: { legal: -10, trust: -4, trace: 4, morale: -2 },
          moods: { board: 0.2, auditor: 0.3, bank: -0.05, team: -0.1 },
          next: 'c2',
          feed: [{ text: 'Ketua komisaris membalas: “terima kasih, besok pagi kita bicara”', tone: 'good' }],
          outcome: {
            headline: 'Komisaris tahu sebelum siapa pun bertanya.',
            why: 'Melaporkan lebih dulu memindahkan pertanyaan dari “kenapa disembunyikan” menjadi “bagaimana kita menemukannya”.',
            chain: ['Memo terkirim', 'Komite audit dibentuk', 'Cemas di lantai atas', 'Kamu terlindung'],
          },
        },
        {
          id: 'quiet',
          kicker: 'B · Senyap',
          label: 'Telusuri diam-diam dulu',
          description: 'Satu akhir pekan. Kamu dan satu akuntan yang kamu percaya, tanpa memberi tahu siapa pun.',
          hint: 'Kamu datang ke komisaris dengan jawaban. Kecuali kalau kabarnya bocor lebih dulu.',
          tags: ['2 hari', 'berisiko'],
          effects: { trace: 16, legal: 8, morale: 1 },
          moods: { auditor: -0.15 },
          next: 'c2',
          open: [{ id: 'c_secret', title: 'Investigasi tanpa sepengetahuan komisaris', pressure: 'MEDIUM', origin: 'user_decision' }],
          outcome: {
            headline: 'Akhir pekan yang sunyi, jejak yang jelas.',
            why: 'Kamu bergerak cepat tanpa gangguan, dan menanggung sendiri risikonya kalau ada yang bertanya kenapa diam.',
            chain: ['Investigasi senyap', 'Pola transfer terlihat', 'Belum ada yang tahu', 'Risiko kalau bocor'],
          },
        },
        {
          id: 'forensic',
          kicker: 'C · Ahli',
          label: 'Sewa auditor forensik independen',
          description: 'Firma forensik mulai besok pagi. Mahal dan lambat di awal, tapi temuannya sulit dibantah.',
          hint: 'Kredibel di mata semua orang. Tagihannya juga.',
          tags: ['Rp 850 jt', 'mulai besok'],
          effects: { trace: 10, legal: -6, cash: -0.85, trust: 4, morale: -3 },
          moods: { board: 0.15, auditor: 0.25, bank: 0.1, team: -0.15 },
          next: 'c2',
          outcome: {
            headline: 'Orang luar membuka buku. Semua orang menahan napas.',
            why: 'Penyelidik independen membuat temuan dipercaya, tapi tim yang diperiksa merasa dicurigai.',
            chain: ['Firma forensik masuk', 'Akses dibekukan', 'Tim merasa diawasi', 'Temuan kredibel'],
          },
        },
        {
          id: 'freeze',
          kicker: 'D · Rem',
          label: 'Bekukan semua pembayaran keluar',
          description: 'Tidak ada transfer tanpa dua tanda tangan, mulai pagi ini, sampai semuanya jelas.',
          hint: 'Kebocoran berhenti. Pemasok dan toko-toko ikut tertahan.',
          tags: ['berlaku segera', '60 toko'],
          effects: { legal: -4, cash: 1.5, morale: -8, trust: -6 },
          moods: { team: -0.25, bank: 0.1, board: 0.05 },
          next: 'c2',
          open: [{ id: 'c_suppliers', title: 'Pemasok menagih pembayaran tertunda', pressure: 'HIGH', origin: 'user_decision' }],
          outcome: {
            headline: 'Keran ditutup. Toko-toko mulai bertanya.',
            why: 'Membekukan pembayaran menghentikan kebocoran, tapi bisnis yang sehat juga butuh uang yang mengalir.',
            chain: ['Pembayaran beku', 'Kebocoran berhenti', 'Pemasok menagih', 'Toko gelisah'],
          },
        },
      ]),
    },

    c2: {
      clock: 'Jumat · 08.00',
      direction: 'COMPLICATE',
      headline: 'Lima transaksi.',
      scene: { setting: 'office', cast: [{ who: { id: 'mira', name: 'Mira', role: 'Akuntan senior' }, pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 205, s: 1 }] },
      subline: 'Semuanya bisa mencurigakan. Atau masuk akal, kalau kamu tahu ceritanya.',
      title: 'Pilah transaksinya.',
      dispatch:
        'Kamu menarik semua transaksi di atas Rp 300 jt dari empat bulan terakhir. Setiap tanda yang kamu pasang akan diperiksa auditor, dan setiap tanda yang salah membuat seseorang di gedung ini dituduh.',
      countdown: 50,
      decision: swipeDecision(
        'c2_ledger',
        'Geser kanan untuk tandai, kiri untuk anggap wajar, atas untuk telusuri lebih dalam.',
        [
          { id: 'flag', label: 'Tandai', dir: 'right', tone: 'caution' },
          { id: 'clear', label: 'Wajar', dir: 'left', tone: 'good' },
          { id: 'dig', label: 'Telusuri', dir: 'up', tone: 'info' },
        ],
        [
          {
            id: 'vendor',
            label: 'PT Cahaya Abadi Sentosa',
            meta: 'Vendor baru · 6 invoice',
            description: 'Semua invoice angka bulat, masing-masing Rp 650 jt. Alamat kantornya sebuah ruko kosong.',
            fx: {
              flag: { effects: { trace: 12, legal: -3 }, moods: { auditor: 0.1 } },
              clear: { effects: { legal: 8, trace: -2 }, moods: { auditor: -0.2 } },
              dig: { effects: { trace: 16, cash: -0.1, morale: -1 } },
            },
          },
          {
            id: 'travel',
            label: 'Reimburse perjalanan direksi',
            meta: 'Rp 380 jt · tanpa nota',
            description: 'Disetujui oleh direktur operasional, untuk dirinya sendiri.',
            fx: {
              flag: { effects: { trace: 5, legal: -2, morale: -2 }, moods: { board: -0.1 } },
              clear: { effects: { legal: 4 } },
              dig: { effects: { trace: 7, morale: -2 } },
            },
          },
          {
            id: 'interco',
            label: 'Transfer antar-entitas',
            meta: 'Rp 1,2 M · ke anak usaha',
            description: 'Ke anak usaha logistik. Ada perjanjian pinjamannya, tapi belum ditandatangani.',
            fx: {
              flag: { effects: { trace: 4, trust: -2 }, moods: { team: -0.05 } },
              clear: { effects: { trace: 2, legal: 2 } },
              dig: { effects: { trace: 9, cash: -0.05 } },
            },
          },
          {
            id: 'ghost',
            label: 'Gaji “Andi S.”',
            meta: 'Karyawan yang sudah resign',
            description: 'Masih menerima gaji empat bulan setelah keluar. Rekening penerimanya baru dibuka bulan Juni.',
            fx: {
              flag: { effects: { trace: 10, legal: -3 }, moods: { auditor: 0.1 } },
              clear: { effects: { legal: 6 }, moods: { auditor: -0.15 } },
              dig: { effects: { trace: 12, morale: -1 } },
            },
          },
          {
            id: 'rent',
            label: 'Sewa gudang Cikupa',
            meta: 'Rp 540 jt · dibayar dua kali',
            description: 'Pemilik gudang bilang hanya menerima sekali. Bank bilang dua kali.',
            fx: {
              flag: { effects: { trace: 6, legal: -2 } },
              clear: { effects: { legal: 3, cash: -0.5 } },
              dig: { effects: { trace: 9, cash: 0.5 } },
            },
          },
        ],
        (counts) => {
          const pulled = (counts.flag ?? 0) + (counts.dig ?? 0);
          return {
            next: 'c3',
            headline: pulled >= 4 ? 'Polanya terlihat: satu nama muncul tiga kali.' : (counts.clear ?? 0) >= 3 ? 'Sebagian besar terlihat wajar. Terlalu wajar.' : 'Beberapa benang mulai bisa ditarik.',
            why: `${counts.flag ?? 0} ditandai, ${counts.dig ?? 0} ditelusuri, ${counts.clear ?? 0} dianggap wajar.`,
            chain: pulled >= 4 ? ['Transaksi dipilah', 'Pola muncul', 'Satu akses berulang', 'Jejak menguat'] : ['Transaksi dipilah', 'Sebagian dilepas', 'Jejak samar', 'Auditor akan bertanya'],
          };
        },
        { choice: 'Pilah transaksi', untouched: { action: 'clear', effects: { legal: 3 } } }
      ),
    },

    c3: {
      clock: 'Sabtu · 10.15',
      direction: 'ESCALATE',
      headline: 'Bocor.',
      scene: { setting: 'press', cast: [{ who: { id: 'jurnalis', name: 'Wartawan', role: 'wartawan ekonomi' }, pose: 'phone', x: 445, s: 1, flip: true }, { who: 'you', pose: 'worry', x: 200, s: 1 }] },
      subline: 'Seorang wartawan ekonomi menelepon. Dia tahu angkanya.',
      title: 'Apa yang kamu katakan?',
      dispatch:
        '“Kami mendapat informasi ada selisih Rp 4 M di laporan Pasar Raya Group. Benar?” Grup WhatsApp karyawan sudah ramai. Bank belum menelepon, tapi pasti akan.',
      countdown: 40,
      decision: selection('c3_move', 'Mainkan satu kartu.', [
        {
          id: 'confirm',
          kicker: 'A · Akui',
          label: 'Benarkan, dengan konteks',
          description: 'Akui ada selisih yang sedang diperiksa auditor independen. Tidak menyebut nama siapa pun.',
          hint: 'Beritanya terbit dengan versimu di dalamnya.',
          tags: ['on the record'],
          effects: { trust: 6, legal: -4, morale: 3 },
          dynamic: (w) => ((w.v.legal ?? 0) > 55 ? { trust: -4 } : {}),
          moods: { bank: 0.1, board: 0.1, team: 0.15 },
          next: 'c4',
          close: ['c_secret'],
          outcome: {
            headline: 'Beritanya terbit, dengan kalimatmu di paragraf kedua.',
            why: 'Mengakui lebih dulu menggeser cerita dari “skandal yang ditutupi” menjadi “masalah yang sedang ditangani”.',
            chain: ['Konfirmasi', 'Berita terbit', 'Versimu ikut dikutip', 'Karyawan lega'],
          },
        },
        {
          id: 'nocomment',
          kicker: 'B · Tolak',
          label: 'Tidak berkomentar',
          description: 'Tidak membenarkan, tidak membantah. Arahkan ke siaran pers resmi minggu depan.',
          hint: 'Aman secara hukum hari ini. Spekulasi mengisi kekosongan.',
          tags: ['aman', 'kosong'],
          effects: { trust: -10, legal: 2, morale: -5 },
          moods: { bank: -0.2, team: -0.15 },
          next: 'c4',
          open: [{ id: 'c_rumor', title: 'Spekulasi di media sosial', pressure: 'HIGH', origin: 'decision_consequence' }],
          outcome: {
            headline: 'Kekosongan itu diisi orang lain.',
            why: 'Tanpa versimu, berita ditulis dari sumber yang tidak kamu kenal, dan bank membacanya lebih dulu.',
            chain: ['Tanpa komentar', 'Spekulasi', 'Bank membaca berita', 'Karyawan cemas'],
          },
        },
        {
          id: 'hunt',
          kicker: 'C · Buru',
          label: 'Cari dulu siapa pembocornya',
          description: 'Periksa akses email dan dokumen sebelum bicara ke siapa pun.',
          hint: 'Kamu mungkin menemukan pembocornya. Tim pasti merasakan perburuannya.',
          tags: ['internal', 'memecah tim'],
          effects: { morale: -12, trace: 6, trust: -4, legal: 3 },
          moods: { team: -0.35 },
          next: 'c4',
          outcome: {
            headline: 'Pembocornya ketemu. Begitu juga ketakutan di lantai tiga.',
            why: 'Memburu pembocor di tengah krisis memberi pesan bahwa masalahnya adalah orang yang bicara, bukan uang yang hilang.',
            chain: ['Akses diperiksa', 'Pembocor ketemu', 'Tim saling curiga', 'Berita tetap terbit'],
          },
        },
        {
          id: 'bank',
          kicker: 'D · Prioritas',
          label: 'Telepon bank lebih dulu',
          description: 'Sebelum wartawan menulis, ceritakan semuanya ke relationship manager bank.',
          hint: 'Kovenan lebih aman. Beritanya tetap terbit tanpa versimu.',
          tags: ['bank dulu'],
          effects: { trust: 2, legal: -2, cash: 0.5 },
          moods: { bank: 0.35, team: -0.05 },
          next: 'c4',
          close: ['c_covenant'],
          outcome: {
            headline: 'Bank mendengar dari kamu, bukan dari koran.',
            why: 'Kreditur yang diberi tahu lebih dulu cenderung memberi waktu; yang terkejut cenderung menarik pinjaman.',
            chain: ['Telepon bank', 'Bank memberi waktu', 'Berita terbit', 'Kovenan aman'],
          },
        },
      ]),
    },

    c4: {
      clock: 'Senin · 07.00',
      direction: 'STABILIZE',
      headline: 'Senin, 07.00.',
      scene: { setting: 'board', cast: [{ who: 'auditor', pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'team', pose: 'desk', x: 210, s: 0.9 }] },
      subline: 'Auditor tiba jam sembilan. Gaji 2.300 karyawan harus cair hari ini.',
      title: 'Kamu punya enam orang. Tempatkan mereka.',
      dispatch:
        'Ruang rapat lantai tiga disiapkan untuk auditor. Sistem ERP masih menyimpan log yang bisa menunjukkan siapa menyetujui transfer itu. Dan payroll harus jalan sebelum siang.',
      countdown: 60,
      decision: teamDecision({
        id: 'c4_monday',
        prompt: 'Seret orang ke tempat yang paling butuh mereka, atau ketuk orang lalu ketuk zona.',
        crew: [
          { id: 'mira', label: 'Mira', role: 'Akuntan senior', initials: 'MR', skill: { audit: 3, erp: 1, ops: 1 } },
          { id: 'bayu', label: 'Bayu', role: 'IT · ERP', initials: 'BY', skill: { audit: 0, erp: 3, ops: 1 } },
          { id: 'sari', label: 'Sari', role: 'Pajak', initials: 'SR', skill: { audit: 2, erp: 0, ops: 1 } },
          { id: 'rudi', label: 'Rudi', role: 'Treasury', initials: 'RD', skill: { audit: 1, erp: 1, ops: 3 } },
          { id: 'dina', label: 'Dina', role: 'Legal', initials: 'DN', skill: { audit: 2, erp: 1, ops: 0 } },
          { id: 'you', label: 'Kamu', role: 'CFO interim', initials: 'KM', skill: { audit: 2, erp: 0, ops: 1 } },
        ],
        zones: [
          { id: 'audit', label: 'Dampingi auditor', hint: 'Butuh yang paham buku', capacity: 3, tone: 'info' },
          { id: 'erp', label: 'Lacak log ERP', hint: 'Butuh akses teknis', capacity: 3, tone: 'bad' },
          { id: 'ops', label: 'Jalankan payroll', hint: 'Gaji harus cair hari ini', capacity: 3, tone: 'good' },
        ],
        score: (sum) => {
          const effects = {};
          const moods = {};
          if (sum.audit >= 5) Object.assign(effects, { legal: -10, trust: 4 }), (moods.auditor = 0.3);
          else Object.assign(effects, { legal: 8 }), (moods.auditor = -0.25);
          if (sum.erp >= 4) effects.trace = 18;
          else if (sum.erp >= 2) effects.trace = 6;
          if (sum.ops >= 3) Object.assign(effects, { morale: 6 }), (moods.team = 0.2);
          else Object.assign(effects, { morale: -12, trust: (effects.trust ?? 0) - 6 }), (moods.team = -0.35);
          return { effects, moods };
        },
        choice: 'Penempatan Senin',
        next: 'c5',
        summarize: ({ sum }) => {
          const a = sum.audit >= 5;
          const e = sum.erp >= 4;
          const o = sum.ops >= 3;
          return {
            close: a ? ['c_audit'] : [],
            open: o ? [] : [{ id: 'c_payroll', title: 'Gaji terlambat cair', pressure: 'CRITICAL', origin: 'decision_consequence' }],
            headline: a && e && o ? 'Auditor dilayani, log ditemukan, gaji cair jam sebelas.' : !o ? 'Gaji telat sampai sore. Lantai toko ramai bertanya.' : !e ? 'Auditor puas. Log ERP masih tertutup.' : 'Jejaknya ketemu. Auditor menunggu jawaban.',
            why: `Pendampingan auditor ${sum.audit}/5, pelacakan ERP ${sum.erp}/4, payroll ${sum.ops}/3.`,
            chain: e ? ['Log ERP dibuka', 'Satu akun approval', 'Login di luar jam kerja', 'Nama ditemukan'] : ['Log belum dibuka', 'Bukti masih samar', 'Auditor bertanya', 'Waktu habis'],
          };
        },
      }),
    },

    c5: {
      clock: 'Senin · 16.00',
      direction: 'RESOLVE',
      headline: 'Rapat komisaris.',
      scene: { setting: 'board', cast: [{ who: 'board', pose: 'crossed', x: 445, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 200, s: 1 }] },
      subline: 'Mereka ingin tahu tiga hal: apa yang terjadi, siapa yang bertanggung jawab, apa yang berubah.',
      title: '“Jelaskan kepada kami apa yang terjadi.”',
      dispatch:
        'Tujuh komisaris, satu auditor, satu notulen. Temuanmu ada di layar. Yang mereka nilai sekarang bukan hanya angkanya, tapi apakah mereka bisa percaya bahwa ini tidak akan terulang.',
      decision: speechDecision({
        id: 'c5_board',
        prompt: 'Jelaskan dengan kalimatmu sendiri.',
        placeholder: 'Mulai dari yang paling penting…',
        chips: ['Yang terjadi: ', 'Yang bertanggung jawab: ', 'Mulai hari ini, ', 'Kontrol baru: ', 'Dalam 30 hari, '],
        signals: [
          { label: 'Fakta & angka', detect: 'number' },
          { label: 'Tanggung jawab', cues: ['tanggung jawab', 'bertanggung jawab', 'saya', 'kami'] },
          { label: 'Kontrol & garis waktu', cues: ['kontrol', 'otorisasi', 'tanda tangan', 'prosedur', 'audit'], detect: 'time' },
        ],
        clarity: (text) =>
          clarityOf(text, {
            len: 0.35,
            numbers: 0.2,
            words: [
              [/tanggung jawab|kontrol|otorisasi|tanda tangan|audit|prosedur/i, 0.25],
              [/hari|minggu|bulan|kuartal|mulai/i, 0.2],
            ],
          }),
        fx: (c) => ({
          effects: { trust: (c - 0.4) * 22, legal: -c * 12, morale: 2 + c * 3 },
          moods: { board: (c - 0.45) * 0.9, auditor: (c - 0.45) * 0.6, bank: (c - 0.45) * 0.4 },
        }),
        choice: 'Penjelasan untuk komisaris',
        next: null,
        summarize: (c) => ({
          close: ['c_gap'],
          headline: c > 0.7 ? 'Komisaris mengangguk. Kamu diminta tetap memimpin.' : c > 0.4 ? 'Komisaris mencatat. Mereka ingin laporan tertulis.' : 'Komisaris saling pandang. Rapat ditunda.',
          why: c > 0.7 ? 'Fakta, tanggung jawab, dan kontrol baru dengan tanggal: itu yang membuat kejadian terdengar selesai, bukan disembunyikan.' : 'Penjelasan tanpa angka atau kontrol baru terdengar seperti cerita, bukan perbaikan.',
          chain: ['Penjelasanmu', c > 0.55 ? 'Terdengar tuntas' : 'Masih ada celah', c > 0.55 ? 'Komisaris percaya' : 'Komisaris ragu', 'Keputusan minggu ini'],
        }),
      }),
    },
  },
  ending(v) {
    if (v.cash <= 5) return { type: 'FAILURE_COLLAPSE', title: 'Kovenan pecah.', reason: 'Kas jatuh di bawah batas pinjaman. Bank menarik fasilitas kreditnya.' };
    if (v.legal >= 90) return { type: 'FAILURE_COLLAPSE', title: 'Kasus berpindah ke penyidik.', reason: 'Risiko hukum melewati batas: komisaris menyerahkan kasusnya ke penyidik, dan namamu ikut diperiksa.' };
    if (v.trace >= 70 && v.trust >= 50 && v.legal < 55)
      return { type: 'SUCCESS_RESOLUTION', title: 'Kebocoran ditemukan, kepercayaan bertahan.', reason: 'Jejak dana tertelusuri, kontrol diperbaiki, dan komisaris memintamu tetap memimpin keuangan.' };
    return { type: 'TRADEOFF_RESOLUTION', title: 'Lubang ditambal, pertanyaan tersisa.', reason: 'Kebocoran berhenti, tapi tidak semua orang yakin ceritanya sudah lengkap.' };
  },
  failure: (v) => v.cash <= 5 || v.legal >= 90,
};

export const SCENARIOS = [runway, grid, port, cash];

/** Dossiers visible in the lobby, in order. Every one is playable: nobody comes to test a locked door. */
export const DOSSIERS = [{ id: 'runway', playable: true }, { id: 'grid', playable: true }, { id: 'port', playable: true }, { id: 'cash', playable: true }];

export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
