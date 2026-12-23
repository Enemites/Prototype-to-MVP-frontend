import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Lock, Menu, Shuffle, SlidersHorizontal, X, Volume2, VolumeX } from 'lucide-react';
import './xp.css';
import { DOSSIERS, scenarioById } from './sim/scenarios';
import { sfx } from './sound';
import { VoiceButton, ReadButton } from './voice/VoiceLayer';

const DOMAINS = [
  { id: 'operations', label: 'Operasi' },
  { id: 'strategy', label: 'Strategi' },
  { id: 'startup', label: 'Startup' },
  { id: 'energy', label: 'Energi' },
  { id: 'crisis_response', label: 'Krisis' },
  { id: 'finance', label: 'Keuangan' },
  { id: 'general', label: 'Umum' },
];

function readProgress() {
  try {
    return JSON.parse(localStorage.getItem('xp-progress') ?? '{}');
  } catch {
    return {};
  }
}

/**
 * Lobby: zero-friction entry. One tap deals a situation; dossiers are
 * cards you pick up, not a form. Every realm is open (a locked card is still
 * drawn for content that is not authored yet).
 */
export function Lobby({ onPlay, onGenerate, canGenerate, generating, error }) {
  const dossiers = useMemo(() => DOSSIERS.map((d) => ({ ...d, ...(d.playable ? scenarioById(d.id) : {}), playable: d.playable, lock: d.lock })), []);
  const [focus, setFocus] = useState(null);
  const [dealing, setDealing] = useState(false);
  const [custom, setCustom] = useState(false);
  const [sound, setSound] = useState(sfx.enabled);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const progress = readProgress();
  const played = Object.keys(progress).length;

  function deal() {
    const pool = dossiers.filter((d) => d.playable);
    setDealing(true);
    sfx.whoosh();
    let n = 0;
    const iv = setInterval(() => {
      setFocus(pool[n % pool.length].id);
      sfx.tick();
      n++;
      if (n > 6 + Math.floor(Math.random() * pool.length)) {
        clearInterval(iv);
        const pickd = pool[(n - 1) % pool.length];
        sfx.lift();
        setTimeout(() => onPlay(pickd.id), 550);
      }
    }, 120);
  }

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') {
        setFocus(null);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [menuOpen]);

  const open = dossiers.find((d) => d.id === focus && !dealing);

  return (
    <div className="xp-root" style={{ overflow: 'auto', '--p': 0.25 }}>
      <div className="xp-layer min-h-screen flex flex-col">
        <header className="relative z-30 flex items-center justify-between gap-2 px-3.5 sm:px-8 h-[64px]">
          <Link to="/" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
            <img src="/favicon.png" alt="" className="h-7 w-7 rounded-[6px] border shrink-0" style={{ borderColor: 'var(--xp-line-2)' }} />
            <span className="text-[14px] font-extrabold tracking-[0.02em]" style={{ fontVariationSettings: "'wdth' 80" }}>
              ENEMITES
            </span>
            <span className="xp-kicker hidden sm:inline">Realms</span>
          </Link>
          <nav ref={menuRef} className="relative flex items-center gap-1 shrink-0" aria-label="Navigasi utama">
            <Link to="/lab" className="xp-btn xp-btn-ghost h-9 px-2.5 sm:px-3 text-[12px] sm:text-[12.5px] whitespace-nowrap shrink-0" title="Modul interaksi tanpa konten dan dengan contoh konten">
              Lab modul
            </Link>
            <Link to="/leaderboard" className="hidden sm:inline-flex xp-btn xp-btn-ghost h-9 px-3 text-[12.5px] whitespace-nowrap">
              Peringkat
            </Link>
            <Link to="/profile" className="hidden sm:inline-flex xp-btn xp-btn-ghost h-9 px-3 text-[12.5px] whitespace-nowrap">
              Profil
            </Link>
            <button
              type="button"
              className="xp-btn xp-btn-ghost xp-icon-btn h-9 w-9 shrink-0"
              onClick={() => (sfx.setEnabled(!sound), setSound(!sound))}
              aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'}
            >
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              className="sm:hidden xp-btn xp-btn-ghost xp-icon-btn h-9 w-9 shrink-0"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={menuOpen ? 'Tutup menu navigasi' : 'Menu navigasi'}
              data-testid="lobby-menu-toggle"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
            {/* voice level; on phones this lives in the overflow menu or arena top bar */}
            <span className="hidden sm:inline-flex">
              <ReadButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
              <VoiceButton className="xp-btn xp-btn-ghost xp-icon-btn" size="h-4 w-4" />
            </span>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.14 }}
                  className="sm:hidden absolute right-0 top-[calc(100%+6px)] min-w-[176px] rounded-[12px] border p-1.5 shadow-2xl grid gap-0.5"
                  style={{ background: 'rgba(18,17,15,0.98)', borderColor: 'var(--xp-line-2)' }}
                  data-testid="lobby-mobile-menu"
                >
                  <Link
                    to="/leaderboard"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="xp-btn xp-btn-ghost justify-start h-10 px-3 text-[13px] w-full"
                  >
                    Peringkat
                  </Link>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="xp-btn xp-btn-ghost justify-start h-10 px-3 text-[13px] w-full"
                  >
                    Profil
                  </Link>
                  <div className="mt-1 pt-1 border-t flex items-center justify-end gap-1 px-1" style={{ borderColor: 'var(--xp-line)' }}>
                    <ReadButton className="xp-btn xp-btn-ghost xp-icon-btn h-9 w-9" size="h-4 w-4" />
                    <VoiceButton className="xp-btn xp-btn-ghost xp-icon-btn h-9 w-9" size="h-4 w-4" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>
        </header>

        <main className="flex-1 px-5 sm:px-8 pb-16">
          <div className="mx-auto max-w-[1180px]">
            <section className="pt-6 sm:pt-12 grid gap-8 lg:grid-cols-[1.2fr_1fr] items-end">
              <div>
                <motion.div className="xp-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  Meja situasi · {new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
                </motion.div>
                <motion.h1
                  className="xp-serif mt-3 leading-[0.98] tracking-[-0.02em]"
                  style={{ fontSize: 'clamp(44px, 7.4vw, 92px)', fontWeight: 500 }}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                >
                  Dunia sedang
                  <br />
                  <em className="italic" style={{ color: 'var(--xp-ink-2)' }}>
                    menunggumu
                  </em>{' '}
                  memutuskan.
                </motion.h1>
              </div>
              <motion.div className="flex flex-col gap-3 lg:items-end" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <p className="xp-serif text-[17px] leading-relaxed max-w-[420px] lg:text-right" style={{ color: 'var(--xp-ink-2)' }}>
                  Setiap situasi adalah simulasi hidup. Tidak ada kuis, tidak ada jawaban benar — hanya keputusan dan akibatnya.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button className="xp-btn xp-btn-solid h-[52px] px-6 text-[15px]" onClick={deal} disabled={dealing}>
                    <Shuffle className="h-4 w-4" /> {dealing ? 'Mengocok…' : 'Bagikan satu situasi'}
                  </button>
                  <button className="xp-btn h-[52px] px-4 text-[13px]" onClick={() => setCustom(true)}>
                    <SlidersHorizontal className="h-4 w-4" /> Rakit sendiri
                  </button>
                </div>
              </motion.div>
            </section>

            <section className="mt-12 sm:mt-16" aria-label="Dossier situasi">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="xp-kicker">Dossier tersedia</h2>
                <span className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                  {played} dimainkan · {dossiers.filter((d) => !d.playable).length} terkunci
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {dossiers.map((d, i) => (
                  <Dossier key={d.id} d={d} i={i} active={focus === d.id} best={progress[d.id]} onOpen={() => d.playable && (sfx.lift(), setFocus(d.id))} />
                ))}
              </div>
            </section>

            <section className="mt-14 grid gap-6 sm:grid-cols-3" aria-label="Cara bermain">
              {[
                ['Baca', 'Dunia bicara lewat kabar, instrumen, dan orang-orang di sekitarmu.'],
                ['Rasakan', 'Angkat sebuah pilihan. Instrumen menunjukkan perkiraan akibatnya — sebelum kamu berkomitmen.'],
                ['Putuskan', 'Tahan sebentar untuk memutuskan. Lalu lihat dunia bergeser.'],
              ].map(([k, v], i) => (
                <div key={k} className="pt-4 border-t" style={{ borderColor: 'var(--xp-line)' }}>
                  <div className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                    0{i + 1}
                  </div>
                  <div className="mt-1 text-[16px] font-bold" style={{ fontVariationSettings: "'wdth' 85" }}>
                    {k}
                  </div>
                  <p className="mt-1 xp-serif text-[15px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                    {v}
                  </p>
                </div>
              ))}
            </section>
          </div>
        </main>
      </div>

      <AnimatePresence>
        {open && <DossierOpen key={open.id} d={open} onClose={() => setFocus(null)} onPlay={() => onPlay(open.id)} />}
        {custom && <CustomSheet key="custom" onClose={() => setCustom(false)} onGenerate={onGenerate} canGenerate={canGenerate} generating={generating} error={error} />}
      </AnimatePresence>
    </div>
  );
}

function Heat({ n, max = 5 }) {
  return (
    <span className="inline-flex gap-[3px] items-end" aria-label={`Kesulitan ${n} dari ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="block w-[4px] rounded-sm" style={{ height: 5 + i * 2.5, background: i < n ? (n >= 4 ? 'var(--xp-signal)' : 'var(--xp-pip, var(--xp-ink))') : 'var(--xp-pip-off, var(--xp-line-2))' }} />
      ))}
    </span>
  );
}

function Dossier({ d, i, active, onOpen, best }) {
  const locked = !d.playable;
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      disabled={locked}
      className={`relative text-left rounded-[16px] min-h-[300px] flex flex-col ${locked ? 'cursor-not-allowed' : 'xp-paper'}`}
      style={locked ? { border: '1px dashed var(--xp-line-2)', background: 'transparent' } : undefined}
      initial={{ opacity: 0, y: 30, rotate: (i - 1.5) * 1.5 }}
      animate={{ opacity: 1, y: active ? -14 : 0, rotate: active ? 0 : (i - 1.5) * 0.6, scale: active ? 1.03 : 1 }}
      whileHover={locked ? {} : { y: -10, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 20, delay: active ? 0 : 0.05 * i }}
      aria-label={locked ? `${d.title}, terkunci: ${d.lock}` : `Buka dossier ${d.title}`}
    >
      <div className="relative z-[1] p-5 flex flex-col flex-1" style={{ color: locked ? 'var(--xp-ink-3)' : undefined }}>
        <div className="flex items-center justify-between">
          <span className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: locked ? 'var(--xp-ink-4)' : 'var(--xp-paper-ink-3)' }}>
            {d.domainLabel} · {d.codename}
          </span>
          {locked ? <Lock className="h-3.5 w-3.5" /> : <Heat n={d.heat} />}
        </div>
        <h3 className="xp-display mt-6" style={{ fontSize: 46 }}>
          {d.title}
        </h3>
        {d.live && (
          <span className="mt-3 self-start inline-flex items-center gap-1.5 xp-mono text-[9.5px] tracking-[0.14em] uppercase rounded-full px-2 py-1" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: '#ff5b1f' }} /> Operasi langsung
          </span>
        )}
        <p className="xp-serif mt-3 text-[15px] leading-snug" style={{ color: locked ? 'var(--xp-ink-4)' : 'var(--xp-paper-ink-2)' }}>
          {d.tagline}
        </p>
        <div className="flex-1" />
        {d.tension && (
          <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2 text-[11.5px] font-semibold" style={{ borderColor: locked ? 'var(--xp-line)' : 'var(--xp-paper-line)' }}>
            <span>{d.tension[0]}</span>
            <span className="xp-mono" style={{ opacity: 0.5 }}>
              ⟷
            </span>
            <span className="text-right">{d.tension[1]}</span>
          </div>
        )}
        <div className="mt-3 flex items-center justify-between xp-mono text-[10px]" style={{ color: locked ? 'var(--xp-ink-3)' : 'var(--xp-paper-ink-3)' }}>
          <span>{locked ? d.lock : `±${d.minutes} mnt`}</span>
          {best && <span>terakhir: {best}</span>}
        </div>
      </div>
    </motion.button>
  );
}

function DossierOpen({ d, onClose, onPlay }) {
  useEffect(() => {
    const k = (e) => e.key === 'Enter' && onPlay();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onPlay]);
  return (
    <motion.div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'rgba(8,8,7,0.78)' }} onClick={onClose} />
      <motion.article
        className="xp-paper relative w-full max-w-[560px]"
        initial={{ y: 60, rotate: -2, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 22 }}
        role="dialog"
        aria-label={`Dossier ${d.title}`}
      >
        <div className="relative z-[1] p-6 sm:p-8">
          <button className="absolute right-4 top-4 p-1.5 rounded hover:bg-black/5" onClick={onClose} aria-label="Tutup">
            <X className="h-4 w-4" />
          </button>
          <div className="xp-mono text-[10px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {d.domainLabel} · {d.codename}
          </div>
          <h3 className="xp-display mt-4" style={{ fontSize: 72 }}>
            {d.title}
          </h3>
          <p className="xp-mono text-[11px] mt-2" style={{ color: 'var(--xp-paper-ink-3)' }}>
            Peranmu: {d.role}
          </p>
          <p className="xp-serif mt-4 text-[18px] leading-snug">{d.tagline}</p>
          <div className="mt-5 grid grid-cols-3 gap-3 py-4 border-y" style={{ borderColor: 'var(--xp-paper-line)' }}>
            <div>
              <div className="xp-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                Kesulitan
              </div>
              <div className="mt-1.5" style={{ color: 'var(--xp-paper-ink)' }}>
                <Heat n={d.heat} />
              </div>
            </div>
            <div>
              <div className="xp-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                Durasi
              </div>
              <div className="mt-1 xp-mono text-[13px]">±{d.minutes} mnt</div>
            </div>
            <div>
              <div className="xp-mono text-[9.5px] uppercase tracking-[0.12em]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                Instrumen
              </div>
              <div className="mt-1 xp-mono text-[13px]">{d.vitals?.length ?? '—'}</div>
            </div>
          </div>
          {d.skills && (
            <ul className="mt-4 space-y-1">
              {d.skills.map((s) => (
                <li key={s} className="text-[13px] flex gap-2">
                  <span style={{ color: 'var(--xp-paper-ink-3)' }}>—</span>
                  {s}
                </li>
              ))}
            </ul>
          )}
          <button className="mt-6 w-full h-[54px] rounded-full flex items-center justify-center gap-2 text-[15px] font-semibold" style={{ background: 'var(--xp-paper-ink)', color: 'var(--xp-paper)' }} onClick={onPlay} autoFocus>
            Buka dossier <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.article>
    </motion.div>
  );
}

function CustomSheet({ onClose, onGenerate, canGenerate, generating, error }) {
  const [domain, setDomain] = useState('operations');
  const [level, setLevel] = useState(3);
  const words = ['Pemanasan', 'Ringan', 'Menantang', 'Berat', 'Brutal'];
  return (
    <motion.div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'rgba(8,8,7,0.78)' }} onClick={onClose} />
      <motion.form
        onSubmit={(e) => {
          e.preventDefault();
          onGenerate?.({ domain_tag: domain, complexity_level: level * 2 });
        }}
        className="relative w-full max-w-[520px] rounded-[18px] border p-6"
        style={{ background: 'var(--xp-bg-2)', borderColor: 'var(--xp-line-2)' }}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 30, opacity: 0 }}
      >
        <button type="button" className="absolute right-4 top-4 p-1" onClick={onClose} aria-label="Tutup">
          <X className="h-4 w-4" />
        </button>
        <div className="xp-kicker">Rakit situasi</div>
        <h3 className="xp-serif text-[28px] mt-1">Dunia seperti apa?</h3>
        <fieldset className="mt-5">
          <legend className="xp-kicker mb-2">Domain</legend>
          <div className="flex flex-wrap gap-1.5">
            {DOMAINS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => (sfx.tick(), setDomain(d.id))}
                className="xp-btn h-9 px-3.5 text-[12.5px]"
                aria-pressed={domain === d.id}
                style={domain === d.id ? { background: 'var(--xp-ink)', color: 'var(--xp-bg)', borderColor: 'var(--xp-ink)' } : undefined}
              >
                {d.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-6">
          <legend className="xp-kicker mb-2 flex items-center justify-between w-full">
            <span>Panas</span>
          </legend>
          <div className="flex items-end gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => (sfx.tick(), setLevel(n))}
                className="flex-1 rounded-md transition-colors"
                style={{ height: 12 + n * 9, background: n <= level ? (level >= 4 ? 'var(--xp-signal)' : 'var(--xp-ink)') : 'var(--xp-bg-4)' }}
                aria-label={`Tingkat ${n}: ${words[n - 1]}`}
                aria-pressed={level === n}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between xp-mono text-[11px]">
            <span style={{ color: 'var(--xp-ink-2)' }}>{words[level - 1]}</span>
            <span style={{ color: 'var(--xp-ink-3)' }}>level {level * 2}/10</span>
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-4 text-[13px]" style={{ color: 'var(--xp-signal)' }}>
            {error}
          </p>
        )}
        <button className="xp-btn xp-btn-solid w-full h-[52px] mt-6 text-[15px]" disabled={generating || !canGenerate}>
          {generating ? 'Problem Generator sedang merakit dunia…' : canGenerate ? 'Bangun dunia ini' : 'Masuk untuk merakit dunia'}
          {!generating && <ArrowRight className="h-4 w-4" />}
        </button>
        {!canGenerate && (
          <p className="mt-3 text-center text-[12px]" style={{ color: 'var(--xp-ink-3)' }}>
            Dossier demo bisa dimainkan tanpa akun. <Link to="/login?redirect=/realms" className="underline">Masuk</Link> untuk realm yang dibangkitkan AI.
          </p>
        )}
      </motion.form>
    </motion.div>
  );
}
