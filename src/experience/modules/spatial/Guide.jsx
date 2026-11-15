// PLATFORM · spatial: making the field readable at first sight.
//
// FieldPrimer  — the start card: three pictures (who is who, how to order,
//                the compass) instead of a wall of rules; the rules fold away.
// nextMove     — reads the board and names ONE move worth making now: a rival
//                heading for a place you hold, or the best place an idle unit
//                of yours could take, with what it gains and how long it takes.
// GuideArrow   — that move drawn on the map (from the unit to the place).
// NextMoveCard — that move in words, with "do it" and "skip".
// The guide never plays for you: it shows one good option and how dragging
// works; the player can always ignore it and drag anything anywhere.

import { motion } from 'framer-motion';
import { AlertTriangle, ArrowRight, Compass, Hand, Play, Sparkles } from 'lucide-react';
import { opsFor, previewRoute } from './engine';
import { clockLabel } from '../kit/Hud';
import { useReadAloud } from '../../voice/useVoice';

const busy = (u) => u.dead || u.leg || u.airTo || u.task || (u.route?.length ?? 0) > 0;
const GAIN_KINDS = ['capture', 'partner', 'build', 'attack'];

/** One move worth making now, or null. Cheap enough to run every few ticks. */
export function nextMove(pack, s, intents, skip = new Set()) {
  const idle = Object.values(s.units).filter((u) => u.side === 'player' && !busy(u));
  if (!idle.length) return null;
  const reach = (u, siteId) => previewRoute(pack, s, u.id, siteId)?.ticks;

  // 1 · a rival is heading for something you hold: who can get there to defend it
  for (const e of intents) {
    const site = s.sites[e.intent.target];
    if (!site || site.owner !== 'player') continue;
    let best = null;
    for (const u of idle) {
      const ops = opsFor(pack, s, u.id, site.id).filter((o) => o.afford && (o.kind === 'defend' || o.kind === 'attack'));
      if (!ops.length) continue;
      const eta = u.at === site.id ? 0 : reach(u, site.id);
      if (eta == null) continue;
      if (!best || eta < best.eta) best = { unit: u, op: ops.find((o) => o.kind === 'defend') ?? ops[0], eta };
    }
    if (!best) continue;
    const key = `threat:${e.id}:${site.id}`;
    if (skip.has(key)) continue;
    return { key, kind: 'threat', site, enemy: e, enemyEta: reach(e, site.id), ...best };
  }

  // 2 · the best place an idle unit could take, by gain per day of travel and work
  let best = null;
  for (const u of idle) {
    for (const site of Object.values(s.sites)) {
      if (site.owner === 'player') continue;
      const op = opsFor(pack, s, u.id, site.id).find((o) => o.afford && GAIN_KINDS.includes(o.kind));
      if (!op) continue;
      const eta = reach(u, site.id);
      if (eta == null) continue;
      const gain = op.forecast?.share ?? 0;
      const score = (gain > 0 ? gain : 0.004 * (site.value ?? 1)) / (eta + (op.duration ?? 6) + 4);
      const key = `chance:${u.id}:${site.id}`;
      if (skip.has(key)) continue;
      if (!best || score > best.score) best = { key, kind: 'chance', unit: u, site, op, eta, gain, score };
    }
  }
  return best;
}

const pct = (x) => `${Math.round(x * 100)}%`;
function placeState(pack, site) {
  if (site.kind === 'slot' && !site.owner) return 'lahan kosong';
  if (!site.owner) return 'bebas';
  if (site.owner === 'npc') return `dipegang ${pack.sides?.npc?.label?.toLowerCase() ?? 'pihak netral'}`;
  if (site.owner === 'enemy') return `milik ${pack.sides?.enemy?.label ?? 'lawan'}`;
  return 'milikmu';
}

/** The move in words: what, why, how long; one tap to do it, one to skip. */
export function NextMoveCard({ move, pack, s, onDo, onSkip, onOff }) {
  if (!move) return null;
  const threat = move.kind === 'threat';
  const when = (dt) => clockLabel(pack.clock, Math.round(s.t + dt));
  const score = pack.vocab?.score?.toLowerCase() ?? 'kendali';
  const tone = threat ? '#ffb347' : 'var(--side-player)';
  return (
    // centred by the wrapper (an animated transform would override a translate class)
    <div className="absolute inset-x-0 bottom-2 sm:bottom-auto sm:top-[68px] z-20 flex justify-center px-2 pointer-events-none">
    <motion.div
      key={move.key}
      className="w-[min(440px,100%)] pointer-events-auto"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="rounded-[14px] border px-3.5 py-3 shadow-2xl" style={{ background: 'rgba(14,14,13,0.94)', borderColor: tone, backdropFilter: 'blur(4px)' }}>
        <div className="flex items-center gap-2">
          <span className="grid place-items-center h-6 w-6 rounded-full shrink-0" style={{ background: tone, color: '#14110c' }}>
            {threat ? <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.6} /> : <Compass className="h-3.5 w-3.5" strokeWidth={2.6} />}
          </span>
          <span className="xp-kicker" style={{ color: tone }}>
            {threat ? 'Ancaman' : 'Langkah bagus sekarang'}
          </span>
          <button type="button" className="ml-auto xp-mono text-[10px] opacity-60 hover:opacity-100" onClick={onOff} title="Matikan kompas (tombol kompas di kanan bawah menyalakannya lagi)">
            matikan kompas
          </button>
        </div>
        <div className="mt-1.5 text-[15px] font-semibold leading-snug">
          {threat ? (
            <>
              {move.enemy.name} menuju <span style={{ color: tone }}>{move.site.name}</span>
              {move.enemyEta != null ? <span className="font-normal" style={{ color: 'var(--xp-ink-2)' }}>, tiba sekitar {when(move.enemyEta)}</span> : null}.
            </>
          ) : (
            <>
              <span style={{ color: tone }}>{move.site.name}</span> {placeState(pack, move.site)}
              {move.gain > 0.002 ? (
                <span className="font-normal" style={{ color: 'var(--xp-ink-2)' }}>
                  {' '}
                  · +{pct(move.gain)} {score} kalau kamu {move.op.label.toLowerCase()} di sana
                </span>
              ) : null}
              .
            </>
          )}
        </div>
        <div className="mt-1 text-[12.5px] leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
          {move.unit.name} bisa {move.op.label.toLowerCase()}
          {move.eta > 0 ? `, sampai sekitar ${when(move.eta)}` : ' di tempat'}
          {move.op.cost ? ` · biaya ${move.op.cost} ${pack.vocab?.resourceUnit ?? ''}` : ''}.
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <button type="button" className="xp-btn xp-btn-solid h-9 px-3.5 text-[13px]" onClick={onDo}>
            {move.op.label} <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button type="button" className="xp-btn xp-btn-ghost h-9 px-3 text-[12.5px]" onClick={onSkip}>
            Lewati
          </button>
          <span className="ml-auto hidden sm:inline-flex items-center gap-1 xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>
            <Hand className="h-3 w-3" /> atau seret sendiri
          </span>
        </div>
      </div>
    </motion.div>
    </div>
  );
}

/** The move on the map: a dashed arc from the unit to the place, the place ringed. */
export function GuideArrow({ move, from, k = 1 }) {
  if (!move || !from) return null;
  const to = move.site.pos;
  const threat = move.kind === 'threat';
  const c = threat ? '#ffb347' : '#8fd3ff';
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - Math.min(120, Math.hypot(to.x - from.x, to.y - from.y) * 0.25);
  const d = `M${from.x},${from.y} Q${mx},${my} ${to.x},${to.y}`;
  const ang = Math.atan2(to.y - my, to.x - mx);
  const ah = 13 * k;
  return (
    <g pointerEvents="none">
      <path d={d} fill="none" stroke="rgba(10,10,9,0.55)" strokeWidth={7 * k} strokeLinecap="round" />
      <path d={d} fill="none" stroke={c} strokeWidth={3.2 * k} strokeDasharray={`${10 * k} ${8 * k}`} strokeLinecap="round" className="th-guide-flow" />
      <path
        d={`M${to.x - Math.cos(ang) * 30 * k},${to.y - Math.sin(ang) * 30 * k} l${-Math.cos(ang - 0.5) * ah},${-Math.sin(ang - 0.5) * ah} M${to.x - Math.cos(ang) * 30 * k},${to.y - Math.sin(ang) * 30 * k} l${-Math.cos(ang + 0.5) * ah},${-Math.sin(ang + 0.5) * ah}`}
        stroke={c}
        strokeWidth={3.2 * k}
        strokeLinecap="round"
      />
      <ellipse cx={to.x} cy={to.y} rx={46 * k} ry={24 * k} fill="none" stroke={c} strokeWidth={2.4 * k} className="th-pulse" />
      <circle cx={from.x} cy={from.y} r={16 * k} fill="none" stroke={c} strokeWidth={2 * k} className="th-pulse" />
    </g>
  );
}

/** The start card: the mission, then three pictures; the full rules fold away. */
export function FieldPrimer({ pack, onStart, tips = [], note }) {
  const me = pack.sides?.player?.label ?? 'Kamu';
  const them = pack.sides?.enemy?.label ?? 'Lawan';
  const unit = pack.vocab?.unit?.toLowerCase() ?? 'unit';
  const site = pack.vocab?.site?.toLowerCase() ?? 'titik';
  useReadAloud([pack.brief, `${me} adalah kamu, warna biru. ${them} adalah lawan, warna jingga.`, `Seret ${unit}mu ke sebuah ${site}.`, 'Kompas menunjuk satu langkah bagus saat ini.']);
  return (
    <motion.div className="absolute inset-0 z-40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0" style={{ background: 'rgba(8,8,7,0.6)' }} />
      <div className="absolute inset-0 flex justify-center p-3 overflow-y-auto xp-noscroll">
        <motion.div
          className="w-[min(560px,100%)] rounded-[16px] border p-5 my-auto"
          style={{ background: 'rgba(14,14,13,0.98)', borderColor: 'var(--xp-line-2)' }}
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.12 }}
        >
          <div className="xp-kicker text-center">{pack.kicker ?? 'Dunia dijeda'}</div>
          <p className="xp-serif text-[19px] leading-snug mt-2 text-center">{pack.mission}</p>
          {pack.brief && (
            <p className="text-[13px] leading-relaxed mt-2 text-center" style={{ color: 'var(--xp-ink-3)' }}>
              {pack.brief}
            </p>
          )}

          <ol className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <Step n="1" title="Warna = siapa">
              <svg viewBox="0 0 150 60" className="w-full h-[54px]" aria-hidden>
                <Ring x={28} c="var(--side-player)" />
                <Ring x={75} c="var(--side-enemy)" />
                <Ring x={122} c="rgba(237,232,221,0.45)" dashed />
              </svg>
              <div className="grid grid-cols-3 text-[10.5px] leading-tight text-center -mt-1">
                <span style={{ color: 'var(--side-player)' }}>
                  {me}
                  <br />
                  (kamu)
                </span>
                <span style={{ color: 'var(--side-enemy)' }}>
                  {them}
                  <br />
                  (lawan)
                </span>
                <span style={{ color: 'var(--xp-ink-3)' }}>
                  bebas
                  <br />
                  (rebut)
                </span>
              </div>
            </Step>
            <Step n="2" title={`Seret ${unit} ke ${site}`}>
              <svg viewBox="0 0 150 60" className="w-full h-[54px]" aria-hidden>
                <rect x="8" y="20" width="34" height="22" rx="6" fill="var(--side-player)" opacity="0.9" />
                <path d="M46,31 Q80,6 112,28" fill="none" stroke="#8fd3ff" strokeWidth="2.6" strokeDasharray="6 5" className="th-guide-flow" />
                <path d="M104,22 l9,6 l-10,4" fill="none" stroke="#8fd3ff" strokeWidth="2.6" strokeLinecap="round" />
                <ellipse cx="126" cy="36" rx="18" ry="9" fill="none" stroke="rgba(237,232,221,0.6)" strokeWidth="2" />
                <rect x="119" y="22" width="6" height="12" fill="#c9bfae" />
                <rect x="127" y="18" width="7" height="16" fill="#b5ab99" />
              </svg>
              <p className="text-[10.5px] leading-snug text-center -mt-1" style={{ color: 'var(--xp-ink-3)' }}>
                lepas, lalu pilih yang dilakukan di sana
              </p>
            </Step>
            <Step n="3" title="Ikuti kompas">
              <div className="h-[54px] grid place-items-center">
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: 'rgba(143,211,255,0.14)', color: '#8fd3ff', border: '1px solid #8fd3ff' }}>
                  <Compass className="h-3.5 w-3.5" /> langkah bagus sekarang
                </span>
              </div>
              <p className="text-[10.5px] leading-snug text-center -mt-1" style={{ color: 'var(--xp-ink-3)' }}>
                satu saran tiap kali; ambil atau abaikan
              </p>
            </Step>
          </ol>

          {(tips.length > 0 || note) && (
            <details className="mt-3 text-[12.5px]" style={{ color: 'var(--xp-ink-2)' }}>
              <summary className="cursor-pointer xp-mono text-[10.5px] tracking-[0.08em] text-center" style={{ color: 'var(--xp-ink-3)' }}>
                <Sparkles className="inline h-3 w-3 -mt-0.5" /> aturan lengkap (opsional)
              </summary>
              <ul className="mt-2 space-y-1.5">
                {tips.map((t) => (
                  <li key={t.k}>
                    <b style={{ color: 'var(--xp-ink)' }}>{t.k}.</b> {t.v}
                  </li>
                ))}
                {note && <li style={{ color: 'var(--xp-ink-3)' }}>{note}</li>}
              </ul>
            </details>
          )}

          <div className="mt-4 flex justify-center">
            <button type="button" autoFocus className="xp-btn xp-btn-solid h-12 px-6 text-[15px]" onClick={onStart}>
              <Play className="h-4 w-4" /> Jalankan waktu
            </button>
          </div>
          <p className="xp-mono text-[10px] mt-2 text-center" style={{ color: 'var(--xp-ink-4, var(--xp-ink-3))' }}>
            spasi = jeda · 1–3 = kecepatan · waktu bisa dijeda kapan saja untuk berpikir
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}

function Step({ n, title, children }) {
  return (
    <li className="rounded-[12px] border px-2.5 pt-2 pb-2.5" style={{ borderColor: 'var(--xp-line-2)', background: 'var(--xp-bg-2)' }}>
      <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
        <span className="grid place-items-center h-5 w-5 rounded-full xp-mono text-[10.5px]" style={{ background: 'var(--xp-ink)', color: 'var(--xp-bg)' }}>
          {n}
        </span>
        {title}
      </div>
      {children}
    </li>
  );
}

function Ring({ x, c, dashed }) {
  return (
    <g transform={`translate(${x} 34)`}>
      <ellipse rx="20" ry="10" fill="none" stroke={c} strokeWidth="5" strokeOpacity="0.25" />
      <ellipse rx="20" ry="10" fill="none" stroke={c} strokeWidth="1.8" strokeDasharray={dashed ? '4 3' : undefined} />
      <rect x="-9" y="-12" width="7" height="12" fill="#c9bfae" />
      <rect x="0" y="-16" width="8" height="16" fill="#b5ab99" />
    </g>
  );
}
