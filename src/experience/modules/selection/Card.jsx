// PLATFORM · Selection — the cards. Content fills the words; the platform
// owns the paper, the medallion (glyph from the approved set), the impact
// arrows, the locked tape and the played stamp.

import { Lock } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { isGood } from './model';
import { Person as Figure } from '../../people/Person';

const SUITS = ['diamond', 'circle', 'triangle', 'square', 'hexagon', 'octagon'];
export const glyphOf = (o) => glyph(o.glyph ?? SUITS[o.index % SUITS.length]);

/** Up to three arrows: which vitals the card pushes, and how hard. */

/** An option that is a person (a patient on a bed, a candidate): 'patient' | 'person' | null. */
function personOf(o) {
  if (o.kind === 'person') return 'person';
  const k = `${o.kicker ?? ''}`;
  if (/\bbed\b|\bpasien\b|\d+\s*th\b/i.test(k)) return 'patient';
  if (/^(pak|bu|ibu|bapak|mbak|mas|oma|opa|nenek|kakek|dr\.?)\s/i.test(o.label ?? '')) return 'person';
  return null;
}
export function Arrows({ o, vitals, max = 3, dense }) {
  const items = vitals
    .map((v) => {
      const d = o.effects[v.id];
      if (!d) return null;
      const w = Math.abs(d) / (v.max - v.min || 1);
      return { id: v.id, label: v.label, up: d > 0, good: isGood(v, d), w };
    })
    .filter(Boolean)
    .sort((a, b) => b.w - a.w)
    .slice(0, max);
  if (!items.length) return null;
  return (
    <ul className={`${dense ? 'mt-1.5 pt-1.5' : 'mt-3 pt-2.5'} border-t space-y-0.5`} style={{ borderColor: 'var(--xp-paper-line)' }} aria-label="Arah dampak">
      {items.map((s) => (
        <li key={s.id} className="flex items-center justify-between gap-2 xp-mono text-[10.5px]">
          <span className="truncate" style={{ color: 'var(--xp-paper-ink-2)' }}>
            {s.label}
          </span>
          <span style={{ color: s.good ? '#0a7a4b' : '#c23a0c' }} aria-label={`${s.up ? 'naik' : 'turun'}${s.w > 0.12 ? ' tajam' : ''}`}>
            {(s.up ? '▲' : '▼').repeat(s.w > 0.2 ? 3 : s.w > 0.09 ? 2 : 1)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Full card face (hand). */
export function CardFace({ o, vitals, badge, onTable, compact }) {
  const G = glyphOf(o);
  return (
    <div className={`relative z-[1] flex h-full flex-col ${compact ? 'p-3' : 'p-3.5 sm:p-4'} ${onTable ? 'opacity-50' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="xp-mono text-[10px] tracking-[0.14em] uppercase leading-tight" style={{ color: 'var(--xp-paper-ink-3)' }}>
          {o.kicker}
        </span>
        {badge != null && (
          <span className="xp-kbd flex-none" style={{ color: 'var(--xp-paper-ink-2)' }}>
            {badge}
          </span>
        )}
      </div>
      <div className={`${compact ? 'mt-1.5' : 'mt-2'} flex items-start gap-2.5`}>
        {personOf(o) ? (
          <span className={`sel-medal ${compact ? 'h-9 w-9' : 'h-11 w-11'} flex-none -mt-0.5 overflow-hidden relative`}>
            <Figure who={{ id: o.id, name: o.label, role: o.kicker }} mood={personOf(o) === 'patient' ? -0.4 : 0.1} size={compact ? 36 : 44} round />
          </span>
        ) : (
          <span className={`sel-medal ${compact ? 'h-8 w-8' : 'h-9 w-9'} flex-none mt-0.5`}>
            <G className="h-4 w-4" strokeWidth={2.2} />
          </span>
        )}
        <h3 className={`${compact ? 'text-[16px]' : 'text-[18px] sm:text-[19px]'} font-extrabold leading-[1.02] tracking-[-0.01em]`} style={{ fontVariationSettings: "'wdth' 80" }}>
          {o.label}
        </h3>
      </div>
      {o.description && (
        <p className={`xp-serif ${compact ? 'mt-1.5 text-[12px] leading-[1.32] sel-clamp2' : 'mt-2 text-[13px] leading-[1.38]'}`} style={{ color: 'var(--xp-paper-ink-2)' }}>
          {o.description}
        </p>
      )}
      <div className="flex-1" />
      {!o.disabled && <Arrows o={o} vitals={vitals} max={compact ? 2 : 3} dense={compact} />}
      {o.tags.length > 0 && !compact && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {o.tags.map((t) => (
            <span key={t} className="xp-mono text-[9.5px] rounded px-1.5 py-0.5 border" style={{ borderColor: 'var(--xp-paper-line)', color: 'var(--xp-paper-ink-2)' }}>
              {t}
            </span>
          ))}
        </div>
      )}
      {o.disabled && (
        <p className={`mt-2 xp-mono text-[10px] leading-snug flex gap-1.5 ${compact ? 'sel-clamp2' : ''}`} style={{ color: '#8a5a00' }}>
          <Lock className="h-3 w-3 flex-none mt-[1px]" aria-hidden /> {o.disabled}
        </p>
      )}
      {onTable && (
        <span className="absolute inset-x-3 bottom-3 text-center xp-mono text-[10px] tracking-[0.2em] uppercase" style={{ color: 'var(--xp-paper-ink-2)' }}>
          di meja
        </span>
      )}
    </div>
  );
}

/** Compact face for a card lying in a slot. */
export function SlotFace({ o, vitals, rank, played, row }) {
  const G = glyphOf(o);
  return (
    <div className={`relative z-[1] h-full flex ${row ? 'items-center gap-3 px-3 py-2' : 'flex-col p-3'}`}>
      <div className={`flex items-center gap-2.5 ${row ? 'min-w-0 flex-1' : ''}`}>
        <span className={`sel-medal flex-none ${row ? 'h-8 w-8' : 'h-9 w-9'}`}>
          <G className="h-4 w-4" strokeWidth={2.2} />
        </span>
        <span className="min-w-0">
          <span className="block xp-mono text-[9.5px] tracking-[0.14em] uppercase truncate" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {rank != null ? `#${rank} · ` : ''}
            {o.kicker}
          </span>
          <span className="block text-[15px] sm:text-[16px] font-extrabold leading-[1.05] truncate" style={{ fontVariationSettings: "'wdth' 80" }}>
            {o.label}
          </span>
        </span>
      </div>
      {!row && <Arrows o={o} vitals={vitals} max={2} dense />}
      {played && <span className="sel-stamp wm-pop">Dimainkan</span>}
    </div>
  );
}
