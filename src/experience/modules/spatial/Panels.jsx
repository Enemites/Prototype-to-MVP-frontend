// PLATFORM · Theatre panels. Words come from the pack; structure is fixed.

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Crosshair, Eye, Layers, Target, X, Zap, ChevronDown } from 'lucide-react';
import { glyph } from '../kit/glyphs';
import { SIDE_C, LINK_C, framePath } from './Entities';
import { clockLabel } from '../kit/Hud';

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
          <Layers className="h-3 w-3" /> Medan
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
        <Layers className="h-3 w-3" /> Lensa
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
        <Target className="h-3 w-3" /> Sasaran
      </div>
      {(s.objectives ?? []).map((o) => (
        <div key={o.id} className="px-1">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="mod-mono text-[11px]" style={{ color: o.done ? 'var(--good)' : o.failed ? 'var(--bad)' : 'var(--th-text-3)' }}>
              {o.done ? '✓' : o.failed ? '✕' : '○'}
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
  const Icon = glyph(ent.glyph);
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
          <X className="h-3.5 w-3.5" />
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
                const I = glyph(op.icon);
                return (
                  <span key={id} className="mod-chip" title={`${op.label} · ${op.duration ?? 4} langkah · biaya ${op.cost ?? 0}`}>
                    <I className="h-3 w-3" /> {op.label}
                  </span>
                );
              })}
            </div>
            {(unit.plan.length > 0 || unit.task || unit.route.length > 0) && (
              <button className="mod-btn mt-2 h-7" onClick={() => onCancel(unit.id)}>
                <X className="h-3 w-3" /> Batalkan rencana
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
          <Zap className="h-3 w-3" /> Doktrin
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
        <ChevronDown className="h-3 w-3" style={{ color: 'var(--th-text-3)' }} />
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
        <Eye className="h-3 w-3" /> Laporan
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
          const I = glyph(p.glyph);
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
        <div key={e.key} className="absolute -top-1 mod-mono text-[9.5px] whitespace-nowrap px-1 rounded" style={{ left: `min(calc(${(e.t / dur) * 100}% + 4px), calc(100% - 180px))`, color: 'var(--warn)', background: 'var(--th-bg)' }}>
          ▲ {clockLabel(pack.clock, e.t)}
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
              const I = glyph(o.icon);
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
              <Crosshair className="h-3.5 w-3.5" /> Hanya pergi ke sana
            </button>
          </div>
        </div>
      </motion.div>
      </div>
      <button className="fixed inset-0 -z-10 cursor-default" aria-label="Batal" onClick={onClose} tabIndex={-1} />
    </div>
  );
}
