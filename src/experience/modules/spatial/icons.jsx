// PLATFORM · Handcrafted Swiss / Architectural Cartographic Icon System.
//
// Strict 24×24 optical grid ([2, 22] live area), duotone structural planes
// (solid primary + translucent secondary facet at 0.22–0.28 opacity) paired
// with crisp architectural strokes (square caps, miter joins where fitting).
// Works identically in HTML (`className="h-4 w-4"`) and nested inside `<svg>`
// (`x`, `y`, `width`, `height`, `color`).
//
// Domain-agnostic: content packs pick glyph keys or op kinds; unforeseen keys
// gracefully fall back to the shared kit glyph registry.

import { glyph as fallbackGlyph } from '../kit/glyphs';

function mkIcon(displayName, renderBody) {
  function Icon({ className, size, width, height, x, y, color, style, strokeWidth = 1.75, ...rest }) {
    const isNested = x != null || y != null;
    const w = width ?? size ?? (isNested ? 14 : undefined);
    const h = height ?? size ?? (isNested ? 14 : undefined);
    const mergedStyle = color ? { color, ...style } : style;
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        width={w}
        height={h}
        x={x}
        y={y}
        color={color}
        style={mergedStyle}
        className={className}
        aria-hidden={rest['aria-label'] ? undefined : true}
        {...rest}
      >
        {renderBody(strokeWidth)}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

// ── Operation & Action Icons ───────────────────────────────────────────────

/** Capture / Claim — angled architectural pennant monolith on baseplate. */
export const ClaimIcon = mkIcon('ClaimIcon', (sw) => (
  <>
    <path d="M7 4h11l-3 4.5L18 13H7V4Z" fill="currentColor" fillOpacity="0.26" />
    <path d="M7 4h11l-3 4.5L18 13H7" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M7 3v16.5" stroke="currentColor" strokeWidth={sw + 0.15} strokeLinecap="square" />
    <path d="M4 20h6.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

/** Partner / Accord — interlocking chamfered hexagonal links. */
export const AccordIcon = mkIcon('AccordIcon', (sw) => (
  <>
    <path d="M8 6.5l4-2.2 4 2.2v4.6l-4 2.2-4-2.2V6.5Z" fill="currentColor" fillOpacity="0.26" />
    <path d="M3.5 9.5L8 7l4.5 2.5v5L8 17l-4.5-2.5v-5Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M11.5 9.5L16 7l4.5 2.5v5L16 17l-4.5-2.5v-5Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
  </>
));

/** Build / Construct — isometric foundation block with rising vertical datum. */
export const ConstructIcon = mkIcon('ConstructIcon', (sw) => (
  <>
    <path d="M12 10.5L20 14.5 12 18.5 4 14.5l8-4Z" fill="currentColor" fillOpacity="0.28" />
    <path d="M4 14.5v3.5l8 4 8-4v-3.5" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 10.5l8 4-8 4-8-4 8-4Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 14.5V4M9.5 6.5L12 4l2.5 2.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Attack / Strike — razor tactical chevron piercing a split target arc. */
export const StrikeIcon = mkIcon('StrikeIcon', (sw) => (
  <>
    <path d="M4.5 12L14 7.5l-2.4 4.5L14 16.5 4.5 12Z" fill="currentColor" />
    <path d="M15.5 5.2A8 8 0 0 1 20 12a8 8 0 0 1-4.5 6.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M12 12h7.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

/** Signal Disrupt / Jamming — concentric wave arcs split by a clean cut. */
export const SignalDisruptIcon = mkIcon('SignalDisruptIcon', (sw) => (
  <>
    <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" fill="currentColor" />
    <path d="M7.5 16.5a6.4 6.4 0 0 1 0-9M16.5 7.5a6.4 6.4 0 0 1 0 9" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M4.5 19.5a10.6 10.6 0 0 1 0-15M19.5 4.5a10.6 10.6 0 0 1 0 15" stroke="currentColor" strokeWidth={sw} strokeOpacity="0.45" strokeLinecap="square" />
    <path d="M5 19L19 5" stroke="currentColor" strokeWidth={sw + 0.15} strokeLinecap="square" />
  </>
));

/** Defend / Fortify — faceted architectural bastion crest. */
export const FortifyIcon = mkIcon('FortifyIcon', (sw) => (
  <>
    <path d="M12 3l7.5 2.8v6.1L12 20.5 4.5 11.9V5.8L12 3Z" fill="currentColor" fillOpacity="0.22" />
    <path d="M12 3l7.5 2.8v6.1L12 20.5 4.5 11.9V5.8L12 3Z" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M8.5 10.5L12 13.8l3.5-3.3" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Repair / Restore — calibrated octagonal frame with structural plus core. */
export const RestoreIcon = mkIcon('RestoreIcon', (sw) => (
  <>
    <path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3l4.8-4.8Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 8v8M8 12h8" stroke="currentColor" strokeWidth={sw + 0.2} strokeLinecap="square" />
  </>
));

/** Scout / Recon — precision optical aperture & focal lens (zero sparkles). */
export const ReconIcon = mkIcon('ReconIcon', (sw) => (
  <>
    <path d="M3 12c2.5-4.3 5.7-6.5 9-6.5s6.5 2.2 9 6.5c-2.5 4.3-5.7 6.5-9 6.5S5.5 16.3 3 12Z" fill="currentColor" fillOpacity="0.16" />
    <path d="M3.5 9V5.5H7M17 5.5h3.5V9M20.5 15v3.5H17M7 18.5H3.5V15" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth={sw} />
    <rect x="10.8" y="10.8" width="2.4" height="2.4" fill="currentColor" />
  </>
));

/** Collect / Extract — stacked geometric tally ingots with upward arrow. */
export const ExtractIcon = mkIcon('ExtractIcon', (sw) => (
  <>
    <rect x="4" y="16" width="16" height="3.2" fill="currentColor" />
    <rect x="6" y="11.5" width="12" height="2.8" fill="currentColor" fillOpacity="0.45" />
    <path d="M12 3.5v6M8.8 6.8L12 3.5l3.2 3.3" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

// ── Tactical Instrument & HUD Icons ────────────────────────────────────────

/** Universal resource reserve icon (works for currency, kWh power, abstract supply). */
export const ReserveIcon = mkIcon('ReserveIcon', (sw) => (
  <>
    <path d="M4 15.5h16V19H4v-3.5Z" fill="currentColor" />
    <path d="M4 10.2h11.5v3.4H4v-3.4Z" fill="currentColor" fillOpacity="0.58" />
    <path d="M4 5h7.2v3.3H4V5Z" fill="currentColor" fillOpacity="0.28" />
    <path d="M17.2 5H20v8.6h-2.8V5Z" stroke="currentColor" strokeWidth={sw - 0.25} strokeLinejoin="miter" />
  </>
));

/** Automation / doctrine loop icon (replaces generic gear & lightning bolt). */
export const AutoLoopIcon = mkIcon('AutoLoopIcon', (sw) => (
  <>
    <path d="M6.2 7.5H15l3.2 3.2v1.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M17.8 16.5H9L5.8 13.3v-1.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M13 4.8l3.2 2.7L13 10.2" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M11 19.2l-3.2-2.7L11 13.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Precision open 4-corner targeting reticle. */
export const ReticleIcon = mkIcon('ReticleIcon', (sw) => (
  <>
    <path d="M4 8.5V4h4.5M15.5 4H20v4.5M20 15.5V20h-4.5M8.5 20H4v-4.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M12 7v2.4M12 14.6V17M7 12h2.4M14.6 12H17" stroke="currentColor" strokeWidth={sw - 0.25} strokeLinecap="square" />
    <rect x="10.9" y="10.9" width="2.2" height="2.2" fill="currentColor" />
  </>
));

/** Vector waypoint move-only icon. */
export const WaypointIcon = mkIcon('WaypointIcon', (sw) => (
  <>
    <rect x="3.5" y="14.5" width="4.5" height="4.5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth={sw - 0.15} />
    <path d="M8.5 14.8l9.8-8.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M12.8 5.5H19v6.2" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Deployment drop chevron into open landing bracket. */
export const DeployIcon = mkIcon('DeployIcon', (sw) => (
  <>
    <path d="M12 3.5v10.2M8.2 10l3.8 3.9 3.8-3.9" stroke="currentColor" strokeWidth={sw + 0.15} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M4 15v4.5h16V15" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Parallel opposing horizontal unit-swap arrows. */
export const SwapIcon = mkIcon('SwapIcon', (sw) => (
  <>
    <path d="M4.5 9h14l-3.5-3.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M19.5 15h-14l3.5 3.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

/** Chamfered warning diamond with solid exclamation bar. */
export const AlertDiamondIcon = mkIcon('AlertDiamondIcon', (sw) => (
  <>
    <path d="M12 2.8l9.2 9.2-9.2 9.2L2.8 12 12 2.8Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="11" y="7.2" width="2" height="6.2" fill="currentColor" />
    <rect x="11" y="15.1" width="2" height="2" fill="currentColor" />
  </>
));

/** Sharp faceted 4-point cartographic compass star (replaces Unicode star). */
export const ObjectiveMark = mkIcon('ObjectiveMark', () => (
  <>
    <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6L12 2Z" fill="currentColor" />
    <path d="M12 2l2.6 7.4L22 12l-10 0V2Z" fill="#ffffff" fillOpacity="0.28" />
  </>
));

/** Directional chevron rotated smoothly to arbitrary angle (0° = right). */
export function DirectionArrow({ angle = 0, className, size, color, style }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      width={size}
      height={size}
      color={color}
      style={color ? { color, ...style } : style}
      className={className}
      aria-hidden
    >
      <g transform={`rotate(${angle} 12 12)`}>
        <path d="M4 12h13.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
        <path d="M12.5 6.5L19.5 12l-7 5.5v-11Z" fill="currentColor" />
      </g>
    </svg>
  );
}

/** Crisp geometric diamond value pips for HTML headers (replaces Unicode ◆). */
export function TierPips({ count = 1, size = 7, color = '#ffd27d', className = '' }) {
  const n = Math.max(0, Math.min(3, count));
  if (!n) return null;
  const step = size + 3;
  const w = n * step - 3 + 2;
  const h = size + 2;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className={`inline-block shrink-0 ${className}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => {
        const cx = 1 + size / 2 + i * step;
        const cy = h / 2;
        const r = size / 2;
        return <path key={i} d={`M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z`} fill={color} />;
      })}
    </svg>
  );
}

/** Miniature faction token swatch matching on-map geometry (replaces ● / ○). */
export function FactionSwatch({ side = 'free', size = 9, className = '' }) {
  const col =
    side === 'player'
      ? 'var(--side-player)'
      : side === 'enemy'
        ? 'var(--side-enemy)'
        : side === 'npc'
          ? 'var(--side-npc)'
          : 'var(--side-free)';
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" className={`inline-block shrink-0 ${className}`} aria-hidden>
      {side === 'player' && (
        <>
          <circle cx="6" cy="6" r="4.4" fill={col} fillOpacity="0.28" stroke={col} strokeWidth="1.6" />
          <circle cx="6" cy="6" r="1.5" fill={col} />
        </>
      )}
      {side === 'enemy' && (
        <>
          <path d="M6 1.2L10.8 6 6 10.8 1.2 6 6 1.2Z" fill={col} fillOpacity="0.28" stroke={col} strokeWidth="1.5" />
          <rect x="4.8" y="4.8" width="2.4" height="2.4" transform="rotate(45 6 6)" fill={col} />
        </>
      )}
      {side === 'npc' && <rect x="2.1" y="2.1" width="7.8" height="7.8" fill={col} fillOpacity="0.26" stroke={col} strokeWidth="1.5" />}
      {side !== 'player' && side !== 'enemy' && side !== 'npc' && (
        <circle cx="6" cy="6" r="4.2" fill="none" stroke={col} strokeOpacity="0.72" strokeWidth="1.4" />
      )}
    </svg>
  );
}

// ── Map & Shell Controls ───────────────────────────────────────────────────

export const LayersIcon = mkIcon('LayersIcon', (sw) => (
  <>
    <path d="M12 3.5l8.5 4.2-8.5 4.3-8.5-4.3L12 3.5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M3.5 12.2l8.5 4.3 8.5-4.3" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M3.5 16.5l8.5 4.2 8.5-4.2" stroke="currentColor" strokeWidth={sw} strokeOpacity="0.6" strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

export const BeaconToggleIcon = mkIcon('BeaconToggleIcon', (sw) => (
  <>
    <path d="M12 3l6.5 6.5L12 16 5.5 9.5 12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="10.7" y="8.2" width="2.6" height="2.6" transform="rotate(45 12 9.5)" fill="currentColor" />
    <path d="M12 16v4.5M8 20.5h8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

export const ZoomInIcon = mkIcon('ZoomInIcon', (sw) => (
  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" />
));

export const ZoomOutIcon = mkIcon('ZoomOutIcon', (sw) => (
  <path d="M5 12h14" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" />
));

export const FitViewIcon = mkIcon('FitViewIcon', (sw) => (
  <>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <rect x="9.5" y="9.5" width="5" height="5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth={sw - 0.35} />
  </>
));

export const PlayIcon = mkIcon('PlayIcon', () => (
  <path d="M7 4.5l12.5 7.5L7 19.5v-15Z" fill="currentColor" />
));

export const PauseIcon = mkIcon('PauseIcon', () => (
  <>
    <rect x="6.5" y="5" width="3.8" height="14" fill="currentColor" />
    <rect x="13.7" y="5" width="3.8" height="14" fill="currentColor" />
  </>
));

export const SunIcon = mkIcon('SunIcon', (sw) => (
  <>
    <rect x="8.5" y="8.5" width="7" height="7" transform="rotate(45 12 12)" fill="currentColor" />
    <path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

export const MoonIcon = mkIcon('MoonIcon', () => (
  <path d="M19.2 14.4A7.6 7.6 0 0 1 9.6 4.8 7.8 7.8 0 1 0 19.2 14.4Z" fill="currentColor" />
));

export const InfoIcon = mkIcon('InfoIcon', (sw) => (
  <>
    <path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3l4.8-4.8Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="11" y="7" width="2" height="2" fill="currentColor" />
    <rect x="11" y="10.8" width="2" height="6.2" fill="currentColor" />
  </>
));

export const CloseIcon = mkIcon('CloseIcon', (sw) => (
  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" />
));

export const ChevronRightIcon = mkIcon('ChevronRightIcon', (sw) => (
  <path d="M9 5.5l6.5 6.5L9 18.5" stroke="currentColor" strokeWidth={sw + 0.15} strokeLinecap="square" strokeLinejoin="miter" />
));

export const ChevronDownIcon = mkIcon('ChevronDownIcon', (sw) => (
  <path d="M5.5 9l6.5 6.5L18.5 9" stroke="currentColor" strokeWidth={sw + 0.15} strokeLinecap="square" strokeLinejoin="miter" />
));

export const ArrowRightIcon = mkIcon('ArrowRightIcon', (sw) => (
  <>
    <path d="M4.5 12h13.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M13 6.8l5.5 5.2-5.5 5.2" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

export const EyeIcon = mkIcon('EyeIcon', (sw) => (
  <>
    <path d="M2.5 12c2.8-4.8 6-7 9.5-7s6.7 2.2 9.5 7c-2.8 4.8-6 7-9.5 7s-6.7-2.2-9.5-7Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.6" y="9.6" width="4.8" height="4.8" transform="rotate(45 12 12)" fill="currentColor" />
  </>
));

export const TargetIcon = mkIcon('TargetIcon', (sw) => (
  <>
    <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth={sw} />
    <circle cx="12" cy="12" r="4" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw - 0.35} />
    <rect x="10.8" y="10.8" width="2.4" height="2.4" fill="currentColor" />
  </>
));

export const CheckMarkIcon = mkIcon('CheckMarkIcon', (sw) => (
  <path d="M5 12.5l4.8 4.8L19.5 7" stroke="currentColor" strokeWidth={sw + 0.25} strokeLinecap="square" strokeLinejoin="miter" />
));

export const CrossMarkIcon = mkIcon('CrossMarkIcon', (sw) => (
  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth={sw + 0.2} strokeLinecap="square" />
));

// ── Horizon Timeline Event Marks ───────────────────────────────────────────

export const ReinforceMark = mkIcon('ReinforceMark', (sw) => (
  <>
    <path d="M12 3l8 9-8 9-8-9 8-9Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 7.5v9M7.5 12h9" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

export const StormMark = mkIcon('StormMark', (sw) => (
  <>
    <path d="M5 9.5h14M3.5 14h13.5M7 18.5h11.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M8.5 5h10" stroke="currentColor" strokeWidth={sw} strokeOpacity="0.45" strokeLinecap="square" />
  </>
));

export const CrisisMark = AlertDiamondIcon;

export const ShiftMark = mkIcon('ShiftMark', (sw) => (
  <>
    <path d="M4 17l5.5-5.5 4 3.5L20 7.5" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M15 7.5h5v5" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

export const EventMark = ClaimIcon;

// ── Bespoke Entity / Role Glyphs (domain-agnostic) ─────────────────────────

const BriefcaseGlyph = mkIcon('BriefcaseGlyph', (sw) => (
  <>
    <path d="M8.5 7V4.5h7V7" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M3.5 7h17v12.5h-17V7Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M3.5 11.8h17" stroke="currentColor" strokeWidth={sw - 0.2} />
    <rect x="10.2" y="10.4" width="3.6" height="3.2" fill="currentColor" />
  </>
));

const MegaphoneGlyph = mkIcon('MegaphoneGlyph', (sw) => (
  <>
    <path d="M4 9.5h3.5l10.5-4.5v14L7.5 14.5H4v-5Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M6.8 14.5L8.2 20h2.8l-1.3-4.6" stroke="currentColor" strokeWidth={sw - 0.15} strokeLinejoin="miter" />
    <path d="M20.5 9.5v5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

const TruckGlyph = mkIcon('TruckGlyph', (sw) => (
  <>
    <path d="M2.5 7h12v9.5h-12V7Z" fill="currentColor" fillOpacity="0.26" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M14.5 10h4.2l2.8 3.2v3.3h-7V10Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <circle cx="7" cy="17.5" r="2" fill="currentColor" />
    <circle cx="17.5" cy="17.5" r="2" fill="currentColor" />
  </>
));

const PlaneGlyph = mkIcon('PlaneGlyph', () => (
  <>
    <path d="M12 2.5l2.2 6.8L21.5 14v2.3l-7.3-2.2v4.1l2.4 1.8v1.6L12 20.3l-4.6 1.3V20l2.4-1.8v-4.1L2.5 16.3V14l7.3-4.7L12 2.5Z" fill="currentColor" />
    <path d="M12 2.5l2.2 6.8L21.5 14v2.3l-7.3-2.2v4.1l2.4 1.8v1.6L12 20.3V2.5Z" fill="#0b1019" fillOpacity="0.22" />
  </>
));

const UsersGlyph = mkIcon('UsersGlyph', (sw) => (
  <>
    <rect x="6.6" y="4.8" width="4.8" height="4.8" transform="rotate(45 9 7.2)" fill="currentColor" />
    <path d="M3.5 19.5v-3.2L9 13l5.5 3.3v3.2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="14.2" y="6.8" width="3.8" height="3.8" transform="rotate(45 16.1 8.7)" fill="currentColor" fillOpacity="0.58" />
    <path d="M16.5 13.5l4 2.5v3.5" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

const BatteryGlyph = mkIcon('BatteryGlyph', (sw) => (
  <>
    <path d="M3.5 7.5h15v9h-15v-9Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M20.5 10v4" stroke="currentColor" strokeWidth={sw + 0.35} strokeLinecap="square" />
    <rect x="5.8" y="9.8" width="3" height="4.4" fill="currentColor" />
    <rect x="9.8" y="9.8" width="3" height="4.4" fill="currentColor" fillOpacity="0.65" />
    <rect x="13.8" y="9.8" width="2.4" height="4.4" fill="currentColor" fillOpacity="0.3" />
  </>
));

const ShipGlyph = mkIcon('ShipGlyph', (sw) => (
  <>
    <path d="M7.5 12V7h9v5" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 7V4" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M3 13h18l-2.5 5.5H5.5L3 13Z" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M4.5 20.5h15" stroke="currentColor" strokeWidth={sw - 0.25} strokeOpacity="0.6" strokeLinecap="square" />
  </>
));

const RocketGlyph = mkIcon('RocketGlyph', (sw) => (
  <>
    <path d="M12 2.5l4 5.5v7.5l-4 3.5-4-3.5V8l4-5.5Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M8 12.5l-3.5 3.5v3L8 16.5M16 12.5l3.5 3.5v3L16 16.5" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinejoin="miter" />
    <rect x="10.8" y="8.2" width="2.4" height="2.4" fill="currentColor" />
  </>
));

const SatelliteGlyph = mkIcon('SatelliteGlyph', (sw) => (
  <>
    <path d="M9.5 9.5l5 5-3 3-5-5 3-3Z" fill="currentColor" />
    <path d="M3.5 8.5l4-4 3.5 3.5-4 4-3.5-3.5ZM13 18l4-4 3.5 3.5-4 4L13 18Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw - 0.2} strokeLinejoin="miter" />
    <path d="M16.5 4.5a4 4 0 0 1 3 3" stroke="currentColor" strokeWidth={sw - 0.2} strokeLinecap="square" />
  </>
));

const CpuGlyph = mkIcon('CpuGlyph', (sw) => (
  <>
    <rect x="7" y="7" width="10" height="10" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <rect x="10" y="10" width="4" height="4" fill="currentColor" />
    <path d="M9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5" stroke="currentColor" strokeWidth={sw - 0.2} strokeLinecap="square" />
  </>
));

const UserCheckGlyph = mkIcon('UserCheckGlyph', (sw) => (
  <>
    <rect x="8" y="4.5" width="4.8" height="4.8" transform="rotate(45 10.4 6.9)" fill="currentColor" />
    <path d="M4.5 19.5v-3.5l5.9-3.2 3.8 2" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M14 17l2.2 2.2 4.3-4.6" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

const WarehouseGlyph = mkIcon('WarehouseGlyph', (sw) => (
  <>
    <path d="M3 19.5V9.5L8.8 5v4.5l5.8-4.5v4.5L21 5v14.5H3Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="6" y="13.5" width="3.5" height="6" fill="currentColor" />
    <rect x="11" y="13.5" width="3.5" height="6" fill="currentColor" fillOpacity="0.55" />
    <rect x="16" y="13.5" width="2.4" height="6" fill="currentColor" fillOpacity="0.32" />
  </>
));

const StoreGlyph = mkIcon('StoreGlyph', (sw) => (
  <>
    <path d="M3.5 8.5l2-4h13l2 4v2.5h-17V8.5Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M5 11v8.5h14V11" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.5" y="14" width="5" height="5.5" fill="currentColor" />
  </>
));

const BagGlyph = mkIcon('BagGlyph', (sw) => (
  <>
    <path d="M8.5 8.5V6a3.5 3.5 0 0 1 7 0v2.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M5 8.5h14l1 11H4l1-11Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M9 12.2h6" stroke="currentColor" strokeWidth={sw - 0.15} strokeLinecap="square" />
  </>
));

const HomeGlyph = mkIcon('HomeGlyph', (sw) => (
  <>
    <path d="M3.5 11.2L12 4l8.5 7.2V19.5h-17v-8.3Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.8" y="13.5" width="4.4" height="6" fill="currentColor" />
  </>
));

const AnchorGlyph = mkIcon('AnchorGlyph', (sw) => (
  <>
    <circle cx="12" cy="5.5" r="2.2" stroke="currentColor" strokeWidth={sw - 0.1} />
    <path d="M12 7.8v11.7M8 10.5h8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M5 14a7 7 0 0 0 14 0" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

const PinGlyph = mkIcon('PinGlyph', (sw) => (
  <>
    <path d="M4.5 9V4.5H9M15 4.5h4.5V9M19.5 15v4.5H15M9 19.5H4.5V15" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M12 7.5v9M7.5 12h9" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

const TowerGlyph = mkIcon('TowerGlyph', (sw) => (
  <>
    <path d="M12 3.5l5 16.5H7l5-16.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M9.4 13h5.2M10.4 9h3.2M5 20h14" stroke="currentColor" strokeWidth={sw - 0.15} strokeLinecap="square" />
    <rect x="10.7" y="2.2" width="2.6" height="2.6" fill="currentColor" />
  </>
));

const RadarGlyph = mkIcon('RadarGlyph', (sw) => (
  <>
    <path d="M5.5 18.5a9.2 9.2 0 0 1 13-13" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M8.5 15.5a5 5 0 0 1 7-7" stroke="currentColor" strokeWidth={sw} strokeOpacity="0.6" strokeLinecap="square" />
    <path d="M11.5 11.5L17.5 17.5H6.5l5-6Z" fill="currentColor" fillOpacity="0.26" />
    <path d="M12 12l5.8-5.8" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <rect x="10.6" y="10.6" width="2.8" height="2.8" fill="currentColor" />
  </>
));

const AntennaGlyph = mkIcon('AntennaGlyph', (sw) => (
  <>
    <path d="M12 9v11M8.5 20h7M9 20l3-10 3 10" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
    <path d="M7.5 10.5a6.2 6.2 0 0 1 0-6.5M16.5 4a6.2 6.2 0 0 1 0 6.5" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinecap="square" />
    <circle cx="12" cy="7.2" r="2" fill="currentColor" />
  </>
));

const CastleGlyph = mkIcon('CastleGlyph', (sw) => (
  <>
    <path d="M4 5h3.5v3h2.8V5h3.4v3h2.8V5H20v14.5H4V5Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.8" y="13" width="4.4" height="6.5" fill="currentColor" />
  </>
));

const BoxesGlyph = mkIcon('BoxesGlyph', (sw) => (
  <>
    <path d="M12 3.5l7.5 4-7.5 4-7.5-4 7.5-4Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinejoin="miter" />
    <path d="M4.5 7.5v8.5l7.5 4 7.5-4V7.5M12 11.5V20" stroke="currentColor" strokeWidth={sw - 0.1} strokeLinejoin="miter" />
  </>
));

const FactoryGlyph = mkIcon('FactoryGlyph', (sw) => (
  <>
    <path d="M3.5 19.5V10l5.5 3.5V10l5.5 3.5V5h6v14.5h-17Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="16" y="8" width="2.4" height="3.2" fill="currentColor" />
  </>
));

const LandmarkGlyph = mkIcon('LandmarkGlyph', (sw) => (
  <>
    <path d="M3 8.5L12 3.5l9 5H3Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M6 10.5v6.5M10 10.5v6.5M14 10.5v6.5M18 10.5v6.5M3.5 19.5h17" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
  </>
));

const BuildingGlyph = mkIcon('BuildingGlyph', (sw) => (
  <>
    <rect x="6" y="3.5" width="12" height="16.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <path d="M9.2 7.5h2M12.8 7.5h2M9.2 11h2M12.8 11h2M10.2 15h3.6v5h-3.6z" fill="currentColor" stroke="currentColor" strokeWidth="0.6" />
  </>
));

const ServerGlyph = mkIcon('ServerGlyph', (sw) => (
  <>
    <rect x="4" y="4.5" width="16" height="6" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} />
    <rect x="4" y="13.5" width="16" height="6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={sw} />
    <rect x="7" y="6.8" width="2.2" height="1.5" fill="currentColor" />
    <rect x="7" y="15.8" width="2.2" height="1.5" fill="currentColor" />
  </>
));

const DatabaseGlyph = mkIcon('DatabaseGlyph', (sw) => (
  <>
    <rect x="5" y="4.5" width="14" height="4" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw} />
    <rect x="5" y="10" width="14" height="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} />
    <rect x="5" y="15.5" width="14" height="4" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={sw} />
  </>
));

const RouterGlyph = mkIcon('RouterGlyph', (sw) => (
  <>
    <rect x="3.5" y="12.5" width="17" height="6.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <path d="M7.5 12.5V7M16.5 12.5V7M12 12.5V9.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <rect x="6.5" y="14.9" width="2" height="1.6" fill="currentColor" />
  </>
));

const NetworkGlyph = mkIcon('NetworkGlyph', (sw) => (
  <>
    <path d="M12 6.5v5M12 11.5l-6 5M12 11.5l6 5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <rect x="9.5" y="3.5" width="5" height="4" fill="currentColor" />
    <rect x="3.5" y="16" width="5" height="4" fill="currentColor" fillOpacity="0.55" />
    <rect x="15.5" y="16" width="5" height="4" fill="currentColor" fillOpacity="0.55" />
  </>
));

const ContainerGlyph = mkIcon('ContainerGlyph', (sw) => (
  <>
    <rect x="3" y="7" width="18" height="10" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <path d="M7.5 7v10M12 7v10M16.5 7v10" stroke="currentColor" strokeWidth={sw - 0.35} />
  </>
));

const FuelGlyph = mkIcon('FuelGlyph', (sw) => (
  <>
    <rect x="5" y="4.5" width="9.5" height="15" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <rect x="7" y="7" width="5.5" height="4" fill="currentColor" fillOpacity="0.5" />
    <path d="M14.5 9l3.5 3v6h2V10.5L17 7.5" stroke="currentColor" strokeWidth={sw - 0.15} strokeLinejoin="miter" />
  </>
));

const WifiGlyph = mkIcon('WifiGlyph', (sw) => (
  <>
    <path d="M3.5 9.2a12 12 0 0 1 17 0" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M7 13a7.2 7.2 0 0 1 10 0" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <rect x="10.4" y="15.6" width="3.2" height="3.2" transform="rotate(45 12 17.2)" fill="currentColor" />
  </>
));

const FileCheckGlyph = mkIcon('FileCheckGlyph', (sw) => (
  <>
    <path d="M5.5 3.5h9l4 4v13h-13v-17Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M8.5 13.5l2.5 2.5 4.8-5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" strokeLinejoin="miter" />
  </>
));

const ActivityGlyph = mkIcon('ActivityGlyph', (sw) => (
  <path d="M3 12h4l2.5-6 5 12 2.5-6H21" stroke="currentColor" strokeWidth={sw + 0.1} strokeLinecap="square" strokeLinejoin="miter" />
));

const FlameGlyph = mkIcon('FlameGlyph', (sw) => (
  <>
    <path d="M12 3l5.5 7.5a5.8 5.8 0 0 1-11 0L12 3Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 11.5l2.4 3.5a2.5 2.5 0 0 1-4.8 0L12 11.5Z" fill="currentColor" />
  </>
));

const ScaleGlyph = mkIcon('ScaleGlyph', (sw) => (
  <>
    <path d="M12 4.5v15M8 19.5h8M4.5 8h15" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <path d="M5.5 8l-2 5.5h4L5.5 8ZM18.5 8l-2 5.5h4L18.5 8Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth={sw - 0.25} strokeLinejoin="miter" />
  </>
));

const RadioGlyph = mkIcon('RadioGlyph', (sw) => (
  <>
    <rect x="4" y="9" width="16" height="10.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} />
    <path d="M7.5 9l8.5-4.5" stroke="currentColor" strokeWidth={sw} strokeLinecap="square" />
    <circle cx="15" cy="14.2" r="2.2" fill="currentColor" />
    <path d="M7 13h4M7 15.8h4" stroke="currentColor" strokeWidth={sw - 0.35} strokeLinecap="square" />
  </>
));

// ── Neutral Platform Geometric Tokens (spatial-platform) ──────────────────

const HexagonGlyph = mkIcon('HexagonGlyph', (sw) => (
  <>
    <path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9L12 3Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 8.5l3 1.75v3.5L12 15.5l-3-1.75v-3.5L12 8.5Z" fill="currentColor" />
  </>
));

const DiamondGlyph = mkIcon('DiamondGlyph', (sw) => (
  <>
    <path d="M12 3l9 9-9 9-9-9 9-9Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.6" y="9.6" width="4.8" height="4.8" transform="rotate(45 12 12)" fill="currentColor" />
  </>
));

const SquareGlyph = mkIcon('SquareGlyph', (sw) => (
  <>
    <rect x="5" y="5" width="14" height="14" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} />
    <rect x="9.6" y="9.6" width="4.8" height="4.8" fill="currentColor" />
  </>
));

const CircleGlyph = mkIcon('CircleGlyph', (sw) => (
  <>
    <circle cx="12" cy="12" r="7.6" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={sw} />
    <circle cx="12" cy="12" r="2.6" fill="currentColor" />
  </>
));

const TriangleGlyph = mkIcon('TriangleGlyph', (sw) => (
  <>
    <path d="M12 4l8.6 15.2H3.4L12 4Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <path d="M12 10.2l2.6 4.8H9.4L12 10.2Z" fill="currentColor" />
  </>
));

const OctagonGlyph = mkIcon('OctagonGlyph', (sw) => (
  <>
    <path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3l4.8-4.8Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={sw} strokeLinejoin="miter" />
    <rect x="9.8" y="9.8" width="4.4" height="4.4" fill="currentColor" />
  </>
));

// ── Lookup Maps & Resolvers ────────────────────────────────────────────────

export const SPATIAL_GLYPHS = {
  // Archetype keys
  claim: ClaimIcon,
  strike: StrikeIcon,
  fortify: FortifyIcon,
  recon: ReconIcon,
  // Units / roles
  briefcase: BriefcaseGlyph,
  megaphone: MegaphoneGlyph,
  truck: TruckGlyph,
  plane: PlaneGlyph,
  crosshair: ReticleIcon,
  users: UsersGlyph,
  battery: BatteryGlyph,
  ship: ShipGlyph,
  rocket: RocketGlyph,
  satellite: SatelliteGlyph,
  cpu: CpuGlyph,
  shield: FortifyIcon,
  usercheck: UserCheckGlyph,
  // Sites / nodes
  warehouse: WarehouseGlyph,
  store: StoreGlyph,
  bag: BagGlyph,
  home: HomeGlyph,
  anchor: AnchorGlyph,
  pin: PinGlyph,
  tower: TowerGlyph,
  radar: RadarGlyph,
  antenna: AntennaGlyph,
  castle: CastleGlyph,
  target: TargetIcon,
  boxes: BoxesGlyph,
  factory: FactoryGlyph,
  landmark: LandmarkGlyph,
  building: BuildingGlyph,
  building2: BuildingGlyph,
  server: ServerGlyph,
  database: DatabaseGlyph,
  router: RouterGlyph,
  network: NetworkGlyph,
  container: ContainerGlyph,
  fuel: FuelGlyph,
  // Operations / misc
  flag: ClaimIcon,
  eye: ReconIcon,
  wifi: WifiGlyph,
  coins: ExtractIcon,
  scan: ReconIcon,
  filecheck: FileCheckGlyph,
  zap: AutoLoopIcon,
  activity: ActivityGlyph,
  flame: FlameGlyph,
  scale: ScaleGlyph,
  radio: RadioGlyph,
  siren: AlertDiamondIcon,
  layers: LayersIcon,
  // Neutral geometric platform glyphs
  hexagon: HexagonGlyph,
  diamond: DiamondGlyph,
  square: SquareGlyph,
  circle: CircleGlyph,
  triangle: TriangleGlyph,
  octagon: OctagonGlyph,
};

/** Resolve any content-supplied glyph key to our bespoke icon set (with kit fallback). */
export function spatialGlyph(key) {
  return SPATIAL_GLYPHS[key] ?? fallbackGlyph(key);
}

/** Resolve universal archetype icon by archetype ID. */
export function archIcon(archId) {
  if (archId === 'expand' || archId === 'claim') return ClaimIcon;
  if (archId === 'pressure' || archId === 'strike') return StrikeIcon;
  if (archId === 'protect' || archId === 'fortify') return FortifyIcon;
  if (archId === 'support' || archId === 'recon') return ReconIcon;
  return ClaimIcon;
}

/** Resolve exact operation icon respecting real `op.kind` (never generic sparkles). */
export function opIcon(op) {
  if (!op) return ClaimIcon;
  switch (op.kind) {
    case 'capture':
      return ClaimIcon;
    case 'partner':
      return AccordIcon;
    case 'build':
      return ConstructIcon;
    case 'attack':
      return op.icon === 'wifi' ? SignalDisruptIcon : StrikeIcon;
    case 'defend':
      return FortifyIcon;
    case 'repair':
      return RestoreIcon;
    case 'scout':
      return ReconIcon;
    case 'collect':
      return ExtractIcon;
    default:
      if (op.icon && SPATIAL_GLYPHS[op.icon]) return SPATIAL_GLYPHS[op.icon];
      return archIcon(op.archetypeId);
  }
}
