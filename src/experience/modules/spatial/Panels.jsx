// PLATFORM · Theatre panels. Words come from the pack; structure is fixed.

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import {
  AutoLoopIcon,
  CheckMarkIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  CrossMarkIcon,
  DeployIcon,
  EyeIcon,
  LayersIcon,
  ReserveIcon,
  ReticleIcon,
  SwapIcon,
  TargetIcon,
  TierPips,
  WaypointIcon,
  opIcon,
  spatialGlyph,
} from './icons';
import { SIDE_C, LINK_C, framePath } from './Entities';
import { clockLabel } from '../kit/Hud';
import { doctrinePresets, isUnitBusy } from './tactics';

const pct = (v) => `${Math.round(v * 100)}%`;

/** The scoreboard: share of the board, us | contested | them. */
export function Scoreboard({ pack, s }) {
  const me = s.share;
  const them = s.enemyShare;
  const rest = Math.max(0, 1 - me - them);
  const target = pack.objectives?.find((o) => o.kind === 'share')?.value;
  return (
    <div className="min-w-0 flex-1 max-w-[520px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="mod-mono text-[13px] whitespace-nowrap" style={{ color: 'var(--side-player)' }}>
          <span className="hidden sm:inline">{pack.sides?.player?.label ?? 'Kita'} </span>
          <b className="text-[17px] font-medium">{pct(me)}</b>
        </span>
        <span className="mod-cap hidden sm:inline">{pack.vocab?.score ?? 'Kendali'}</span>
        <span className="mod-mono text-[13px] whitespace-nowrap" style={{ color: 'var(--side-enemy)' }}>
          <b className="text-[17px] font-medium">{pct(them)}</b>
          <span className="hidden sm:inline"> {pack.sides?.enemy?.label ?? 'Lawan'}</span>
        </span>
      </div>
      <div className="relative mt-1.5 h-[8px] rounded-sm overflow-hidden flex" style={{ background: 'var(--th-edge)' }}>
        <div style={{ width: pct(me), background: 'var(--side-player)', transition: 'width 0.8s' }} />
        <div style={{ width: pct(rest), background: 'transparent' }} />
        <div style={{ width: pct(them), background: 'var(--side-enemy)', transition: 'width 0.8s' }} />
        {target && <div className="absolute top-[-3px] bottom-[-3px] w-[2px]" style={{ left: pct(target), background: 'var(--th-text)' }} title={`Target ${pct(target)}`} />}
      </div>
    </div>
  );
}

export function Resource({ pack, s }) {
  return (
    <div className="leading-none">
      <div className="mod-cap">{pack.vocab?.resource ?? 'Sumber daya'}</div>
      <div className="mod-mono text-[17px] mt-1">
        {Math.round(s.res.player)}
        <span className="text-[11px] ml-1" style={{ color: 'var(--th-text-3)' }}>
          {pack.vocab?.resourceUnit ?? ''}
        </span>
      </div>
    </div>
  );
}

/** Lenses: each one answers one question by showing one relation type. */
export function LensRail({ pack, s, lens, setLens, counts, vertical = true }) {
  const list = pack.lenses ?? [];
  if (!vertical)
    return (
      <div className="flex gap-1.5 overflow-x-auto mod-scroll pb-1" role="toolbar" aria-label="Lensa relasi">
        <button className="mod-chip" aria-pressed={!lens} onClick={() => setLens(null)}>
          <LayersIcon className="h-3 w-3" /> Medan
        </button>
        {list.map((l) => (
          <button key={l.id} className="mod-chip" aria-pressed={lens === l.type} onClick={() => setLens(lens === l.type ? null : l.type)}>
            <span className="h-2 w-2 rounded-full" style={{ background: LINK_C[l.type] }} />
            {l.label}
          </button>
        ))}
      </div>
    );
  return (
    <div role="toolbar" aria-label="Lensa relasi" className="grid gap-1">
      <div className="mod-cap px-1 mb-1 flex items-center gap-1.5">
        <LayersIcon className="h-3 w-3" /> Lensa
      </div>
      <LensButton active={!lens} onClick={() => setLens(null)} color="var(--th-text-3)" label="Medan" question="Peta bersih: wilayah, jalur, unit." />
      {list.map((l) => (
        <LensButton key={l.id} active={lens === l.type} onClick={() => setLens(lens === l.type ? null : l.type)} color={LINK_C[l.type]} label={l.label} question={l.question} count={counts[l.type] ?? 0} />
      ))}
      <p className="mod-cap px-1 mt-1 normal-case tracking-normal text-[10.5px] leading-snug" style={{ letterSpacing: 0 }}>
        Klik sebuah titik atau unit untuk melihat hanya relasinya. L = ganti lensa.
      </p>
    </div>
  );
}

function LensButton({ active, onClick, color, label, question, count }) {
  return (
    <button onClick={onClick} aria-pressed={active} className="text-left rounded-lg px-2.5 py-2 transition-colors" style={{ background: active ? 'var(--th-panel-3)' : 'transparent', border: `1px solid ${active ? 'var(--th-edge-2)' : 'transparent'}` }}>
      <div className="flex items-center gap-2">
        <span className="h-[3px] w-4 rounded-full" style={{ background: color }} />
        <span className="text-[13px] font-medium" style={{ color: active ? 'var(--th-text)' : 'var(--th-text-2)' }}>
          {label}
        </span>
        {count != null && (
          <span className="ml-auto mod-mono text-[10.5px]" style={{ color: 'var(--th-text-3)' }}>
            {count}
          </span>
        )}
      </div>
      <div className="text-[11.5px] leading-snug mt-0.5 pl-6" style={{ color: 'var(--th-text-3)' }}>
        {question}
      </div>
    </button>
  );
}

export function Objectives({ s }) {
  return (
    <div className="grid gap-1.5">
      <div className="mod-cap px-1 flex items-center gap-1.5">
        <TargetIcon className="h-3 w-3" /> Sasaran
      </div>
      {(s.objectives ?? []).map((o) => (
        <div key={o.id} className="px-1">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="inline-flex items-center justify-center w-3.5 flex-none" style={{ color: o.done ? 'var(--good)' : o.failed ? 'var(--bad)' : 'var(--th-text-3)' }}>
              {o.done ? (
                <CheckMarkIcon className="h-3 w-3" />
              ) : o.failed ? (
                <CrossMarkIcon className="h-3 w-3" />
              ) : (
                <span className="inline-block h-2 w-2 rounded-full border" style={{ borderColor: 'currentColor' }} />
              )}
            </span>
            <span style={{ color: o.failed ? 'var(--th-text-3)' : 'var(--th-text)' }}>{o.label}</span>
          </div>
          <div className="ml-5 mt-1 h-[3px] rounded-full overflow-hidden" style={{ background: 'var(--th-edge)' }}>
            <div className="h-full" style={{ width: pct(o.progress ?? 0), background: o.done ? 'var(--good)' : o.failed ? 'var(--bad)' : 'var(--th-text-3)', transition: 'width 0.6s' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Legend: only what is on the map right now, in the pack's words. */
export function Legend({ pack, types, roads }) {
  const sides = ['player', 'enemy', 'npc'];
  return (
    <div className="rounded-lg px-3 py-2.5 text-[11px] max-w-[280px]" style={{ background: 'rgba(11,14,18,0.86)', border: '1px solid var(--th-edge)' }}>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {sides.map((k) => (
          <span key={k} className="flex items-center gap-1.5" style={{ color: 'var(--th-text-2)' }}>
            <svg width="14" height="14" viewBox="-8 -8 16 16" aria-hidden>
              <path d={framePath(k, 5.5)} fill="none" stroke={SIDE_C[k]} strokeWidth="1.6" />
            </svg>
            {pack.sides?.[k]?.label ?? k}
          </span>
        ))}
        <span className="flex items-center gap-1.5" style={{ color: 'var(--th-text-2)' }}>
          <svg width="14" height="14" viewBox="-8 -8 16 16" aria-hidden>
            <path d={framePath('free', 5)} fill="none" stroke="var(--side-free)" strokeDasharray="2 2" />
          </svg>
          Kosong
        </span>
      </div>
      {types.length > 0 && (
        <div className="mt-2 pt-2 grid gap-1" style={{ borderTop: '1px solid var(--th-edge)' }}>
          {types.map((t) => (
            <div key={t} className="flex items-center gap-2" style={{ color: 'var(--th-text-2)' }}>
              <LinkSwatch type={t} />
              <span>
                <b className="font-medium" style={{ color: LINK_C[t] }}>
                  {pack.linkNames?.[t] ?? t}
                </b>{' '}
                — {LINK_MEANING[t]}
              </span>
            </div>
          ))}
        </div>
      )}
      {roads && (
        <div className="mt-2 pt-2 flex flex-wrap gap-x-3 gap-y-1" style={{ borderTop: '1px solid var(--th-edge)', color: 'var(--th-text-3)' }}>
          {[
            ['tol', '#e7b866', 3, undefined],
            ['jalan', '#efe3c8', 2, undefined],
            ['jalan tanah', '#d8c9a9', 1.4, '4 3'],
          ].map(([t, c, w, d]) => (
            <span key={t} className="flex items-center gap-1.5">
              <svg width="18" height="6" aria-hidden>
                <line x1="0" y1="3" x2="18" y2="3" stroke="#2a1d10" strokeWidth={w + 2.4} />
                <line x1="0" y1="3" x2="18" y2="3" stroke={c} strokeWidth={w} strokeDasharray={d} />
              </svg>
              {t}
            </span>
          ))}
          <span className="flex items-center gap-1.5">
            <svg width="18" height="6" aria-hidden>
              <line x1="0" y1="3" x2="18" y2="3" stroke="#f4ecd8" strokeWidth="1.4" strokeDasharray="3 2" />
            </svg>
            rencana
          </span>
          <span className="w-full leading-snug" style={{ color: 'var(--th-text-3)' }}>
            Medan ikut bermain: tanjakan memperlambat, hutan menyamarkan, punggung bukit menghalangi pandangan, malam dan cuaca memperpendeknya.
          </span>
        </div>
      )}
    </div>
  );
}

export const LINK_MEANING = {
  supply: 'mengalir dari pemasok ke unit, mengikuti jalan',
  influence: 'titik ini menyumbang kendali ke wilayahnya',
  threat: 'panah: siapa bisa menekan siapa',
  alliance: 'garis ganda: terikat; titik = pemilik',
  intel: 'titik-titik: sensor yang sedang melihat kontak',
};

function LinkSwatch({ type }) {
  const c = LINK_C[type];
  return (
    <svg width="22" height="8" aria-hidden className="flex-none">
      {type === 'supply' && <line x1="0" y1="4" x2="22" y2="4" stroke={c} strokeWidth="3" strokeDasharray="0.1 6" strokeLinecap="round" />}
      {type === 'influence' && <path d="M0,6 Q11,0 22,4" stroke={c} strokeWidth="1.6" fill="none" />}
      {type === 'threat' && <line x1="0" y1="4" x2="22" y2="4" stroke={c} strokeWidth="1.6" strokeDasharray="5 3" />}
      {type === 'alliance' && (
        <>
          <line x1="0" y1="4" x2="22" y2="4" stroke={c} strokeWidth="3.4" />
          <line x1="0" y1="4" x2="22" y2="4" stroke="#0b0e12" strokeWidth="1.2" />
        </>
      )}
      {type === 'intel' && <line x1="0" y1="4" x2="22" y2="4" stroke={c} strokeWidth="1.8" strokeDasharray="1 4" strokeLinecap="round" />}
    </svg>
  );
}

/** Inspector: what the selected thing is, how it's tied to the rest, what you can do. */
export function Inspector({ pack, s, sel, related, onClose, onOp, onDoctrine, onCancel, hoverType, setHoverType }) {
  const site = s.sites[sel];
  const unit = s.units[sel];
  const ent = site ?? unit;
  if (!ent) return null;
  const side = site ? site.owner ?? 'free' : unit.side;
  const Icon = spatialGlyph(ent.glyph);
  const region = pack.regions.find((g) => g.id === (site?.region ?? s.sites[unit?.at]?.region));
  const byType = {};
  for (const l of related) (byType[l.type] ??= []).push(l);
  const other = (l) => {
    const id = l.a === sel ? l.b : l.a;
    if (String(id).startsWith('region:')) return pack.regions.find((g) => g.id === id.slice(7))?.name ?? id;
    return s.sites[id]?.name ?? s.units[id]?.name ?? id;
  };
  return (
    <div className="grid gap-3">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-lg grid place-items-center flex-none" style={{ background: 'var(--th-panel-3)', border: `1.5px solid ${SIDE_C[side] ?? 'var(--side-free)'}` }}>
          <Icon className="h-5 w-5" style={{ color: SIDE_C[side] ?? 'var(--side-free)' }} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-semibold leading-tight truncate">{ent.name}</div>
          <div className="mod-cap mt-1 normal-case tracking-normal text-[11.5px]" style={{ letterSpacing: 0 }}>
            {side === 'free' ? 'Belum dimiliki' : pack.sides?.[side]?.label ?? side}
            {region ? ` · ${region.name}` : ''}
            {unit?.mobility === 'air' ? ' · udara' : ''}
          </div>
        </div>
        <button className="mod-icon h-7 w-7 flex-none" onClick={onClose} aria-label="Tutup inspektur">
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <Stat label={unit ? 'Kekuatan' : 'Ketahanan'} value={pct((ent.strength ?? 0) / (ent.maxStrength ?? 100))} tone={(ent.strength ?? 0) < 35 ? 'bad' : null} />
        {site ? <Stat label="Nilai" value={`×${site.value ?? 1}`} /> : <Stat label="Sensor" value={Math.round(unit.sensor)} />}
        {site ? <Stat label="Hasil" value={site.yield ? `+${site.yield}` : '—'} /> : <Stat label="Jangkau" value={Math.round(unit.range)} />}
      </div>

      {unit?.task && (
        <div className="rounded-lg px-3 py-2 text-[12.5px]" style={{ background: 'var(--th-panel-2)' }}>
          <span style={{ color: 'var(--th-text-3)' }}>Sedang: </span>
          {pack.ops?.[unit.task.op]?.label} → {s.sites[unit.task.target]?.name ?? s.units[unit.task.target]?.name}
          <div className="mt-1.5 h-[3px] rounded-full overflow-hidden" style={{ background: 'var(--th-edge)' }}>
            <div className="h-full" style={{ width: pct(unit.task.prog / unit.task.total), background: 'var(--th-text)' }} />
          </div>
        </div>
      )}

      {/* relations of this entity, grouped by type — hover a group to isolate it */}
      <div>
        <div className="mod-cap mb-1.5">Terhubung dengan</div>
        {related.length === 0 && (
          <p className="text-[12.5px]" style={{ color: 'var(--th-text-3)' }}>
            Belum ada relasi yang terlihat.
          </p>
        )}
        <div className="grid gap-1">
          {Object.entries(byType).map(([t, ls]) => (
            <div key={t} onPointerEnter={() => setHoverType(t)} onPointerLeave={() => setHoverType(null)} className="rounded-md px-2 py-1.5 transition-colors" style={{ background: hoverType === t ? 'var(--th-panel-3)' : 'transparent' }}>
              <div className="flex items-center gap-2 text-[12px]" style={{ color: LINK_C[t] }}>
                <span className="h-[3px] w-3 rounded-full" style={{ background: LINK_C[t] }} />
                {pack.linkNames?.[t] ?? t}
                <span className="ml-auto mod-mono text-[10.5px]" style={{ color: 'var(--th-text-3)' }}>
                  {ls.length}
                </span>
              </div>
              <div className="pl-5 text-[12px] leading-snug" style={{ color: 'var(--th-text-2)' }}>
                {ls.slice(0, 4).map((l) => `${l.a === sel ? '→' : '←'} ${other(l)}`).join(' · ')}
              </div>
            </div>
          ))}
        </div>
      </div>

      {unit && unit.side === 'player' && (
        <>
          <div>
            <div className="mod-cap mb-1.5">Perintah</div>
            <p className="text-[12px] leading-snug mb-2" style={{ color: 'var(--th-text-3)' }}>
              Seret {unit.name} ke titik mana pun di peta. Lepas di atas titik untuk memilih operasi.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {unit.ops.map((id) => {
                const op = pack.ops?.[id];
                if (!op) return null;
                const I = opIcon(op);
                return (
                  <span key={id} className="mod-chip" title={`${op.label} · ${op.duration ?? 4} langkah · biaya ${op.cost ?? 0}`}>
                    <I className="h-3 w-3" /> {op.label}
                  </span>
                );
              })}
            </div>
            {(unit.plan.length > 0 || unit.task || unit.route.length > 0) && (
              <button className="mod-btn mt-2 h-7" onClick={() => onCancel(unit.id)}>
                <CloseIcon className="h-3 w-3" /> Batalkan rencana
              </button>
            )}
          </div>
          <Doctrine pack={pack} unit={unit} onChange={(rule) => onDoctrine(unit.id, rule)} />
        </>
      )}
      {site && site.kind === 'slot' && !site.owner && (
        <p className="text-[12px]" style={{ color: 'var(--th-text-3)' }}>
          Lokasi kosong. Seret unit yang bisa membangun ke sini.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className="rounded-md px-2 py-1.5" style={{ background: 'var(--th-panel-2)' }}>
      <div className="mod-cap text-[9px]">{label}</div>
      <div className="mod-mono text-[14px] mt-0.5" style={{ color: tone === 'bad' ? 'var(--bad)' : 'var(--th-text)' }}>
        {value}
      </div>
    </div>
  );
}

/** Model: a behaviour the unit runs on its own — WHEN … DO … ON … */
function Doctrine({ pack, unit, onChange }) {
  const d = pack.doctrine;
  const [draft, setDraft] = useState(unit.doctrine ?? { when: d?.when?.[0]?.id, do: d?.do?.[0]?.id, on: d?.on?.[0]?.id });
  if (!d) return null;
  const set = (k, v) => {
    const next = { ...draft, [k]: v };
    setDraft(next);
    if (unit.doctrine) onChange(next);
  };
  return (
    <div className="rounded-lg p-2.5" style={{ border: `1px solid ${unit.doctrine ? 'var(--sel)' : 'var(--th-edge)'}`, background: unit.doctrine ? 'rgba(104,193,238,0.06)' : 'transparent' }}>
      <div className="flex items-center justify-between">
        <div className="mod-cap flex items-center gap-1.5" style={{ color: unit.doctrine ? 'var(--sel)' : undefined }}>
          <AutoLoopIcon className="h-3 w-3" /> Doktrin
        </div>
        <button className="mod-chip h-6" aria-pressed={!!unit.doctrine} onClick={() => onChange(unit.doctrine ? null : draft)}>
          {unit.doctrine ? 'Aktif' : 'Pasang'}
        </button>
      </div>
      <div className="mt-2 grid gap-1 text-[12.5px]">
        <RuleRow k="KETIKA" options={d.when} value={draft.when} onPick={(v) => set('when', v)} />
        <RuleRow k="LAKUKAN" options={d.do} value={draft.do} onPick={(v) => set('do', v)} />
        <RuleRow k="PADA" options={d.on} value={draft.on} onPick={(v) => set('on', v)} />
      </div>
      <p className="mt-2 text-[11px] leading-snug" style={{ color: 'var(--th-text-3)' }}>
        Unit menjalankan aturan ini sendiri setiap langkah. Perintah langsungmu tetap didahulukan.
      </p>
    </div>
  );
}

function RuleRow({ k, options, value, onPick }) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.id === value);
  return (
    <div className="relative flex items-center gap-2">
      <span className="mod-mono text-[9.5px] w-[58px] flex-none" style={{ color: 'var(--th-text-3)' }}>
        {k}
      </span>
      <button className="flex-1 text-left rounded-md px-2 py-1 flex items-center justify-between" style={{ background: 'var(--th-panel-2)', border: '1px solid var(--th-edge)' }} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {cur?.label ?? '—'}
        <ChevronDownIcon className="h-3 w-3" style={{ color: 'var(--th-text-3)' }} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute z-20 left-[66px] right-0 top-[calc(100%+2px)] rounded-md py-1 shadow-xl" style={{ background: 'var(--th-panel-3)', border: '1px solid var(--th-edge-2)' }}>
            {options.map((o) => (
              <li key={o.id}>
                <button
                  className="w-full text-left px-2.5 py-1.5 text-[12.5px] hover:bg-[#252a31]"
                  onClick={() => {
                    onPick(o.id);
                    setOpen(false);
                  }}
                >
                  {o.label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Intel log when nothing is selected. */
export function IntelLog({ pack, items }) {
  return (
    <div className="grid gap-2">
      <div className="mod-cap flex items-center gap-1.5">
        <EyeIcon className="h-3 w-3" /> Laporan
      </div>
      {items.length === 0 && (
        <p className="text-[12.5px]" style={{ color: 'var(--th-text-3)' }}>
          Belum ada laporan. Jalankan waktu.
        </p>
      )}
      <ul className="grid gap-1.5">
        <AnimatePresence initial={false}>
          {items.map((e) => (
            <motion.li key={e.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="text-[12.5px] leading-snug flex gap-2">
              <span className="mod-mono text-[10px] flex-none mt-[2px] w-[44px]" style={{ color: 'var(--th-text-3)' }}>
                {clockLabel(pack.clock, e.t).replace(/^Langkah /, 'L')}
              </span>
              <span style={{ color: e.tone === 'bad' ? '#ff9a7a' : e.tone === 'good' ? 'var(--good)' : e.tone === 'caution' ? 'var(--warn)' : 'var(--th-text-2)' }}>{e.text}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/** Reserve: undeployed units, dragged onto the map. */
export function Reserve({ pack, s, onDragStart }) {
  const items = s.pool.filter((p) => !p.used);
  if (!items.length) return null;
  return (
    <div className="flex items-center gap-2 min-w-0 flex-none max-w-[60%]">
      <span className="mod-cap flex-none hidden sm:inline">Cadangan</span>
      <div className="flex gap-1.5 overflow-x-auto mod-scroll">
        {items.map((p) => {
          const I = spatialGlyph(p.glyph);
          const afford = s.res.player >= (p.cost ?? 0);
          return (
            <button
              key={p.id}
              onPointerDown={(e) => afford && onDragStart(e, p)}
              className="flex items-center gap-2 h-9 pl-2 pr-3 rounded-lg flex-none touch-none"
              style={{ background: 'var(--th-panel-2)', border: '1px dashed var(--side-player)', opacity: afford ? 1 : 0.4, cursor: afford ? 'grab' : 'not-allowed' }}
              title={afford ? 'Seret ke titik milikmu' : 'Sumber daya tidak cukup'}
            >
              <I className="h-4 w-4" style={{ color: 'var(--side-player)' }} />
              <span className="text-[12px] whitespace-nowrap">{p.name}</span>
              <span className="mod-mono text-[10.5px]" style={{ color: 'var(--th-text-3)' }}>
                {p.cost}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Time strip: the share over time, now, and what the world has announced. */
export function TimeStrip({ pack, s }) {
  const W = 1000;
  const H = 36;
  const dur = s.duration;
  const X = (t) => (t / dur) * W;
  const Y = (v) => H - v * H;
  const line = (k) => s.hist.map((h, i) => `${i ? 'L' : 'M'}${X(h.t).toFixed(1)},${Y(h[k]).toFixed(1)}`).join(' ');
  const upcoming = s.script.filter((e) => e.announced && !e.done);
  const target = pack.objectives?.find((o) => o.kind === 'share')?.value;
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round((dur * i) / 5));
  return (
    <div className="relative flex-1 min-w-[160px] h-[44px]">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute left-0 right-0 top-0 w-full h-[32px]" aria-label="Kendali dari waktu ke waktu">
        <rect x="0" y="0" width={W} height={H} fill="rgba(255,255,255,0.015)" />
        <rect x="0" y="0" width={X(s.t)} height={H} fill="rgba(255,255,255,0.035)" />
        {ticks.map((t) => (
          <line key={t} x1={X(t)} x2={X(t)} y1={H - 4} y2={H} stroke="var(--th-edge-2)" vectorEffect="non-scaling-stroke" />
        ))}
        {target && <line x1="0" x2={W} y1={Y(target)} y2={Y(target)} stroke="var(--th-text-3)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />}
        {s.hist.length > 1 && <path d={line('enemy')} fill="none" stroke="var(--side-enemy)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        {s.hist.length > 1 && <path d={line('share')} fill="none" stroke="var(--side-player)" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
        {s.script.map((e) => (
          <line key={e.key} x1={X(e.t)} x2={X(e.t)} y1="0" y2={H} stroke={e.done ? 'var(--th-edge-2)' : e.announced ? 'var(--warn)' : 'transparent'} strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1={X(s.t)} x2={X(s.t)} y1="0" y2={H} stroke="var(--th-text)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="absolute left-0 right-0 bottom-0 flex justify-between mod-mono text-[9px]" style={{ color: 'var(--th-text-4)' }}>
        {ticks.map((t, i) => (
          <span key={t} className={i === 0 || i === ticks.length - 1 ? '' : 'hidden md:inline'}>
            {clockLabel(pack.clock, t).replace('Langkah ', 'L')}
          </span>
        ))}
      </div>
      {upcoming.slice(0, 1).map((e) => (
        <div key={e.key} className="absolute -top-1 inline-flex items-center gap-1 mod-mono text-[9.5px] whitespace-nowrap px-1 rounded" style={{ left: `min(calc(${(e.t / dur) * 100}% + 4px), calc(100% - 180px))`, color: 'var(--warn)', background: 'var(--th-bg)' }}>
          <svg width="6" height="6" viewBox="0 0 8 8" aria-hidden>
            <path d="M4 0.5L7.5 7H0.5L4 0.5Z" fill="currentColor" />
          </svg>
          {clockLabel(pack.clock, e.t)}
        </div>
      ))}
    </div>
  );
}

export function OpRadial({ at, ops, eta, onPick, onMoveOnly, onClose, title }) {
  // ≤4 petals in an arc above the drop point; the default is pre-highlighted
  return (
    <div className="absolute z-30" style={{ left: Math.max(140, at.x), top: Math.max(250, at.y) }}>
      <div className="absolute w-[260px]" style={{ left: 0, top: 0, transform: 'translate(-50%, calc(-100% - 22px))' }}>
      <motion.div initial={{ opacity: 0, scale: 0.85, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} style={{ transformOrigin: '50% 100%' }}>
        <div className="rounded-xl p-2 shadow-2xl" style={{ background: 'var(--th-panel)', border: '1px solid var(--th-edge-2)' }}>
          <div className="flex items-center justify-between px-1.5 pb-1.5">
            <span className="text-[12.5px] font-medium truncate">{title}</span>
            <span className="mod-mono text-[10.5px]" style={{ color: 'var(--th-text-3)' }}>
              ETA {eta}
            </span>
          </div>
          <div className="grid gap-1">
            {ops.map((o, i) => {
              const I = opIcon(o);
              return (
                <button
                  key={o.id}
                  autoFocus={i === 0}
                  disabled={!o.afford}
                  onClick={() => onPick(o)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors disabled:opacity-40"
                  style={{ background: i === 0 ? 'var(--th-text)' : 'var(--th-panel-2)', color: i === 0 ? 'var(--th-bg)' : 'var(--th-text)' }}
                >
                  <I className="h-4 w-4 flex-none" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13px] font-medium leading-tight">{o.label}</span>
                    <span className="block mod-mono text-[10px] opacity-70">
                      {o.duration ?? 4} langkah · biaya {o.cost ?? 0}
                      {o.chance ? ` · peluang ${Math.round(o.chance * 100)}%` : ''}
                    </span>
                  </span>
                  {o.forecast?.share ? (
                    <span className="mod-mono text-[11px] font-semibold" style={{ color: i === 0 ? (o.forecast.share > 0 ? '#0a7a4a' : '#b3261e') : o.forecast.share > 0 ? 'var(--good)' : 'var(--bad)' }}>
                      {o.forecast.share > 0 ? '+' : ''}
                      {Math.round(o.forecast.share * 100)}%
                    </span>
                  ) : null}
                </button>
              );
            })}
            <button onClick={onMoveOnly} className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px]" style={{ color: 'var(--th-text-2)' }}>
              <WaypointIcon className="h-3.5 w-3.5" /> Hanya pergi ke sana
            </button>
          </div>
        </div>
      </motion.div>
      </div>
      <button className="fixed inset-0 -z-10 cursor-default" aria-label="Batal" onClick={onClose} tabIndex={-1} />
    </div>
  );
}

// ── Revisi 5 tactical surfaces ─────────────────────────────────────────────

function rewardLabelFor(op, pack) {
  const scoreWord = pack?.vocab?.score?.toLowerCase() ?? 'kendali';
  const gain = op.forecast?.share ?? 0;
  if (gain >= 0.005) return `+${Math.round(gain * 100)}% ${scoreWord}`;
  if (gain <= -0.005) return `${Math.round(gain * 100)}% ${scoreWord}`;
  if (op.kind === 'defend') return 'Tahan serangan';
  if (op.kind === 'repair') return 'Pulihkan kekuatan';
  if (op.kind === 'scout') return 'Buka kabut';
  if (op.kind === 'collect') return `Tarik +${op.power ?? 8} ${pack?.vocab?.resourceUnit ?? ''}`.trim();
  if (op.kind === 'attack') return 'Turunkan lawan';
  if (op.kind === 'build') return 'Bangun pos baru';
  if (op.kind === 'partner') return `Peluang ${Math.round((op.chance ?? 0.7) * 100)}%`;
  return 'Ambil alih';
}

function smartPopoverStyle(at, size, width = 316, maxH = 440) {
  const narrow = size.w < 640;
  if (narrow) return { narrow: true, style: {} };
  const margin = 10;
  const preferRight = at.x + 36 + width < size.w - margin;
  const left = preferRight ? at.x + 36 : Math.max(margin, at.x - width - 36);
  const top = Math.max(54, Math.min(size.h - Math.min(maxH, size.h * 0.75) - margin, at.y - 110));
  return { narrow: false, style: { left, top, width } };
}

/** Slim, high-contrast horizontal tug-of-war territory bar. */
export function TugOfWarBar({ pack, s, deltaPop }) {
  const me = s.share;
  const them = s.enemyShare;
  const target = pack.objectives?.find((o) => o.kind === 'share')?.value;
  const meW = Math.max(0, Math.min(100, me * 100));
  const themW = Math.max(0, Math.min(100 - meW, them * 100));
  const ahead = me >= them;
  return (
    <div className="min-w-0 flex-1 max-w-[460px] flex flex-col justify-center">
      <div className="flex items-baseline justify-between gap-2 text-[11px] leading-none">
        <span className="flex items-center gap-1.5 min-w-0">
          <span className="hidden sm:inline font-semibold truncate" style={{ color: 'var(--side-player)' }}>
            {pack.sides?.player?.label ?? 'Kamu'}
          </span>
          <b className="xp-mono text-[16px] sm:text-[18px] tabular-nums" style={{ color: 'var(--side-player)' }}>
            {pct(me)}
          </b>
          {deltaPop && (
            <motion.span
              key={deltaPop.id}
              initial={{ opacity: 0, y: 6, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className="xp-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded-full"
              style={{ background: deltaPop.val >= 0 ? 'rgba(98,255,182,0.18)' : 'rgba(255,106,61,0.2)', color: deltaPop.val >= 0 ? '#62ffb6' : '#ff8a5c' }}
            >
              {deltaPop.val >= 0 ? '+' : ''}
              {deltaPop.val}%
            </motion.span>
          )}
        </span>
        <span className="xp-mono text-[9.5px] uppercase tracking-[0.1em] hidden md:inline" style={{ color: ahead ? 'var(--xp-stable)' : 'var(--xp-signal)' }}>
          {pack.vocab?.score ?? 'Kendali'}
          {target ? ` · target ${pct(target)}` : ''}
        </span>
        <span className="flex items-center gap-1.5 min-w-0">
          <b className="xp-mono text-[16px] sm:text-[18px] tabular-nums" style={{ color: 'var(--side-enemy)' }}>
            {pct(them)}
          </b>
          <span className="hidden sm:inline truncate" style={{ color: 'var(--side-enemy)' }}>
            {pack.sides?.enemy?.label ?? 'Lawan'}
          </span>
        </span>
      </div>
      <div className="relative mt-1 h-[9px] rounded-full overflow-hidden flex" style={{ background: 'rgba(237,232,221,0.1)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.45)' }}>
        <div style={{ width: `${meW}%`, background: 'var(--side-player)', transition: 'width 0.55s cubic-bezier(.2,.9,.3,1)' }} />
        <div className="flex-1" />
        <div style={{ width: `${themW}%`, background: 'var(--side-enemy)', transition: 'width 0.55s cubic-bezier(.2,.9,.3,1)' }} />
        {target != null && (
          <div
            className="absolute top-[-2px] bottom-[-2px] w-[2px]"
            style={{ left: `${Math.max(2, Math.min(98, target * 100))}%`, background: '#f4f0e6', boxShadow: '0 0 4px rgba(0,0,0,0.8)' }}
            title={`Target ${pct(target)}`}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Target-First Smart Dispatch popover (bottom sheet on phones).
 * Tapping any site or enemy opens concrete 1-tap actions with the best unit
 * already chosen; stats and relations stay neatly folded inside `<details>`.
 */
export function TargetActionCard({
  pack,
  s,
  dispatch,
  at,
  size,
  related,
  unitChoiceMap = {},
  onCycleUnit,
  onExecute,
  onMoveOnly,
  onDeploy,
  onHoverOrder,
  hoverType,
  setHoverType,
  onClose,
}) {
  const ent = dispatch?.target;
  if (!ent) return null;
  const site = s.sites[ent.id];
  const side = site ? site.owner ?? 'free' : ent.side;
  const Icon = spatialGlyph(ent.glyph);
  const region = pack.regions.find((g) => g.id === (site?.region ?? s.sites[ent?.at]?.region));
  const pos = smartPopoverStyle(at, size, 326, 460);
  const sideColor = SIDE_C[side] ?? 'var(--side-free)';
  const resUnit = pack.vocab?.resourceUnit ?? '';
  const unitWord = pack.vocab?.unit?.toLowerCase() ?? 'unit';
  const statusText = site
    ? side === 'player'
      ? `Milikmu · ${Math.round((ent.strength / (ent.maxStrength ?? 100)) * 100)}% kuat`
      : side === 'enemy'
        ? `Milik ${pack.sides?.enemy?.label ?? 'Lawan'}`
        : side === 'npc'
          ? `${pack.sides?.npc?.label ?? 'Netral'} · bisa diajak`
          : site.kind === 'slot'
            ? 'Lahan kosong'
            : 'Bebas · bisa direbut'
    : `${pack.sides?.[side]?.label ?? side}${ent.mobility === 'air' ? ' · udara' : ''}`;

  const byType = {};
  for (const l of related ?? []) (byType[l.type] ??= []).push(l);
  const other = (l) => {
    const id = l.a === ent.id ? l.b : l.a;
    if (String(id).startsWith('region:')) return pack.regions.find((g) => g.id === id.slice(7))?.name ?? id;
    return s.sites[id]?.name ?? s.units[id]?.name ?? id;
  };

  return (
    <motion.div
      className={`absolute z-30 rounded-[16px] border shadow-2xl overflow-y-auto mod-scroll ${pos.narrow ? 'left-2 right-2 bottom-2 max-h-[60%]' : 'max-h-[min(460px,82%)]'}`}
      style={{ ...pos.style, background: 'rgba(13,17,24,0.97)', borderColor: 'var(--xp-line-2)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.98 }}
      onPointerDown={(e) => e.stopPropagation()}
      onPointerLeave={() => onHoverOrder?.(null)}
    >
      <div className="p-3 grid gap-2.5">
        {/* Header */}
        <div className="flex items-start gap-2.5">
          <span className="h-9 w-9 rounded-[8px] grid place-items-center flex-none" style={{ background: '#0d131d', border: `1.5px solid ${sideColor}` }}>
            <Icon className="h-4 w-4" style={{ color: sideColor }} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[15.5px] font-bold leading-tight truncate">{ent.name}</span>
              {(ent.value ?? 1) >= 2 && (
                <span className="inline-flex items-center" title={`Nilai ×${ent.value}`}>
                  <TierPips count={(ent.value ?? 1) >= 3 ? 2 : 1} size={7} color="#ffd27d" />
                </span>
              )}
            </div>
            <div className="text-[11.5px] mt-0.5 truncate" style={{ color: side === 'free' ? 'var(--xp-ink-3)' : sideColor }}>
              {statusText}
              {region ? ` · ${region.name}` : ''}
            </div>
          </div>
          <button type="button" className="mod-icon h-7 w-7 flex-none" onClick={onClose} aria-label="Tutup">
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Action-first buttons */}
        {dispatch.recommendations.length > 0 ? (
          <div className="grid gap-1.5">
            {dispatch.recommendations.map((rec, i) => {
              const chosenIdx = unitChoiceMap[rec.op.id] ?? 0;
              const active = rec.altUnits[chosenIdx % rec.altUnits.length] ?? rec;
              const OpI = opIcon(rec.op);
              const afford = rec.op.afford;
              const primary = i === 0 && afford;
              const rewardText = rewardLabelFor(rec.op, pack);
              const payloadRec = { ...rec, unit: active.unit, eta: active.eta, preview: active.preview, redirect: active.redirect };
              return (
                <div
                  key={rec.op.id}
                  onPointerEnter={() => onHoverOrder?.(payloadRec)}
                  onFocus={() => onHoverOrder?.(payloadRec)}
                  className="rounded-[12px] border transition-transform active:scale-[0.99]"
                  style={{
                    background: primary ? rec.archetype.color : 'var(--th-panel-2)',
                    borderColor: primary ? rec.archetype.color : afford ? 'var(--xp-line-2)' : 'rgba(237,232,221,0.08)',
                    color: primary ? '#0d0d0c' : 'var(--th-text)',
                    opacity: afford ? 1 : 0.45,
                  }}
                >
                  <button
                    type="button"
                    autoFocus={primary}
                    disabled={!afford}
                    onClick={() => onExecute?.(payloadRec)}
                    className="w-full text-left px-3 py-2.5 flex items-center gap-2.5"
                  >
                    <span
                      className="h-8 w-8 rounded-[8px] border grid place-items-center flex-none"
                      style={{
                        background: primary ? 'rgba(13,13,12,0.1)' : 'rgba(10,15,24,0.75)',
                        borderColor: primary ? 'rgba(13,13,12,0.22)' : 'rgba(218,228,242,0.14)',
                        color: primary ? '#0d0d0c' : rec.archetype.color,
                      }}
                    >
                      <OpI className="h-4 w-4" strokeWidth={1.85} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-1.5 justify-between">
                        <span className="text-[13.5px] font-bold leading-tight truncate">{rec.op.label}</span>
                        <span
                          className="xp-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap"
                          style={{
                            background: primary ? 'rgba(13,13,12,0.14)' : 'rgba(237,232,221,0.08)',
                            color: primary ? '#0d0d0c' : rec.archetype.accent,
                          }}
                        >
                          {rewardText}
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-[11px] leading-tight" style={{ opacity: primary ? 0.8 : 0.72 }}>
                        <span className="truncate">
                          {active.unit.name} · {active.eta > 0 ? `±${active.eta} ${pack.clock?.format === 'day' ? 'hr' : 'lk'}` : 'di tempat'}
                        </span>
                        {active.redirect && (
                          <span className="xp-mono text-[9.5px] px-1 rounded" style={{ background: primary ? 'rgba(13,13,12,0.12)' : 'rgba(255,194,75,0.16)', color: primary ? '#0d0d0c' : '#ffc24b' }}>
                            alih
                          </span>
                        )}
                        <span className="ml-auto xp-mono text-[10px] whitespace-nowrap">
                          {rec.op.cost ? `${rec.op.cost} ${resUnit}`.trim() : 'gratis'}
                        </span>
                      </span>
                    </span>
                  </button>
                  {rec.altUnits.length > 1 && (
                    <div className="px-3 pb-1.5 -mt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCycleUnit?.(rec.op.id, rec.altUnits.length);
                        }}
                        className="inline-flex items-center gap-1 xp-mono text-[9.5px] rounded-full px-2 py-0.5"
                        style={{
                          background: primary ? 'rgba(13,13,12,0.12)' : 'rgba(237,232,221,0.08)',
                          color: primary ? '#0d0d0c' : 'var(--xp-ink-2)',
                        }}
                        title={`Ganti ${unitWord}`}
                      >
                        <SwapIcon className="h-3 w-3" /> ganti {unitWord} ({(chosenIdx % rec.altUnits.length) + 1}/{rec.altUnits.length})
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[10px] px-3 py-2 text-[12px]" style={{ background: 'var(--th-panel-2)', color: 'var(--th-text-3)' }}>
            Belum ada {unitWord} yang bisa langsung melakukan aksi di sini.
          </div>
        )}

        {/* Deploy reinforcement directly to owned base */}
        {dispatch.deployOptions.length > 0 && (
          <div className="grid gap-1 pt-1 border-t" style={{ borderColor: 'var(--xp-line-2)' }}>
            {dispatch.deployOptions.map(({ pool, afford }) => (
              <button
                key={pool.id}
                type="button"
                disabled={!afford}
                onClick={() => onDeploy?.(pool.id, ent.id)}
                className="xp-paper relative px-3 py-2 flex items-center gap-2 text-left disabled:opacity-45"
              >
                <span className="relative z-[1] grid place-items-center h-6 w-6 rounded-[6px]" style={{ border: '1.5px solid #1a1915', background: '#dce8f8', color: '#1a1915' }}>
                  <DeployIcon className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                <span className="relative z-[1] text-[12.5px] font-bold flex-1 truncate">Turunkan {pool.name}</span>
                <span className="relative z-[1] xp-mono text-[10.5px]" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  {pool.cost ?? 0} {resUnit}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Move-only fallback */}
        {dispatch.moveFallback && dispatch.isSite && (
          <button
            type="button"
            className="mod-btn justify-between h-8 text-[11.5px]"
            onPointerEnter={() =>
              onHoverOrder?.({
                unit: dispatch.moveFallback.unit,
                eta: dispatch.moveFallback.eta,
                preview: dispatch.moveFallback.preview,
                toSite: dispatch.moveFallback.toSite,
                archetype: { color: '#ede8dd' },
              })
            }
            onClick={() => onMoveOnly?.(dispatch.moveFallback)}
          >
            <span className="truncate flex items-center gap-1.5">
              <WaypointIcon className="h-3.5 w-3.5 opacity-75" /> Kirim {dispatch.moveFallback.unit.name} ke sini saja
            </span>
            <ChevronRightIcon className="h-3 w-3 opacity-60 flex-none" />
          </button>
        )}

        {/* Collapsed details & relations */}
        <details className="pt-1 border-t text-[11.5px]" style={{ borderColor: 'var(--xp-line-2)', color: 'var(--xp-ink-2)' }}>
          <summary className="cursor-pointer xp-mono text-[10px] tracking-[0.08em] uppercase select-none inline-flex items-center gap-1" style={{ color: 'var(--xp-ink-3)' }}>
            Detail & relasi <ChevronRightIcon className="h-3 w-3" />
          </summary>
          <div className="mt-2 grid gap-2">
            <div className="grid grid-cols-3 gap-1.5">
              <Stat label={site ? 'Ketahanan' : 'Kekuatan'} value={pct((ent.strength ?? 0) / (ent.maxStrength ?? 100))} tone={(ent.strength ?? 0) < 35 ? 'bad' : null} />
              {site ? <Stat label="Nilai" value={`×${site.value ?? 1}`} /> : <Stat label="Sensor" value={Math.round(ent.sensor)} />}
              {site ? <Stat label="Hasil" value={site.yield ? `+${site.yield}` : '—'} /> : <Stat label="Jangkau" value={Math.round(ent.range)} />}
            </div>
            {related?.length > 0 ? (
              <div className="grid gap-1">
                {Object.entries(byType).map(([t, ls]) => (
                  <div
                    key={t}
                    onPointerEnter={() => setHoverType?.(t)}
                    onPointerLeave={() => setHoverType?.(null)}
                    className="rounded-md px-2 py-1 transition-colors"
                    style={{ background: hoverType === t ? 'var(--th-panel-3)' : 'transparent' }}
                  >
                    <div className="flex items-center gap-1.5 text-[11px]" style={{ color: LINK_C[t] }}>
                      <span className="h-[3px] w-3 rounded-full" style={{ background: LINK_C[t] }} />
                      {pack.linkNames?.[t] ?? t}
                      <span className="ml-auto mod-mono text-[10px]" style={{ color: 'var(--th-text-3)' }}>
                        {ls.length}
                      </span>
                    </div>
                    <div className="pl-4 text-[11px] leading-snug" style={{ color: 'var(--th-text-2)' }}>
                      {ls.slice(0, 4).map((l) => `${l.a === ent.id ? '→' : '←'} ${other(l)}`).join(' · ')}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px]" style={{ color: 'var(--th-text-3)' }}>
                Belum ada relasi yang terlihat.
              </p>
            )}
          </div>
        </details>
      </div>
    </motion.div>
  );
}

/** Unit settings popover: 1-click automation presets, cancel task, or custom rule. */
export function UnitControlCard({ pack, s, unit, related, at, size, onDoctrine, onCancel, onAim, hoverType, setHoverType, onClose }) {
  if (!unit) return null;
  const Icon = spatialGlyph(unit.glyph);
  const presets = doctrinePresets(pack, unit);
  const busy = isUnitBusy(unit);
  const pos = smartPopoverStyle(at, size, 310, 440);
  const isRuleActive = (rule) =>
    unit.doctrine && unit.doctrine.when === rule.when && unit.doctrine.do === rule.do && unit.doctrine.on === rule.on;

  return (
    <motion.div
      className={`absolute z-30 rounded-[16px] border shadow-2xl overflow-y-auto mod-scroll ${pos.narrow ? 'left-2 right-2 bottom-2 max-h-[60%]' : 'max-h-[min(440px,80%)]'}`}
      style={{ ...pos.style, background: 'rgba(13,17,24,0.97)', borderColor: 'var(--xp-line-2)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6 }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="p-3 grid gap-2.5">
        <div className="flex items-start gap-2.5">
          <span className="h-9 w-9 rounded-[8px] grid place-items-center flex-none" style={{ background: '#0d131d', border: '1.5px solid var(--side-player)' }}>
            <Icon className="h-4 w-4" style={{ color: 'var(--side-player)' }} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold leading-tight truncate">{unit.name}</div>
            <div className="text-[11px] mt-0.5" style={{ color: busy ? '#ffd27d' : '#62ffb6' }}>
              {unit.task
                ? `${pack.ops?.[unit.task.op]?.label ?? 'Bekerja'} → ${s.sites[unit.task.target]?.name ?? s.units[unit.task.target]?.name ?? ''}`
                : unit.leg || unit.airTo
                  ? `Menuju ${s.sites[unit.route?.at(-1)?.to ?? unit.airTo ?? unit.leg?.to]?.name ?? 'tujuan'}`
                  : 'Siaga · siap diperintah'}
            </div>
          </div>
          <button type="button" className="mod-icon h-7 w-7 flex-none" onClick={onClose} aria-label="Tutup">
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex gap-1.5">
          <button type="button" className="xp-btn xp-btn-solid flex-1 h-8 text-[12px]" onClick={() => onAim?.(unit.id)}>
            <ReticleIcon className="h-3.5 w-3.5" /> Bidik target
          </button>
          {busy && (
            <button type="button" className="mod-btn h-8 text-[12px]" onClick={() => onCancel?.(unit.id)}>
              <CloseIcon className="h-3.5 w-3.5" /> Hentikan
            </button>
          )}
        </div>

        {presets.length > 0 && (
          <div className="grid gap-1.5">
            <div className="mod-cap flex items-center gap-1.5">
              <AutoLoopIcon className="h-3.5 w-3.5" style={{ color: '#ffd27d' }} /> Otomasi 1-klik
            </div>
            {presets.map((pr) => {
              const active = isRuleActive(pr.rule);
              return (
                <button
                  key={pr.id}
                  type="button"
                  aria-pressed={!!active}
                  onClick={() => onDoctrine?.(unit.id, active ? null : pr.rule)}
                  className="text-left rounded-[10px] border px-2.5 py-2 transition-colors"
                  style={{
                    background: active ? 'rgba(98,255,182,0.14)' : 'var(--th-panel-2)',
                    borderColor: active ? '#62ffb6' : 'var(--xp-line-2)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[12.5px] font-semibold">
                    <span>{pr.label}</span>
                    <span className="xp-mono text-[9.5px] uppercase" style={{ color: active ? '#62ffb6' : 'var(--xp-ink-3)' }}>
                      {active ? 'aktif' : 'pasang'}
                    </span>
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--xp-ink-3)' }}>
                    {pr.sub}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        <details className="pt-1 border-t" style={{ borderColor: 'var(--xp-line-2)' }}>
          <summary className="cursor-pointer xp-mono text-[10px] tracking-[0.08em] uppercase select-none inline-flex items-center gap-1" style={{ color: 'var(--xp-ink-3)' }}>
            Aturan khusus <ChevronRightIcon className="h-3 w-3" />
          </summary>
          <div className="mt-2">
            <Doctrine pack={pack} unit={unit} onChange={(rule) => onDoctrine?.(unit.id, rule)} />
          </div>
        </details>

        {related?.length > 0 && (
          <details className="pt-1 border-t text-[11px]" style={{ borderColor: 'var(--xp-line-2)' }}>
            <summary className="cursor-pointer xp-mono text-[10px] tracking-[0.08em] uppercase select-none inline-flex items-center gap-1" style={{ color: 'var(--xp-ink-3)' }}>
              Relasi ({related.length}) <ChevronRightIcon className="h-3 w-3" />
            </summary>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {[...new Set(related.map((l) => l.type))].map((t) => (
                <button
                  key={t}
                  type="button"
                  onPointerEnter={() => setHoverType?.(t)}
                  onPointerLeave={() => setHoverType?.(null)}
                  className="mod-chip h-6 text-[10.5px]"
                  style={{ borderColor: hoverType === t ? LINK_C[t] : undefined, color: LINK_C[t] }}
                >
                  {pack.linkNames?.[t] ?? t}
                </button>
              ))}
            </div>
          </details>
        )}
      </div>
    </motion.div>
  );
}

/**
 * Bottom Squad Dock: combines Resource Pill, clickable/draggable living player
 * units (with idle pulse & task progress), and Reserve deployment cards.
 */
export function SquadDock({ pack, s, aimUnit, aimDeploy, onPickUnit, onDragUnit, onOpenUnitSettings, onPickDeploy, onDragDeploy, resGain }) {
  const units = Object.values(s.units).filter((u) => u.side === 'player' && !u.dead);
  const res = Math.round(s.res.player);
  const resUnit = pack.vocab?.resourceUnit ?? '';
  const pools = s.pool ?? [];

  return (
    <div className="flex items-stretch gap-1.5 overflow-x-auto mod-scroll pb-1 -mb-1 min-w-0">
      {/* Resource Pill */}
      <div
        className="flex items-center gap-2 pl-2.5 pr-3 rounded-[12px] border shrink-0 relative"
        style={{ borderColor: 'var(--xp-line-2)', background: 'rgba(13,17,24,0.92)' }}
        title={pack.vocab?.resource ?? 'Sumber daya'}
      >
        <ReserveIcon className="h-4 w-4 shrink-0" style={{ color: '#ffd27d' }} />
        <span className="leading-tight">
          <span className="block xp-kicker text-[9px]">{pack.vocab?.resource ?? 'Kas'}</span>
          <span className="flex items-baseline gap-1 xp-mono text-[14.5px] font-medium tabular-nums">
            {res}
            <span className="text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
              {resUnit}
            </span>
          </span>
        </span>
        {resGain && (
          <motion.span
            key={resGain.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: -2 }}
            exit={{ opacity: 0 }}
            className="absolute -top-2 right-1 xp-mono text-[9.5px] font-bold px-1 rounded-full"
            style={{ background: '#0c121b', color: '#62ffb6', border: '1px solid rgba(98,255,182,0.5)' }}
          >
            +{resGain.val}
          </motion.span>
        )}
      </div>

      {/* Active Player Units */}
      {units.map((u) => {
        const Icon = spatialGlyph(u.glyph);
        const busy = isUnitBusy(u);
        const active = aimUnit === u.id;
        const weak = (u.strength ?? 100) < 35;
        const destId = u.task?.target ?? u.route?.at(-1)?.to ?? u.airTo ?? u.leg?.to;
        const destName = destId ? (s.sites[destId]?.name ?? s.units[destId]?.name ?? '') : '';
        const prog = u.task ? Math.min(1, u.task.prog / Math.max(1, u.task.total)) : null;

        return (
          <div
            key={u.id}
            className="relative flex items-center rounded-[12px] border shrink-0 transition-all select-none"
            style={{
              background: active ? 'rgba(90,168,255,0.16)' : weak ? 'rgba(255,94,77,0.12)' : 'rgba(17,22,30,0.92)',
              borderColor: active ? '#5aa8ff' : weak ? '#ff5e4d' : !busy ? 'rgba(90,168,255,0.42)' : 'var(--xp-line-2)',
              boxShadow: active ? '0 0 0 1px #5aa8ff' : undefined,
            }}
          >
            <button
              type="button"
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                onDragUnit?.(e, u.id);
              }}
              onClick={() => onPickUnit?.(u.id)}
              className="flex items-center gap-1.5 pl-2 pr-1 py-1.5 text-left touch-none min-w-[92px] max-w-[132px]"
              aria-pressed={active}
              title={busy ? `${u.name}: ${destName}` : `${u.name}: ketuk untuk bidik atau seret ke peta`}
            >
              <span
                className="relative h-7 w-7 rounded-[7px] border grid place-items-center shrink-0"
                style={{
                  background: '#0b1019',
                  borderColor: weak ? 'rgba(255,94,77,0.55)' : active ? '#5aa8ff' : 'rgba(90,168,255,0.38)',
                  color: weak ? '#ff8a5c' : '#eef4fc',
                }}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[11.5px] font-bold truncate">{u.name}</span>
                {busy ? (
                  <span className="mt-0.5 block">
                    <span className="block text-[9.5px] truncate" style={{ color: '#ffd27d' }}>
                      {u.task ? pack.ops?.[u.task.op]?.label ?? 'Proses' : `→ ${destName}`}
                    </span>
                    {prog != null && (
                      <span className="block mt-0.5 h-[2.5px] rounded-full overflow-hidden" style={{ background: 'rgba(237,232,221,0.14)' }}>
                        <span className="block h-full" style={{ width: `${Math.round(prog * 100)}%`, background: '#62ffb6' }} />
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[9.5px] font-medium" style={{ color: '#8fd3ff' }}>
                    <span className="h-1.5 w-1.5 rounded-full th-pulse" style={{ background: '#62ffb6' }} />
                    Siaga
                  </span>
                )}
              </span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onOpenUnitSettings?.(u.id)}
              className={`h-full px-1.5 grid place-items-center rounded-r-[11px] transition-opacity ${u.doctrine ? 'opacity-100' : 'opacity-55 hover:opacity-100'}`}
              style={u.doctrine ? { color: '#ffd27d' } : undefined}
              aria-label={`Otomasi ${u.name}`}
              title={u.doctrine ? 'Otomasi aktif — klik untuk ubah/hentikan' : 'Otomasi / hentikan'}
            >
              <AutoLoopIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}

      {/* Reserve Pool (cream letterpress tactile cards) */}
      {pools.map((p) => {
        const Icon = spatialGlyph(p.glyph);
        const afford = !p.used && s.res.player >= (p.cost ?? 0);
        const active = aimDeploy === p.id;
        return (
          <button
            key={p.id}
            type="button"
            disabled={!afford}
            onPointerDown={(e) => afford && onDragDeploy?.(e, p)}
            onClick={() => afford && onPickDeploy?.(p.id)}
            className="xp-paper relative flex items-center gap-1.5 pl-1.5 pr-2 py-1.5 text-left shrink-0 touch-none disabled:opacity-40"
            style={{
              outline: active ? '2px solid var(--target)' : 'none',
              outlineOffset: 2,
              cursor: afford ? 'pointer' : 'not-allowed',
            }}
            aria-pressed={active}
            title={p.used ? 'Sudah diturunkan' : afford ? 'Ketuk atau seret ke titik milikmu' : `Butuh ${p.cost} ${resUnit}`}
          >
            <span
              className="relative z-[1] grid place-items-center h-7 w-7 rounded-[7px] border-[1.5px] shrink-0"
              style={{ borderColor: '#1a1915', background: '#dce6f4', color: '#1a1915' }}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.9} />
            </span>
            <span className="relative z-[1] leading-tight">
              <span className="block text-[11px] font-bold whitespace-nowrap">+ {p.name}</span>
              <span className="block xp-mono text-[9.5px] whitespace-nowrap" style={{ color: 'var(--xp-paper-ink-3)' }}>
                {p.used ? 'diturunkan' : `${p.cost ?? 0} ${resUnit}`}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
