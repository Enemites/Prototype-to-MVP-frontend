// DEMO CONTENT · Runway: a seed-stage logistics startup with seven months of
// cash. Every effect carries its reason; see sim/kit.js for the shapes.

import { choice, triage, split, crew, reckon, rowsOf, feelOf, listOf } from '../kit';

const pct = (x) => Math.round(x * 100);

export const runway = {
  id: 'runway',
  domain: 'startup',
  domainLabel: 'Startup',
  title: 'Runway',
  org: 'Kirimin',
  tagline: 'Uang cukup untuk tujuh bulan. Rival baru dapat dana tiga kali lipat.',
  learn: 'Melihat biaya tersembunyi dari tumbuh cepat',
  skills: ['Membagi uang yang terbatas', 'Membaca akibat berantai', 'Mempertanggungjawabkan keputusan'],
  level: 'Dasar',
  minutes: 8,
  role: 'CEO Kirimin',
  roleLine: 'Kamu memimpin Kirimin, aplikasi yang menghubungkan 1.200 toko kecil dengan kurir lokal.',
  setting: 'startup',
  scene: { setting: 'startup', cast: [{ who: 'board', pose: 'crossed', x: 480, s: 0.88, flip: true }, { who: 'team', pose: 'worry', x: 330, s: 0.82 }, { who: 'you', pose: 'talk', x: 170, s: 1.06 }] },
  tick: { runway: [-0.5, 'Dua pekan gaji dan sewa terbayar'] },
  vitals: [
    { id: 'runway', label: 'Umur kas', unit: 'bln', what: 'Berapa bulan gaji dan sewa masih bisa dibayar kalau tidak ada uang baru masuk.', value: 7, min: 0, max: 12, decimals: 1, danger: { below: 2.5 } },
    { id: 'traction', label: 'Pelanggan baru', short: 'Pelanggan', unit: '/pekan', what: 'Jumlah toko yang mulai memakai Kirimin setiap pekan.', value: 124, min: 0, max: 300, decimals: 0, danger: { below: 70 } },
    { id: 'quality', label: 'Pesanan mulus', short: 'Mulus', unit: '%', what: 'Pesanan yang sampai tanpa salah stok, telat, atau aplikasi macet.', value: 82, min: 50, max: 100, decimals: 0, danger: { below: 70 } },
    { id: 'morale', label: 'Tenaga tim', short: 'Tenaga', unit: '%', what: 'Seberapa kuat tim bekerja tanpa mulai salah atau mengundurkan diri.', value: 68, min: 0, max: 100, decimals: 0, danger: { below: 35 } },
  ],
  goals: [
    { vital: 'runway', atLeast: 4 },
    { vital: 'traction', atLeast: 150 },
    { vital: 'quality', atLeast: 80 },
    { vital: 'morale', atLeast: 45 },
  ],
  stakeholders: [
    { id: 'board', name: 'Bu Vina', role: 'Ketua dewan', wants: 'Ingin melihat pertumbuhan', mood: 0.1 },
    { id: 'team', name: 'Raka', role: 'Tim produk', wants: 'Ingin waktu membereskan sistem', mood: 0.2 },
    { id: 'customers', name: 'Bu Ani', role: 'Pelanggan', wants: 'Ingin pesanannya sampai', mood: 0 },
    { id: 'investor', name: 'Pak Leo', role: 'Investor awal', wants: 'Ingin uangnya bertahan lama', mood: 0.1 },
  ],
  threads: [{ id: 't_sync', title: 'Stok gudang sering tidak cocok', status: 'open', drain: { quality: [-1, 'Stok yang tidak cocok menambah salah kirim'] } }],
  advisor: { name: 'Bu Ratna', role: 'Mentor, mantan COO' },
  start: 'b1',
  beats: {
    b1: {
      clock: 'Pekan 1',
      headline: 'Uang cukup untuk tujuh bulan. Rival baru dapat dana tiga kali lipat.',
      gist: 'Dewan ingin tumbuh. Tim ingin membereskan sistem. Uangnya cukup untuk satu.',
      story: 'Pelanggan baru mulai turun dua pekan terakhir. Pagi ini Gudangku, pesaing terbesarmu, mengumumkan pendanaan besar.',
      question: 'Langkah besar mana yang kamu ambil?',
      hint: 'Tanyakan ke tiap kartu: siapa yang mengerjakan tambahan pekerjaannya?',
      scene: { setting: 'board', cast: [{ who: 'board', pose: 'point', x: 440, s: 1, flip: true }, { who: 'team', pose: 'shrug', x: 210, s: 0.94 }] },
      chart: { title: 'Pelanggan baru per pekan: naik lima pekan, lalu turun', type: 'line', unit: 'toko', data: [88, 96, 112, 131, 140, 138, 129, 124].map((value, i) => ({ label: i === 7 ? 'kini' : `−${7 - i}`, value })) },
      decision: choice(
        'b1_move',
        [
          {
            id: 'burn',
            label: 'Gandakan iklan',
            does: 'Iklan tiga kali lipat dan ongkir gratis di enam kota.',
            meta: 'Rp 650 jt, 6 pekan',
            fx: {
              traction: [52, 'Iklan menjangkau enam kota baru'],
              runway: [-1.6, 'Rp 650 jt keluar di muka, setara 1,6 bulan gaji dan sewa'],
              quality: [-4, 'Gudang dan server menerima 40% pesanan lebih banyak dengan orang yang sama'],
              morale: [-9, 'Dua orang bagian bantuan menangani tiket dari enam kota'],
            },
            feel: { board: [0.35, 'Akhirnya kurvanya naik'], team: [-0.3, 'Sistemnya belum siap menampung ini'], investor: [-0.1, 'Uang keluar lebih cepat dari rencana'] },
            next: 'b2g',
            open: [{ id: 't_support', title: 'Tiket bantuan menumpuk', drain: { morale: [-3, 'Tiket yang belum terjawab dikerjakan sampai malam'] } }],
            headline: 'Pelanggan baru melonjak 42%. Tiket bantuan ikut melonjak.',
            note: 'Iklan menambah pesanan hari ini. Orang yang melayaninya baru bisa ditambah dua bulan lagi.',
          },
          {
            id: 'fortify',
            label: 'Benahi sistem dulu',
            does: 'Enam pekan tanpa fitur baru. Semua orang membereskan stok dan server.',
            meta: 'Rp 160 jt, 6 pekan',
            fx: {
              quality: [7, 'Data stok gudang akhirnya cocok dengan aplikasi'],
              morale: [6, 'Tim berhenti memadamkan masalah yang sama tiap pekan'],
              runway: [-0.4, 'Rp 160 jt untuk server dan alat pemantau'],
              traction: [-26, 'Gudangku menelepon calon pelanggan yang tidak kamu telepon'],
            },
            feel: { team: [0.4, 'Kami dikasih waktu membereskan'], board: [-0.3, 'Pasar tidak menunggu kita beres-beres'], customers: [0.2, 'Pesanan saya mulai sampai utuh'] },
            next: 'b2r',
            close: ['t_sync'],
            open: [{ id: 't_churn', title: 'Gudangku mendekati klien besarmu' }],
            headline: 'Pesanan makin mulus. Pelanggan baru turun seperlima.',
            note: 'Yang kamu perbaiki tidak terlihat dari luar. Dewan hanya melihat angka pelanggan yang turun.',
          },
          {
            id: 'bridge',
            label: 'Cari dana tambahan',
            does: 'Keliling ke investor lama selama tiga pekan. Targetnya Rp 1 M.',
            meta: '+Rp 1 M, saham berkurang 8%',
            fx: {
              runway: [2.4, 'Rp 1 M masuk, setara 2,4 bulan'],
              traction: [-12, 'Dua kerja sama tertunda menunggu tanda tanganmu'],
              morale: [-11, 'Tiga pekan tanpa pemimpin: keputusan menumpuk dan rumor beredar'],
            },
            feel: { investor: [0.3, 'Saya masih percaya tim ini'], team: [-0.25, 'Kami menunggu jawabanmu dua pekan'] },
            next: 'b2r',
            open: [{ id: 't_churn', title: 'Gudangku mendekati klien besarmu' }],
            headline: 'Kas bertambah dua bulan. Tim kehilanganmu tiga pekan.',
            note: 'Harga dana tambahan sering bukan sahamnya. Harganya waktumu, dan yang membayar adalah tim yang menunggu.',
          },
          {
            id: 'ally',
            label: 'Gandeng jaringan gudang',
            does: 'Barang langsung terjangkau di 11 kota. Mitra mengambil 18% tiap pesanan.',
            meta: 'Rp 120 jt, 4 pekan',
            fx: {
              traction: [36, 'Sebelas kota terbuka lewat gudang mitra'],
              runway: [-0.3, 'Rp 120 jt untuk menyambungkan dua sistem'],
              quality: [-6, 'Dua sistem stok belum cocok: pesanan ganda dan barang kosong'],
              morale: [-3, 'Tim mengoreksi pesanan ganda dengan tangan'],
            },
            feel: { board: [0.2, 'Sebelas kota dalam sebulan'], customers: [-0.2, 'Pesanan saya dobel dua kali pekan ini'] },
            next: 'b2g',
            open: [
              { id: 't_support', title: 'Tiket bantuan menumpuk', drain: { morale: [-3, 'Tiket yang belum terjawab dikerjakan sampai malam'] } },
              { id: 't_dep', title: 'Harga ditentukan mitra gudang' },
            ],
            headline: 'Sebelas kota terbuka. Pesanan ganda ikut masuk.',
            note: 'Menyambung dua sistem yang sama-sama belum rapi menggandakan masalahnya juga.',
          },
        ],
        { fallback: 'fortify' }
      ),
    },

    b2g: {
      clock: 'Pekan 3',
      headline: 'Tiket bantuan naik tiga kali. Empat sampai langsung ke mejamu.',
      gist: 'Waktumu cukup untuk menangani dua sendiri. Sisanya ditunda, atau diredakan dengan uang.',
      story: 'Pukul 07.40, 212 tiket belum terjawab. Tim bantuan cuma dua orang.',
      question: 'Mana dua tiket yang kamu tangani sendiri?',
      hint: 'Cari tiket yang menjadi sumber tiket lain.',
      timer: true,
      scene: { setting: 'startup', cast: [{ who: 'you', pose: 'phone', x: 200, s: 1.05 }, { who: 'customers', pose: 'worry', x: 445, s: 0.95, flip: true }] },
      decision: triage('b2g_triage', {
        actions: [
          { id: 'handle', label: 'Tangani', dir: 'right', tone: 'good' },
          { id: 'defer', label: 'Tunda', dir: 'left', tone: 'caution' },
          { id: 'pay', label: 'Ganti rugi', dir: 'up', tone: 'info' },
        ],
        slots: { action: 'handle', max: 2, label: 'Ditangani', full: 'Waktumu sudah habis untuk dua tiket' },
        fallback: 'defer',
        items: [
          {
            id: 'sinar',
            label: 'PT Sinar Logistik',
            short: 'Sinar',
            meta: 'Klien terbesar, 12% pendapatan',
            description: '40 resi hilang dari layar mereka sejak semalam.',
            fx: {
              handle: { fx: { quality: [2, '40 resi Sinar terlacak lagi'] }, feel: { board: [0.1, 'Klien terbesar aman'] } },
              defer: { fx: { traction: [-14, 'Sinar memindahkan separuh pesanannya ke Gudangku'] }, feel: { board: [-0.2, 'Klien terbesar kita mulai pergi'] } },
              pay: { fx: { runway: [-0.3, 'Diskon sebulan untuk klien terbesar'] } },
            },
          },
          {
            id: 'kurir',
            label: 'Kurir mitra',
            short: 'kurir',
            meta: '30% armada, 90 tiket terkait',
            description: 'Aplikasi mati di ponsel lama. Mereka menolak pesanan sore.',
            fx: {
              handle: { fx: { quality: [6, 'Aplikasi kurir jalan lagi untuk 30% armada'], morale: [3, '90 tiket hilang sekaligus karena sumbernya sama'] }, feel: { team: [0.2, 'Sumbernya ketemu'] } },
              defer: { fx: { quality: [-6, 'Pesanan sore telat karena sepertiga kurir berhenti'], morale: [-4, '90 tiket yang sama kembali besok pagi'] }, feel: { customers: [-0.2, 'Barang saya telat lagi'] } },
              pay: { fx: { runway: [-0.2, 'Uang ganti untuk kurir yang menganggur'], quality: [-3, 'Kurir dibayar, aplikasinya tetap mati'] } },
            },
          },
          {
            id: 'maju',
            label: 'Maju Jaya Group',
            short: 'Maju Jaya',
            meta: 'Calon klien, Rp 900 jt setahun',
            description: 'Minta janji tertulis layanan 99,5% sebelum tanda tangan.',
            fx: {
              handle: { fx: { traction: [14, 'Maju Jaya masuk dengan 60 toko'], morale: [-6, 'Janji 99,5% berarti piket malam setiap hari'] }, feel: { board: [0.15, 'Nama besar masuk'] } },
              defer: { fx: { traction: [-5, 'Maju Jaya ikut mendengarkan tawaran Gudangku'] } },
              pay: { fx: { runway: [-0.2, 'Uji coba gratis dua bulan untuk Maju Jaya'], traction: [4, 'Maju Jaya mencoba dengan 15 toko'] } },
            },
          },
          {
            id: 'ani',
            label: 'Toko Bu Ani',
            short: 'Bu Ani',
            meta: 'Pelanggan sejak 2023',
            description: 'Pesan WhatsApp terkirim dobel ke semua pembelinya. Ia mengancam ulasan bintang satu.',
            fx: {
              handle: { fx: { quality: [1, 'Pesan dobel berhenti'] }, feel: { customers: [0.25, 'CEO-nya sendiri yang menelepon'] } },
              defer: { fx: { traction: [-6, 'Ulasan bintang satu dibaca calon pelanggan'] }, feel: { customers: [-0.25, 'Tidak ada yang menjawab saya'] } },
              pay: { fx: { runway: [-0.05, 'Ongkir gratis sebulan untuk satu toko'] }, feel: { customers: [0.1, 'Lumayan, ongkirnya gratis'] } },
            },
          },
        ],
        base: { morale: [-3, 'Empat eskalasi sebelum pukul delapan pagi'] },
        close: ({ by }) => (by.handle.includes('kurir') ? ['t_support'] : []),
        next: 'b3',
        headline: ({ by, names }) =>
          by.handle.includes('kurir')
            ? `Kamu menangani ${names('handle')}. 90 tiket hilang bersama satu perbaikan.`
            : by.handle.length
              ? `Kamu menangani ${names('handle')}. Aplikasi kurir tetap mati, dan tiketnya kembali besok.`
              : 'Tidak ada yang kamu tangani sendiri. Antreannya kembali besok.',
        note: ({ by }) => (by.handle.includes('kurir') ? 'Kamu memilih sumbernya. Pelanggan paling besar belum tentu masalah paling besar.' : 'Angka “90 tiket terkait” ada di kartu kurir. Satu perbaikan di sana menghapus hampir separuh antrean.'),
      }),
    },

    b2r: {
      clock: 'Pekan 3',
      headline: 'Gudangku memotong harga 30% dan menelepon dua klien terbesarmu.',
      gist: 'Uang mereka tiga kali lebih banyak. Kamu perlu membalas dengan cara lain, atau membayar.',
      story: 'Promonya beredar di semua grup WhatsApp pemilik toko.',
      question: 'Bagaimana kamu membalas perang harga?',
      hint: 'Lihat angka Pesanan mulus. Fitur baru butuh dasar yang rapi.',
      scene: { setting: 'street', cast: [{ who: 'customers', pose: 'shrug', x: 240, s: 1 }, { who: 'investor', pose: 'crossed', x: 455, s: 0.9, flip: true }] },
      chart: { title: 'Toko kecil paling mudah pindah', type: 'bar', unit: '%', data: [{ label: 'Toko kecil', value: 42 }, { label: 'Menengah', value: 27 }, { label: 'Kurir', value: 18 }, { label: 'Besar', value: 11 }] },
      decision: choice(
        'b2r_move',
        [
          {
            id: 'match',
            label: 'Ikut potong harga',
            does: 'Diskon 25% untuk semua klien selama tiga bulan.',
            meta: 'Rp 600 jt, 3 bulan',
            fx: {
              traction: [20, 'Toko kecil yang mau pindah bertahan karena harga'],
              runway: [-1.5, 'Setiap pesanan sekarang dijual rugi'],
              morale: [-2, 'Bagian penjualan mengganti semua kontrak'],
            },
            feel: { customers: [0.3, 'Harganya turun'], investor: [-0.3, 'Kita kalah kalau adunya uang'] },
            next: 'b3',
            close: ['t_churn'],
            headline: 'Klien bertahan. Tiap pesanan sekarang memendekkan umur kas.',
            note: 'Diskon berhenti bekerja pada hari diskonnya berhenti. Gudangku bisa menahan lebih lama.',
          },
          {
            id: 'value',
            label: 'Tahan harga, tambah fitur',
            does: 'Pencocokan stok otomatis, gratis. Baru terasa kalau Pesanan mulus di atas 85%.',
            meta: 'Rp 120 jt, 2 pekan',
            fx: {
              traction: [24, 'Stok yang sudah rapi membuat fitur baru langsung terasa'],
              runway: [-0.3, 'Rp 120 jt untuk dua pekan kerja tambahan'],
              morale: [-5, 'Dua pekan mengejar tanggal rilis'],
            },
            dynamic: (w) => (w.v.quality >= 85 ? {} : { traction: [-6, 'Fitur baru menampilkan angka stok yang salah'], quality: [-3, 'Pencocokan otomatis berjalan di atas data yang belum rapi'] }),
            feel: { team: [0.15, 'Kami bersaing dengan produk'], customers: [0.1, 'Saya tidak perlu menghitung stok lagi'] },
            next: 'b3',
            close: ['t_churn'],
            headline: (w) => (w.v.quality >= 85 ? 'Fiturnya terasa di hari pertama. Klien bertahan tanpa diskon.' : 'Fiturnya rilis di atas data yang berantakan. Klien makin bingung.'),
            note: (w) => (w.v.quality >= 85 ? 'Langkah ini berhasil karena sistemnya sudah kamu benahi lebih dulu.' : 'Syaratnya tertulis di kartu: di atas 85%. Waktu kamu memilih, angkanya belum sampai.'),
          },
          {
            id: 'lock',
            label: 'Kunci 15 klien terbesar',
            does: 'Kontrak setahun dengan jaminan layanan. Toko kecil tidak ditawari.',
            meta: '15 klien, 12 bulan',
            fx: {
              runway: [0.8, 'Lima belas klien membayar tiga bulan di muka'],
              traction: [-20, 'Toko kecil pindah ke harga Gudangku'],
              morale: [-3, 'Jaminan layanan berarti piket akhir pekan'],
            },
            feel: { investor: [0.2, 'Pendapatannya pasti'], customers: [-0.3, 'Kami yang kecil tidak ditawari apa-apa'] },
            next: 'b3',
            close: ['t_churn'],
            headline: 'Lima belas klien besar terkunci. Toko kecil pindah ke Gudangku.',
            note: 'Kamu menukar pertumbuhan dengan kepastian. Itu masuk akal selama kasnya memang yang paling genting.',
          },
        ],
        { fallback: 'lock' }
      ),
    },

    b3: {
      clock: 'Pekan 5',
      headline: 'Anggaran bulan depan Rp 400 jt. Bagian penjualan minta separuhnya untuk iklan.',
      gist: 'Ini usulan mereka. Uang yang kamu tambah di satu tempat selalu diambil dari tempat lain.',
      story: 'Kepala penjualan sudah mengisi pembagiannya dan menunggu persetujuanmu.',
      question: 'Bagaimana kamu membagi Rp 400 jt?',
      hint: '“Tetap di” adalah jumlah yang membuat keadaan tidak berubah. Di bawahnya, angkanya turun.',
      tick: null,
      scene: { setting: 'office', cast: [{ who: { id: 'cfo', name: 'Tari', role: 'Kepala keuangan' }, pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 200, s: 1 }] },
      decision: split('b3_budget', {
        total: 400,
        unit: 'jt',
        step: 20,
        proposal: 'usulan bagian penjualan',
        bars: [
          { id: 'ads', label: 'Iklan', hint: 'Pelanggan baru', start: 200, base: 120, fx: { traction: [26, 'Iklan tetap berjalan di kota yang sudah terlayani', 'Iklan dikurangi, pendaftar ikut turun'] }, feel: { board: [0.2, 'Iklannya jalan terus', 'Iklannya dipotong'] } },
          { id: 'product', label: 'Produk', hint: 'Pesanan mulus', start: 100, base: 120, fx: { quality: [6, 'Dua orang khusus menjaga data stok', 'Perbaikan stok ditunda lagi'] }, feel: { team: [0.2, 'Kami dapat orang tambahan', 'Kami diminta bertahan dengan yang ada'] } },
          { id: 'support', label: 'Bantuan pelanggan', hint: 'Tenaga tim', start: 40, base: 80, fx: { morale: [9, 'Shift malam akhirnya diisi orang baru', 'Dua orang yang sama menjaga tiket siang dan malam'], quality: [2, 'Keluhan tertangani sebelum jadi salah kirim', 'Keluhan baru dibaca setelah barangnya sampai'] }, feel: { customers: [0.15, 'Ada yang mengangkat telepon', 'Teleponnya tidak diangkat'] } },
          { id: 'save', label: 'Simpan', hint: 'Umur kas', start: 60, base: 80, fx: { runway: [0.2, 'Sisa uang memperpanjang umur kas', 'Hampir tidak ada yang disimpan'] }, feel: { investor: [0.2, 'Ada yang disisihkan', 'Semuanya dibelanjakan'] } },
        ],
        next: 'b3s',
        headline: ({ top, low }) => `${top.label} dapat bagian terbesar. ${low.label} yang menanggungnya.`,
        note: 'Angka pembuka dari orang lain menarik jawabanmu ke dekatnya. Itu sebabnya usulan pertama jarang netral.',
      }),
    },

    b3s: {
      clock: 'Pekan 5 sampai 9',
      headline: 'Gudangku membuka cabang dari timur. Kamu punya sebulan untuk menahannya.',
      gist: 'Tiap kota yang kamu pegang menambah pelanggan. Waktu berjalan sendiri, dan bisa dijeda.',
      story: 'Kamu memegang tiga tim di peta: satu membuka cabang, satu menjaga harga, satu mengantar barang.',
      question: 'Tahan pasarmu sampai Hari 30.',
      tick: { runway: [-1, 'Sebulan gaji dan sewa terbayar'] },
      live: true,
      scene: { setting: 'warehouse', cast: [{ who: { id: 'eks', name: 'Tim Ekspansi', role: 'regu lapangan' }, pose: 'walk', x: 240, s: 1, march: true }, { who: { id: 'kurir', name: 'Kurir Kirimin', role: 'kurir' }, pose: 'walk', x: 430, s: 0.9, march: true }] },
      decision: {
        kind: 'live',
        live: true,
        shows: () => [],
        module: {
          module_instance_id: 'b3s_map',
          module_type: 'spatial_interaction',
          payload: { pack: 'spatial-kirimin', live: { traction: { from: 'share', ref: 0.33, scale: 150, rel: true }, runway: { from: 'resource', ref: 380, scale: 1 / 410, rel: true, over: -1 } } },
        },
        resolve(output) {
          const sm = output?.summary;
          if (!sm) return { choice: 'Peta dilewati', choiceId: 'none', rows: rowsOf({ traction: [-20, 'Gudangku membuka cabang tanpa lawan'] }, 'Sebulan di peta'), feel: [], next: 'b4', headline: 'Gudangku masuk tanpa lawan.' };
          const won = sm.share >= sm.enemyShare;
          return {
            choice: `${sm.sites} kota dipegang`,
            choiceId: won ? 'held' : 'lost',
            rows: rowsOf(
              {
                traction: [Math.round((sm.share - sm.shareStart) * 150), sm.share >= sm.shareStart ? `Kirimin memegang ${pct(sm.share)}% pasar, naik dari ${pct(sm.shareStart)}%` : `Kirimin turun ke ${pct(sm.share)}% pasar, dari ${pct(sm.shareStart)}%`],
                runway: [Math.round(((sm.resource - 380) / 410) * 10) / 10, sm.resource >= 380 ? 'Cabang menyetor lebih banyak daripada yang kamu belanjakan' : `Rp ${Math.round(380 - sm.resource)} jt habis di lapangan`],
                morale: [won ? 3 : -7, won ? 'Tim melihat usahanya berhasil' : 'Sebulan bekerja keras, kota tetap lepas'],
              },
              'Sebulan di peta'
            ),
            feel: feelOf({ board: [won ? 0.25 : -0.3, won ? 'Pasar kita bertahan' : 'Gudangku sekarang memimpin'], customers: [sm.share > 0.4 ? 0.15 : -0.1, sm.share > 0.4 ? 'Ada cabang di dekat saya' : 'Cabang di kota saya tutup'] }, 'Peta'),
            next: 'b4',
            open: won ? [] : [{ id: 't_lost', title: 'Gudangku memimpin pasar', drain: { traction: [-6, 'Calon pelanggan memilih pemimpin pasar'] } }],
            headline: won ? `Kirimin memegang ${pct(sm.share)}% pasar. Gudangku ${pct(sm.enemyShare)}%.` : `Gudangku memimpin dengan ${pct(sm.enemyShare)}% pasar. Kirimin ${pct(sm.share)}%.`,
            note: 'Kota pertama yang direbut lawan biasanya yang paling jauh dari gudangmu.',
          };
        },
      },
    },

    b4: {
      clock: 'Pekan 9, Jumat 23.10',
      headline: 'Server mati di puncak pesanan. Kontrak terbesar harus dijawab Senin.',
      gist: 'Enam orang, dan pekerjaannya butuh lebih dari enam. Satu hal pasti kurang.',
      story: 'Tim sudah bekerja sebelas jam. Bagian hukum Maju Jaya mengirim 40 halaman revisi.',
      question: 'Siapa mengerjakan apa malam ini?',
      hint: 'Titik di tiap orang menunjukkan kemampuannya. Hitung dulu berapa orang tersisa untuk Senin.',
      timer: true,
      tick: null,
      scene: { setting: 'control', cast: [{ who: { id: 'raka', name: 'Raka', role: 'Backend' }, pose: 'desk', x: 190, s: 0.95 }, { who: { id: 'dimas', name: 'Dimas', role: 'DevOps' }, pose: 'worry', x: 330, s: 0.9 }, { who: 'you', pose: 'phone', x: 480, s: 1.05, flip: true }] },
      decision: crew('b4_crew', {
        people: [
          { id: 'raka', label: 'Raka', role: 'Backend', skill: { outage: 3, deal: 0 } },
          { id: 'dimas', label: 'Dimas', role: 'DevOps', skill: { outage: 2, deal: 0 } },
          { id: 'sinta', label: 'Sinta', role: 'Frontend', skill: { outage: 2, deal: 1 } },
          { id: 'laras', label: 'Laras', role: 'Penjualan', skill: { outage: 0, deal: 3 } },
          { id: 'yoga', label: 'Yoga', role: 'Bantuan', skill: { outage: 1, deal: 1 } },
          { id: 'you', label: 'Kamu', role: 'CEO', skill: { outage: 1, deal: 2 } },
        ],
        zones: [
          {
            id: 'outage',
            label: 'Hidupkan server',
            hint: 'Pesanan malam berhenti',
            need: 6,
            unit: 'teknis',
            capacity: 4,
            full: { fx: { quality: [3, 'Server hidup lagi pukul 02.10'] }, feel: { customers: [0.2, 'Paginya sudah normal'] }, line: 'Server hidup pukul 02.10' },
            short: { fx: { quality: [-4, 'Server baru hidup pukul 06.00, pesanan malam gagal'], traction: [-6, 'Sebagian toko mencoba aplikasi lain malam itu'] }, feel: { customers: [-0.2, 'Semalam aplikasinya mati'] }, line: 'Server hidup pukul 06.00' },
            none: { fx: { quality: [-10, 'Server mati sampai Sabtu siang'], traction: [-18, 'Toko pindah aplikasi di tengah pesanan'] }, feel: { customers: [-0.4, 'Pesanan semalam hilang semua'] }, line: 'Server mati sampai Sabtu siang' },
          },
          {
            id: 'deal',
            label: 'Jawab kontrak',
            hint: 'Maju Jaya, batas Senin pagi',
            need: 5,
            unit: 'negosiasi',
            capacity: 3,
            full: { fx: { traction: [18, 'Maju Jaya tanda tangan Senin pagi dengan 60 toko'], runway: [0.8, 'Maju Jaya membayar satu kuartal di muka'] }, feel: { board: [0.3, 'Kontraknya masuk'] }, line: 'Kontrak dijawab lengkap' },
            short: { fx: { traction: [4, 'Maju Jaya mulai kecil karena sebagian pasal belum terjawab'] }, line: 'Separuh pasal terjawab' },
            none: { fx: { traction: [-10, 'Maju Jaya tidak mendapat jawaban dan memilih Gudangku'] }, feel: { board: [-0.3, 'Kontrak terbesar kita lepas'] }, line: 'Kontrak tidak terjawab' },
          },
          { id: 'rest', label: 'Pulang tidur', hint: 'Tenaga untuk Senin', rest: true, capacity: 6 },
        ],
        toll: { work: ['morale', -3, 'Yang bekerja baru pulang pukul tiga pagi'], rest: ['morale', 4, 'Yang tidur bisa mengambil alih hari Senin'] },
        next: 'b5',
        open: ({ tier }) => (tier.outage === 'none' ? [{ id: 't_down', title: 'Toko menagih ganti rugi server mati' }] : []),
        close: ({ tier }) => (tier.outage === 'full' ? ['t_support'] : []),
        headline: ({ tier, resting }) =>
          tier.outage === 'full' && tier.deal === 'full'
            ? `Server hidup dan kontrak terjawab. ${resting ? `Hanya ${resting} orang yang sempat tidur.` : 'Tidak ada yang tidur.'}`
            : tier.outage === 'full'
              ? 'Server hidup pukul 02.10. Kontraknya belum selesai dijawab.'
              : tier.deal === 'full'
                ? 'Kontrak terjawab. Servernya terlambat hidup.'
                : 'Dua-duanya kekurangan orang.',
        note: 'Menjumlahkan kebutuhan lebih dulu memperlihatkan bahwa semuanya tidak mungkin terpenuhi. Setelah itu pertanyaannya: mana yang boleh kurang.',
      }),
    },

    b5: {
      clock: 'Pekan 10, rapat dewan',
      headline: 'Dewan memegang catatan lengkap keputusanmu.',
      gist: 'Mereka ingin tahu apakah kamu paham apa yang terjadi. Jawab dari ingatanmu.',
      story: 'Bu Vina membuka rapat: “Sebelum kami lanjutkan mendanai, ceritakan dulu apa yang sudah kita bayar.”',
      question: '“Apa harga dari semua keputusanmu?”',
      hint: 'Ketuk angka di atas untuk melihat apa saja yang mengubahnya.',
      tick: null,
      scene: { setting: 'board', cast: [{ who: 'board', pose: 'point', x: 430, s: 1.05, flip: true }, { who: 'you', pose: 'idle', x: 200, s: 0.95 }] },
      decision: reckon('b5_board', {
        asker: 'board',
        stakes: { hit: { runway: [0.4, 'Dewan mencairkan sebagian dana tahap berikutnya'] }, miss: { runway: [-0.2, 'Dewan menahan dana sampai laporannya benar'] } },
        feelWho: ['board', 'investor'],
        close: [],
        headline: (n) => ['Jawabanmu tidak cocok dengan catatan dewan.', 'Satu jawaban cocok. Dewan meminta laporan tertulis.', 'Dewan mengangguk, dengan satu koreksi.', 'Semua jawaban cocok dengan catatan dewan. Dananya dicairkan.'][n],
      }),
    },
  },
  endings: {
    met: { title: 'Kirimin tumbuh, dan uangnya masih cukup.', reason: 'Keempat sasaran tercapai di rapat dewan pekan ke-10.' },
    partial: ({ met, missed }) => ({ title: `Kirimin bertahan. ${listOf(missed.map((g, i) => (i ? g.label.toLowerCase() : g.label)))} belum sampai sasaran.`, reason: met.length ? `Yang aman: ${met.map((g) => g.label.toLowerCase()).join(', ')}.` : 'Belum ada sasaran yang tercapai.' }),
    failed: () => ({ title: 'Kas habis sebelum rapat dewan.', reason: 'Umur kas menyentuh nol, jadi gaji pekan ini tidak terbayar.' }),
  },
  failure: (v) => v.runway <= 0,
  lessons: [
    {
      text: 'Pertumbuhan datang lebih cepat daripada kemampuan melayaninya.',
      use: 'Sebelum menaikkan volume, tanyakan siapa yang akan menangani tambahan pekerjaannya.',
      evidence: ({ entry }) => {
        const e = entry('b1');
        return e && ['burn', 'ally'].includes(e.choiceId) ? `Pekan 1: ${e.choice.toLowerCase()} menambah pelanggan. Di keputusan yang sama, ${e.choiceId === 'burn' ? 'tenaga tim turun 9 dan pesanan mulus turun 4' : 'pesanan mulus turun 6'}.` : null;
      },
    },
    {
      text: 'Perbaikan yang tidak terlihat membuka pilihan yang tadinya tertutup.',
      use: 'Sebelum menilai pekerjaan perbaikan, tanyakan langkah apa yang baru mungkin setelahnya.',
      evidence: ({ entry }) => (entry('b1')?.choiceId === 'fortify' && entry('b2r')?.choiceId === 'value' ? 'Fitur pencocokan stok berhasil di pekan 3 karena sistemnya kamu benahi di pekan 1.' : null),
    },
    {
      text: 'Uang tambahan tidak gratis: yang membayarnya sering orang lain.',
      use: 'Saat menerima bantuan besar, tanyakan pekerjaan siapa yang tertunda karenanya.',
      evidence: ({ entry }) => (entry('b1')?.choiceId === 'bridge' ? 'Dana Rp 1 M menambah 2,4 bulan. Selama kamu mencarinya, tenaga tim turun 11.' : null),
    },
    {
      text: 'Memperbaiki dasar punya harga yang terlihat lebih dulu daripada hasilnya.',
      use: 'Sebutkan harganya di awal, supaya orang tidak membacanya sebagai kegagalan.',
      evidence: ({ entry }) => (entry('b1')?.choiceId === 'fortify' ? 'Pekan 1: pesanan mulus naik 7, pelanggan baru turun 26 di pekan yang sama.' : null),
    },
  ],
};
