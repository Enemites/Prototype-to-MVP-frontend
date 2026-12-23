import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, Info, RotateCcw } from 'lucide-react';
import { MODULES, moduleById, taskOf, KIND_LABEL } from '../experience/modules/registry';
import { voice } from '../experience/voice/engine';
import { SoundMenu } from '../experience/SoundMenu';
import { Sheet } from '../experience/stage/Overlays';
import '../experience/xp.css';
import '../experience/stage/stage.css';
import '../experience/site.css';
import '../experience/modules/modules.css';

// one lazy component per module, created once
const CACHE = new Map();
const componentOf = (mod) => {
  if (!CACHE.has(mod.id)) CACHE.set(mod.id, lazy(mod.load));
  return CACHE.get(mod.id);
};

/**
 * Lab: every interaction module on its own, with several contents. The same
 * component and gestures run on any pack; the pack is data only.
 */
export default function Lab() {
  const [q, setQ] = useSearchParams();
  const mod = moduleById(q.get('m')) ?? MODULES[0];
  // real content first; the bare placeholder pack is for whoever writes content
  const packs = useMemo(() => [...mod.packs].sort((a, b) => a.id.endsWith('platform') - b.id.endsWith('platform')), [mod]);
  const pack = packs.find((p) => p.id === q.get('p')) ?? packs[0];
  const [run, setRun] = useState(0);
  const [drawer, setDrawer] = useState(false);
  const [gallery, setGallery] = useState(false);
  const [result, setResult] = useState(null);
  const [raw, setRaw] = useState(false);
  const json = useMemo(() => JSON.stringify(pack, (k, v) => (k === 'variants' ? undefined : v), 2), [pack]);
  const Comp = componentOf(mod);
  const go = (m, p) => {
    setQ(p ? { m, p } : { m });
    setRun((r) => r + 1);
    setResult(null);
    setRaw(false);
  };
  const next = MODULES[(MODULES.indexOf(mod) + 1) % MODULES.length];
  const replay = () => {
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
        <header className="xs-lab">
          <Link to="/realms" className="xp-btn xp-btn-ghost xp-icon-btn" aria-label="Kembali ke realms">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <button type="button" className="xs-lab-pick" onClick={() => setGallery(true)} aria-haspopup="dialog" data-testid="module-picker" data-voice-slot>
            <span>
              <b>{taskOf(mod)}</b> <ChevronDown className="h-4 w-4" aria-hidden />
            </span>
          </button>
          <div ref={packRailRef} className="xs-lab-packs xp-noscroll" role="radiogroup" aria-label="Contoh isi">
            {packs.map((p) => {
              const active = p.id === pack.id;
              return (
                <button key={p.id} ref={active ? activePackRef : null} type="button" role="radio" aria-checked={active} data-on={active || undefined} onClick={() => go(mod.id, p.id)}>
                  {p.id.endsWith('platform') ? 'Tanpa isi' : p.label}
                </button>
              );
            })}
          </div>
          <div className="xs-lab-act">
            <button type="button" className="xp-btn xp-btn-ghost xp-icon-btn" onClick={() => setDrawer(true)} aria-label="Tentang modul ini" title="Tentang modul ini">
              <Info className="h-5 w-5" />
            </button>
            <SoundMenu />
          </div>
        </header>
        <main className="flex-1 min-h-0">
          <Suspense fallback={<p className="h-full grid place-items-center text-[14px]" style={{ color: 'var(--xp-ink-2)' }}>Memuat modul…</p>}>
            <Comp key={`${mod.id}-${pack.id}-${run}`} pack={pack} mode="lab" onComplete={setResult} onReplay={replay} />
          </Suspense>
        </main>
        {/* finished: the module keeps the screen, the next step waits under it */}
        {result && (
          <div className="xs-lab-done" role="status">
            <b>Selesai</b>
            <button type="button" className="xp-btn xp-btn-ghost" onClick={() => setRaw(true)}>
              Lihat datanya
            </button>
            <button type="button" className="xp-btn" onClick={replay}>
              <RotateCcw className="h-4 w-4" /> Ulangi
            </button>
            <button type="button" className="xp-btn xp-btn-solid" onClick={() => go(next.id)}>
              {taskOf(next)} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <Sheet open={gallery} onClose={() => setGallery(false)} title="Pilih modul" wide>
        {groups.map(([k, list]) => (
          <section key={k} className="xs-lab-group">
            <h3>{KIND_LABEL[k]}</h3>
            <div>
              {list.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-module-id-pick={m.id}
                  aria-current={m.id === mod.id || undefined}
                  onClick={() => {
                    go(m.id);
                    setGallery(false);
                  }}
                >
                  <b>{taskOf(m)}</b>
                  <small>
                    {m.label}
                    {m.status === 'defined' ? '' : ', percobaan'}
                  </small>
                </button>
              ))}
            </div>
          </section>
        ))}
      </Sheet>

      <Sheet open={raw && !!result} onClose={() => setRaw(false)} title="Data yang dikirim modul" wide>
        <p className="xs-lab-p">Skemanya sama untuk semua contoh isi. Inilah yang diterima realm saat modul selesai.</p>
        <pre data-testid="module-output" className="xs-lab-json">
          {JSON.stringify(result, null, 2)}
        </pre>
      </Sheet>

      <Sheet open={drawer} onClose={() => setDrawer(false)} title={`${taskOf(mod)} (${mod.label})`} wide>
        <p className="xs-lab-p">{mod.summary}</p>
        {mod.confluence?.url && (
          <a href={mod.confluence.url} target="_blank" rel="noreferrer" className="xs-link inline-flex items-center gap-1.5 text-[14px] mt-2">
            Spesifikasi: {mod.confluence.title} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <h3 className="xs-lab-h">Tetap sama di semua isi</h3>
        <ul className="xs-lab-ul">
          {(mod.platform ?? []).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <h3 className="xs-lab-h">Ditulis oleh isi</h3>
        <ul className="xs-lab-ul">
          {(mod.content ?? []).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <details className="mt-5">
          <summary className="text-[15px] font-semibold cursor-pointer min-h-[44px] flex items-center">Data contoh: {pack.label}</summary>
          <pre className="xs-lab-json">{json}</pre>
        </details>
      </Sheet>
    </div>
  );
}
