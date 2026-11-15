// PLATFORM · Manual Assignment — presentational parts: role tokens, actor
// stations with load tubes, the fairness HUD. Content fills names and numbers;
// the platform owns the paper, the medallion shapes (person / bot / unit), the
// tube, the lamps and every colour.

import { motion } from 'framer-motion';
import { ArrowLeftRight, Lock, AlertTriangle } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { fmt, fairnessWord } from './model';
import { Person as Figure } from '../../people/Person';

/* ── a role / task token ───────────────────────────────────────────── */
export function Token({ m, p, chip, held, swapHint, warn, dragging, skipLayout, reduce, landed, onDown, onTap, where }) {
  const t = m.task[p.aid];
  const G = glyph(t.glyph);
  const part = p.load < t.load - 1e-9;
  const locked = m.locked.has(t.id);
  return (
    <motion.button
      type="button"
      layoutId={reduce || skipLayout ? undefined : `ma-${p.pid}`}
      data-drop={`piece:${p.pid}`}
      data-from={chip ? 'pool' : 'tray'}
      data-held={held ? 'true' : 'false'}
      data-locked={locked ? 'true' : 'false'}
      data-warn={warn ?? 'none'}
      data-testid={`token-${p.pid}`}
      className={`xp-paper ma-token ${chip ? 'ma-token-chip' : ''}`}
      initial={reduce ? false : { scale: 0.9, opacity: 0 }}
      animate={{ y: held ? -3 : 0, scale: held ? 1.03 : 1, opacity: dragging ? 0.28 : 1 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 32 }}
      onPointerDown={onDown}
      onClick={onTap}
      aria-pressed={held}
      aria-label={`${t.kicker ? `${t.kicker}: ` : ''}${t.label}, ${fmt(p.load)} ${m.unit}${part ? ' (bagian)' : ''}, ${where}.${locked ? ' Terkunci di tempatnya.' : held ? ' Sedang diangkat.' : ' Ketuk untuk mengangkat.'}${t.requires.length ? ` Butuh ${t.requires.join(', ')}.` : ''}`}
      disabled={landed}
      title={t.hint || undefined}
    >
      <G className="h-3.5 w-3.5 flex-none" aria-hidden style={{ color: 'var(--xp-paper-ink-2)' }} />
      <span className="min-w-0 flex-1 truncate">{t.label}</span>
      {part && <span className="ma-part">bagian</span>}
      {locked ? <Lock className="h-3 w-3 flex-none" aria-hidden /> : swapHint ? <ArrowLeftRight className="ma-swapico h-3 w-3 flex-none" aria-hidden /> : null}
      <span className="ma-weight xp-mono">{fmt(p.load)}</span>
    </motion.button>
  );
}

/* ── medallion: shape = kind (platform), glyph = content ──────────── */
export function Medallion({ a, status, bob, size = 40 }) {
  const G = glyph(a.glyph);
  const person = a.kind === 'person' || (!a.kind && !/truck|van|cpu|bot|server|drone|ship|container/.test(a.glyph ?? ''));
  // a person is drawn as one (their mood follows their load); bots and units keep their glyph
  const mood = status === 'over' ? -0.6 : status === 'full' ? 0.2 : status === 'ok' ? 0.35 : 0.1;
  return (
    <span className={`ma-medal ${bob ? 'wm-bob' : ''}`} data-kind={a.kind} data-s={status} style={{ width: size, height: size }} aria-hidden>
      {person ? (
        <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center">
          <Figure who={{ id: a.id, name: a.name, role: a.role }} mood={mood} size={size} round />
        </span>
      ) : (
        <G style={{ width: size * 0.45, height: size * 0.45 }} />
      )}
      <span className="ma-lamp" data-s={status} />
    </span>
  );
}

/* ── the load tube: stacked blocks, capacity line, spill, ghost ───── */
export function LoadTube({ cap, load, pvLoad, status, blocks, compact }) {
  const S = Math.max(cap * 1.35, load, pvLoad ?? 0, 1);
  const pc = (x) => `${(x / S) * 100}%`;
  let x = 0;
  return (
    <div className={`ma-tube ${compact ? 'ma-tube-sm' : ''}`} data-s={status} role="img" aria-label={`Beban ${fmt(load)} dari ${fmt(cap)}${pvLoad != null && Math.abs(pvLoad - load) > 1e-9 ? `, akan menjadi ${fmt(pvLoad)}` : ''}`}>
      {blocks.map((b) => {
        const left = x;
        x += b.load;
        return <span key={b.pid} className="ma-block" style={{ left: `calc(${pc(left)} + 1px)`, width: `calc(${pc(b.load)} - 2px)` }} />;
      })}
      {load > cap + 1e-9 && <span className="ma-spill" style={{ left: pc(cap), width: pc(load - cap) }} />}
      {pvLoad != null && pvLoad > load + 1e-9 && <span className="ma-ghost-add" style={{ left: pc(load), width: pc(pvLoad - load) }} />}
      {pvLoad != null && pvLoad < load - 1e-9 && <span className="ma-ghost-cut" style={{ left: pc(pvLoad), width: pc(load - pvLoad) }} />}
      <span className="ma-capline" style={{ left: `calc(${pc(cap)} - 1px)` }} />
    </div>
  );
}

/* ── fit badge shown on every station while a token is lifted ──────── */
export function FitBadge({ fit, cap, unit }) {
  if (!fit) return null;
  if (fit.kind === 'home') return <span className="ma-fit" data-k="home">asal</span>;
  if (fit.kind === 'reject')
    return (
      <span className="ma-fit" data-k="reject" title={fit.text}>
        <Lock className="h-2.5 w-2.5" aria-hidden /> ditolak
      </span>
    );
  const txt = fit.kind === 'over' ? `lebih +${fmt(fit.load - cap)}` : `${fit.kind === 'full' ? 'pas' : 'muat'} ${fmt(fit.load)}/${fmt(cap)}`;
  return (
    <span className="ma-fit" data-k={fit.soft ? 'soft' : fit.kind} title={fit.soft || undefined}>
      {fit.soft && <AlertTriangle className="h-2.5 w-2.5" aria-hidden />}
      {txt}
      <span className="sr-only"> {unit}</span>
    </span>
  );
}

/* ── HUD: skyline of every station + fairness level + counters ────── */
export function Hud({ m, d, pv, counts, compact }) {
  const f = d.fairness;
  const pf = pv ? pv.fairness : null;
  const showPf = pv && pf != null && f != null ? Math.round(pf * 100) !== Math.round(f * 100) : pv && pf != null && f == null;
  const hardN = d.hard.length;
  const softN = d.violations.length - hardN;
  const top = 1.5;
  return (
    <div className={`ma-hud ${compact ? 'ma-hud-sm' : ''}`}>
      <div className="ma-sky" aria-hidden>
        {m.actors.map((a) => {
          const s = d.stats[a.id];
          const u = Math.min(top, s.util);
          const pu = pv ? Math.min(top, pv.stats[a.id].util) : null;
          return (
            <span key={a.id} className="ma-sky-col">
              <span className="ma-sky-bar" data-s={s.status} style={{ height: `${(u / top) * 100}%` }} />
              {pu != null && Math.abs(pu - u) > 1e-9 && <span className="ma-sky-ghost" style={{ height: `${(pu / top) * 100}%` }} />}
            </span>
          );
        })}
        <span className="ma-sky-cap" style={{ bottom: `${(1 / top) * 100}%` }} />
      </div>
      <div className="min-w-0">
        <div className="ma-zone">Keadilan beban</div>
        <div className="flex items-baseline gap-2 mt-0.5">
          <span className="xp-mono text-[22px] leading-none" style={{ color: f == null ? 'var(--xp-ink-3)' : f >= 0.9 ? 'var(--xp-stable)' : f >= 0.75 ? 'var(--xp-caution)' : 'var(--xp-signal)' }}>
            {f == null ? '—' : `${Math.round(f * 100)}%`}
          </span>
          {showPf && (
            <span className="xp-mono text-[13px]" style={{ color: 'var(--xp-info)' }}>
              → {Math.round(pf * 100)}%
            </span>
          )}
          <span className="text-[11.5px] truncate" style={{ color: 'var(--xp-ink-3)' }}>
            {fairnessWord(showPf ? pf : f)}
          </span>
        </div>
        <div className="ma-level mt-1.5" aria-hidden>
          <span className="ma-level-fill" style={{ width: `${(f ?? 0) * 100}%` }} />
          {showPf && <span className="ma-level-ghost" style={{ left: `${pf * 100}%` }} />}
          {m.fairnessMin != null && <span className="ma-level-target" style={{ left: `${m.fairnessMin * 100}%` }} />}
        </div>
      </div>
      <div className="ma-counts">
        <Count label="Belum dibagi" n={d.pool.length} tone={d.pool.length && m.requireAll ? 'warn' : null} />
        <Count label="Kelebihan" n={d.over.length} tone={d.over.length ? 'bad' : null} />
        <Count label="Pelanggaran" n={hardN + softN} tone={hardN ? 'bad' : softN ? 'warn' : null} />
        <Count label="Tukar" n={counts.swaps} />
      </div>
    </div>
  );
}

function Count({ label, n, tone }) {
  const c = tone === 'bad' ? 'var(--xp-signal)' : tone === 'warn' ? 'var(--xp-caution)' : n ? 'var(--xp-ink)' : 'var(--xp-ink-3)';
  return (
    <div className="leading-tight min-w-0">
      <div className="ma-zone truncate" style={{ letterSpacing: '0.16em' }}>
        {label}
      </div>
      <div className="xp-mono text-[17px] mt-0.5" style={{ color: c }}>
        {n}
      </div>
    </div>
  );
}
