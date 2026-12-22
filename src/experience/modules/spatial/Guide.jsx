// PLATFORM · spatial: diegetic, non-blocking guidance & attention triage.
//
// OpeningInvite  — compact mission pill at the top of the live map (never dims
//                  or blocks the board). Points directly to the top opportunity
//                  so the player tastes their first order within seconds.
// HotspotBeacons — ≤ 3 pulsing, clickable badges directly on the map (≤ 1
//                  threat, ≤ 2 opportunities) plus a subtle guide arc on the
//                  very first move before time starts.
// OffscreenPings — viewport-edge arrows for urgent threats/crisis targets that
//                  lie outside the current camera frame (tap to pan).

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertDiamondIcon,
  ArrowRightIcon,
  ClaimIcon,
  CloseIcon,
  DirectionArrow,
  FactionSwatch,
  InfoIcon,
  ObjectiveMark,
  PlayIcon,
  opIcon,
} from './icons';
import { padOf } from './Entities';
import { useSayOnShow, useReadAloud } from '../../voice/useVoice';

/** Non-blocking opening strip anchored cleanly at the top-center of the map. */
export function OpeningInvite({ pack, topOpportunity, onStart, onQuickPick }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const me = pack.sides?.player?.label ?? 'Kamu';
  const them = pack.sides?.enemy?.label ?? 'Lawan';
  const TopOpIcon = topOpportunity?.isObj ? ObjectiveMark : opIcon(topOpportunity?.op) ?? ClaimIcon;
  useSayOnShow(pack.mission, { by: 'narrator', pri: 2, delay: 400 });
  useReadAloud([pack.mission, pack.brief]);

  return (
    <div className="absolute inset-x-0 top-12 sm:top-3 z-30 flex justify-center px-2.5 pointer-events-none">
      <motion.div
        className="w-[min(520px,100%)] pointer-events-auto rounded-[16px] border px-3.5 py-2.5 shadow-2xl"
        style={{ background: 'rgba(13,17,24,0.92)', borderColor: 'rgba(90,168,255,0.38)', backdropFilter: 'blur(8px)' }}
        initial={{ opacity: 0, y: -12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="xp-kicker" style={{ color: '#8fb3ff' }}>
                Siap mulai
              </span>
              <span className="xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
                · ketuk peta langsung atau tekan Mulai
              </span>
            </div>
            <p className="xp-serif text-[15px] sm:text-[16px] leading-snug mt-0.5">{pack.mission}</p>
            {topOpportunity && (
              <p className="text-[11.5px] mt-1 leading-snug" style={{ color: 'var(--xp-ink-2)' }}>
                Ketuk titik berkilau <b style={{ color: '#8fd3ff' }}>{topOpportunity.site.name}</b> untuk perintah pertama — waktu berjalan otomatis.
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 flex-none">
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              className="mod-icon h-8 w-8"
              aria-expanded={infoOpen}
              aria-label="Ringkasan singkat"
              title="Info singkat"
            >
              {infoOpen ? <CloseIcon className="h-3.5 w-3.5" /> : <InfoIcon className="h-3.5 w-3.5" />}
            </button>
            <button type="button" autoFocus className="xp-btn xp-btn-solid h-8 px-3 text-[12.5px] whitespace-nowrap" onClick={onStart}>
              <PlayIcon className="h-3 w-3" /> Mulai
            </button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {topOpportunity && (
            <button
              type="button"
              onClick={() => onQuickPick?.(topOpportunity.site.id)}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition-transform active:scale-95"
              style={{ background: 'rgba(90,168,255,0.14)', color: '#d5e6ff', border: '1px solid rgba(90,168,255,0.48)' }}
            >
              <TopOpIcon className="h-3 w-3" style={{ color: topOpportunity.isObj ? '#ffd27d' : '#8fb3ff' }} />
              Sorot {topOpportunity.site.name}
              {topOpportunity.gain >= 0.01 && (
                <span className="xp-mono text-[10px]" style={{ color: '#62ffb6' }}>
                  +{Math.round(topOpportunity.gain * 100)}%
                </span>
              )}
              <ArrowRightIcon className="h-3 w-3" />
            </button>
          )}
          <span className="inline-flex items-center gap-2.5 ml-auto text-[10.5px]" style={{ color: 'var(--xp-ink-3)' }}>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-player)' }}>
              <FactionSwatch side="player" size={9} /> {me}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--side-enemy)' }}>
              <FactionSwatch side="enemy" size={9} /> {them}
            </span>
            <span className="inline-flex items-center gap-1">
              <FactionSwatch side="free" size={9} /> Bebas
            </span>
          </span>
        </div>

        {infoOpen && (
          <div className="mt-2 pt-2 border-t text-[12px] leading-relaxed space-y-1" style={{ borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-2)' }}>
            {pack.brief && <p>{pack.brief}</p>}
            <p className="text-[11px]" style={{ color: 'var(--xp-ink-3)' }}>
              Ketuk <b>titik</b> untuk memilih aksi (sistem memilihkan {pack.vocab?.unit?.toLowerCase() ?? 'unit'} terbaik), atau ketuk <b>kartu unit</b> di bawah untuk membidik manual. Waktu berhenti otomatis saat kamu memilih.
            </p>
          </div>
        )}
      </motion.div>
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
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1 text-[11px] font-bold shadow-xl border"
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
