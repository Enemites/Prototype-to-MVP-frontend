// PLATFORM · Theatre symbology — machined obsidian-slate cartographic tokens.
// Shape = side (engine-owned, colour-blind safe), architectural emblem / glyph
// = type (content-supplied from approved keys), colour = side / state.

import { memo } from 'react';
import { AlertDiamondIcon, AutoLoopIcon, ClaimIcon, ObjectiveMark, StrikeIcon, opIcon, spatialGlyph } from './icons';
import { geographyOf, findRoute } from './engine';
import { along } from './terrain';

export const SIDE_C = { player: 'var(--side-player)', enemy: 'var(--side-enemy)', npc: 'var(--side-npc)', unknown: 'var(--side-unknown)', free: 'var(--side-free)' };
export const LINK_C = { supply: 'var(--ln-supply)', influence: 'var(--ln-influence)', threat: 'var(--ln-threat)', alliance: 'var(--ln-alliance)', intel: 'var(--ln-intel)' };

/** Frame path centred on 0,0 (used in Legends and badges). */
export function framePath(side, r) {
  if (side === 'player') {
    const w = r * 1.25;
    const h = r * 0.95;
    return `M${-w + 3},${-h} H${w - 3} Q${w},${-h} ${w},${-h + 3} V${h - 3} Q${w},${h} ${w - 3},${h} H${-w + 3} Q${-w},${h} ${-w},${h - 3} V${-h + 3} Q${-w},${-h} ${-w + 3},${-h} Z`;
  }
  if (side === 'enemy') return `M0,${-r * 1.25} L${r * 1.25},0 L0,${r * 1.25} L${-r * 1.25},0 Z`;
  if (side === 'npc') return `M${-r},${-r} H${r} V${r} H${-r} Z`;
  return `M${r},0 A${r},${r} 0 1 1 ${-r},0 A${r},${r} 0 1 1 ${r},0 Z`;
}

function octagonPath(r) {
  const c = r * 0.42;
  return `M${-c},${-r} H${c} L${r},${-c} V${c} L${c},${r} H${-c} L${-r},${c} V${-c} Z`;
}

function hexPath(r) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
  });
  return `M${pts.join(' L')} Z`;
}

function chamferDiamondPath(r, bevel = 2.6) {
  const b = bevel;
  return `M${-b},${-r + b * 0.4} L${b},${-r + b * 0.4} L${r - b * 0.4},${-b} L${r - b * 0.4},${b} L${b},${r - b * 0.4} L${-b},${r - b * 0.4} L${-r + b * 0.4},${b} L${-r + b * 0.4},${-b} Z`;
}

function chamferSquarePath(r, b = 3.2) {
  return `M${-r + b},${-r} H${r - b} L${r},${-r + b} V${r - b} L${r - b},${r} H${-r + b} L${-r},${r - b} V${-r + b} Z`;
}

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

function emblemPalette(night = 0, lit = 0.3) {
  const n = Math.max(0, Math.min(1, night));
  return {
    hi: mixHex('#edf2f8', '#cbd6e6', n * 0.65),
    mid: mixHex('#8799b2', '#64758c', n * 0.65),
    rim: 'rgba(226,236,248,0.34)',
    cut: '#0e141f',
    litCol: lit > 0.35 ? '#ffe08a' : '#1b2433',
    litOp: lit > 0.35 ? 0.55 + n * 0.38 : 0.85,
  };
}

export const skinOf = (site) =>
  site.skin ?? (site.kind === 'hub' ? 'depot' : site.kind === 'slot' ? 'slot' : (site.size ?? 1) >= 3 ? 'city' : (site.size ?? 1) <= 1 ? 'village' : 'town');

/** Calibrated machined token radius (shared by SiteMark, HotspotBeacons, and Theatre garrison offset). */
export const padOf = (site) => {
  if (site.kind === 'slot') return 15;
  const base = [18, 18, 22, 26][Math.min(3, Math.max(0, site.size ?? 1))];
  return Math.min(28, base + (['base', 'depot', 'port'].includes(skinOf(site)) ? 2 : 0));
};

// ── Handcrafted architectural emblems (centered in -12..+12 frame) ─────────
function SiteEmblem({ kind, p, owned, sideC, flick }) {
  const winCls = flick ? 'wm-flicker' : undefined;
  if (kind === 'city') {
    return (
      <g>
        {/* Modernist 3-tower skyline with razor-thin horizontal floor slits */}
        <path d="M-10.5,8.5 V-1.5 H-5.2 V8.5 Z" fill={p.mid} />
        <path d="M5.2,8.5 V-3.5 H10.5 V8.5 Z" fill={p.mid} />
        <path d="M-4.6,8.5 V-9.5 H4.6 V8.5 Z" fill={p.hi} />
        <rect x="-3.1" y="-6.6" width="6.2" height="1.2" fill={p.litCol} fillOpacity={p.litOp} className={winCls} />
        <rect x="-3.1" y="-3.4" width="6.2" height="1.2" fill={p.litCol} fillOpacity={p.litOp} />
        <rect x="-3.1" y="-0.2" width="6.2" height="1.2" fill={p.cut} fillOpacity="0.72" />
        <rect x="-9" y="1" width="2.4" height="1.2" fill={p.cut} fillOpacity="0.75" />
        <rect x="6.6" y="-1" width="2.4" height="1.2" fill={p.litCol} fillOpacity={p.litOp * 0.8} />
        <path d="M-11.5,8.5 H11.5" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'town') {
    return (
      <g>
        {/* Twin-gable civic cluster */}
        <path d="M-10,7.5 V0.5 L-5.2,-4.2 L-0.4,0.5 V7.5 Z" fill={p.mid} />
        <path d="M-1.2,7.5 V-2.2 L4.4,-7.5 L10,-2.2 V7.5 Z" fill={p.hi} />
        <rect x="2.8" y="-1.5" width="3.2" height="2" fill={p.litCol} fillOpacity={p.litOp} className={winCls} />
        <rect x="2.8" y="2.6" width="3.2" height="4.9" fill={p.cut} fillOpacity="0.82" />
        <rect x="-6.6" y="2.2" width="2.8" height="2" fill={p.litCol} fillOpacity={p.litOp * 0.75} />
        <path d="M-11,7.5 H11" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'village') {
    return (
      <g>
        {/* Minimal twin pavilions */}
        <path d="M-8.8,6.5 V1.2 L-4.5,-2.8 L-0.2,1.2 V6.5 Z" fill={p.mid} />
        <path d="M0.5,6.5 V-0.5 L5.2,-5 L9.8,-0.5 V6.5 Z" fill={p.hi} />
        <rect x="4" y="2.1" width="2.4" height="4.4" fill={p.cut} fillOpacity="0.85" />
        <rect x="-5.5" y="2.4" width="2" height="1.6" fill={p.litCol} fillOpacity={p.litOp * 0.8} />
        <path d="M-10,6.5 H10.8" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'depot') {
    return (
      <g>
        {/* 3-peak sawtooth logistics hangar with 3 recessed bays */}
        <path d="M-10.5,7.5 V-3.5 L-4.5,-7.5 V-3.5 L1.5,-7.5 V-3.5 L7.5,-7.5 L10.5,-3.5 V7.5 Z" fill={p.hi} />
        <rect x="-8.4" y="1.4" width="4.2" height="6.1" fill={p.cut} />
        <rect x="-2.1" y="1.4" width="4.2" height="6.1" fill={p.cut} />
        <rect x="4.2" y="1.4" width="4.2" height="6.1" fill={p.litCol} fillOpacity={p.litOp * 0.72} className={winCls} />
        <path d="M-11.2,7.5 H11.2" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'market') {
    return (
      <g>
        {/* Vaulted civic hall dome over 4 colonnade piers */}
        <path d="M-9.5,-1 A9.5,7.2 0 0 1 9.5,-1 Z" fill={p.hi} />
        <rect x="-10.5" y="-1" width="21" height="1.8" fill={p.mid} />
        <rect x="-8.4" y="0.8" width="2.2" height="6.7" fill={p.hi} />
        <rect x="-3.4" y="0.8" width="2.2" height="6.7" fill={p.mid} />
        <rect x="1.2" y="0.8" width="2.2" height="6.7" fill={p.mid} />
        <rect x="6.2" y="0.8" width="2.2" height="6.7" fill={p.hi} />
        <rect x="-1.2" y="3.2" width="2.4" height="4.3" fill={p.litCol} fillOpacity={p.litOp * 0.65} />
        <path d="M-11,7.5 H11" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'port') {
    return (
      <g>
        {/* Structural L-gantry crane + container + geometric wave chevron */}
        <path d="M-7.5,4.2 V-8.5 H9.5 V-6.2 H-5.2 V4.2 Z" fill={p.hi} />
        <path d="M6.2,-6.2 V-0.5" stroke={p.hi} strokeWidth="1.2" />
        <rect x="2.2" y="-0.5" width="7.2" height="4.6" fill={p.mid} stroke={p.cut} strokeWidth="0.6" />
        <path d="M-10.5,7.2 L-5.5,5 L0,7.2 L5.5,5 L10.5,7.2" stroke="rgba(143,198,228,0.82)" strokeWidth="1.4" fill="none" strokeLinecap="square" />
      </g>
    );
  }
  if (kind === 'base') {
    return (
      <g>
        {/* Pentagonal command bastion + angled runway stripe */}
        <path d="M0,-9.5 L10,-3.2 L6.5,8 H-6.5 L-10,-3.2 Z" fill={p.mid} fillOpacity="0.45" stroke={p.hi} strokeWidth="1.5" strokeLinejoin="miter" />
        <path d="M-5.5,4.2 L5.5,-3.6" stroke={p.hi} strokeWidth="2.8" strokeLinecap="square" />
        <path d="M-4.8,3.7 L4.8,-3.1" stroke={p.cut} strokeWidth="0.9" strokeDasharray="2 1.8" />
        <rect x="-1.4" y="-8.4" width="2.8" height="2.4" fill={p.litCol} fillOpacity={p.litOp} />
      </g>
    );
  }
  if (kind === 'radar') {
    return (
      <g>
        {owned && (
          <g>
            <path d="M0,-2 L36,-10 A37,37 0 0 1 36,10 Z" fill={sideC} opacity="0.16" />
            <animateTransform attributeName="transform" type="rotate" from="0 0 -2" to="360 0 -2" dur="4.2s" repeatCount="indefinite" />
          </g>
        )}
        {/* Tilted parabolic dish + feed dot */}
        <path d="M-6,7.5 H6 L2.4,2.8 H-2.4 Z" fill={p.mid} />
        <path d="M-7.5,2.4 A9,9 0 0 1 5.2,-9.5 L0.8,-1.8 Z" fill={p.hi} />
        <path d="M-0.5,-3.2 L5.8,-6.2" stroke={p.hi} strokeWidth="1.3" strokeLinecap="square" />
        <circle cx="6.4" cy="-6.5" r="1.6" fill={p.litCol} fillOpacity={Math.max(0.7, p.litOp)} />
        <path d="M-9,7.5 H9" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  if (kind === 'tower') {
    return (
      <g>
        {/* Tapered signal spire + crisp broadcast arc brackets */}
        <path d="M0,-9.5 L4.2,8 H-4.2 Z" fill={p.hi} />
        <path d="M-2.2,2.5 H2.2 M-1.4,-2.4 H1.4" stroke={p.cut} strokeWidth="1" />
        <path d="M-6.2,-3.2 A7,7 0 0 1 -6.2,-9.8 M6.2,-9.8 A7,7 0 0 1 6.2,-3.2" stroke={p.mid} strokeWidth="1.3" fill="none" strokeLinecap="square" />
        <circle cx="0" cy="-9.8" r="1.9" fill="#ff6a3d" className="wm-blink" />
      </g>
    );
  }
  if (kind === 'farm') {
    return (
      <g>
        {/* Granary gable + ribbed silo */}
        <path d="M-9.5,7.5 V0.2 L-3.8,-4 L1.8,0.2 V7.5 Z" fill={p.hi} />
        <rect x="3.5" y="-5.5" width="5.5" height="13" fill={p.mid} />
        <path d="M3.5,-5.5 A2.75,2.2 0 0 1 9,-5.5 Z" fill={p.hi} />
        <path d="M3.5,-1.5 H9 M3.5,2.5 H9" stroke={p.cut} strokeWidth="0.8" />
        <rect x="-5.2" y="2.8" width="2.8" height="4.7" fill={p.cut} />
        <path d="M-11,7.5 H10.5" stroke={p.rim} strokeWidth="0.9" />
      </g>
    );
  }
  return (
    <g>
      <path d="M-7,7 V-3 L0,-7.5 L7,-3 V7 Z" fill={p.hi} />
      <rect x="-2" y="1.5" width="4" height="5.5" fill={p.cut} />
    </g>
  );
}

/** Machined obsidian-slate site token (replaces 3/4 box houses and stick flags). */
function SiteToken({ site, R, side, color, night, uid, lit, flick }) {
  const kind = skinOf(site);
  const owned = Boolean(site.owner && site.owner !== 'npc');
  const p = emblemPalette(night, lit);

  if (kind === 'slot') {
    const d = R * 0.94;
    const b = 5.5;
    return (
      <g>
        <path d={chamferSquarePath(d, 3.2)} fill="rgba(11,16,24,0.62)" stroke="rgba(218,228,242,0.22)" strokeWidth="1" strokeDasharray="3 3" />
        {/* 4 crisp L-corner survey brackets */}
        <path
          d={`M${-d},${-d + b} V${-d} H${-d + b} M${d - b},${-d} H${d} V${-d + b} M${d},${d - b} V${d} H${d - b} M${-d + b},${d} H${-d} V${d - b}`}
          fill="none"
          stroke="rgba(218,228,242,0.56)"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
        <path d="M-4.5,0 H4.5 M0,-4.5 V4.5" stroke="rgba(218,228,242,0.68)" strokeWidth="1.4" strokeLinecap="square" />
      </g>
    );
  }

  const bodyFill = side === 'enemy' ? `url(#${uid}-tok-enemy)` : `url(#${uid}-tok-base)`;
  const haloOp = side === 'free' ? 0 : 0.16;
  const strokeW = side === 'free' ? 1.2 : side === 'npc' ? 1.6 : 1.9;
  const bodyStroke = side === 'free' ? 'rgba(205,216,230,0.34)' : color;
  const s = R / 19.5;
  const glow = lit > 0.4 && night > 0.2 && <ellipse rx={R * 1.5} ry={R * 1.3} fill={`url(#${uid}-glow)`} opacity={Math.min(0.45, lit * night * 0.4)} />;

  return (
    <g>
      {glow}
      {/* Ground contact shadow */}
      {side === 'enemy' ? (
        <path d={octagonPath(R * 1.04)} transform="translate(0,3.2)" fill="#03060a" fillOpacity="0.62" />
      ) : side === 'npc' ? (
        <path d={hexPath(R * 1.03)} transform="translate(0,3.2)" fill="#03060a" fillOpacity="0.62" />
      ) : (
        <circle cy="3.2" r={R} fill="#03060a" fillOpacity="0.62" />
      )}

      {/* Subtle outer aura halo for owned sites */}
      {haloOp > 0 &&
        (side === 'enemy' ? (
          <path d={octagonPath(R * 1.04)} fill="none" stroke={color} strokeOpacity={haloOp} strokeWidth="6" />
        ) : side === 'npc' ? (
          <path d={hexPath(R * 1.03)} fill="none" stroke={color} strokeOpacity={haloOp} strokeWidth="5.5" />
        ) : (
          <circle r={R} fill="none" stroke={color} strokeOpacity={haloOp} strokeWidth="6" />
        ))}

      {/* Player twin horizontal mounting lugs */}
      {side === 'player' && (
        <>
          <rect x={-R - 3.6} y={-2.5} width="3.4" height="5" rx="0.8" fill={color} />
          <rect x={R + 0.2} y={-2.5} width="3.4" height="5" rx="0.8" fill={color} />
        </>
      )}

      {/* Machined obsidian token plate */}
      {side === 'enemy' ? (
        <path d={octagonPath(R * 1.04)} fill={bodyFill} stroke={bodyStroke} strokeWidth={strokeW} strokeLinejoin="miter" />
      ) : side === 'npc' ? (
        <path d={hexPath(R * 1.03)} fill={bodyFill} stroke={bodyStroke} strokeWidth={strokeW} strokeDasharray="6 3" strokeLinejoin="miter" />
      ) : (
        <circle r={R} fill={bodyFill} stroke={bodyStroke} strokeWidth={strokeW} />
      )}

      {/* Specular top sheen */}
      {side === 'enemy' ? (
        <path d={octagonPath(R * 0.96)} fill={`url(#${uid}-tok-sheen)`} />
      ) : side === 'npc' ? (
        <path d={hexPath(R * 0.95)} fill={`url(#${uid}-tok-sheen)`} />
      ) : (
        <circle r={R - 1.2} fill={`url(#${uid}-tok-sheen)`} />
      )}

      {/* Crisp inner machined bevel ring */}
      <circle r={Math.max(8, R - 2.4)} fill="none" stroke="rgba(226,236,248,0.12)" strokeWidth="0.7" />

      {/* Handcrafted architectural emblem */}
      <g transform={`scale(${s.toFixed(3)})`}>
        <SiteEmblem kind={kind} p={p} owned={owned} sideC={color} flick={flick} />
      </g>
    </g>
  );
}

const TONE_C = { bad: '#ff5e4d', warn: '#ffc24b', good: '#62ffb6', info: '#5aa8ff' };

/** Sleek dark obsidian chamfered status badges (replaces comic speech bubbles). */
function StatusBadges({ items, y, k = 1 }) {
  if (!items.length) return null;
  const w = 18 * k;
  const h = 16 * k;
  const gap = 4 * k;
  const iconS = 10 * k;
  return (
    <g transform={`translate(${-((items.length - 1) * (w + gap)) / 2} ${y})`} pointerEvents="none">
      {items.map((b, i) => {
        const col = TONE_C[b.tone] ?? '#8fb3ff';
        const Icon = b.I;
        return (
          <g key={b.k} transform={`translate(${i * (w + gap)} 0)`}>
            <g className="wm-bob" style={{ animationDelay: `${i * 0.3}s` }}>
              <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4 * k} fill="#0e141e" fillOpacity="0.96" stroke={col} strokeWidth={1.25 * k} />
              <Icon x={-iconS / 2} y={-iconS / 2} width={iconS} height={iconS} color={col} strokeWidth={2.1} />
            </g>
          </g>
        );
      })}
    </g>
  );
}

export const SiteMark = memo(function SiteMark({
  site,
  capture,
  threatened,
  selected,
  hovered,
  target,
  aimOption,
  isObjective = false,
  label,
  dim,
  zoomK,
  labelK = zoomK,
  night,
  uid,
  pack,
  onDown,
  onEnter,
  onLeave,
}) {
  const side = site.owner ?? (site.kind === 'slot' ? 'slot' : 'free');
  const color = SIDE_C[side] ?? 'var(--side-free)';
  const R = padOf(site);
  const k = zoomK;
  const n = labelK;
  const str = Math.max(0, Math.min(1, site.strength / (site.maxStrength ?? 100)));
  const lit = site.owner ? 0.35 + str * 0.65 : 0.25;
  const issues = [];
  if (capture) issues.push({ k: 'capture', I: ClaimIcon, tone: capture.side === 'player' ? 'info' : 'bad' });
  if (threatened && !capture) issues.push({ k: 'threat', I: StrikeIcon, tone: 'warn' });
  if (site.owner === 'player' && str < 0.35) issues.push({ k: 'weak', I: AlertDiamondIcon, tone: 'bad' });
  const holder = site.owner ? pack?.sides?.[site.owner]?.label ?? site.owner : site.kind === 'slot' ? 'lahan kosong' : 'bebas';
  const showDetail = selected || hovered || threatened || !!capture;
  const showBar = site.owner && (str < 0.85 || selected || hovered || threatened);
  const plain =
    site.owner === 'player'
      ? `milikmu · ${str >= 0.7 ? 'kuat' : str >= 0.35 ? 'cukup' : 'lemah'}`
      : site.owner === 'enemy'
        ? `${holder} · lawan`
        : site.owner === 'npc'
          ? `${holder} · mitra?`
          : site.kind === 'slot'
            ? 'lahan kosong'
            : 'bebas';
  const stat = threatened && site.owner === 'player' ? 'diincar lawan!' : plain;
  const tierCount = (site.value ?? 1) >= 3 ? 2 : (site.value ?? 1) >= 2 ? 1 : 0;
  const aimAfford = aimOption ? aimOption.afford !== false : false;
  const aimColor = aimOption?.color ?? 'var(--target)';
  const aimW = aimOption?.label ? Math.max(62, aimOption.label.length * 6.5 + 20) * k : 0;
  const arcR = R + 3.6;
  const arcCirc = 2 * Math.PI * arcR;
  const capR = R + 6;
  const capCirc = 2 * Math.PI * capR;
  const ringR = R + 6.5;

  return (
    <g transform={`translate(${site.pos.x},${site.pos.y})`} opacity={dim ? 0.3 : 1} style={{ transition: 'opacity 0.22s' }}>
      {site.range && site.owner === 'enemy' && (hovered || selected) && (
        <circle r={site.range} fill="var(--side-enemy)" fillOpacity="0.06" stroke="var(--side-enemy)" strokeDasharray="5 5" strokeOpacity="0.7" />
      )}

      {/* Main machined obsidian site token */}
      <SiteToken site={site} R={R} side={side} color={color} night={night ?? 0} uid={uid} lit={lit} flick={!!capture || threatened} />

      {/* Integrated radial strength arc */}
      {showBar && (
        <g transform="rotate(-90)" pointerEvents="none">
          <circle r={arcR} fill="none" stroke="rgba(8,12,18,0.55)" strokeWidth="2.2" />
          <circle
            r={arcR}
            fill="none"
            stroke={str < 0.35 ? '#ff5e4d' : color}
            strokeWidth="2.2"
            strokeDasharray={`${str * arcCirc} ${arcCirc}`}
            strokeLinecap="butt"
          />
        </g>
      )}

      {/* Active capture progress ring */}
      {capture && (
        <circle
          r={capR}
          fill="none"
          stroke={SIDE_C[capture.side]}
          strokeWidth="2.5"
          strokeDasharray={`${capture.frac * capCirc} ${capCirc}`}
          transform="rotate(-90)"
          pointerEvents="none"
        />
      )}

      {/* Selection / Target / Aim contours */}
      {selected &&
        (side === 'enemy' ? (
          <path d={octagonPath(ringR * 1.04)} fill="none" stroke="#fff" strokeWidth="1.7" strokeDasharray="4 3" />
        ) : (
          <circle r={ringR} fill="none" stroke="#fff" strokeWidth="1.7" strokeDasharray="4 3" />
        ))}
      {aimOption &&
        (side === 'enemy' ? (
          <path
            d={octagonPath(ringR * 1.08)}
            fill={aimAfford ? aimColor : 'transparent'}
            fillOpacity={aimAfford ? 0.12 : 0}
            stroke={aimColor}
            strokeWidth={aimAfford ? 2.3 : 1.5}
            strokeDasharray={aimAfford ? undefined : '4 3'}
            className={aimAfford ? 'th-pulse' : undefined}
          />
        ) : (
          <circle
            r={ringR + 1.5}
            fill={aimAfford ? aimColor : 'transparent'}
            fillOpacity={aimAfford ? 0.12 : 0}
            stroke={aimColor}
            strokeWidth={aimAfford ? 2.3 : 1.5}
            strokeDasharray={aimAfford ? undefined : '4 3'}
            className={aimAfford ? 'th-pulse' : undefined}
          />
        ))}
      {target && !aimOption && <circle r={ringR + 1} fill="none" stroke="var(--target)" strokeWidth="2.2" className="th-pulse" />}

      {/* Objective crest — chamfered diamond with faceted 4-point compass star */}
      {isObjective && (
        <g transform={`translate(${R * 0.78},${-R * 0.72})`} pointerEvents="none">
          <path d={chamferDiamondPath(8.2 * k, 2.2 * k)} fill="#0a0f18" stroke="#ffd27d" strokeWidth={1.25 * k} />
          <ObjectiveMark x={-4.6 * k} y={-4.6 * k} width={9.2 * k} height={9.2 * k} color="#ffd27d" />
        </g>
      )}

      {/* Sleek obsidian status badges */}
      {!aimOption && <StatusBadges items={issues} y={-R - 18 * k} k={k} />}

      {/* Crisp nameplate pill with left faction accent bar + SVG tier pips */}
      {label && (
        <g transform={`translate(0,${R + 16 * n})`} pointerEvents="none">
          {(() => {
            const textW = site.name.length * 6.55 * n;
            const pipsW = tierCount > 0 ? (tierCount * 7.2 + 3) * n : 0;
            const accentPad = site.owner ? 6 * n : 0;
            const innerW = textW + pipsW;
            const pillW = Math.max(46 * n, innerW + accentPad + 14 * n, showDetail ? (String(stat).length * 6.1 + 16) * n : 0);
            const pillH = (showDetail ? 33 : 18.5) * n;
            const contentStart = -innerW / 2 + accentPad * 0.35;
            const barCol = site.owner ? color : 'transparent';
            return (
              <>
                <rect
                  x={-pillW / 2}
                  y={-11.5 * n}
                  width={pillW}
                  height={pillH}
                  rx={5.5 * n}
                  fill="rgba(10,14,20,0.88)"
                  stroke={selected ? 'rgba(238,242,247,0.58)' : site.owner ? color : 'rgba(218,228,242,0.2)'}
                  strokeOpacity={selected ? 0.9 : site.owner ? 0.42 : 0.9}
                  strokeWidth={0.9 * n}
                />
                {site.owner && (
                  <rect
                    x={-pillW / 2 + 1.4 * n}
                    y={-10.1 * n}
                    width={3.2 * n}
                    height={pillH - 2.8 * n}
                    rx={1.5 * n}
                    fill={barCol}
                  />
                )}
                <text
                  x={contentStart}
                  y={1 * n}
                  textAnchor="start"
                  fontSize={11 * n}
                  fontWeight="600"
                  fill="#eef2f7"
                >
                  {site.name}
                </text>
                {tierCount > 0 &&
                  Array.from({ length: tierCount }, (_, idx) => {
                    const dx = contentStart + textW + (6.2 + idx * 7.2) * n;
                    const dy = -2.6 * n;
                    const pr = 2.4 * n;
                    return (
                      <path
                        key={idx}
                        d={`M${dx},${dy - pr} L${dx + pr},${dy} L${dx},${dy + pr} L${dx - pr},${dy} Z`}
                        fill="#ffd27d"
                      />
                    );
                  })}
                {showDetail && (
                  <text
                    y={14.5 * n}
                    textAnchor="middle"
                    fontSize={11 * n}
                    fill={threatened && site.owner === 'player' ? '#ff9a7a' : site.owner ? color : 'rgba(218,228,242,0.72)'}
                  >
                    {stat}
                  </text>
                )}
              </>
            );
          })()}
        </g>
      )}

      {/* Chamfered aim option pill */}
      {aimOption && (
        <g
          transform={`translate(0,${-R - 20 * n})`}
          style={{ cursor: aimAfford ? 'pointer' : 'default' }}
          onPointerDown={onDown}
          onPointerEnter={onEnter}
          onPointerLeave={onLeave}
        >
          <rect
            x={-aimW / 2}
            y={-10.5 * n}
            width={aimW}
            height={20.5 * n}
            rx={6 * n}
            fill={aimAfford ? '#0c121b' : '#151b25'}
            stroke={aimColor}
            strokeWidth={1.5 * n}
            opacity={aimAfford ? 0.96 : 0.72}
          />
          <text y={3.4 * n} textAnchor="middle" fontSize={11 * n} fontWeight="700" className="mod-mono" fill={aimAfford ? '#eef2f7' : 'rgba(218,228,242,0.55)'}>
            {aimOption.label}
          </text>
        </g>
      )}

      <circle r={R + 10} fill="transparent" className="th-hit" onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** Single-piece machined tactical counters: ground medallions & elevated delta air units. */
export const UnitMark = memo(function UnitMark({ u, t, night = 0, selected, hovered, target, idle = false, dim, label, zoomK, labelK = zoomK, draggable, onDown, onEnter, onLeave }) {
  const r = 12 * zoomK;
  const Icon = spatialGlyph(u.glyph);
  const color = SIDE_C[u.side] ?? 'var(--side-free)';
  const air = u.mobility === 'air';
  const moving = !!(u.leg || u.airTo);
  const flash = u.ruleFlash != null && t - u.ruleFlash < 2;
  const deg = ((u.heading ?? 0) * 180) / Math.PI;
  const lift = air ? 8 : 0;
  const iconS = 13 * zoomK;
  const coreFill = u.side === 'enemy' ? '#1a0f13' : u.side === 'npc' ? '#141222' : '#0c1422';
  const iconColor = u.side === 'npc' ? '#d4c6ff' : '#eef4fc';
  const strokeW = u.side === 'npc' ? 1.5 : 1.8;
  const taskR = r + 3.4;
  const taskCirc = 2 * Math.PI * taskR;

  return (
    <g transform={`translate(${u.pos.x},${u.pos.y})`} opacity={dim ? 0.32 : 1} style={{ transition: 'transform 0.68s linear, opacity 0.22s' }}>
      {/* Detached altitude shadow & subtle tick for air units */}
      {air ? (
        <g pointerEvents="none">
          <ellipse cx={3} cy={8} rx={r * 0.85} ry={r * 0.38} fill="#03060a" opacity="0.46" />
          <line x1={0} y1={-lift + r * 0.6} x2={0} y2={6} stroke={color} strokeOpacity="0.28" strokeWidth="1" strokeDasharray="2 2" />
        </g>
      ) : (
        <ellipse cx={0} cy={2.5} rx={r * 0.92} ry={r * 0.48} fill="#03060a" opacity="0.55" pointerEvents="none" />
      )}

      {idle && u.side === 'player' && !selected && (
        <circle cy={-lift} r={r + 4.5} fill="none" stroke="var(--side-player)" strokeWidth="1.7" className="th-ready-ring" pointerEvents="none" />
      )}

      {u.clash != null && t - u.clash < 2 && (
        <g transform={`translate(0,${-lift})`} pointerEvents="none">
          <circle r={r + 10} fill="none" stroke="#ff5e4d" strokeWidth="1.7" className="th-pulse" />
          <path d={`M${r * 0.7},${-r * 1.1} l3.5,-3.5 l2,4.5 l3.5,-3.5`} stroke="#ffe08a" strokeWidth="1.5" fill="none" className="wm-sparkle" />
        </g>
      )}

      <g transform={`translate(0,${-lift})`}>
        <g className={air ? 'wm-bob' : undefined}>
          {/* Moving directional prow chevron (and gentle headlight cone at night) */}
          {moving && (
            <g transform={`rotate(${deg})`} pointerEvents="none">
              {night > 0.35 && u.side !== 'npc' && (
                <path d={`M${r + 2},-3 L${r * 3.6},${-r * 0.85} L${r * 3.6},${r * 0.85} L${r + 2},3 Z`} fill="#fff4cf" opacity={0.14 * night} />
              )}
              <path d={`M${r + 1.5},-3.5 L${r + 6.8},0 L${r + 1.5},3.5 Z`} fill={color} stroke="#0a0f18" strokeWidth="0.6" />
            </g>
          )}

          {/* Air unit swept delta wing-flanges behind core */}
          {air && (
            <g transform={`rotate(${deg})`} pointerEvents="none">
              <path
                d={`M${r * 0.4},0 L${-r * 0.95},${-r * 1.25} L${-r * 0.55},0 L${-r * 0.95},${r * 1.25} Z`}
                fill={color}
                fillOpacity="0.22"
                stroke={color}
                strokeWidth="1.2"
                strokeLinejoin="miter"
              />
            </g>
          )}

          {/* Single-piece machined faction body */}
          {u.side === 'enemy' ? (
            <path d={chamferDiamondPath(r * 1.12, 3 * zoomK)} fill={coreFill} stroke={color} strokeWidth={strokeW} strokeLinejoin="miter" />
          ) : u.side === 'npc' ? (
            <path d={chamferSquarePath(r * 0.94, 3 * zoomK)} fill={coreFill} stroke={color} strokeWidth={strokeW} strokeLinejoin="miter" />
          ) : (
            <>
              <circle r={r} fill={coreFill} stroke={color} strokeWidth={strokeW} />
              <circle r={Math.max(5, r - 2.1)} fill="none" stroke="rgba(226,236,248,0.14)" strokeWidth="0.65" />
            </>
          )}

          {/* Full-clarity centered unit role glyph */}
          <Icon x={-iconS / 2} y={-iconS / 2} width={iconS} height={iconS} color={iconColor} strokeWidth={1.85} />

          {/* Perimeter task progress ring */}
          {u.task && (
            <circle
              r={taskR}
              fill="none"
              stroke="#eef2f7"
              strokeWidth="1.9"
              strokeDasharray={`${(u.task.prog / u.task.total) * taskCirc} ${taskCirc}`}
              transform="rotate(-90)"
              strokeLinecap="butt"
            />
          )}

          {/* Crisp automation badge (replaces Unicode ƒ) */}
          {u.doctrine && (
            <g transform={`translate(${r * 0.85},${-r * 0.85})`}>
              <circle r={5.5 * zoomK} fill={flash ? '#ffd27d' : '#0a0f18'} stroke="#ffd27d" strokeWidth={1 * zoomK} />
              <AutoLoopIcon x={-3.4 * zoomK} y={-3.4 * zoomK} width={6.8 * zoomK} height={6.8 * zoomK} color={flash ? '#0a0f18' : '#ffd27d'} strokeWidth={2.2} />
            </g>
          )}

          {/* Unit health micro-bar */}
          {u.strength < 99 && (
            <g transform={`translate(${-r * 0.9},${r + 4.8})`}>
              <rect width={r * 1.8} height={2.4} rx={1.2} fill="#0a0f18" fillOpacity="0.88" />
              <rect width={r * 1.8 * Math.max(0, u.strength / 100)} height={2.4} rx={1.2} fill={u.strength < 35 ? '#ff5e4d' : color} />
            </g>
          )}

          {selected && <circle r={r + 6.5} fill="none" stroke="#fff" strokeWidth="1.7" strokeDasharray="4 3" />}
          {target && <circle r={r + 6.5} fill="none" stroke="var(--target)" strokeWidth="2.1" className="th-pulse" />}
        </g>
      </g>

      {/* Crisp obsidian pill label matching SiteMark */}
      {label && (
        <g transform={`translate(0,${r + 6 * zoomK + 9 * labelK - lift * 0.25})`} pointerEvents="none">
          {(() => {
            const lk = Math.max(Math.min(1.15, zoomK), (labelK * 11) / 9.2);
            const pw = Math.max(40 * lk, u.name.length * 6 * lk + 12 * lk);
            const ph = 15 * lk;
            return (
              <>
                <rect x={-pw / 2} y={-ph / 2 - 1} width={pw} height={ph} rx={4.5 * lk} fill="rgba(10,14,20,0.88)" stroke={color} strokeOpacity="0.48" strokeWidth={0.85 * lk} />
                <text y={2.6 * lk} textAnchor="middle" className="mod-mono" fontSize={9.2 * lk} fontWeight="600" fill={color}>
                  {u.name}
                </text>
              </>
            );
          })()}
        </g>
      )}

      <circle r={r + 12} cy={-lift} fill="transparent" className={draggable ? 'th-drag' : 'th-hit'} onPointerDown={onDown} onPointerEnter={onEnter} onPointerLeave={onLeave} />
    </g>
  );
});

/** Last-known position of a contact that left sensor coverage. */
export function GhostContact({ id, seen, t, name, zoomK }) {
  const r = 10 * zoomK;
  const b = 4;
  return (
    <g transform={`translate(${seen.x},${seen.y})`} opacity="0.52" pointerEvents="none">
      <circle r={r + 10 + Math.min(40, (t - seen.t) * 2)} fill="none" stroke="var(--side-unknown)" strokeDasharray="2 4" strokeOpacity="0.5" />
      <path d={chamferDiamondPath(r, 2.5)} fill="#0c1118" fillOpacity="0.6" stroke="var(--side-enemy)" strokeWidth="1.2" strokeDasharray="3 2" />
      <path
        d={`M${-r - 3},${-r + b} V${-r - 3} H${-r + b} M${r - b},${-r - 3} H${r + 3} V${-r + b} M${r + 3},${r - b} V${r + 3} H${r - b} M${-r + b},${r + 3} H${-r - 3} V${r - b}`}
        fill="none"
        stroke="var(--side-unknown)"
        strokeOpacity="0.55"
        strokeWidth="1"
      />
      <text textAnchor="middle" y="3.5" fontSize="10" fontWeight="700" className="mod-mono" fill="var(--side-unknown)">
        ?
      </text>
      <text x={r + 8} y={r + 8} className="mod-mono" fontSize="9" fill="var(--side-unknown)">
        {name} · {t - seen.t} lalu
      </text>
    </g>
  );
}

// ── Relations ──────────────────────────────────────────────────────────────

export function endpointOf(s, pack, ref) {
  if (typeof ref === 'string' && ref.startsWith('region:')) {
    const g = pack.regions.find((r) => r.id === ref.slice(7));
    return g ? { x: g.at[0], y: g.at[1] - 40 } : null;
  }
  return s.sites[ref]?.pos ?? s.units[ref]?.pos ?? null;
}

/** Supply follows the road network from the hub to where the unit is. */
function roadPath(pack, s, hubId, unit) {
  const geo = geographyOf(pack);
  const toSite = unit.at ?? unit.leg?.to;
  if (unit.mobility === 'air' || !toSite) return null;
  const legs = findRoute(pack, s, hubId, toSite, 'player');
  if (!legs) return null;
  const pts = [];
  for (const l of legs) {
    const e = geo.edges[l.edge];
    for (let i = 0; i <= 10; i++) pts.push(along(e.geo, i / 10, l.reverse));
  }
  if (!pts.length) pts.push(s.sites[hubId].pos);
  if (unit.leg) pts.push(unit.pos);
  return pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

export function Links({ pack, s, links, uid, names, focus, preview }) {
  return (
    <g pointerEvents="none">
      {links.map((l) => {
        const a = endpointOf(s, pack, l.a);
        const b = endpointOf(s, pack, l.b);
        if (!a || !b) return null;
        const c = LINK_C[l.type];
        const op = preview ? 0.5 : 1;
        let d = `M${a.x},${a.y} L${b.x},${b.y}`;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const curve = (k) => `M${a.x},${a.y} Q${mx - (dy / len) * len * k},${my + (dx / len) * len * k} ${b.x},${b.y}`;
        let body;
        if (l.type === 'supply') {
          const rp = s.units[l.b] ? roadPath(pack, s, l.a, s.units[l.b]) : null;
          d = rp ?? curve(0.08);
          body = (
            <>
              <path d={d} stroke={c} strokeOpacity={0.35 * op} strokeWidth={1.2 + (l.weight ?? 1) * 1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} stroke={c} strokeOpacity={0.95 * op} strokeWidth="3" strokeDasharray="0.1 12" strokeLinecap="round" fill="none" className="th-flow" />
            </>
          );
        } else if (l.type === 'influence') {
          d = curve(0.18);
          const sc = l.side === 'enemy' ? 'var(--side-enemy)' : c;
          body = (
            <>
              <path d={d} stroke={sc} strokeOpacity={0.2 * op} strokeWidth={4 + (l.weight ?? 1) * 2} fill="none" strokeLinecap="round" />
              <path d={d} stroke={sc} strokeOpacity={0.85 * op} strokeWidth="1.2" fill="none" />
              <circle cx={b.x} cy={b.y} r="3" fill={sc} opacity={op} />
            </>
          );
        } else if (l.type === 'threat') {
          body = <path d={l.intent ? curve(0.12) : d} stroke={c} strokeOpacity={(0.5 + 0.5 * (l.weight ?? 1)) * op} strokeWidth={l.intent ? 1.8 : 1.4} strokeDasharray="6 4" fill="none" markerEnd={`url(#${uid}-arrow-threat)`} className={l.intent ? 'th-flow' : undefined} />;
        } else if (l.type === 'alliance') {
          d = curve(0.14);
          body = (
            <>
              <path d={d} stroke={c} strokeOpacity={0.9 * op} strokeWidth="3.4" fill="none" />
              <path d={d} stroke="var(--th-bg)" strokeWidth="1.3" fill="none" />
              <circle cx={a.x} cy={a.y} r="3.4" fill={c} opacity={op} />
            </>
          );
        } else {
          body = <path d={d} stroke={c} strokeOpacity={0.9 * op} strokeWidth="1.6" strokeDasharray="1 5" strokeLinecap="round" fill="none" className="th-flow-slow" />;
        }
        return (
          <g key={l.id}>
            <path d={d} stroke="#0e1118" strokeOpacity={0.4 * op} strokeWidth={l.type === 'influence' ? 4 : 5} fill="none" strokeLinecap="round" />
            {body}
            {focus && (
              <g transform={`translate(${mx},${my})`}>
                <rect x={-((names[l.type] ?? l.type).length * 3.7 + 8)} y="-8" width={(names[l.type] ?? l.type).length * 7.4 + 16} height="16" rx="8" fill="var(--th-bg)" stroke={c} strokeOpacity="0.6" />
                <text textAnchor="middle" y="4" fontSize="12" fill={c}>
                  {l.label ?? names[l.type] ?? l.type}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Enemy intent: where a visible opponent is heading and what for. */
export function Intents({ pack, s, items, uid }) {
  return (
    <g pointerEvents="none">
      {items.map((u) => {
        const t = s.sites[u.intent.target];
        if (!t) return null;
        const a = u.pos;
        const b = t.pos;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - 30;
        const verb = pack.ops?.[u.intent.op]?.label ?? (u.intent.kind === 'move' ? 'Bergerak' : u.intent.kind);
        return (
          <g key={u.id}>
            <path d={`M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`} stroke="var(--ln-threat)" strokeWidth="1.6" strokeDasharray="5 5" fill="none" markerEnd={`url(#${uid}-arrow-intent)`} className="th-flow" opacity="0.85" />
            <g transform={`translate(${mx},${my + 4})`}>
              {(() => {
                const txt = `→ ${verb.slice(0, 12)}`;
                const w = Math.max(48, txt.length * 6.4 + 14);
                return (
                  <>
                    <rect x={-w / 2} y="-8" width={w} height="15" rx="7.5" fill="rgba(13,13,12,0.9)" stroke="var(--ln-threat)" strokeOpacity="0.6" />
                    <text textAnchor="middle" y="3.6" fontSize="11.5" fill="var(--ln-threat)">
                      {txt}
                    </text>
                  </>
                );
              })()}
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** A unit's committed plan: current route + following steps, numbered. */
export function planGeometry(pack, s, u) {
  const geo = geographyOf(pack);
  const pts = [u.pos];
  const chips = [];
  if (u.mobility === 'air') {
    const steps = [...(u.airTo ? [{ to: u.airTo }] : []), ...u.plan];
    for (const st of steps) {
      if (st.to) {
        const p = geo.siteAt[st.to];
        pts.push(p);
        chips.push({ x: p.x, y: p.y, op: st.op });
      } else if (st.op && chips.length) chips[chips.length - 1].op = st.op;
    }
  } else {
    const push = (legs) => {
      for (const l of legs) {
        const e = geo.edges[l.edge];
        for (let i = 1; i <= 8; i++) pts.push(along(e.geo, i / 8, l.reverse));
      }
    };
    if (u.leg) {
      const e = geo.edges[u.leg.edge];
      for (let i = 1; i <= 6; i++) pts.push(along(e.geo, u.leg.frac + ((1 - u.leg.frac) * i) / 6, u.leg.reverse));
    }
    push(u.route);
    let at = u.route.length ? u.route[u.route.length - 1].to : u.leg ? u.leg.to : u.at;
    if (u.route.length || u.leg) chips.push({ x: geo.siteAt[at].x, y: geo.siteAt[at].y, op: u.plan[0]?.to === at ? u.plan[0]?.op : null });
    for (const st of u.plan) {
      if (st.to && st.to !== at) {
        const legs = findRoute(pack, s, at, st.to, 'player');
        if (legs) push(legs);
        at = st.to;
        chips.push({ x: geo.siteAt[at].x, y: geo.siteAt[at].y, op: st.op });
      } else if (st.op && chips.length && !chips[chips.length - 1].op) chips[chips.length - 1].op = st.op;
    }
  }
  if (u.task) {
    const tgt = s.sites[u.task.target] ?? s.units[u.task.target];
    if (tgt && !chips.length) chips.push({ x: tgt.pos.x, y: tgt.pos.y, op: u.task.op, active: true });
  }
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  return { d: pts.length > 1 ? d : null, chips, end: pts[pts.length - 1] };
}

export function Plans({ pack, s, selected, uid, onChipDown }) {
  const units = Object.values(s.units).filter((u) => u.side === 'player' && !u.dead);
  return (
    <g>
      {units.map((u) => {
        const geo = planGeometry(pack, s, u);
        const sel = u.id === selected;
        if (!geo.d && !geo.chips.length) return null;
        return (
          <g key={u.id} opacity={sel ? 1 : 0.8} pointerEvents={sel ? undefined : 'none'}>
            {geo.d && <path d={geo.d} stroke="#0e1118" strokeOpacity="0.5" strokeWidth={sel ? 5 : 4} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
            {geo.d && <path d={geo.d} stroke={sel ? '#ffffff' : 'var(--side-player)'} strokeWidth={sel ? 2.4 : 2} strokeDasharray="7 7" fill="none" markerEnd={`url(#${uid}-arrow-plan)`} strokeLinejoin="round" strokeLinecap="round" className="wm-march" />}
            {geo.chips.map((c, i) => {
              const Icon = c.op ? opIcon(pack.ops?.[c.op]) : null;
              const last = i === geo.chips.length - 1;
              return (
                <g key={i} transform={`translate(${c.x + 14},${c.y + 14})`}>
                  <circle r="9" fill="#0b1019" stroke="#e8ecf0" strokeWidth="1.2" />
                  {Icon ? <Icon x={-5} y={-5} width={10} height={10} color="#eef4fc" strokeWidth={2.2} /> : <text textAnchor="middle" y="3.4" fontSize="9.2" className="mod-mono" fill="#eef4fc">{i + 1}</text>}
                  {sel && last && (
                    <circle r="12" fill="transparent" className="th-drag" onPointerDown={(e) => onChipDown?.(e, u.id)}>
                      <title>Seret dari sini untuk menambah langkah</title>
                    </circle>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Route preview while dragging or aiming an order. */
export function DragPreview({ preview, cursor, from, ok, eta, color }) {
  if (!preview) {
    return from && cursor ? <line x1={from.x} y1={from.y} x2={cursor.x} y2={cursor.y} stroke={color ?? 'var(--th-text-2)'} strokeWidth="1.6" strokeDasharray="4 4" pointerEvents="none" /> : null;
  }
  const strokeC = color ?? (ok ? 'var(--target)' : '#e8ecf0');
  const allPts = preview.segments.flatMap((seg) => seg.pts);
  const mid = allPts.length ? allPts[Math.floor(allPts.length / 2)] : null;
  return (
    <g pointerEvents="none">
      {preview.segments.map((seg, i) => {
        const parts = [];
        let cur = [seg.pts[0]];
        let risky = seg.risky[0];
        for (let k = 1; k < seg.pts.length; k++) {
          cur.push(seg.pts[k]);
          if (seg.risky[k] !== risky || k === seg.pts.length - 1) {
            parts.push({ pts: cur, risky });
            cur = [seg.pts[k]];
            risky = seg.risky[k];
          }
        }
        return parts.map((p, j) => (
          <g key={`${i}-${j}`}>
            <path
              d={p.pts.map((q, n) => `${n ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}
              stroke="#0d0d0c"
              strokeWidth="6"
              strokeOpacity="0.45"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={p.pts.map((q, n) => `${n ? 'L' : 'M'}${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')}
              stroke={p.risky ? 'var(--ln-threat)' : strokeC}
              strokeWidth="3.2"
              strokeDasharray="8 6"
              strokeLinecap="round"
              fill="none"
              opacity="0.96"
              className="th-guide-flow"
            />
          </g>
        ));
      })}
      {mid && eta != null && eta > 0 && (
        <g transform={`translate(${mid.x},${mid.y - 12})`}>
          <rect x="-24" y="-9.5" width="48" height="19" rx="9.5" fill="#11161d" stroke={strokeC} strokeWidth="1.2" opacity="0.95" />
          <text textAnchor="middle" y="3.5" fontSize="10" fontWeight="700" className="mod-mono" fill="#f4f0e6">
            ±{eta}
          </text>
        </g>
      )}
    </g>
  );
}

const SPARKS = ['#62ffb6', '#ffd27d', '#8fb3ff', '#ede8dd', '#ff8a5c'];

/** Event ripples: captures, losses, contacts, with CSS-only celebration sparks. */
export function Bursts({ items }) {
  return (
    <g pointerEvents="none">
      {items.map((b) => (
        <g key={b.id} transform={`translate(${b.x},${b.y})`}>
          <circle r="18" fill="none" stroke={b.color} strokeWidth={b.celebrate ? 2.8 : 2} className="th-ping" />
          <circle r="18" fill="none" stroke={b.color} strokeWidth="1.4" className="th-ping" style={{ animationDelay: '0.22s' }} />
          {b.celebrate &&
            Array.from({ length: 12 }, (_, i) => {
              const ang = (i / 12) * Math.PI * 2 + 0.15;
              const d = 34 + (i % 3) * 14;
              const dx = Math.cos(ang) * d;
              const dy = Math.sin(ang) * d * 0.72 - 10;
              const c = i % 3 === 0 ? b.color : SPARKS[i % SPARKS.length];
              return (
                <circle
                  key={i}
                  r={i % 2 ? 2.6 : 3.4}
                  fill={c}
                  className="th-confetti"
                  style={{ '--dx': `${dx.toFixed(1)}px`, '--dy': `${dy.toFixed(1)}px`, animationDelay: `${(i % 4) * 0.03}s` }}
                />
              );
            })}
        </g>
      ))}
    </g>
  );
}
