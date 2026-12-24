// EXPERIMENT · feature 1: reading what an option IS.
// The four test decisions come from the real realms; this file only adds what
// the experiment needs on top of them (it never changes the realm content):
//   verb   one of a fixed vocabulary, learned once like a game's buttons
//   target who or what the action is done to (a stakeholder id, an inline
//          person, or an object drawn by Props.jsx)
//   cost   what you give up, in three words or fewer
//   axis   where the option sits on the realm's tension (-1 = tension[0], +1 = tension[1])
//   drop   left out in the "3 pilihan" condition
//   at     where the target stands in the scene variant (x 0..640 across the stage)

import { MessagesSquare, Hammer, Coins, Hourglass, LifeBuoy, Wrench, HeartHandshake, Megaphone, Search } from 'lucide-react';

export const VERBS = {
  hadapi: { label: 'Hadapi', icon: MessagesSquare, color: '#5ec8ff', gloss: 'temui langsung, bicara' },
  paksa: { label: 'Paksa', icon: Hammer, color: '#ff6a3d', gloss: 'keputusan sepihak, pakai kuasa' },
  bayar: { label: 'Bayar', icon: Coins, color: '#ffc94d', gloss: 'selesaikan dengan uang' },
  tunggu: { label: 'Tunggu', icon: Hourglass, color: '#b3aca2', gloss: 'tahan, biarkan waktu bekerja' },
  lindungi: { label: 'Lindungi', icon: LifeBuoy, color: '#4fe0a6', gloss: 'selamatkan yang paling rapuh dulu' },
  bangun: { label: 'Bangun', icon: Wrench, color: '#8fb7ff', gloss: 'perbaiki dari dalam' },
  galang: { label: 'Galang', icon: HeartHandshake, color: '#c79bff', gloss: 'cari sekutu atau dana' },
  buka: { label: 'Buka', icon: Megaphone, color: '#7fe0d2', gloss: 'terbuka, laporkan' },
  selidiki: { label: 'Selidiki', icon: Search, color: '#b9e86a', gloss: 'cari tahu dulu' },
};
export const VERB_ORDER = Object.keys(VERBS);

export const CASES = [
  {
    key: 'port',
    realm: 'port',
    beat: 'p1',
    name: 'Pelabuhan · hari ke-3',
    setting: 'gate',
    options: {
      talk: { verb: 'hadapi', target: 'union', cost: 'kapal tetap diam', axis: 0.9, at: 330 },
      replace: { verb: 'paksa', target: 'crane', cost: 'Rp 1,8 M', axis: -0.9, at: 470 },
      corridor: { verb: 'lindungi', target: 'reefer', cost: 'kapal lain antre', axis: 0.3, at: 70 },
      wait: { verb: 'tunggu', target: 'ministry', cost: 'antrean naik', axis: -0.3, at: 585, drop: true },
    },
  },
  {
    key: 'runway',
    realm: 'runway',
    beat: 'b1',
    name: 'Runway · tujuh bulan',
    setting: 'startup',
    options: {
      burn: { verb: 'bayar', target: 'customers', cost: '−Rp 1,1 M', axis: -0.9, at: 330 },
      fortify: { verb: 'bangun', target: 'server', cost: '6 minggu tanpa fitur', axis: 0.4, at: 70 },
      bridge: { verb: 'galang', target: 'investor', cost: 'dilusi 8%', axis: 0.9, at: 585 },
      ally: { verb: 'galang', target: 'truck', cost: 'bagi hasil 18%', axis: -0.4, at: 470, drop: true },
    },
  },
  {
    key: 'cash',
    realm: 'cash',
    beat: 'c1',
    name: 'Kas Bocor · Rp 4 M',
    setting: 'office',
    options: {
      disclose: { verb: 'buka', target: 'board', cost: 'belum ada jawaban', axis: -0.9, at: 330 },
      quiet: { verb: 'selidiki', target: 'ledger', cost: 'risiko bocor', axis: 0.9, at: 70 },
      forensic: { verb: 'bayar', target: { id: 'forensic', name: 'Auditor forensik', role: 'firma forensik independen' }, cost: 'Rp 850 jt', axis: -0.4, at: 585, drop: true },
      freeze: { verb: 'paksa', target: 'money', cost: 'toko tertahan', axis: 0.4, at: 470 },
    },
  },
  {
    key: 'grid',
    realm: 'grid',
    beat: 'e1',
    name: 'Grid Senja · 17.52',
    setting: 'control',
    options: {
      shed: { verb: 'paksa', target: 'citizens', cost: 'warga marah', axis: 0.9, at: 585 },
      peaker: { verb: 'bayar', target: 'plant', cost: 'Rp 2,2 M/jam', axis: -0.9, at: 70 },
      demand: { verb: 'hadapi', target: 'industry', cost: 'kompensasi', axis: -0.3, at: 330 },
      hold: { verb: 'tunggu', target: 'gauge', cost: 'berisiko', axis: 0.4, at: 470, drop: true },
    },
  },
];

/** The variants, in the order each adds one idea to the previous one (V5 is the other route). */
export const VARIANTS = [
  { id: 'v0', short: 'V0', name: 'Sekarang', idea: 'Kartu seperti di realms hari ini: semua teks di muka kartu.' },
  { id: 'v1', short: 'V1', name: 'Ringkas', idea: 'Muka kartu hanya judul. Penjelasan dan efek muncul saat kartu diangkat.' },
  { id: 'v2', short: 'V2', name: '+ Kata kerja', idea: 'V1 + kosakata kata kerja tetap (ikon, warna, urutan sama di semua realm).' },
  { id: 'v3', short: 'V3', name: '+ Sasaran & harga', idea: 'V2 + gambar sasaran (siapa/apa) + satu chip harga. Aksi = kata kerja × sasaran.' },
  { id: 'v4', short: 'V4', name: '+ Poros dilema', idea: 'V3, kartu disusun di sepanjang poros dilema realm: kiri memihak satu sisi, kanan sisi lain.' },
  { id: 'v5', short: 'V5', name: 'Pilih di adegan', idea: 'Tanpa kartu: sasaran ada di adegan, ketuk orang atau benda, kata kerjanya melekat padanya.' },
];
