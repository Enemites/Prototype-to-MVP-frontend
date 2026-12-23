// DEMO CONTENT · Kas Bocor: an interim CFO with Rp 4 billion missing.

import { choice, triage, crew, reckon, listOf } from '../kit';

export const cash = {
  id: 'cash',
  domain: 'finance',
  domainLabel: 'Keuangan',
  title: 'Kas Bocor',
  org: 'Pasar Raya Group',
  tagline: 'Rp 4 M keluar dari bank tanpa pernah tercatat. Auditor datang Senin.',
  learn: 'Membedakan bukti dari kecurigaan',
  skills: ['Menelusuri bukti', 'Keterbukaan di bawah tekanan', 'Mempertanggungjawabkan keputusan'],
  level: 'Lanjut',
  minutes: 8,
  role: 'Direktur keuangan sementara',
  roleLine: 'Kamu baru tiga pekan memimpin keuangan Pasar Raya, jaringan 60 toko.',
  setting: 'office',
  scene: { setting: 'office', cast: [{ who: 'you', pose: 'worry', x: 250, s: 1.06 }, { who: 'mentor', pose: 'crossed', x: 455, s: 0.9, flip: true }] },
  tick: { legal: [2, 'Setiap hari tanpa laporan resmi menambah pertanyaan'] },
  vitals: [
    { id: 'trace', label: 'Dana terlacak', short: 'Terlacak', unit: '%', what: 'Bagian dari Rp 4 M yang sudah diketahui ke mana perginya.', value: 8, min: 0, max: 100, decimals: 0 },
    { id: 'legal', label: 'Risiko hukum', short: 'Risiko', unit: '%', what: 'Kemungkinan kasus ini berpindah ke penyidik. Makin rendah makin baik.', value: 34, min: 0, max: 100, decimals: 0, danger: { above: 70 }, invert: true },
    { id: 'trust', label: 'Kepercayaan', unit: '%', what: 'Seberapa percaya komisaris, bank, dan karyawan pada kantor keuangan.', value: 56, min: 0, max: 100, decimals: 0, danger: { below: 30 } },
    { id: 'cash', label: 'Kas', unit: 'Rp M', what: 'Uang di bank. Pinjaman bank mensyaratkan minimal Rp 30 M.', value: 38, min: 0, max: 80, decimals: 1, danger: { below: 30 } },
  ],
  goals: [
    { vital: 'trace', atLeast: 65 },
    { vital: 'legal', atMost: 40 },
    { vital: 'trust', atLeast: 55 },
    { vital: 'cash', atLeast: 32 },
  ],
  stakeholders: [
    { id: 'board', name: 'Pak Surya', role: 'Ketua komisaris', wants: 'Ingin kepastian', mood: 0 },
    { id: 'auditor', name: 'Bu Nadia', role: 'Auditor luar', wants: 'Ingin dokumen lengkap', mood: 0 },
    { id: 'team', name: 'Mira', role: 'Tim keuangan', wants: 'Tidak ingin dituduh', mood: 0.1 },
    { id: 'bank', name: 'Pak Danu', role: 'Bank pemberi pinjaman', wants: 'Ingin kas di atas batas', mood: 0.1 },
  ],
  threads: [{ id: 'c_open', title: 'Akses pembayaran belum diganti', drain: { cash: [-0.8, 'Transfer mencurigakan masih lewat dengan akses yang sama'] } }],
  advisor: { name: 'Pak Johan', role: 'Mantan auditor forensik' },
  start: 'c1',
  beats: {
    c1: {
      clock: 'Kamis, pukul 21.30',
      headline: 'Rp 4 M keluar lewat sebelas transfer. Semuanya disetujui dengan akses yang sah.',
      gist: 'Kamu belum tahu akses siapa. Belum ada orang lain yang tahu soal ini.',
      story: 'Kantor sudah sepi. Selisihnya naik tiap bulan sejak Juni.',
      question: 'Apa yang kamu lakukan malam ini?',
      hint: 'Dua hal berjalan bersamaan: uangnya masih bisa keluar, dan orang akan bertanya sejak kapan kamu tahu.',
      scene: { setting: 'office', cast: [{ who: 'you', pose: 'worry', x: 300, s: 1.08 }] },
      chart: { title: 'Transfer tanpa catatan naik tiap bulan', type: 'bar', unit: 'Rp M', data: [{ label: 'Jun', value: 0.4 }, { label: 'Jul', value: 0.9 }, { label: 'Agu', value: 1.2 }, { label: 'Sep', value: 1.5 }] },
      decision: choice(
        'c1_move',
        [
          {
            id: 'disclose',
            label: 'Lapor ke ketua komisaris',
            does: 'Kirim memo malam ini: apa yang kamu temukan, dan apa yang belum kamu tahu.',
            meta: 'satu halaman',
            fx: {
              legal: [-11, 'Ada bukti tertulis bahwa kamu melapor di malam yang sama'],
              trace: [4, 'Pak Surya membuka arsip rekening lama'],
              trust: [-7, 'Komisaris menerima kabar buruk tanpa penjelasan'],
            },
            feel: { board: [0.1, 'Lebih baik tahu sekarang'], auditor: [0.3, 'Dia melapor sebelum ditanya'] },
            next: 'c2',
            headline: 'Pak Surya membaca memomu malam itu. Ia tidak tidur, tapi ia tahu dari kamu.',
            note: 'Melapor tanpa jawaban menurunkan kepercayaan hari ini. Ketahuan diam menurunkannya jauh lebih banyak nanti.',
          },
          {
            id: 'quiet',
            label: 'Telusuri diam-diam',
            does: 'Kamu dan Mira membongkar arsip sepanjang akhir pekan. Tidak ada yang diberi tahu.',
            meta: '2 hari',
            fx: {
              trace: [18, 'Pola sebelas transfer mulai terlihat'],
              legal: [10, 'Kamu tahu sejak Kamis dan tidak melapor'],
              trust: [-2, 'Rekan kerja melihat lampu ruanganmu menyala sampai pagi'],
            },
            feel: { team: [-0.1, 'Aku ikut menyimpan rahasia ini'], auditor: [-0.2, 'Kenapa baru sekarang'] },
            next: 'c2',
            open: [{ id: 'c_secret', title: 'Komisaris belum tahu', drain: { legal: [4, 'Tiap hari diam menambah pertanyaan sejak kapan kamu tahu'] } }],
            headline: 'Polanya mulai terlihat. Sekarang kamu dan Mira menyimpan rahasia.',
            note: 'Jejaknya cepat ketemu, dan jam mulai berjalan untuk pertanyaan lain: sejak kapan kamu tahu?',
          },
          {
            id: 'forensic',
            label: 'Sewa auditor forensik',
            does: 'Firma luar mulai besok pagi. Temuannya sulit dibantah siapa pun.',
            meta: 'Rp 1,6 M',
            fx: {
              trace: [11, 'Firma forensik menyalin semua data transfer'],
              legal: [-5, 'Penyelidiknya tidak punya kepentingan'],
              cash: [-1.6, 'Uang muka firma forensik'],
              trust: [-3, 'Tim keuangan merasa semuanya dicurigai'],
            },
            feel: { board: [0.1, 'Orang luar, bagus'], auditor: [0.25, 'Metodenya benar'], team: [-0.25, 'Komputerku disita tadi pagi'] },
            next: 'c2',
            headline: 'Firma forensik menyalin semua data. Tim keuangan merasa dicurigai.',
            note: 'Kamu membeli bukti yang dipercaya orang lain. Harganya uang, dan rasa aman tim yang tidak bersalah.',
          },
          {
            id: 'freeze',
            label: 'Bekukan pembayaran keluar',
            does: 'Ganti semua akses. Setiap transfer butuh dua tanda tangan mulai pagi.',
            meta: 'berlaku untuk 60 toko',
            fx: {
              cash: [1, 'Transfer kedua belas tertahan di antrean'],
              legal: [-4, 'Kebocorannya berhenti sejak kamu tahu'],
              trust: [-9, 'Pemasok 60 toko tidak dibayar dan mulai bertanya'],
            },
            feel: { bank: [0.15, 'Uangnya berhenti keluar'], team: [-0.2, 'Telepon pemasok masuk semua ke mejaku'] },
            next: 'c2',
            close: ['c_open'],
            headline: 'Transfer kedua belas tertahan. Pemasok 60 toko ikut tertahan.',
            note: 'Menghentikan kebocoran berbeda dari menemukan pelakunya. Yang pertama bisa dilakukan malam ini juga.',
          },
        ],
        { fallback: 'quiet' }
      ),
    },
    c2: {
      clock: 'Jumat, pukul 08.00',
      headline: 'Empat transaksi terlihat aneh. Waktumu cukup untuk menelusuri dua.',
      gist: 'Yang tidak ditelusuri bisa kamu tandai sebagai dugaan, atau anggap wajar.',
      story: 'Setiap tanda yang salah membuat seseorang di gedung ini dituduh.',
      question: 'Dua mana yang kamu telusuri sampai ke dokumennya?',
      hint: 'Aneh belum tentu salah. Cari yang tidak punya penjelasan biasa.',
      timer: true,
      tick: { legal: [2, 'Setiap hari tanpa laporan resmi menambah pertanyaan'] },
      scene: { setting: 'office', cast: [{ who: { id: 'mira', name: 'Mira', role: 'Akuntan senior' }, pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 205, s: 1 }] },
      decision: triage('c2_ledger', {
        actions: [
          { id: 'dig', label: 'Telusuri', dir: 'right', tone: 'info' },
          { id: 'clear', label: 'Anggap wajar', dir: 'left', tone: 'good' },
          { id: 'flag', label: 'Tandai dugaan', dir: 'up', tone: 'caution' },
        ],
        slots: { action: 'dig', max: 2, label: 'Ditelusuri', full: 'Waktumu habis untuk dua penelusuran' },
        fallback: 'clear',
        items: [
          {
            id: 'interco',
            label: 'Transfer ke anak usaha',
            short: 'transfer anak usaha',
            meta: 'Rp 1,2 M, jumlah terbesar',
            description: 'Untuk gudang logistik. Perjanjiannya ada, tanda tangannya menyusul pekan depan.',
            fx: {
              dig: { fx: { trace: [2, 'Perjanjiannya lengkap, uangnya memang untuk gudang'] } },
              clear: { fx: {} },
              flag: { fx: { trust: [-6, 'Direktur anak usaha dituduh karena tanda tangan yang memang menyusul'] }, feel: { team: [-0.15, 'Itu cuma berkas yang belum kembali'] } },
            },
          },
          {
            id: 'vendor',
            label: 'PT Cahaya Abadi',
            short: 'PT Cahaya Abadi',
            meta: 'Rp 650 jt, enam tagihan',
            description: 'Vendor baru sejak Juni. Semua tagihan angka bulat, alamatnya ruko kosong.',
            fx: {
              dig: { fx: { trace: [24, 'Rekening PT Cahaya Abadi dibuka seseorang dari lantai tiga'], legal: [-3, 'Buktinya berupa dokumen'] }, feel: { auditor: [0.2, 'Ini bukti yang bisa dipakai'] } },
              clear: { fx: { legal: [9, 'Vendor fiktif lolos di depan matamu'] }, feel: { auditor: [-0.25, 'Alamatnya ruko kosong, dan dianggap wajar'] } },
              flag: { fx: { trace: [9, 'Vendornya ditandai, pemiliknya belum diketahui'] } },
            },
          },
          {
            id: 'travel',
            label: 'Perjalanan direksi',
            short: 'perjalanan direksi',
            meta: 'Rp 380 jt, tanpa nota',
            description: 'Direktur operasional menyetujui penggantian untuk dirinya sendiri.',
            fx: {
              dig: { fx: { trace: [5, 'Notanya ada, tersimpan di sekretaris'], trust: [-2, 'Direktur operasional tersinggung diperiksa'] } },
              clear: { fx: { legal: [3, 'Persetujuan untuk diri sendiri tidak dicatat'] } },
              flag: { fx: { trace: [4, 'Aturan persetujuan diperbaiki'], trust: [-1, 'Direktur operasional menunggu penjelasan'] }, feel: { board: [-0.05, 'Itu direksi saya'] } },
            },
          },
          {
            id: 'ghost',
            label: 'Gaji Andi S.',
            short: 'gaji Andi S.',
            meta: 'Rp 48 jt, empat bulan',
            description: 'Andi keluar bulan Mei. Gajinya tetap cair ke rekening yang baru dibuka bulan Juni.',
            fx: {
              dig: { fx: { trace: [20, 'Rekening gaji Andi dan PT Cahaya Abadi dibuka orang yang sama'], legal: [-3, 'Satu nama muncul di dua dokumen'] }, feel: { auditor: [0.2, 'Dua dokumen, satu nama'] } },
              clear: { fx: { legal: [6, 'Gaji fiktif lolos'] }, feel: { auditor: [-0.2, 'Orang ini sudah keluar sejak Mei'] } },
              flag: { fx: { trace: [8, 'Gajinya dihentikan, pemilik rekeningnya belum diketahui'] } },
            },
          },
        ],
        next: 'c3',
        headline: ({ by, names }) =>
          by.dig.includes('vendor') && by.dig.includes('ghost')
            ? 'Rekening PT Cahaya Abadi dan gaji Andi dibuka orang yang sama.'
            : by.dig.length
              ? `Kamu menelusuri ${names('dig')}. ${by.dig.includes('vendor') || by.dig.includes('ghost') ? 'Satu ujung benangnya ketemu.' : 'Dokumennya lengkap, dan jejaknya belum ada.'}`
              : 'Belum ada yang ditelusuri. Jejaknya masih samar.',
        note: ({ by }) => (by.dig.includes('interco') ? 'Transfer terbesar menarik perhatian lebih dulu. Padahal perjanjiannya ada. Ruko kosong dan rekening baru tidak punya penjelasan biasa.' : 'Kamu memilih dari kejanggalannya. Jumlah terbesar ternyata yang paling mudah dijelaskan.'),
      }),
    },
    c3: {
      clock: 'Sabtu, pukul 10.15',
      headline: 'Seorang wartawan menelepon. Dia sudah tahu angkanya.',
      gist: 'Beritanya terbit sore ini, dengan atau tanpa jawabanmu. Bank belum menelepon.',
      story: '“Ada selisih Rp 4 M di laporan Pasar Raya. Benar?” Grup karyawan sudah ramai.',
      question: 'Apa yang kamu lakukan sebelum beritanya terbit?',
      hint: 'Pikirkan siapa yang paling dirugikan kalau tahu dari koran.',
      timer: true,
      scene: { setting: 'press', cast: [{ who: { id: 'jurnalis', name: 'Wartawan', role: 'wartawan ekonomi' }, pose: 'phone', x: 445, s: 1, flip: true }, { who: 'you', pose: 'worry', x: 200, s: 1 }] },
      decision: choice(
        'c3_move',
        [
          {
            id: 'confirm',
            label: 'Benarkan, beri konteks',
            does: 'Akui ada selisih yang sedang diperiksa. Tidak menyebut nama siapa pun.',
            meta: 'dikutip dengan namamu',
            fx: {
              trust: [9, 'Karyawan membaca penjelasan dari pimpinannya sendiri'],
              legal: [-3, 'Pernyataanmu cocok dengan dokumen yang ada'],
              cash: [-2.4, 'Bank kaget membaca berita dan menahan satu pencairan'],
            },
            feel: { team: [0.2, 'Setidaknya kami tidak dibohongi'], bank: [-0.25, 'Saya tahu dari koran'] },
            next: 'c4',
            close: ['c_secret'],
            headline: 'Beritanya terbit dengan kalimatmu di paragraf kedua. Bank ikut membacanya.',
            note: 'Karyawan mendapat penjelasan. Bank, yang memegang pinjamanmu, mendapatkannya dari koran.',
          },
          {
            id: 'nocomment',
            label: 'Tolak berkomentar',
            does: 'Arahkan ke siaran pers pekan depan.',
            meta: 'aman untuk hari ini',
            fx: {
              legal: [-1, 'Tidak ada pernyataan yang bisa dipersoalkan'],
              trust: [-12, 'Beritanya ditulis dari sumber lain yang lebih buruk'],
              cash: [-1.5, 'Bank menahan satu pencairan sampai ada penjelasan'],
            },
            feel: { bank: [-0.2, 'Mereka diam'], team: [-0.2, 'Aku baca beritanya di angkot'] },
            next: 'c4',
            headline: 'Beritanya terbit tanpa versimu. Sumber lain yang mengisinya.',
            note: 'Diam tidak menghentikan ceritanya. Yang berubah hanya siapa yang menceritakannya.',
          },
          {
            id: 'hunt',
            label: 'Cari pembocornya dulu',
            does: 'Periksa surel dan akses dokumen sebelum bicara ke siapa pun.',
            meta: '14 orang diperiksa',
            fx: {
              trace: [7, 'Catatan akses menunjukkan siapa membuka laporan kas'],
              trust: [-13, 'Empat belas orang diperiksa untuk satu kebocoran berita'],
              legal: [3, 'Pemeriksaan surel tanpa izin tertulis'],
            },
            feel: { team: [-0.45, 'Yang bicara dikejar, yang mencuri belum'] },
            next: 'c4',
            headline: 'Pembocor beritanya ketemu. Tim berhenti berbicara denganmu.',
            note: 'Yang membocorkan berita dan yang mengambil uang adalah dua orang berbeda. Kamu mengejar yang pertama.',
          },
          {
            id: 'bank',
            label: 'Telepon bank lebih dulu',
            does: 'Ceritakan semuanya ke Pak Danu sebelum beritanya terbit.',
            meta: 'satu telepon',
            fx: {
              cash: [1.5, 'Bank mencairkan pinjaman modal kerja sesuai jadwal'],
              legal: [-2, 'Pemberitahuan ke bank tercatat sesuai perjanjian pinjaman'],
              trust: [-6, 'Karyawan membaca beritanya tanpa penjelasan darimu'],
            },
            feel: { bank: [0.4, 'Dia menelepon sebelum korannya terbit'], team: [-0.15, 'Kami tahu paling akhir'] },
            next: 'c4',
            headline: 'Bank mendengarnya dari kamu. Karyawan mendengarnya dari berita.',
            note: 'Satu jam hanya cukup untuk satu telepon. Kamu memilih pihak yang bisa menarik pinjaman.',
          },
        ],
        { fallback: 'nocomment' }
      ),
    },
    c4: {
      clock: 'Senin, pukul 07.00',
      headline: 'Auditor tiba pukul sembilan. Gaji 2.300 orang harus cair hari ini.',
      gist: 'Tiga pekerjaan, enam orang. Kebutuhannya melebihi yang kamu punya.',
      story: 'Satu lagi: catatan sistem yang menunjukkan nama pemberi persetujuan terhapus otomatis malam ini.',
      question: 'Siapa mengerjakan apa pagi ini?',
      hint: 'Dua dari tiga pekerjaan ini bisa dilanjutkan besok. Satu tidak.',
      timer: true,
      tick: null,
      scene: { setting: 'board', cast: [{ who: 'auditor', pose: 'clipboard', x: 440, s: 1, flip: true }, { who: 'team', pose: 'desk', x: 210, s: 0.9 }] },
      decision: crew('c4_monday', {
        people: [
          { id: 'mira', label: 'Mira', role: 'Akuntan senior', skill: { audit: 3, erp: 1, ops: 1 } },
          { id: 'bayu', label: 'Bayu', role: 'Teknisi sistem', skill: { audit: 0, erp: 3, ops: 1 } },
          { id: 'sari', label: 'Sari', role: 'Pajak', skill: { audit: 2, erp: 0, ops: 1 } },
          { id: 'rudi', label: 'Rudi', role: 'Kas dan bank', skill: { audit: 1, erp: 1, ops: 3 } },
          { id: 'dina', label: 'Dina', role: 'Hukum', skill: { audit: 2, erp: 1, ops: 0 } },
          { id: 'you', label: 'Kamu', role: 'Keuangan', skill: { audit: 2, erp: 0, ops: 1 } },
        ],
        zones: [
          {
            id: 'audit',
            label: 'Dampingi auditor',
            hint: 'Bu Nadia, sepanjang hari',
            need: 6,
            unit: 'paham buku',
            capacity: 4,
            full: { fx: { legal: [-9, 'Setiap pertanyaan auditor dijawab dengan dokumen'], trust: [5, 'Auditor memuji kerapian timmu ke komisaris'] }, feel: { auditor: [0.3, 'Dokumennya lengkap'] }, line: 'Semua pertanyaan terjawab' },
            short: { fx: { legal: [4, 'Sebagian pertanyaan auditor dijawab “menyusul”'] }, line: 'Sebagian jawaban menyusul' },
            none: { fx: { legal: [12, 'Auditor menulis “tidak kooperatif” di catatannya'], trust: [-6, 'Catatan auditor sampai ke komisaris'] }, feel: { auditor: [-0.4, 'Saya menunggu dua jam'] }, line: 'Auditor menunggu dua jam' },
          },
          {
            id: 'erp',
            label: 'Selamatkan catatan sistem',
            hint: 'Terhapus otomatis malam ini',
            need: 5,
            unit: 'teknis',
            capacity: 3,
            full: { fx: { trace: [28, 'Nama pemberi persetujuan ditemukan di catatan sistem'], legal: [-3, 'Catatannya disalin sebelum terhapus'] }, line: 'Catatan tersalin, namanya ketemu' },
            short: { fx: { trace: [13, 'Separuh catatan tersalin sebelum terhapus'] }, line: 'Separuh catatan tersalin' },
            none: { fx: { trace: [-3, 'Catatannya terhapus, sebagian jejak ikut hilang'], legal: [5, 'Auditor bertanya kenapa catatannya tidak disalin'] }, line: 'Catatan terhapus' },
          },
          {
            id: 'ops',
            label: 'Cairkan gaji',
            hint: '2.300 karyawan',
            need: 3,
            unit: 'kas',
            capacity: 3,
            full: { fx: { trust: [3, 'Gaji cair pukul sebelas seperti biasa'] }, feel: { team: [0.15, 'Gajinya masuk'] }, line: 'Gaji cair pukul 11.00' },
            short: { fx: { trust: [-5, 'Gaji cair menjelang malam'] }, line: 'Gaji cair menjelang malam' },
            none: { fx: { trust: [-15, 'Gaji 2.300 orang telat sehari setelah beritanya terbit'] }, feel: { team: [-0.5, 'Toko-toko menelepon semua menanyakan gaji'] }, line: 'Gaji telat sehari' },
          },
        ],
        next: 'c5',
        open: ({ tier }) => (tier.ops === 'none' ? [{ id: 'c_pay', title: 'Karyawan menagih gaji yang telat' }] : []),
        headline: ({ tier, resting }) => {
          const ok = { audit: 'auditor terlayani', erp: 'catatan sistem selamat', ops: 'gaji cair' };
          const bad = { audit: 'auditor menunggu jawaban', erp: 'catatan sistemnya tidak utuh', ops: 'gaji telat' };
          const good = Object.keys(ok).filter((k) => tier[k] === 'full').map((k) => ok[k]);
          const lack = Object.keys(bad).filter((k) => tier[k] !== 'full').map((k) => bad[k]);
          const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
          return `${good.length ? `${cap(good.join(' dan '))}. ` : ''}${lack.length ? `${cap(lack.join(' dan '))}.` : ''}${resting >= 3 ? ' Separuh tim belum diberi tugas.' : ''}`;
        },
        note: ({ tier }) => (tier.erp === 'full' ? 'Kamu mendahulukan yang hilang selamanya malam ini. Jawaban untuk auditor bisa menyusul besok.' : 'Auditor bisa menunggu sehari. Catatan sistem tidak: malam ini terhapus.'),
      }),
    },
    c5: {
      clock: 'Senin, pukul 16.00',
      headline: 'Tujuh komisaris memegang catatan langkahmu sejak Kamis.',
      gist: 'Mereka ingin tahu apakah kamu menilai dirimu dengan jujur. Jawab dari ingatanmu.',
      story: 'Pak Surya: “Uangnya sudah kami dengar. Sekarang ceritakan harga dari cara Anda mencarinya.”',
      question: '“Apa harga dari cara Anda menangani ini?”',
      hint: 'Ketuk angka di atas untuk melihat apa saja yang mengubahnya.',
      tick: null,
      scene: { setting: 'board', cast: [{ who: 'board', pose: 'crossed', x: 445, s: 1, flip: true }, { who: 'you', pose: 'talk', x: 200, s: 1 }] },
      decision: reckon('c5_board', {
        asker: 'board',
        stakes: { hit: { trust: [4, 'Penilaianmu cocok dengan catatan komisaris'], legal: [-3, 'Pengakuanmu tercatat dalam risalah rapat'] }, miss: { trust: [-3, 'Komisaris membacakan catatan yang berbeda'] } },
        feelWho: ['board', 'auditor'],
        close: ['c_open', 'c_secret'],
        headline: (n) => ['Pak Surya membacakan catatan yang berbeda dari jawabanmu.', 'Satu jawaban cocok. Komisaris meminta laporan tertulis.', 'Komisaris menerima penjelasanmu, dengan satu koreksi.', 'Semua jawabanmu cocok dengan catatan. Kamu diminta tetap memimpin.'][n],
      }),
    },
  },
  endings: {
    met: { title: 'Uangnya terlacak, dan orang masih percaya padamu.', reason: 'Keempat sasaran tercapai di rapat komisaris hari Senin.' },
    partial: ({ met, missed }) => ({ title: `Kebocoran berhenti. ${listOf(missed.map((g, i) => (i ? g.label.toLowerCase() : g.label)))} belum sampai sasaran.`, reason: met.length ? `Yang aman: ${met.map((g) => g.label.toLowerCase()).join(', ')}.` : 'Belum ada sasaran yang tercapai.' }),
    failed: (v) => (v.cash <= 24 ? { title: 'Bank menarik pinjamannya.', reason: 'Kas jatuh jauh di bawah syarat pinjaman.' } : { title: 'Kasusnya berpindah ke penyidik.', reason: 'Risiko hukum melewati batas, dan namamu ikut diperiksa.' }),
  },
  failure: (v) => v.cash <= 24 || v.legal >= 85,
  lessons: [
    {
      text: 'Yang paling besar belum tentu yang paling mencurigakan.',
      use: 'Saat memeriksa, urutkan dari yang tidak punya penjelasan biasa. Jumlahnya belakangan.',
      evidence: ({ entry }) => {
        const e = entry('c2');
        if (!e) return null;
        const dug = e.choiceId.split('+');
        if (dug.includes('vendor') && dug.includes('ghost')) return 'Jumat: dua transaksi kecil yang janggal menunjuk ke satu orang. Transfer terbesar ternyata wajar.';
        if (dug.includes('interco')) return 'Jumat: waktumu terpakai untuk transfer Rp 1,2 M yang perjanjiannya lengkap.';
        return `Jumat: ${e.outcome.priceWhy ?? 'sebagian jejak belum tersentuh.'}`;
      },
    },
  ],
};
