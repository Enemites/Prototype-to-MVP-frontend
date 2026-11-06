import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Braces, X } from 'lucide-react';
import { PACKS, packById } from '../experience/content';
import '../experience/xp.css';
import '../experience/modules/modules.css';

const Theatre = lazy(() => import('../experience/modules/spatial/Theatre').then((m) => ({ default: m.Theatre })));
const Plant = lazy(() => import('../experience/modules/pipe/Plant').then((m) => ({ default: m.Plant })));

const MODULES = {
  spatial: {
    label: 'Spatial Interaction',
    name: 'Papan Teater',
    platform: [
      'Peta game yang dilukis dari geografi abstrak: bioma, pesisir, sungai, hutan, gunung, jalan A* + jembatan',
      'Wilayah sebagai papan heks (warna = pemegang, perebutan mewarnai heks, batas pemegang berpendar)',
      'Bangunan 3/4 per skin, bendera pihak, papan nama + bar kekuatan; token unit; bentuk = pihak, glyph dari set resmi',
      'Cangkang live: jam matahari, jarum tarik-tambang, misi, kartu krem, cakrawala dengan bayangan perintah, dok krisis',
      'Lima jenis relasi + aturan tampil (lensa, pilih = relasinya saja, hover = pratinjau)',
      'Gestur: seret unit → rute menempel jalan + ETA + ruas berbahaya → lepas → ≤4 operasi',
      'Rencana berlapis, cadangan (deploy), doktrin KETIKA/LAKUKAN/PADA',
      'Jam dunia, jeda aktif, asisten (melambat/menjeda), niat lawan, kabut sensor',
      'Keluaran sesuai skema spatial_interaction (instructions, plans, deployments, models)',
    ],
    content: [
      'Nama wilayah, titik, unit, pihak, dan satuan',
      'Posisi abstrak (pusat wilayah, titik) + arketipe medan + seed',
      'Jaringan jalur dan jenisnya (jalan, tol, laut, udara)',
      'Daftar operasi: label, ikon, arketipe engine, biaya, durasi, peluang',
      'Nama tiap jenis relasi + pertanyaan tiap lensa',
      'Perilaku lawan/NPC, skrip dunia (dengan waktu peringatan), sasaran, kalimat misi',
      'Krisis: pertanyaan + pilihan yang tersusun dari aksi modul dan efek skrip',
    ],
  },
  pipe: {
    label: 'Technical Pipe Operation',
    name: 'Pabrik Hidup',
    platform: [
      'Diorama dari tata letak berlapis otomatis: halaman per kolom, jalan servis, air, siang–malam',
      'Pustaka skin mesin & distrik (pembangkit, gardu, tangki, server, kota…); konten hanya memilih kunci skin',
      'Distrik menyala sebanding pasokan; asap, rotor, level tangki mengikuti state; gelembung masalah',
      'Pipa tiga lapis: selubung = kapasitas, inti = volume, partikel = kecepatan; butir kotor = kemurnian',
      'Jendela kecepatan × kemurnian di setiap Tujuan (kotak = kebutuhan AI, titik = kenyataan)',
      'Gestur: tarik kabel dari port, sayat untuk memutus, tahan untuk overclock, jatuhkan token ke pipa',
      'Bypass bertingkat, katup pembagi, kalibrasi, guncangan, permintaan node (persetujuan)',
      'Cangkang live: jam matahari, jarum keseimbangan, misi, kartu krem, cakrawala, dok krisis',
      'Jam dunia, pengumuman perubahan kebutuhan sebelum terjadi, asisten jeda',
      'Keluaran sesuai skema tech_pipe_operation (actions + confirmed)',
    ],
    content: [
      'Nama node, jenis aliran (maks. 4) dan satuannya',
      'Peran & asal tiap node, kapasitas, kemurnian, cadangan',
      'Pipa awal, node yang bisa dibangun dan biayanya',
      'Node dunia nyata yang bisa diajukan + syarat persetujuan',
      'Skrip kebutuhan (kapan kotak bergeser, dengan waktu peringatan)',
      'Kosakata: nama kecepatan/kemurnian/layanan dalam domain itu',
      'Kunci skin tiap node, pemetaan jarum (mis. Hz), kalimat misi, krisis (aksi + efek)',
    ],
  },
};

export default function Lab() {
  const [q, setQ] = useSearchParams();
  const m = q.get('m') === 'pipe' ? 'pipe' : 'spatial';
  const packs = PACKS[m];
  const pack = packById(q.get('p')) && packById(q.get('p')).module === m ? packById(q.get('p')) : packs[0];
  const [run, setRun] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [result, setResult] = useState(null);
  const mod = MODULES[m];
  const json = useMemo(() => JSON.stringify(pack, (k, v) => (k === 'variants' ? undefined : v), 2), [pack]);
  const isPlatform = pack.id.endsWith('platform');

  return (
    <div className="xp-root" style={{ height: '100dvh', overflow: 'hidden' }}>
      <div className="mod-root h-full flex flex-col">
        <header className="flex-none flex items-center gap-x-4 gap-y-2 px-3 sm:px-4 py-2 flex-wrap" style={{ borderBottom: '1px solid var(--th-edge-2)', background: '#080a0d' }}>
          <Link to="/arena" className="mod-icon" aria-label="Kembali ke arena">
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <div className="leading-tight">
            <div className="mod-cap">Lab modul interaksi</div>
            <div className="text-[13px] font-semibold">Platform dipisah dari konten</div>
          </div>
          <div className="flex rounded-md overflow-hidden" style={{ border: '1px solid var(--th-edge-2)' }} role="tablist" aria-label="Modul">
            {Object.entries(MODULES).map(([k, v]) => (
              <button
                key={k}
                role="tab"
                aria-selected={m === k}
                onClick={() => {
                  setQ({ m: k });
                  setRun((r) => r + 1);
                  setResult(null);
                }}
                className="h-8 px-3 text-[12.5px]"
                style={{ background: m === k ? 'var(--th-text)' : 'transparent', color: m === k ? 'var(--th-bg)' : 'var(--th-text-2)' }}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto mod-scroll" role="radiogroup" aria-label="Paket konten">
            <span className="mod-cap mr-1 hidden md:inline">Konten</span>
            {packs.map((p) => (
              <button
                key={p.id}
                role="radio"
                aria-checked={p.id === pack.id}
                aria-pressed={p.id === pack.id}
                className="mod-chip"
                onClick={() => {
                  setQ({ m, p: p.id });
                  setRun((r) => r + 1);
                  setResult(null);
                }}
                style={p.id.endsWith('platform') && p.id !== pack.id ? { borderStyle: 'dashed' } : undefined}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button className="mod-btn ml-auto" onClick={() => setDrawer(true)}>
            <Braces className="h-3.5 w-3.5" /> Platform vs konten
          </button>
        </header>
        {isPlatform && (
          <div className="flex-none px-4 py-1.5 text-[12px]" style={{ background: 'rgba(104,193,238,0.08)', color: 'var(--sel)', borderBottom: '1px solid var(--th-edge)' }}>
            Mode platform: semua nama adalah placeholder. Yang terlihat hanyalah desain interaksi {mod.name}; paket lain memakai engine dan gestur yang sama persis.
          </div>
        )}
        <main className="flex-1 min-h-0">
          <Suspense fallback={<div className="h-full grid place-items-center mod-cap">Memuat modul…</div>}>
            {m === 'spatial' ? (
              <Theatre key={`${pack.id}-${run}`} pack={pack} mode="lab" onComplete={setResult} onReplay={() => setRun((r) => r + 1)} />
            ) : (
              <Plant key={`${pack.id}-${run}`} pack={pack} mode="lab" onComplete={setResult} onReplay={() => setRun((r) => r + 1)} />
            )}
          </Suspense>
        </main>
      </div>

      {(drawer || result) && (
        <div className="fixed inset-0 z-50 flex justify-end" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => (setDrawer(false), setResult(null))}>
          <aside className="mod-root h-full w-full max-w-[640px] overflow-y-auto mod-scroll p-5" onClick={(e) => e.stopPropagation()} style={{ borderLeft: '1px solid var(--th-edge-2)' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="mod-cap">{mod.label}</div>
                <h2 className="text-[20px] font-semibold">{result ? 'Keluaran modul' : `${mod.name}: apa milik platform, apa milik konten`}</h2>
              </div>
              <button className="mod-icon" onClick={() => (setDrawer(false), setResult(null))} aria-label="Tutup">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {result ? (
              <>
                <p className="mt-2 text-[13px]" style={{ color: 'var(--th-text-2)' }}>
                  Inilah yang dikirim modul ke arena / world model saat operasi selesai — skema yang sama untuk semua paket konten.
                </p>
                <pre className="mt-3 text-[11px] leading-relaxed mod-mono p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge)' }}>
                  {JSON.stringify(result, null, 2)}
                </pre>
              </>
            ) : (
              <>
                <div className="mt-4 grid sm:grid-cols-2 gap-3">
                  <section className="rounded-lg p-3" style={{ background: 'var(--th-panel)', border: '1px solid var(--sel)' }}>
                    <h3 className="mod-cap" style={{ color: 'var(--sel)' }}>
                      Platform (sama untuk semua konten)
                    </h3>
                    <ul className="mt-2 grid gap-1.5 text-[12.5px] leading-snug list-disc pl-4" style={{ color: 'var(--th-text-2)' }}>
                      {mod.platform.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </section>
                  <section className="rounded-lg p-3" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge-2)' }}>
                    <h3 className="mod-cap">Konten (ditulis world model / AI)</h3>
                    <ul className="mt-2 grid gap-1.5 text-[12.5px] leading-snug list-disc pl-4" style={{ color: 'var(--th-text-2)' }}>
                      {mod.content.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[11.5px]" style={{ color: 'var(--th-text-3)' }}>
                      Konten tidak bisa menambah warna, bentuk bingkai, jenis relasi, atau gestur.
                    </p>
                  </section>
                </div>
                <h3 className="mod-cap mt-5">Paket konten yang sedang dimuat — {pack.label}</h3>
                <p className="mt-1 text-[12.5px]" style={{ color: 'var(--th-text-2)' }}>
                  Hanya data. Tidak ada gambar, warna, atau kode — semua visual di layar dihasilkan platform dari data ini.
                </p>
                <pre className="mt-2 text-[11px] leading-relaxed mod-mono p-3 rounded-lg overflow-x-auto max-h-[60vh]" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge)' }}>
                  {json}
                </pre>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
