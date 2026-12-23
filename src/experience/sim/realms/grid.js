// DEMO CONTENT · Grid Senja: a regional power dispatcher through one evening
// peak. Frequency limits follow the Java-Madura-Bali grid code as cited in
// docs/product/FOCUSED_REALMS.md: nominal 50 Hz, 49.5 Hz as the floor in an
// emergency. MW and rupiah are illustrative.

import { choice, triage, reckon, rowsOf, feelOf, listOf } from '../kit';

const pct = (x) => Math.round(x * 100);

export const grid = {
  id: 'grid',
  domain: 'energy',
  domainLabel: 'Energi',
  title: 'Grid Senja',
  org: 'Pusat kendali Jawa–Bali',
  tagline: 'Suhu 38°C, panel surya sebentar lagi berhenti, dan cadangan listrik menipis.',
  learn: 'Menentukan prioritas dari siapa yang tidak bisa menunggu',
  skills: ['Memutuskan dengan waktu terbatas', 'Menimbang biaya dan keandalan', 'Triase'],
  level: 'Menengah',
  minutes: 7,
  role: 'Kepala pengatur beban',
  roleLine: 'Kamu mengatur listrik untuk 11 juta pelanggan dari pusat kendali.',
  setting: 'control',
  scene: { setting: 'control', cast: [{ who: 'you', pose: 'desk', x: 250, s: 1.06 }, { who: 'mentor', pose: 'crossed', x: 455, s: 0.94, flip: true }] },
  tick: null,
  vitals: [
    { id: 'freq', label: 'Frekuensi', unit: 'Hz', what: 'Denyut jaringan. Normalnya 50 Hz. Di bawah 49,5 Hz sebagian wilayah diputus supaya sisanya selamat.', value: 49.92, min: 49, max: 50.5, decimals: 2, danger: { below: 49.5 } },
    { id: 'reserve', label: 'Cadangan', unit: 'MW', what: 'Daya yang siap dipakai kalau satu pembangkit tiba-tiba mati.', value: 180, min: 0, max: 600, decimals: 0, danger: { below: 60 } },
    { id: 'trust', label: 'Kepercayaan warga', short: 'Warga', unit: '%', what: 'Seberapa banyak warga percaya keputusan pusat kendali.', value: 62, min: 0, max: 100, decimals: 0, danger: { below: 35 } },
    { id: 'cost', label: 'Biaya malam ini', short: 'Biaya', unit: 'Rp M/jam', what: 'Ongkos bahan bakar dan kompensasi per jam. Makin rendah makin baik.', value: 2.4, min: 0, max: 8, decimals: 1, danger: { above: 6 }, invert: true },
  ],
  goals: [
    { vital: 'freq', atLeast: 49.8 },
    { vital: 'reserve', atLeast: 120 },
    { vital: 'trust', atLeast: 60 },
    { vital: 'cost', atMost: 4.5 },
  ],
  stakeholders: [
    { id: 'vital', name: 'dr. Maya', role: 'RS Harapan', wants: 'ICU tidak boleh gelap', mood: 0.1 },
    { id: 'industry', name: 'Pak Bram', role: 'Pabrik baja', wants: 'Tungku harus tetap panas', mood: 0 },
    { id: 'citizens', name: 'Bu Tini', role: 'Warga', wants: 'Listrik rumah menyala', mood: 0.1 },
    { id: 'ministry', name: 'Pak Arif', role: 'Kementerian', wants: 'Biaya terkendali', mood: 0.1 },
  ],
  threads: [],
  advisor: { name: 'Pak Hendro', role: 'Pengatur beban senior' },
  start: 'e1',
  beats: {
    e1: {
      clock: 'Pukul 17.52',
      headline: 'Beban naik 9% dalam 20 menit, dan panel surya sebentar lagi berhenti.',
      gist: 'Cadangan 180 MW cukup untuk satu gangguan. Kalau dua datang bersamaan, tidak cukup.',
      story: 'Semua orang menyalakan AC. Tiga wilayah di layar sudah berwarna merah.',
      question: 'Dari mana kamu mendapat ruang sebelum puncak pukul 18.30?',
      hint: 'Ada dua cara menyeimbangkan listrik: menambah pasokan atau mengurangi pemakaian.',
      timer: true,
      scene: { setting: 'control', cast: [{ who: 'you', pose: 'phone', x: 240, s: 1.05 }, { who: 'mentor', pose: 'point', x: 450, s: 0.95, flip: true }] },
      chart: { title: 'Beban naik terus sejak pukul 17.00', type: 'line', unit: 'GW', data: [21.2, 21.6, 22.1, 22.9, 23.8, 24.6, 25.1].map((value, i) => ({ label: `17.${String(i * 9).padStart(2, '0')}`, value })) },
      decision: choice(
        'e1_move',
        [
          {
            id: 'shed',
            label: 'Padamkan bergilir',
            does: 'Dua jam per wilayah. Rumah sakit dan pompa air dikecualikan.',
            meta: '−900 MW pemakaian',
            fx: {
              reserve: [130, '900 MW pemakaian dilepas dari jaringan'],
              freq: [0.12, 'Pemakaian turun di bawah pasokan'],
              cost: [-0.3, 'Lebih sedikit bahan bakar terpakai'],
              trust: [-17, 'Tiga juta rumah gelap di hari terpanas, diumumkan 15 menit sebelumnya'],
            },
            feel: { citizens: [-0.4, 'AC mati saat 38 derajat'], ministry: [0.1, 'Biayanya turun'] },
            next: 'e2',
            headline: 'Cadangan naik ke 310 MW. Tiga juta rumah gelap bergiliran.',
            note: 'Cara tercepat dan termurah untuk jaringan. Yang membayarnya bukan jaringan.',
          },
          {
            id: 'peaker',
            label: 'Nyalakan pembangkit gas',
            does: 'Tiga unit cadangan cepat. Baru menyumbang listrik di menit kedelapan.',
            meta: '+450 MW',
            fx: {
              reserve: [100, 'Tiga unit gas tersambung pukul 18.00'],
              freq: [0.06, 'Pasokan mengejar pemakaian setelah unit tersambung'],
              cost: [1.7, 'Gas untuk pembangkit cepat jauh lebih mahal daripada batu bara'],
            },
            feel: { ministry: [-0.25, 'Tagihan gasnya masuk ke anggaran saya'], citizens: [0.1, 'Tidak ada yang padam'] },
            next: 'e2',
            headline: 'Tiga unit gas tersambung. Tidak ada rumah yang gelap.',
            note: 'Warga tidak melihat biayanya malam ini. Kementerian melihatnya besok pagi.',
          },
          {
            id: 'demand',
            label: 'Minta pabrik mengurangi beban',
            does: 'Pabrik baja dan smelter menggeser produksi ke tengah malam, dengan kompensasi.',
            meta: '−600 MW pemakaian',
            fx: {
              reserve: [70, 'Tiga pabrik besar mengurangi pemakaian'],
              freq: [0.05, 'Pemakaian industri turun pelan selama 20 menit'],
              trust: [2, 'Warga tidak terganggu'],
              cost: [0.9, 'Kompensasi untuk pabrik yang berhenti'],
            },
            feel: { industry: [-0.3, 'Produksi malam kami mundur enam jam'], citizens: [0.1, 'Tidak ada yang padam'] },
            next: 'e2',
            headline: 'Tiga pabrik mengurangi beban. Cadangan naik ke 250 MW.',
            note: 'Beban dipindahkan ke pihak yang bisa menggeser jam kerjanya. Itu yang membuat ongkosnya lebih kecil.',
          },
          {
            id: 'hold',
            label: 'Tahan dan pantau',
            does: 'Tidak mengubah apa pun. Lihat lagi 15 menit ke depan.',
            meta: 'tanpa biaya sekarang',
            fx: {
              reserve: [-80, 'Beban terus naik dan memakan cadangan'],
              freq: [-0.16, 'Pemakaian sudah melewati pasokan'],
            },
            feel: { vital: [-0.2, 'Lampu ICU sempat berkedip'], ministry: [0.05, 'Belum ada biaya tambahan'] },
            next: 'e2',
            headline: 'Beban tidak turun sendiri. Cadangan tinggal 100 MW.',
            note: 'Pembangkit butuh delapan menit untuk siap. Menunggu 15 menit berarti kehilangan pilihan itu.',
          },
        ],
        { fallback: 'hold' }
      ),
    },
    e2: {
      clock: 'Pukul 18.00 sampai 21.00',
      headline: 'Tiga jam beban puncak. Sekarang kamu memegang jaringannya langsung.',
      gist: 'Listrik mengalir dari kiri ke kanan. Jaga RS dan permukiman tetap terlayani sampai pukul 21.00.',
      story: 'Langkahmu tadi sudah mengubah keadaan awal jaringan ini.',
      question: 'Jaga listrik menyala sampai pukul 21.00.',
      live: true,
      scene: { setting: 'control', cast: [{ who: { id: 'crew', name: 'Regu lapangan', role: 'regu lapangan' }, pose: 'phone', x: 460, s: 0.95, flip: true }, { who: 'you', pose: 'desk', x: 230, s: 1.05 }] },
      decision: {
        kind: 'live',
        live: true,
        shows: () => [],
        module: { module_instance_id: 'e2_ops', module_type: 'tech_pipe_operation', payload: { pack: 'pipe-grid', live: { freq: { from: 'service', base: 49.45, scale: 0.6 }, cost: { from: 'spent', ref: 0, scale: 0.0025, rel: true } } } },
        resolve(output, w) {
          const sm = output?.summary;
          if (!sm) return { choice: 'Jaringan berjalan sendiri', choiceId: 'none', rows: rowsOf({ freq: [-0.3, 'Tidak ada yang menyeimbangkan beban puncak'], trust: [-10, 'Sebagian permukiman gelap'] }, 'Tiga jam puncak'), feel: [], next: 'e3', headline: 'Puncak lewat tanpa pengaturan. Sebagian kota gelap.' };
          const svc = sm.serviceAvg;
          const rs = sm.sinks.rs?.sat ?? svc;
          const home = sm.sinks.kota?.sat ?? svc;
          const dark = svc < 0.32;
          const freq = dark ? 49.45 : Math.min(50.05, 49.45 + 0.6 * svc);
          return {
            choice: `${pct(svc)}% kebutuhan terlayani`,
            choiceId: dark ? 'dark' : svc > 0.8 ? 'steady' : 'patchy',
            rows: rowsOf(
              {
                freq: [Math.round((freq - w.v.freq) * 100) / 100, `Rata-rata ${pct(svc)}% kebutuhan terlayani sepanjang puncak`],
                reserve: [Math.round((sm.service - 0.7) * 120) - sm.shocks * 10, sm.shocks ? `${sm.shocks} guncangan di jaringan memakan cadangan` : 'Tidak ada guncangan besar di jaringan'],
                trust: [Math.round((rs - 0.7) * 16 + (home - 0.75) * 24), home > 0.75 ? 'Sebagian besar rumah tetap menyala' : `Permukiman hanya terlayani ${pct(home)}%`],
                cost: [Math.round((sm.spent / 420) * 10) / 10, `Rp ${Math.round(sm.spent)} jt dibelanjakan untuk jalur dan unit tambahan`],
              },
              'Tiga jam puncak'
            ),
            feel: feelOf(
              {
                vital: [rs > 0.8 ? 0.25 : -0.35, rs > 0.8 ? 'ICU terang sepanjang malam' : `ICU hanya terlayani ${pct(rs)}%`],
                citizens: [Math.max(-0.4, Math.min(0.3, home - 0.7)), home > 0.75 ? 'Rumah kami tetap menyala' : 'Wilayah kami gelap berjam-jam'],
              },
              'Puncak'
            ),
            next: dark ? null : 'e3',
            open: !dark && home < 0.7 ? [{ id: 'g_outage', title: 'Warga menuntut penjelasan pemadaman' }] : [],
            headline: dark ? 'Jaringan runtuh di tengah puncak.' : svc > 0.8 ? `Puncak terlewati. ${pct(svc)}% kebutuhan terlayani.` : `Jaringan bertahan. Hanya ${pct(svc)}% kebutuhan terlayani.`,
            note: rs < 0.8 ? 'Rumah sakit butuh daya yang bersih dan cepat. Jalurnya melewati penstabil.' : 'Kebutuhan paling penting tidak selalu yang paling besar. RS hanya memakai sebagian kecil daya.',
          };
        },
      },
    },
    e3: {
      clock: 'Pukul 21.15',
      headline: 'Badai memutus satu gardu. Lima tempat minta dinyalakan, cadangannya cukup untuk dua.',
      gist: 'Gardu selesai diperbaiki pukul 23.30. Siapa yang tidak bisa menunggu sampai saat itu?',
      story: 'Semua telepon masuk bersamaan, dan semua mengaku paling darurat.',
      question: 'Dua tempat mana yang dinyalakan dulu?',
      hint: 'Bandingkan berapa lama tiap tempat bisa bertahan dengan pukul 23.30.',
      timer: true,
      scene: { setting: 'street', cast: [{ who: 'citizens', pose: 'worry', x: 210, s: 1 }, { who: 'vital', pose: 'phone', x: 445, s: 0.95, flip: true }] },
      decision: triage('e3_priority', {
        actions: [
          { id: 'priority', label: 'Nyalakan', dir: 'right', tone: 'good' },
          { id: 'defer', label: 'Tunggu', dir: 'left', tone: 'caution' },
        ],
        slots: { action: 'priority', max: 2, label: 'Dinyalakan', full: 'Cadangannya hanya cukup untuk dua' },
        fallback: 'defer',
        items: [
          {
            id: 'water',
            label: 'Pompa air kota',
            short: 'pompa air',
            meta: '1,2 juta warga',
            description: 'Tandon penuh, cukup untuk enam jam.',
            fx: { priority: { fx: { reserve: [-20, 'Pompa air kembali memakai daya'], trust: [1, 'Air tidak pernah berhenti'] } }, defer: { fx: { trust: [-1, 'Tandon bertahan sampai gardu menyala lagi'] } } },
          },
          {
            id: 'rs',
            label: 'RS Harapan',
            short: 'RS Harapan',
            meta: '14 pasien ICU',
            description: 'Genset cadangan kepanasan. Teknisi memberi waktu satu jam.',
            fx: {
              priority: { fx: { reserve: [-25, 'RS kembali memakai daya jaringan'], trust: [4, 'ICU tetap menyala'] }, feel: { vital: [0.35, 'Pasien saya aman'] } },
              defer: { fx: { trust: [-16, 'Genset mati pukul 22.20 dan 14 pasien ICU dipindahkan'] }, feel: { vital: [-0.6, 'Kami memindahkan pasien dalam gelap'] } },
            },
          },
          {
            id: 'bank',
            label: 'Pusat data bank',
            short: 'pusat data bank',
            meta: 'Pembayaran nasional',
            description: 'Baterai cukup empat jam, gensetnya siap.',
            fx: { priority: { fx: { reserve: [-35, 'Pusat data memakai daya besar'] }, feel: { ministry: [0.1, 'Bank tidak menelepon saya lagi'] } }, defer: { fx: { cost: [0.1, 'Solar genset bank diganti'] }, feel: { ministry: [-0.05, 'Direktur bank menelepon tiga kali'] } } },
          },
          {
            id: 'steel',
            label: 'Pabrik baja',
            short: 'pabrik baja',
            meta: 'Kerugian Rp 40 M',
            description: 'Tungku yang dingin lebih dari dua jam retak permanen.',
            fx: {
              priority: { fx: { reserve: [-60, 'Tungku memakai daya sebesar satu kota kecil'] }, feel: { industry: [0.35, 'Tungkunya selamat'] } },
              defer: { fx: { cost: [1.3, 'Tungku retak pukul 23.15, ganti ruginya ditanggung jaringan'] }, feel: { industry: [-0.45, 'Tungku kami retak 15 menit sebelum listrik kembali'] } },
            },
          },
          {
            id: 'mall',
            label: 'Konser di Mal Kota',
            short: 'konser',
            meta: '20.000 penonton',
            description: 'Lampu darurat menyala satu jam. Promotor menelepon paling sering.',
            fx: { priority: { fx: { reserve: [-30, 'Mal memakai daya penuh'], trust: [2, 'Konser berlanjut'] } }, defer: { fx: { trust: [-5, 'Penonton keluar pelan dengan lampu darurat, lalu mengeluh di media sosial'] }, feel: { citizens: [-0.15, 'Konsernya batal'] } } },
          },
        ],
        next: 'e4',
        headline: ({ by, names }) =>
          by.priority.length ? `${names('priority').replace(/^./, (c) => c.toUpperCase())} menyala. ${by.priority.includes('rs') ? 'Yang lain menunggu sampai 23.30.' : 'ICU RS Harapan gelap pukul 22.20.'}` : 'Tidak ada yang dinyalakan. ICU RS Harapan gelap pukul 22.20.',
        note: ({ by }) => (by.priority.includes('rs') && by.priority.includes('steel') ? 'Kamu memilih dua yang rusaknya permanen kalau menunggu. Yang lain punya cadangan sampai lewat 23.30.' : 'Pompa air dan bank bisa bertahan lewat 23.30. RS satu jam, tungku dua jam. Urutannya ada di waktu tunggu mereka.'),
      }),
    },
    e4: {
      clock: 'Pukul 23.40',
      headline: 'Gardu menyala lagi. Kementerian meminta laporan malam ini juga.',
      gist: 'Pak Arif punya rekaman lengkap dari ruang kendali. Jawab dari ingatanmu.',
      story: '“Besok pagi saya berdiri di depan wartawan. Saya perlu tahu apa yang sebenarnya terjadi.”',
      question: '“Apa harga dari keputusanmu malam ini?”',
      hint: 'Ketuk angka di atas untuk melihat apa saja yang mengubahnya.',
      scene: { setting: 'control', cast: [{ who: 'ministry', pose: 'phone', x: 440, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 210, s: 1 }] },
      decision: reckon('e4_report', {
        asker: 'ministry',
        stakes: { hit: { trust: [3, 'Penjelasannya jujur dan cocok dengan rekaman'] }, miss: { trust: [-3, 'Penjelasannya dikoreksi wartawan keesokan harinya'] } },
        feelWho: ['ministry'],
        headline: (n) => ['Laporanmu tidak cocok dengan rekaman ruang kendali.', 'Satu bagian laporanmu cocok. Sisanya dikoreksi.', 'Laporanmu dipakai, dengan satu koreksi.', 'Laporanmu cocok dengan rekaman. Pak Arif membacakannya apa adanya.'][n],
      }),
    },
  },
  endings: {
    met: { title: 'Kota melewati malam terpanas dengan lampu menyala.', reason: 'Keempat sasaran tercapai pukul 23.40.' },
    partial: ({ met, missed }) => ({ title: `Jaringan selamat. ${listOf(missed.map((g, i) => (i ? g.label.toLowerCase() : g.label)))} belum sampai sasaran.`, reason: met.length ? `Yang aman: ${met.map((g) => g.label.toLowerCase()).join(', ')}.` : 'Belum ada sasaran yang tercapai.' }),
    failed: () => ({ title: 'Jaringan runtuh di tengah puncak.', reason: 'Frekuensi jatuh di bawah 49,5 Hz dan wilayah diputus satu per satu.' }),
  },
  failure: (v) => v.freq < 49.5,
  lessons: [
    {
      text: 'Yang paling mendesak adalah yang paling cepat rusak permanen. Suaranya belum tentu paling keras.',
      use: 'Saat semua mengaku darurat, tanyakan: apa yang terjadi kalau ini menunggu dua jam?',
      evidence: ({ entry }) => {
        const e = entry('e3');
        if (!e) return null;
        return e.choiceId.includes('rs') && e.choiceId.includes('steel') ? 'Pukul 21.15: RS (satu jam) dan tungku (dua jam) kamu dahulukan. Pompa air dan bank bertahan sendiri.' : `Pukul 21.15: ${e.outcome.priceWhy ?? 'yang menunggu menanggung akibatnya.'}`;
      },
    },
    {
      text: 'Menunggu juga menghabiskan pilihan.',
      use: 'Sebelum menunda, periksa pilihan mana yang hilang selama kamu menunggu.',
      evidence: ({ entry }) => (entry('e1')?.choiceId === 'hold' ? 'Pukul 17.52: menunggu 15 menit memakan 80 MW cadangan, dan pembangkit gas tidak sempat menyala.' : null),
    },
  ],
};
