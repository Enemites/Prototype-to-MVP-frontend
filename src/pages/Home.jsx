import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import apiClient from '@/api/apiClient';
import { VitalsStrip } from '@/experience/stage/Instruments';
import { clamp } from '@/experience/model';
import '@/experience/xp.css';

const SEED = [
  { id: 'runway', label: 'Runway', unit: 'bln', value: 7, min: 0, max: 12, decimals: 1, danger: { below: 3 } },
  { id: 'traction', label: 'Traksi', unit: 'idx', value: 34, min: 0, max: 100, decimals: 0, danger: { below: 15 } },
  { id: 'quality', label: 'Kualitas', unit: 'idx', value: 52, min: 0, max: 100, decimals: 0, danger: { below: 30 } },
  { id: 'morale', label: 'Moral tim', unit: 'idx', value: 68, min: 0, max: 100, decimals: 0, danger: { below: 35 } },
];

/** A world that keeps breathing on the landing page — the product, not a promise. */
function useAmbientWorld() {
  const [vitals, setVitals] = useState(() => SEED.map((v) => ({ ...v, history: [v.value], delta: 0, changedAt: 0 })));
  useEffect(() => {
    const iv = setInterval(() => {
      setVitals((vs) => {
        const i = Math.floor(Math.random() * vs.length);
        return vs.map((v, j) => {
          if (j !== i) return v;
          const step = (v.max - v.min) * (Math.random() - 0.5) * 0.08;
          const value = clamp(v.value + step, v.min + (v.max - v.min) * 0.2, v.max * 0.85);
          return { ...v, value, delta: value - v.value, changedAt: Date.now(), history: [...v.history, value].slice(-7) };
        });
      });
    }, 1800);
    return () => clearInterval(iv);
  }, []);
  return vitals;
}

export default function Home() {
  const navigate = useNavigate();
  const vitals = useAmbientWorld();
  const authed = apiClient.auth.isAuthenticated();

  return (
    <div className="xp-root" style={{ overflow: 'auto', '--p': 0.3 }}>
      <div className="xp-layer min-h-screen flex flex-col">
        <header className="flex items-center justify-between px-5 sm:px-8 h-[64px]">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/favicon.png" alt="" className="h-7 w-7 rounded-[6px] border" style={{ borderColor: 'var(--xp-line-2)' }} />
            <span className="text-[14px] font-extrabold tracking-[0.02em]" style={{ fontVariationSettings: "'wdth' 80" }}>
              ENEMITES
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            <Link to="/realms" className="xp-btn xp-btn-ghost h-9 px-3 text-[12.5px]">
              Realms
            </Link>
            <Link to="/leaderboard" className="xp-btn xp-btn-ghost h-9 px-3 text-[12.5px] hidden sm:inline-flex">
              Peringkat
            </Link>
            {authed ? (
              <Link to="/profile" className="xp-btn h-9 px-4 text-[12.5px]">
                Profil
              </Link>
            ) : (
              <Link to="/login" className="xp-btn h-9 px-4 text-[12.5px]">
                Masuk
              </Link>
            )}
          </nav>
        </header>

        <main className="flex-1 px-5 sm:px-8 pb-20">
          <div className="mx-auto max-w-[1180px]">
            <section className="pt-10 sm:pt-14">
              <motion.div className="xp-kicker" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                Realms keputusan · disimulasikan AI
              </motion.div>
              <motion.h1
                className="xp-serif mt-4 leading-[0.98] tracking-[-0.025em] max-w-[960px]"
                style={{ fontSize: 'clamp(44px, 7vw, 96px)', fontWeight: 500 }}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                Belajar memutuskan di dunia yang <em style={{ color: 'var(--xp-ink-2)' }}>terus bergerak.</em>
              </motion.h1>
              <motion.div className="mt-8 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <p className="xp-serif text-[18px] sm:text-[20px] leading-relaxed max-w-[560px]" style={{ color: 'var(--xp-ink-2)' }}>
                  Startup kehabisan napas. Grid listrik di ambang padam. Kamu memegang kendali — dan setiap keputusan menggeser dunia, di depan matamu.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button className="xp-btn xp-btn-solid h-[54px] px-7 text-[15px]" onClick={() => navigate('/realms?play=runway')}>
                    Main sekarang <ArrowRight className="h-4 w-4" />
                  </button>
                  <Link to="/realms" className="xp-btn h-[54px] px-5 text-[14px]">
                    Semua situasi
                  </Link>
                </div>
              </motion.div>
              <p className="mt-3 xp-mono text-[10.5px] lg:text-right" style={{ color: 'var(--xp-ink-3)' }}>
                tanpa daftar · ±5 menit per situasi
              </p>
            </section>

            <motion.section className="mt-14 -mx-4 lg:-mx-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} aria-label="Contoh instrumen dunia">
              <div className="px-4 lg:px-6 mb-2 flex items-center gap-2">
                <span className="inline-block h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: 'var(--xp-stable)' }} />
                <span className="xp-kicker">Dunia ini sedang hidup · KIRIMIN</span>
              </div>
              <VitalsStrip vitals={vitals} />
            </motion.section>

            <section className="mt-16 grid gap-8 sm:grid-cols-3">
              {[
                ['Simulasi, bukan kuis', 'Tidak ada jawaban benar. Dunia merespons keputusanmu — termasuk dengan hal yang tidak kamu duga.'],
                ['Rasakan sebelum memutuskan', 'Angkat sebuah pilihan dan lihat perkiraan akibatnya di instrumen. Lalu tahan untuk berkomitmen.'],
                ['Bekas luka, bukan lencana hadir', 'Medali hanya datang dari momen yang benar-benar kamu menangkan — comeback, rampage, flawless.'],
              ].map(([t, d], i) => (
                <div key={t} className="pt-5 border-t" style={{ borderColor: 'var(--xp-line-2)' }}>
                  <div className="xp-mono text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                    0{i + 1}
                  </div>
                  <h2 className="mt-2 text-[19px] font-bold" style={{ fontVariationSettings: "'wdth' 85" }}>
                    {t}
                  </h2>
                  <p className="mt-2 xp-serif text-[16px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                    {d}
                  </p>
                </div>
              ))}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
