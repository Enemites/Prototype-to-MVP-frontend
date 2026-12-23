// DEMO CONTENT · Pelabuhan Mogok: a container terminal on day three of a strike.

import { choice, triage, split, crew, reckon, missedLine } from '../kit';

export const port = {
  id: 'port',
  domain: 'crisis',
  domainLabel: 'Krisis',
  title: 'Pelabuhan Mogok',
  org: 'Terminal Tanjung Sari',
  tagline: '1.400 pekerja berhenti. 14 kapal menunggu, dan antreannya bertambah tiap hari.',
  learn: 'Membedakan yang diminta orang dari yang mereka butuhkan',
  skills: ['Negosiasi', 'Menimbang kepentingan yang bertabrakan', 'Mempertanggungjawabkan keputusan'],
  level: 'Menengah',
  minutes: 8,
  role: 'Kepala operasi terminal',
  roleLine: 'Kamu memimpin operasi Terminal Tanjung Sari. Derek sudah tiga hari diam.',
  setting: 'gate',
  scene: { setting: 'gate', cast: [{ who: 'union', pose: 'sign', sign: 'UPAH & K3', x: 450, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 190, s: 1.06 }] },
  tick: { queue: [1, 'Satu kapal lagi masuk antrean'], cash: [-0.8, 'Terminal membayar biaya tetap tanpa pemasukan penuh'] },
  vitals: [
    { id: 'flow', label: 'Arus barang', short: 'Arus', unit: '%', what: 'Kontainer yang bergerak dibanding hari normal.', value: 18, min: 0, max: 100, decimals: 0, danger: { below: 10 } },
    { id: 'queue', label: 'Antrean kapal', short: 'Antrean', unit: 'kapal', what: 'Kapal yang menunggu di luar alur. Makin sedikit makin baik.', value: 14, min: 0, max: 40, decimals: 0, danger: { above: 26 }, invert: true },
    { id: 'workers', label: 'Kepercayaan pekerja', short: 'Pekerja', unit: '%', what: 'Seberapa percaya pekerja bahwa janji terminal akan ditepati.', value: 31, min: 0, max: 100, decimals: 0, danger: { below: 18 } },
    { id: 'cash', label: 'Kas terminal', short: 'Kas', unit: 'Rp M', what: 'Uang terminal untuk gaji, denda, dan perbaikan.', value: 16, min: 0, max: 40, decimals: 1, danger: { below: 6 } },
  ],
  goals: [
    { vital: 'flow', atLeast: 40 },
    { vital: 'queue', atMost: 16 },
    { vital: 'workers', atLeast: 55 },
    { vital: 'cash', atLeast: 10 },
  ],
  stakeholders: [
    { id: 'union', name: 'Pak Darto', role: 'Ketua serikat', wants: 'Upah dan derek yang aman', mood: -0.3 },
    { id: 'lines', name: 'Bu Hana', role: 'Perusahaan pelayaran', wants: 'Kapalnya dibongkar', mood: -0.2 },
    { id: 'shippers', name: 'Pak Yusuf', role: 'Pemilik kargo', wants: 'Barangnya tidak rusak', mood: -0.1 },
    { id: 'ministry', name: 'Bu Laksmi', role: 'Kementerian', wants: 'Pelabuhan jalan lagi', mood: 0 },
  ],
  threads: [{ id: 'p_fall', title: 'Dua operator jatuh dari derek tahun ini, belum ada perbaikan' }],
  advisor: { name: 'Bu Sekar', role: 'Mediator senior' },
  start: 'p1',
  beats: {
    p1: {
      clock: 'Hari 3, pukul 06.10',
      headline: '1.400 pekerja berhenti. 14 kapal menunggu di luar alur.',
      story: 'Serikat menolak bicara lewat telepon. Pemilik kapal mengancam pindah pekan depan.',
      question: 'Apa langkah pertamamu?',
      hint: 'Lihat Kepercayaan pekerja. Angka itu menentukan siapa yang mau bekerja lagi nanti.',
      scene: { setting: 'gate', cast: [{ who: { id: 'orator', name: 'Orator serikat', role: 'serikat pekerja' }, pose: 'megaphone', x: 420, s: 1.05, flip: true }, { who: { id: 'w1', name: 'Pekerja dermaga', role: 'buruh pelabuhan' }, pose: 'sign', sign: 'DENGAR KAMI', x: 240, s: 0.84 }] },
      chart: { title: 'Kapal menunggu bertambah tiga tiap hari', type: 'line', unit: 'kapal', data: [5, 8, 11, 14].map((value, i) => ({ label: `Hari ${i}`, value })) },
      decision: choice(
        'p1_move',
        [
          {
            id: 'talk',
            label: 'Datang ke gerbang sendiri',
            does: 'Temui Pak Darto di tenda mereka, tanpa pengacara dan kamera.',
            meta: 'setengah hari, tanpa janji',
            fx: {
              workers: [14, 'Ini pertama kalinya pimpinan datang sejak mogok dimulai'],
              flow: [2, 'Beberapa operator mau memindahkan kontainer berbahaya'],
              queue: [2, 'Setengah hari terpakai tanpa satu kapal pun dibongkar'],
            },
            feel: { union: [0.35, 'Akhirnya ada yang datang'], lines: [-0.15, 'Hari ini tidak ada yang dibongkar'] },
            next: 'p2',
            open: [{ id: 'p_talks', title: 'Perundingan dibuka' }],
            headline: 'Pak Darto mau berunding. Hari ini tidak ada kapal yang bergerak.',
            note: 'Di tenda, yang pertama diceritakan Pak Darto adalah dua operator yang jatuh. Upah datang setelahnya.',
          },
          {
            id: 'replace',
            label: 'Datangkan operator pengganti',
            does: 'Kontrak 200 operator dari luar daerah. Derek jalan lagi besok pagi.',
            meta: 'Rp 1,8 M',
            fx: {
              flow: [24, '200 operator pengganti menjalankan empat derek'],
              queue: [-4, 'Empat kapal dibongkar dalam semalam'],
              cash: [-1.8, 'Kontrak, penginapan, dan pengawalan operator pengganti'],
              workers: [-15, 'Pekerja melihat orang lain memegang derek mereka'],
            },
            feel: { union: [-0.5, 'Mereka mengganti kami'], lines: [0.3, 'Kapal saya dibongkar'], ministry: [-0.15, 'Gerbangnya sekarang dijaga polisi'] },
            next: 'p2',
            open: [{ id: 'p_clash', title: 'Ketegangan di gerbang', drain: { workers: [-3, 'Bus operator pengganti dihadang setiap pagi'] } }],
            headline: 'Empat derek bergerak. Gerbang sekarang dijaga polisi.',
            note: 'Pertanyaannya bergeser dari upah ke harga diri. Yang kedua jauh lebih sulit ditawar.',
          },
          {
            id: 'corridor',
            label: 'Minta jalur darurat',
            does: 'Usulkan ke serikat: hanya obat dan makanan beku yang dibongkar.',
            meta: 'butuh persetujuan serikat',
            fx: {
              flow: [8, 'Satu derek dibuka untuk obat dan makanan beku'],
              workers: [6, 'Serikat ikut menentukan apa yang boleh lewat'],
              cash: [-0.9, 'Jalur khusus dan lembur satu derek dibayar terminal'],
            },
            feel: { union: [0.15, 'Permintaannya masuk akal'], shippers: [0.2, 'Setidaknya yang beku selamat'], lines: [-0.1, 'Kapal besar tetap menunggu'] },
            next: 'p2',
            headline: 'Satu derek bergerak untuk obat dan makanan beku.',
            note: 'Permintaan kecil yang masuk akal lebih mudah disetujui, dan membuat permintaan berikutnya lebih mudah juga.',
          },
          {
            id: 'wait',
            label: 'Tunggu kementerian',
            does: 'Biarkan Bu Laksmi yang memanggil serikat. Kamu menjaga jarak.',
            meta: 'tanpa biaya sekarang',
            fx: {
              queue: [4, 'Empat kapal lagi datang sementara semua menunggu'],
              workers: [-7, 'Diam terbaca sebagai tidak peduli'],
              cash: [-0.8, 'Denda keterlambatan mulai berjalan'],
            },
            feel: { union: [-0.2, 'Tidak ada yang datang'], lines: [-0.3, 'Kami mulai memesan tempat di pelabuhan lain'], ministry: [-0.1, 'Kenapa harus saya'] },
            next: 'p2',
            open: [{ id: 'p_reroute', title: 'Pelayaran bersiap pindah rute' }],
            headline: 'Empat kapal datang lagi. Belum ada yang bicara dengan serikat.',
            note: 'Menunggu terasa aman karena tidak ada yang bisa disalahkan hari ini. Antreannya tetap bertambah.',
          },
        ],
        { fallback: 'wait' }
      ),
    },
    p2: {
      clock: 'Hari 3, pukul 14.00',
      headline: 'Satu dermaga bisa jalan hari ini. Cukup untuk dua kapal.',
      story: 'Beberapa pengawas yang tidak ikut mogok bisa menjalankannya.',
      question: 'Dua mana yang kamu bongkar hari ini?',
      hint: 'Cari muatan yang nilainya hilang kalau menunggu sampai besok.',
      timer: true,
      tick: null,
      scene: { setting: 'port', cast: [{ who: 'lines', pose: 'phone', x: 200, s: 1 }, { who: 'shippers', pose: 'worry', x: 450, s: 0.95, flip: true }] },
      decision: triage('p2_berth', {
        actions: [
          { id: 'unload', label: 'Bongkar', dir: 'right', tone: 'good' },
          { id: 'hold', label: 'Tahan', dir: 'left', tone: 'caution' },
          { id: 'divert', label: 'Alihkan', dir: 'up', tone: 'info' },
        ],
        slots: { action: 'unload', max: 2, label: 'Dibongkar', full: 'Dermaga sudah penuh untuk hari ini' },
        fallback: 'hold',
        items: [
          {
            id: 'liner',
            label: 'MV Nusa Raya',
            short: 'Nusa Raya',
            meta: 'Pelayaran besar, 900 kontainer',
            description: 'Pemiliknya mengancam memindahkan semua rute kalau tidak dibongkar pekan ini.',
            fx: {
              unload: { fx: { flow: [9, '900 kontainer turun dari satu kapal'], queue: [-1, 'Nusa Raya keluar dari antrean'], workers: [-5, 'Pekerja melihat kapal terbesar didahulukan'] }, feel: { lines: [0.3, 'Kapal kami didahulukan'], union: [-0.1, 'Yang besar lagi yang duluan'] } },
              hold: { fx: { queue: [1, 'Kapal kedua milik pelayaran yang sama ikut menunggu'] }, feel: { lines: [-0.25, 'Kami catat ini'] } },
              divert: { fx: { queue: [-1, 'Nusa Raya pergi ke pelabuhan tetangga'], cash: [-1.4, 'Pendapatan 900 kontainer hilang'] }, feel: { lines: [-0.1, 'Pelabuhan tetangga menerima kami'] } },
            },
          },
          {
            id: 'reefer',
            label: 'MV Samudra Beku',
            short: 'Samudra Beku',
            meta: 'Udang beku, 120 kontainer',
            description: 'Listrik pendingin tinggal 30 jam. Setelah itu seluruh muatan busuk.',
            fx: {
              unload: { fx: { flow: [4, '120 kontainer beku pindah ke gudang dingin'], queue: [-1, 'Samudra Beku keluar dari antrean'] }, feel: { shippers: [0.3, 'Udangnya selamat'] } },
              hold: { fx: { cash: [-3, '120 kontainer udang busuk, ganti ruginya Rp 3 M'] }, feel: { shippers: [-0.4, 'Muatan saya dibuang ke laut'] } },
              divert: { fx: { queue: [-1, 'Samudra Beku pergi ke pelabuhan tetangga'], cash: [-0.6, 'Biaya pengalihan dan pendingin tambahan'] }, feel: { shippers: [0.05, 'Telat, tapi masih beku'] } },
            },
          },
          {
            id: 'medicine',
            label: 'Obat rumah sakit',
            short: 'obat rumah sakit',
            meta: 'Vaksin dan insulin, 6 kontainer',
            description: 'Rumah sakit punya stok lima hari. Distributor menelepon tiap jam.',
            fx: {
              unload: { fx: { flow: [1, 'Enam kontainer obat keluar'], workers: [3, 'Pekerja sendiri yang meminta obat didahulukan'], queue: [-1, 'Kapal obat keluar dari antrean'] }, feel: { ministry: [0.2, 'Kementerian Kesehatan tenang'] } },
              hold: { fx: { workers: [-1, 'Kabar obat tertahan beredar di gerbang'] }, feel: { ministry: [-0.15, 'Saya harus menjelaskan stok obat'] } },
              divert: { fx: { cash: [-0.3, 'Truk pendingin dari pelabuhan tetangga'], queue: [-1, 'Kapal obat pindah'] } },
            },
          },
          {
            id: 'coffee',
            label: 'Kopi Gayo',
            short: 'kopi Gayo',
            meta: 'Kontrak ekspor Rp 14 M',
            description: 'Kapal ke Rotterdam berangkat besok pagi. Kapal berikutnya dua pekan lagi.',
            fx: {
              unload: { fx: { flow: [3, 'Kopi naik ke kapal Rotterdam'], cash: [0.8, 'Biaya layanan cepat dari eksportir'], queue: [-1, 'Satu kapal selesai muat'] }, feel: { shippers: [0.25, 'Kontraknya selamat'] } },
              hold: { fx: { cash: [-1.6, 'Eksportir menuntut ganti rugi kontrak yang batal'] }, feel: { shippers: [-0.3, 'Pembeli di Rotterdam membatalkan'] } },
              divert: { fx: { queue: [-1, 'Kopi berangkat dari pelabuhan tetangga'], cash: [-0.4, 'Ongkos truk ke pelabuhan tetangga'] }, feel: { shippers: [0.05, 'Mepet, tapi berangkat'] } },
            },
          },
        ],
        next: 'p3',
        headline: ({ by, names }) => {
          const spoiled = by.hold.includes('reefer');
          return `${by.unload.length ? 'Muatannya turun sebelum gelap.' : 'Dermaga kosong seharian.'} ${spoiled ? 'Di alur, udang beku mulai busuk.' : by.hold.length ? `Yang masih menunggu: ${names('hold')}.` : 'Tidak ada yang rusak.'}`;
        },
        note: ({ by }) => (by.hold.includes('reefer') || by.hold.includes('coffee') ? 'Udang punya 30 jam, kopi satu malam. Obat punya lima hari walau teleponnya paling sering.' : 'Kamu melihat batas waktu muatannya, dan memakai pengalihan untuk sisanya.'),
      }),
    },
    p3: {
      clock: 'Hari 4, pukul 09.00',
      headline: 'Direksi memberi Rp 6 M untuk tawaran pertama. Usulan mereka: hampir semua ke upah.',
      story: 'Serikat membaca apa yang kamu dahulukan. Dua operator jatuh dari derek tahun ini.',
      question: 'Bagaimana kamu membagi Rp 6 M?',
      hint: '“Tetap di” adalah jumlah yang membuat keadaan tidak berubah. Di bawahnya, angkanya turun.',
      scene: { setting: 'board', cast: [{ who: 'union', pose: 'crossed', x: 445, s: 1, flip: true }, { who: 'you', pose: 'clipboard', x: 200, s: 1 }] },
      decision: split('p3_offer', {
        total: 6000,
        unit: 'jt',
        step: 250,
        proposal: 'usulan direksi',
        bars: [
          { id: 'wage', label: 'Upah', hint: 'Pekerja', start: 4000, base: 2000, fx: { workers: [5, 'Upah naik, dan itu memang diminta', 'Kenaikan upahnya di bawah harapan'] }, feel: { union: [0.1, 'Upahnya lumayan', 'Upahnya belum cukup'] } },
          { id: 'safety', label: 'Keselamatan derek', hint: 'Pekerja dan arus', start: 500, base: 1000, fx: { workers: [8, 'Pagar dan sabuk derek diganti pekan ini, seperti yang diminta sejak dua orang jatuh', 'Tidak ada yang berubah di derek tempat dua orang jatuh'], flow: [5, 'Derek yang aman dijalankan lagi', 'Separuh operator menolak naik derek lama'] }, feel: { union: [0.2, 'Ini yang kami tunggu sejak Pak Slamet jatuh', 'Dua orang jatuh, dan ini tawarannya'] } },
          { id: 'status', label: 'Karyawan tetap', hint: 'Pekerja', start: 500, base: 1000, fx: { workers: [3, '300 pekerja kontrak diangkat', 'Pengangkatan ditunda lagi'] } },
          { id: 'reserve', label: 'Simpan', hint: 'Kas', start: 1000, base: 2000, fx: { cash: [2, 'Sisa tawaran kembali ke kas', 'Hampir seluruh dana terpakai'] }, feel: { ministry: [0.1, 'Kasnya masih aman', 'Kasnya menipis'] } },
        ],
        close: ({ v }) => (v.safety >= 1500 ? ['p_fall', 'p_talks'] : ['p_talks']),
        next: 'p4',
        headline: ({ v }) => (v.safety >= 1500 ? 'Pak Darto membuka lipatan tangannya. Yang dibacanya lebih dulu baris keselamatan.' : 'Pak Darto membaca baris keselamatan dua kali, lalu menutup mapnya.'),
        note: ({ v }) => (v.safety >= 1500 ? 'Rupiah untuk keselamatan bekerja lebih keras di sini karena menjawab alasan mereka berhenti.' : 'Tuntutan yang paling keras diucapkan adalah upah. Alasan mereka berhenti adalah dua orang yang jatuh.'),
      }),
    },
    p4: {
      clock: 'Hari 4, pukul 23.40',
      headline: 'Kabar bohong memancing massa ke gerbang. Di dermaga, pendingin mulai mati.',
      story: 'Orang mendorong pagar karena mendengar perundingan batal. Yang bekerja malam ini lelah besok.',
      question: 'Siapa mengerjakan apa malam ini?',
      hint: 'Seragam keamanan memancing massa. Cari wajah yang sudah dipercaya.',
      timer: true,
      tick: null,
      scene: { setting: 'gate', cast: [{ who: { id: 'lastri', name: 'Bu Lastri', role: 'Personalia' }, pose: 'talk', x: 210, s: 1.05 }, { who: { id: 'crowd', name: 'Massa pekerja', role: 'buruh pelabuhan' }, pose: 'megaphone', x: 450, s: 0.95, flip: true }] },
      decision: crew('p4_night', {
        people: [
          { id: 'wayan', label: 'Pak Wayan', role: 'Operator senior', skill: { gate: 2, dock: 3 } },
          { id: 'ratih', label: 'Ratih', role: 'Keselamatan', skill: { gate: 1, dock: 2 } },
          { id: 'dedi', label: 'Dedi', role: 'Keamanan', skill: { gate: 0, dock: 1 } },
          { id: 'fikri', label: 'Fikri', role: 'Humas', skill: { gate: 1, dock: 0 } },
          { id: 'lastri', label: 'Bu Lastri', role: 'Personalia', skill: { gate: 3, dock: 0 } },
          { id: 'you', label: 'Kamu', role: 'Kepala operasi', skill: { gate: 2, dock: 1 } },
        ],
        zones: [
          {
            id: 'gate',
            label: 'Tenangkan gerbang',
            hint: '300 orang mendorong pagar',
            need: 5,
            unit: 'dipercaya',
            capacity: 4,
            full: { fx: { workers: [9, 'Kabar bohong diluruskan oleh orang yang mereka kenal'] }, feel: { union: [0.25, 'Bu Lastri menjelaskan semuanya'] }, line: 'Massa mundur pukul 00.30' },
            short: { fx: { workers: [-4, 'Penjelasannya tidak sampai ke barisan belakang'] }, line: 'Separuh massa bertahan sampai pagi' },
            none: { fx: { workers: [-13, 'Pagar roboh dan dua pekerja terluka'], flow: [-5, 'Gerbang ditutup polisi'] }, feel: { union: [-0.5, 'Dua orang kami terluka lagi'] }, line: 'Pagar roboh, dua terluka' },
          },
          {
            id: 'dock',
            label: 'Sambung pendingin',
            hint: 'Dermaga 3, 40 kontainer',
            need: 5,
            unit: 'teknis',
            capacity: 4,
            full: { fx: { flow: [7, 'Dermaga 3 siap dipakai pagi harinya'] }, feel: { shippers: [0.2, 'Muatannya masih dingin'] }, line: 'Pendingin menyala pukul 01.15' },
            short: { fx: { cash: [-1.2, 'Separuh kontainer dingin tidak tertolong'] }, line: 'Separuh kontainer selamat' },
            none: { fx: { cash: [-2.6, '40 kontainer dingin rusak'] }, feel: { shippers: [-0.35, '40 kontainer hilang dalam semalam'] }, line: '40 kontainer rusak' },
          },
          { id: 'rest', label: 'Pulang tidur', hint: 'Tenaga untuk besok', rest: true, capacity: 6 },
        ],
        toll: { work: ['flow', -1.5, 'Pengawas yang begadang membuka dermaga lebih siang'], rest: ['flow', 1.5, 'Yang tidur membuka dermaga tepat waktu'] },
        next: 'p5',
        open: ({ tier }) => (tier.gate === 'none' ? [{ id: 'p_hurt', title: 'Dua pekerja dirawat setelah pagar roboh' }] : []),
        close: ({ tier }) => (tier.gate === 'full' ? ['p_clash'] : []),
        headline: ({ tier }) =>
          tier.gate === 'full' && tier.dock === 'full'
            ? 'Massa mundur pukul 00.30. Pendingin menyala 45 menit kemudian.'
            : tier.gate === 'full'
              ? 'Gerbang tenang. Sebagian kontainer dingin tidak tertolong.'
              : tier.dock === 'full'
                ? 'Pendingin menyala. Gerbangnya tidak sempat tenang.'
                : 'Dua tempat itu sama-sama kekurangan orang.',
        note: 'Di gerbang, yang dihitung adalah siapa yang mereka percaya. Jabatan tidak banyak membantu.',
      }),
    },
    p5: {
      clock: 'Hari 5, pukul 10.00',
      headline: 'Serikat, wartawan, dan kementerian duduk di ruangan yang sama.',
      story: 'Pak Darto: “Sebelum kami kembali bekerja, jujur dulu.”',
      question: '“Keputusan Anda yang mana yang paling mahal?”',
      scene: { setting: 'press', cast: [{ who: 'you', pose: 'talk', x: 320, s: 1.05 }, { who: 'union', pose: 'crossed', x: 530, s: 0.82, flip: true }] },
      tick: null,
      decision: reckon('p5_press', {
        asker: 'union',
        stakes: { hit: { workers: [11, 'Pekerja mendengar versi yang sama dengan yang mereka alami'], flow: [15, 'Tiga regu kembali ke derek siang itu'] }, miss: { workers: [-3, 'Ruangan riuh karena ceritanya berbeda dari yang mereka alami'] } },
        feelWho: ['union', 'ministry'],
        close: ['p_talks'],
        headline: (n) => (n ? 'Pak Darto menjabat tanganmu. Tiga regu kembali siang itu.' : 'Pak Darto menutup catatannya dan keluar.'),
      }),
    },
  },
  endings: {
    met: { title: 'Kapal bergerak, dan pekerja kembali atas kemauan sendiri.', reason: 'Keempat sasaran tercapai di hari kelima.' },
    partial: ({ met, missed }) => ({ title: `Terminal jalan lagi. ${missedLine(missed, met)}`, reason: met.length ? `Yang aman: ${met.map((g) => g.label.toLowerCase()).join(', ')}.` : 'Belum ada sasaran yang tercapai.' }),
    failed: (v) => (v.cash <= 0 ? { title: 'Kas terminal habis.', reason: 'Denda dan ganti rugi melewati uang yang ada. Pelayaran memindahkan rutenya.' } : { title: 'Alur pelayaran ditutup.', reason: '40 kapal menunggu, jadi syahbandar menutup alur masuk.' }),
  },
  failure: (v) => v.cash <= 0 || v.queue >= 40,
  lessons: [
    {
      text: 'Tuntutan yang paling keras diucapkan sering bukan alasan sebenarnya.',
      use: 'Sebelum menawar, tanyakan kejadian apa yang membuat orang berhenti percaya.',
      evidence: ({ entry }) => {
        const v = entry('p3')?.output?.values;
        if (!v) return null;
        return v.safety >= 1500 ? `Hari 4: Rp ${v.safety.toLocaleString('id-ID')} jt untuk keselamatan derek menaikkan kepercayaan lebih besar per rupiah daripada upah.` : `Hari 4: upah dapat Rp ${v.wage.toLocaleString('id-ID')} jt, keselamatan Rp ${v.safety.toLocaleString('id-ID')} jt. Dua operator yang jatuh tetap belum terjawab.`;
      },
    },
    {
      text: 'Memaksa jalan lebih cepat hari ini, dan menagihnya besok.',
      use: 'Saat memilih jalan pintas, sebutkan siapa yang harus kamu ajak bekerja sama lagi setelahnya.',
      evidence: ({ entry }) => (entry('p1')?.choiceId === 'replace' ? 'Hari 3: arus barang naik 24, kepercayaan pekerja turun 15 dan terus turun 3 setiap keputusan.' : null),
    },
  ],
};
