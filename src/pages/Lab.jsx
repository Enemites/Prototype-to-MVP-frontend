import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Braces, X, LayoutGrid, ExternalLink } from 'lucide-react';
import { MODULES, moduleById, KIND_LABEL } from '../experience/modules/registry';
import { voice } from '../experience/voice/engine';
import { VoiceButton, ReadButton } from '../experience/voice/VoiceLayer';
import '../experience/xp.css';
import '../experience/modules/modules.css';

// one lazy component per module, created once
const CACHE = new Map();
const componentOf = (mod) => {
  if (!CACHE.has(mod.id)) CACHE.set(mod.id, lazy(mod.load));
  return CACHE.get(mod.id);
};

const STATUS = { defined: 'Defined', experimental: 'Eksperimental' };

/**
 * Lab: every interaction module from the registry, each with a neutral
 * platform pack and example content packs. Proves the platform/content split:
 * the same component, gestures and visuals run on any pack.
 */
export default function Lab() {
  const [q, setQ] = useSearchParams();
  const mod = moduleById(q.get('m')) ?? MODULES[0];
  const packs = mod.packs;
  const pack = packs.find((p) => p.id === q.get('p')) ?? packs[0];
  const [run, setRun] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [result, setResult] = useState(null);
  const json = useMemo(() => JSON.stringify(pack, (k, v) => (k === 'variants' ? undefined : v), 2), [pack]);
  const isPlatform = pack?.id?.endsWith('platform');
  const Comp = componentOf(mod);
  const go = (m, p) => {
    setQ(p ? { m, p } : { m });
    setRun((r) => r + 1);
    setResult(null);
  };
  const groups = Object.keys(KIND_LABEL).map((k) => [k, MODULES.filter((m) => m.kind === k)]).filter(([, l]) => l.length);
  // another module, pack or run (replay) is another scene: the old one's lines
  // stop. A layout effect, so it runs before the new scene's effects speak.
  const scene = `${mod.id}/${pack?.id}/${run}`;
  const lastScene = useRef(scene);
  useLayoutEffect(() => {
    if (lastScene.current === scene) return;
    lastScene.current = scene;
    voice.stop();
  }, [scene]);

  const packRailRef = useRef(null);
  const activePackRef = useRef(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const rail = packRailRef.current;
      const btn = activePackRef.current;
      if (!rail || !btn) return;
      const targetLeft = btn.offsetLeft - (rail.clientWidth - btn.offsetWidth) / 2;
      rail.scrollTo({ left: Math.max(0, targetLeft), behavior: 'auto' });
    });
    return () => cancelAnimationFrame(raf);
  }, [mod.id, pack.id]);

  return (
    <div className="xp-root" style={{ height: '100dvh', overflow: 'hidden' }}>
      <div className="mod-root h-full flex flex-col">
        <header className="flex-none flex items-center gap-x-4 gap-y-2 px-3 sm:px-4 py-2 flex-wrap lg:flex-nowrap" style={{ borderBottom: '1px solid var(--th-edge-2)', background: '#080a0d' }}>
          <Link to="/realms" className="mod-icon" aria-label="Kembali ke realms">
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
          <div className="leading-tight">
            <div className="mod-cap">Lab modul interaksi · {MODULES.length} modul</div>
            <div className="text-[13px] font-semibold">Platform dipisah dari konten</div>
          </div>
          <button className="mod-btn h-9" onClick={() => setGallery(true)} aria-haspopup="dialog" data-testid="module-picker">
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="text-left leading-tight">
              <span className="block text-[12.5px] font-semibold">{mod.label}</span>
              <span className="block text-[10.5px]" style={{ color: 'var(--th-text-3)' }}>
                {mod.name}
              </span>
            </span>
          </button>
          <div ref={packRailRef} className="relative flex items-center gap-1.5 overflow-x-auto mod-scroll min-w-0 flex-1 basis-[180px]" role="radiogroup" aria-label="Paket konten">
            <span className="mod-cap mr-1 hidden md:inline">Konten</span>
            {packs.map((p) => {
              const active = p.id === pack.id;
              return (
                <button
                  key={p.id}
                  ref={active ? activePackRef : null}
                  role="radio"
                  aria-checked={active}
                  aria-pressed={active}
                  data-active={active ? 'true' : undefined}
                  className="mod-chip flex-none whitespace-nowrap"
                  onClick={() => go(mod.id, p.id)}
                  style={p.id.endsWith('platform') && !active ? { borderStyle: 'dashed' } : undefined}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <div className="ml-auto flex-none flex items-center gap-2">
            <button className="mod-btn" onClick={() => setDrawer(true)} aria-label="Platform vs konten">
              <Braces className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Platform vs konten</span>
            </button>
            <ReadButton />
            <VoiceButton />
          </div>
        </header>
        {isPlatform && (
          <div className="flex-none px-4 py-1.5 text-[12px]" style={{ background: 'rgba(104,193,238,0.08)', color: 'var(--sel)', borderBottom: '1px solid var(--th-edge)' }}>
            Mode platform: semua nama adalah placeholder. Yang terlihat hanyalah desain interaksi {mod.name}; paket lain memakai komponen dan gestur yang sama persis.
          </div>
        )}
        <main className="flex-1 min-h-0">
          <Suspense fallback={<div className="h-full grid place-items-center mod-cap">Memuat modul…</div>}>
            <Comp key={`${mod.id}-${pack.id}-${run}`} pack={pack} mode="lab" onComplete={setResult} onReplay={() => setRun((r) => r + 1)} />
          </Suspense>
        </main>
      </div>

      {gallery && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-8 overflow-y-auto" style={{ background: 'rgba(0,0,0,0.65)' }} onClick={() => setGallery(false)} role="dialog" aria-label="Pilih modul">
          <div className="mod-root w-full max-w-[1100px] rounded-xl p-4 sm:p-6" onClick={(e) => e.stopPropagation()} style={{ border: '1px solid var(--th-edge-2)', background: '#0d0d0c' }}>
            <div className="flex items-center justify-between">
              <div>
                <div className="mod-cap">Modul interaksi Function Flow</div>
                <h2 className="text-[20px] font-semibold">Pilih modul</h2>
              </div>
              <button className="mod-icon" onClick={() => setGallery(false)} aria-label="Tutup">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {groups.map(([k, list]) => (
              <section key={k} className="mt-5">
                <h3 className="mod-cap">{KIND_LABEL[k]}</h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {list.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        go(m.id);
                        setGallery(false);
                      }}
                      className="text-left rounded-lg p-3 transition-colors"
                      style={{ background: m.id === mod.id ? 'var(--th-panel-3)' : 'var(--th-panel)', border: `1px solid ${m.id === mod.id ? 'var(--th-text-3)' : 'var(--th-edge)'}` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold">{m.label}</span>
                        <span className="mod-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: m.status === 'defined' ? 'var(--good)' : 'var(--warn)' }}>
                          {STATUS[m.status] ?? m.status}
                        </span>
                      </div>
                      <div className="text-[12px] mt-0.5" style={{ color: 'var(--th-text-2)' }}>
                        {m.name}
                      </div>
                      <div className="text-[11.5px] mt-1 leading-snug" style={{ color: 'var(--th-text-3)' }}>
                        {m.summary}
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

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
            {mod.confluence?.url && !result && (
              <a href={mod.confluence.url} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-[12px] underline" style={{ color: 'var(--th-text-2)' }}>
                Spesifikasi Confluence: {mod.confluence.title} <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {result ? (
              <>
                <p className="mt-2 text-[13px]" style={{ color: 'var(--th-text-2)' }}>
                  Inilah yang dikirim modul ke realm / world model saat selesai — skema yang sama untuk semua paket konten.
                </p>
                <pre data-testid="module-output" className="mt-3 text-[11px] leading-relaxed mod-mono p-3 rounded-lg overflow-x-auto" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge)' }}>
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
                      {(mod.platform ?? []).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </section>
                  <section className="rounded-lg p-3" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge-2)' }}>
                    <h3 className="mod-cap">Konten (ditulis world model / AI)</h3>
                    <ul className="mt-2 grid gap-1.5 text-[12.5px] leading-snug list-disc pl-4" style={{ color: 'var(--th-text-2)' }}>
                      {(mod.content ?? []).map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <p className="mt-2 text-[11.5px]" style={{ color: 'var(--th-text-3)' }}>
                      Konten tidak bisa menambah warna, bentuk, gestur, atau aturan tampil.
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
