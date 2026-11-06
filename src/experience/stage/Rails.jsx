import { motion, AnimatePresence } from 'framer-motion';
import { toneColor } from '../model';

const HEAT = { LOW: 1, MEDIUM: 2, HIGH: 3, CRITICAL: 4 };
const HEAT_COLOR = {
  LOW: 'var(--xp-ink-3)',
  MEDIUM: 'var(--xp-caution)',
  HIGH: 'var(--xp-signal)',
  CRITICAL: 'var(--xp-signal)',
};
const HEAT_LABEL = { LOW: 'rendah', MEDIUM: 'sedang', HIGH: 'tinggi', CRITICAL: 'kritis' };

function RailTitle({ children, count }) {
  return (
    <div className="flex items-center justify-between pb-2 mb-1 border-b" style={{ borderColor: 'var(--xp-line)' }}>
      <span className="xp-kicker">{children}</span>
      {count != null && <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>{count}</span>}
    </div>
  );
}

/* Open loops: Arena Structure's challenge threads, visible. */
export function Threads({ threads = [] }) {
  const open = threads.filter((t) => t.status !== 'resolved');
  const closed = threads.filter((t) => t.status === 'resolved');
  return (
    <section aria-label="Benang terbuka">
      <RailTitle count={`${open.length} terbuka`}>Benang</RailTitle>
      <ul className="space-y-0.5">
        <AnimatePresence initial={false}>
          {[...open, ...closed].map((t) => {
            const resolved = t.status === 'resolved';
            return (
              <motion.li
                key={t.id}
                layout
                initial={{ opacity: 0, x: -16, backgroundColor: 'rgba(255,91,31,0.18)' }}
                animate={{ opacity: resolved ? 0.42 : 1, x: 0, backgroundColor: 'rgba(255,91,31,0)' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, backgroundColor: { duration: 2.4 } }}
                className="rounded-md px-2 py-2 -mx-2"
              >
                <div className="flex items-start gap-2.5">
                  <span className="mt-[5px] flex gap-[2px]" aria-label={`Tekanan ${HEAT_LABEL[t.pressure]}`}>
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className="block w-[3px] rounded-sm"
                        style={{
                          height: 4 + i * 2,
                          background: !resolved && i <= HEAT[t.pressure] ? HEAT_COLOR[t.pressure] : 'var(--xp-line-2)',
                          alignSelf: 'flex-end',
                        }}
                      />
                    ))}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-[13px] leading-snug ${resolved ? 'line-through' : ''}`} style={{ textDecorationColor: 'var(--xp-ink-3)' }}>
                      {t.title}
                    </div>
                    <div className="xp-mono text-[9.5px] tracking-[0.12em] uppercase mt-0.5" style={{ color: t.isNew ? 'var(--xp-signal)' : 'var(--xp-ink-4)' }}>
                      {resolved ? 'ditutup' : t.isNew ? 'baru · ' + HEAT_LABEL[t.pressure] : HEAT_LABEL[t.pressure]}
                    </div>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </section>
  );
}

/* Stakeholders: people react. Mood is a ring, forecast is a ghost ring. */
export function Stakeholders({ people = [], forecast }) {
  return (
    <section aria-label="Pemangku kepentingan">
      <RailTitle>Orang-orang</RailTitle>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-3 pt-1">
        {people.map((p) => (
          <Person key={p.id} p={p} ghost={forecast?.moods?.[p.id]} />
        ))}
      </ul>
    </section>
  );
}

const moodColor = (m) => (m > 0.25 ? 'var(--xp-stable)' : m < -0.25 ? 'var(--xp-signal)' : m < -0.05 ? 'var(--xp-caution)' : 'var(--xp-ink-2)');
const moodWord = (m) => (m > 0.5 ? 'puas' : m > 0.2 ? 'condong' : m > -0.2 ? 'netral' : m > -0.5 ? 'gelisah' : 'marah');

export function Person({ p, ghost, size = 38 }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  const m = p.mood ?? 0;
  const frac = (m + 1) / 2;
  const g = ghost != null ? Math.max(-1, Math.min(1, m + ghost)) : null;
  const changed = p.prevMood != null && Math.abs(p.mood - p.prevMood) > 0.05;
  return (
    <li className="flex items-center gap-2.5 min-w-0">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--xp-line-2)" strokeWidth="2" fill="none" />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={moodColor(m)}
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
            initial={false}
            animate={{ strokeDasharray: `${c * frac} ${c}` }}
            transition={{ type: 'spring', stiffness: 60, damping: 14 }}
          />
          {g != null && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r + 3}
              stroke={moodColor(g)}
              strokeWidth="1"
              strokeDasharray="2 3"
              fill="none"
              style={{ strokeDasharray: `${(2 * Math.PI * (r + 3) * (g + 1)) / 2} ${2 * Math.PI * (r + 3)}` }}
            />
          )}
        </svg>
        <motion.span
          className="absolute inset-0 grid place-items-center xp-mono text-[10.5px] font-semibold"
          animate={changed ? { rotate: [0, -8, 8, 0] } : {}}
          transition={{ duration: 0.5 }}
          key={p.mood}
        >
          {p.initials}
        </motion.span>
      </div>
      <div className="min-w-0 leading-tight">
        <div className="text-[12.5px] font-semibold truncate">{p.name}</div>
        <div className="xp-mono text-[10px] truncate" style={{ color: ghost != null ? moodColor(g) : 'var(--xp-ink-3)' }}>
          {ghost != null ? `→ ${moodWord(g)}` : moodWord(m)}
        </div>
      </div>
    </li>
  );
}

/* The world keeps talking: low-priority ambient events. */
export function Feed({ feed = [] }) {
  return (
    <section aria-label="Kabar dunia" className="min-h-0 flex flex-col">
      <RailTitle>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full xp-breathe" style={{ background: 'var(--xp-stable)' }} />
          Kabar
        </span>
      </RailTitle>
      <ul className="space-y-2.5 overflow-y-auto xp-scroll pr-1 min-h-0" aria-live="polite">
        <AnimatePresence initial={false}>
          {feed.slice(0, 12).map((f, i) => (
            <motion.li
              key={f.id}
              layout
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: i === 0 ? 1 : Math.max(0.35, 0.85 - i * 0.08), y: 0 }}
              exit={{ opacity: 0 }}
              className="text-[12.5px] leading-snug"
            >
              <div className="flex items-center gap-1.5 xp-mono text-[9.5px] tracking-[0.1em] uppercase" style={{ color: 'var(--xp-ink-4)' }}>
                <span className="inline-block h-[5px] w-[5px] rounded-full" style={{ background: toneColor[f.tone] ?? 'var(--xp-ink-3)' }} />
                {f.t}
                {f.drift && Object.keys(f.drift).length > 0 && <span style={{ color: 'var(--xp-ink-3)' }}>· menggeser dunia</span>}
              </div>
              <div className="mt-0.5" style={{ color: 'var(--xp-ink-2)' }}>
                {f.text}
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        {!feed.length && (
          <li className="text-[12px] xp-serif italic" style={{ color: 'var(--xp-ink-3)' }}>
            Dunia sedang diam. Untuk sekarang.
          </li>
        )}
      </ul>
    </section>
  );
}
