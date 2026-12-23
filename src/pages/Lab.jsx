import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, Info, RotateCcw } from 'lucide-react';
import { MODULES, moduleById, taskOf, KIND_LABEL } from '../experience/modules/registry';
import { StageFooter } from '../experience/modules/kit/Frame';
import { afterOf, foundIn, remember } from '../experience/modules/kit/after';
import { voice } from '../experience/voice/engine';
import { sfx } from '../experience/sound';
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
  const [ending, setEnding] = useState(null);
  const json = useMemo(() => JSON.stringify(pack, (k, v) => (k === 'variants' ? undefined : v), 2), [pack]);
  const Comp = componentOf(mod);
  const go = (m, p) => {
    setQ(p ? { m, p } : { m });
    setRun((r) => r + 1);
    setResult(null);
    setEnding(null);
  };
  const next = MODULES[(MODULES.indexOf(mod) + 1) % MODULES.length];
  const replay = () => {
    setRun((r) => r + 1);
    setResult(null);
    setEnding(null);
  };
  // the module is done: say what followed, and remember which ending it was
  const finish = (output) => {
    setResult(output);
    const e = afterOf(pack, output);
    if (!e) return;
    const { list, fresh } = remember(pack.id, e.id);
    setEnding({ ...e, found: list, fresh });
    if (e.tone === 'good') sfx.up?.();
    else if (e.tone === 'bad') sfx.down?.();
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
            <StageFooter.Provider value={!result}>
              <Comp key={`${mod.id}-${pack.id}-${run}`} pack={pack} mode="lab" onComplete={finish} />
            </StageFooter.Provider>
          </Suspense>
        </main>
        {/* finished: the module keeps the screen, what followed rises under it */}
        {result && (
          <section className="xs-lab-done" data-tone={ending?.tone} data-testid="lab-done" aria-live="polite">
            {ending ? (
              <div className="xs-lab-after">
                <p className="xs-lab-say">{ending.say}</p>
                {ending.why && <p className="xs-lab-why">{ending.why}</p>}
                {ending.total > 1 && !pack.quiz && (
                  <p className="xs-lab-found">
                    <span aria-hidden>
                      {pack.after.map((e, i) => (
                        <i key={e.id ?? i} data-on={ending.found.includes(e.id ?? `a${i + 1}`) || undefined} data-now={i === ending.index || undefined} />
                      ))}
                    </span>
                    {ending.found.length < ending.total ? `${ending.found.length} dari ${ending.total} akibat ditemukan` : 'Semua akibatnya sudah kamu temukan'}
                  </p>
                )}
              </div>
            ) : (
              <p className="xs-lab-after xs-lab-why">Sudah diputuskan.</p>
            )}
            <div className="xs-lab-go">
              <button type="button" className="xp-btn" onClick={replay}>
                <RotateCcw className="h-4 w-4" /> {ending && !pack.quiz && ending.found.length < ending.total ? 'Coba cara lain' : 'Ulangi'}
              </button>
              <button type="button" className="xp-btn xp-btn-solid" onClick={() => go(next.id)}>
                {taskOf(next)} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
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
                  <Progress packs={m.packs} />
                </button>
              ))}
            </div>
          </section>
        ))}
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
        {result && (
          <details className="mt-5">
            <summary className="text-[15px] font-semibold cursor-pointer min-h-[44px] flex items-center">Data yang barusan dikirim modul</summary>
            <pre data-testid="module-output" className="xs-lab-json">
              {JSON.stringify(result, null, 2)}
            </pre>
          </details>
        )}
        <details className="mt-2">
          <summary className="text-[15px] font-semibold cursor-pointer min-h-[44px] flex items-center">Data contoh: {pack.label}</summary>
          <pre className="xs-lab-json">{json}</pre>
        </details>
      </Sheet>
    </div>
  );
}

/** How many of a module's endings this browser has seen. */
function Progress({ packs }) {
  const withEnd = packs.filter((p) => p.after?.length && !p.quiz);
  const total = withEnd.reduce((n, p) => n + p.after.length, 0);
  const found = withEnd.reduce((n, p) => n + Math.min(p.after.length, foundIn(p.id).length), 0);
  if (!total) return null;
  return <small>{found ? `${found} dari ${total} akibat ditemukan` : `${total} akibat`}</small>;
}
