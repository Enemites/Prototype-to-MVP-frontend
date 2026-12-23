// PLATFORM · spatial: diegetic, non-blocking guidance & attention triage.
//
// OrderBar       — what idle units could do now, at the bottom near the thumb.
//                  One tap gives the order; the first one starts the clock.
// HotspotBeacons — ≤ 3 pulsing, clickable badges directly on the map (≤ 1
//                  threat, ≤ 2 opportunities) plus a subtle guide arc on the
//                  very first move before time starts.
// OffscreenPings — viewport-edge arrows for urgent threats/crisis targets that
//                  lie outside the current camera frame (tap to pan).

import {
  AlertDiamondIcon,
  ClaimIcon,
  DirectionArrow,
  ObjectiveMark,
  ReserveIcon,
  opIcon,
} from './icons';
import { padOf } from './Entities';
import { useSayOnShow, useReadAloud } from '../../voice/useVoice';

/** What the idle units could do now, one tap each. The first tap also starts the clock. */
export function OrderBar({ pack, orders, threat, started, clock, cost, onPick }) {
  useSayOnShow(pack.mission, { by: 'narrator', pri: 2, delay: 400 });
  useReadAloud([pack.mission, pack.brief]);
  const free = [...new Set(orders.filter((o) => o.unit && !o.busy).map((o) => o.unit.name))];
  return (
    <div className="sp-orders" role="group" aria-label="Perintah yang tersedia" onPointerDown={(e) => e.stopPropagation()}>
      <p>
        {!started ? (
          pack.mission
        ) : threat ? (
          <>
            <b>{threat.site.name}</b> {threat.enemy ? `diincar ${threat.enemy.name}.` : 'hampir lepas.'}
          </>
        ) : free.length ? (
          <>
            <b>{free.join(' dan ')}</b> menunggu perintah.
          </>
        ) : (
          'Bantuan bisa didatangkan sekarang.'
        )}
      </p>
      <div data-n={orders.length}>
        {orders.map((o) => {
          const Icon = o.pool ? ReserveIcon : opIcon(o.op) ?? ClaimIcon;
          return (
            <button key={o.key} type="button" onClick={() => onPick(o)} data-threat={o.kind === 'threat' || undefined} data-testid="spatial-order">
              <Icon className="h-5 w-5" aria-hidden />
              <span>
                <b>{o.pool ? `Tambah ${o.pool.name}` : `${o.op.label}, ${o.site.name}`}</b>
                <small>
                  {o.pool ? `${cost(o.pool.cost ?? 0)}, mulai dari ${o.site.name}` : `${o.unit.name}${o.busy ? ' ditarik' : ''}${o.eta ? `, tiba ${clock(o.eta)}` : ', sudah di tempat'}`}
                </small>
              </span>
              {o.gain >= 0.01 && <i>+{Math.round(o.gain * 100)}%</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Diegetic on-map beacons (≤ 3 total: ≤ 1 threat, ≤ 2 opportunities).
 * Before `started`, also draws one clean dashed arc connecting the suggested
 * idle unit to the top opportunity so *who → where* is obvious at a glance.
 */
export function HotspotBeacons({ hotspots, started, shownUnits = [], k = 1, onPickSite }) {
  if (!hotspots?.all?.length) return null;
  const firstOpp = hotspots.opportunities?.[0] ?? null;
  const firstUnitPos =
    !started && firstOpp?.unit
      ? shownUnits.find((u) => u.id === firstOpp.unit.id)?.pos ?? firstOpp.unit.pos
      : null;

  return (
    <g pointerEvents="none">
      {!started && firstOpp && firstUnitPos && (
        <g>
          {(() => {
            const from = firstUnitPos;
            const to = firstOpp.site.pos;
            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2 - Math.min(110, dist * 0.24);
            const d = `M${from.x},${from.y} Q${mx},${my} ${to.x},${to.y}`;
            const ang = Math.atan2(to.y - my, to.x - mx);
            const ah = 10 * k;
            const stopDist = (padOf(firstOpp.site) + 9) * Math.max(0.9, Math.min(1.1, k));
            const ax = to.x - Math.cos(ang) * stopDist;
            const ay = to.y - Math.sin(ang) * stopDist;
            return (
              <>
                <path d={d} fill="none" stroke="rgba(6,10,16,0.6)" strokeWidth={6 * k} strokeLinecap="round" />
                <path d={d} fill="none" stroke="#8fd3ff" strokeWidth={2.6 * k} strokeDasharray={`${8 * k} ${6 * k}`} strokeLinecap="round" className="th-guide-flow" />
                <path
                  d={`M${ax},${ay} l${-Math.cos(ang - 0.5) * ah},${-Math.sin(ang - 0.5) * ah} M${ax},${ay} l${-Math.cos(ang + 0.5) * ah},${-Math.sin(ang + 0.5) * ah}`}
                  stroke="#8fd3ff"
                  strokeWidth={2.6 * k}
                  strokeLinecap="square"
                />
                <circle cx={from.x} cy={from.y} r={16 * k} fill="none" stroke="#8fd3ff" strokeWidth={2 * k} className="th-ready-ring" />
              </>
            );
          })()}
        </g>
      )}

      {hotspots.all.map((h) => {
        const isThreat = h.kind === 'threat';
        const color = isThreat ? '#ff5e4d' : h.isObj ? '#ffd27d' : h.archetype?.color ?? '#8fb3ff';
        const bg = isThreat ? '#221012' : '#0c121b';
        const Icon = isThreat ? AlertDiamondIcon : h.isObj ? ObjectiveMark : opIcon(h.op) ?? ClaimIcon;
        const text = h.label;
        const iconS = 11 * k;
        const padL = 8 * k;
        const gap = 5 * k;
        const padR = 9 * k;
        const pillW = Math.max(62 * k, padL + iconS + gap + text.length * 6.4 * k + padR);
        const pillH = 22 * k;
        const R = padOf(h.site);
        const offsetY = -(R + 25 * Math.max(0.85, Math.min(1.15, k)));
        return (
          <g key={h.key} transform={`translate(${h.site.pos.x},${h.site.pos.y})`}>
            <circle
              r={R + 10}
              fill="none"
              stroke={color}
              strokeWidth={(isThreat ? 2.4 : 1.9) * k}
              strokeDasharray={isThreat ? undefined : `${5 * k} ${4 * k}`}
              className="th-pulse"
            />
            <g
              transform={`translate(0,${offsetY})`}
              style={{ cursor: 'pointer', pointerEvents: 'auto' }}
              role="button"
              tabIndex={0}
              aria-label={`${h.site.name}: ${text}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                onPickSite?.(h.site.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPickSite?.(h.site.id);
                }
              }}
            >
              <g className="th-beacon-bob">
                {/* Thin architectural stem + anchor dot */}
                <line x1={0} y1={pillH / 2} x2={0} y2={pillH / 2 + 6 * k} stroke={color} strokeWidth={1.2 * k} strokeOpacity="0.85" />
                <circle cx={0} cy={pillH / 2 + 6 * k} r={1.8 * k} fill={color} />

                <rect
                  x={-pillW / 2}
                  y={-pillH / 2}
                  width={pillW}
                  height={pillH}
                  rx={5.5 * k}
                  fill={bg}
                  fillOpacity="0.96"
                  stroke={color}
                  strokeWidth={1.45 * k}
                />
                <Icon
                  x={-pillW / 2 + padL}
                  y={-iconS / 2}
                  width={iconS}
                  height={iconS}
                  color={color}
                  strokeWidth={2}
                />
                <text
                  x={-pillW / 2 + padL + iconS + gap}
                  y={3.6 * k}
                  textAnchor="start"
                  fontSize={10.2 * k}
                  fontWeight="700"
                  className="mod-mono"
                  fill={isThreat ? '#ffd5cd' : '#eef2f7'}
                >
                  {text}
                </text>
              </g>
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** Viewport-edge directional pills for urgent targets outside the camera frame. */
export function OffscreenPings({ items, view, size, onFocus }) {
  if (!view || !items?.length || !size?.w || !size?.h) return null;
  const off = items.filter(
    (it) => it.pos && (it.pos.x < view.x + 12 || it.pos.x > view.x + view.w - 12 || it.pos.y < view.y + 12 || it.pos.y > view.y + view.h - 12)
  );
  if (!off.length) return null;
  const cx = view.x + view.w / 2;
  const cy = view.y + view.h / 2;
  const halfW = Math.max(40, size.w / 2 - 74);
  const halfH = Math.max(40, size.h / 2 - 58);

  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      {off.slice(0, 2).map((it) => {
        const dx = it.pos.x - cx;
        const dy = it.pos.y - cy;
        const scale = Math.max(Math.abs(dx) / halfW, Math.abs(dy) / halfH, 0.001);
        const sx = size.w / 2 + dx / scale;
        const sy = size.h / 2 + dy / scale;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <button
            key={it.id}
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onFocus?.(it.pos, it.siteId)}
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-[12px] font-bold shadow-xl border"
            style={{ left: sx, top: sy, background: 'rgba(34,16,18,0.95)', borderColor: '#ff5e4d', color: '#ffd5cd' }}
          >
            <DirectionArrow angle={angle} className="h-3.5 w-3.5" style={{ color: '#ff5e4d' }} />
            <span className="truncate max-w-[140px]">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
