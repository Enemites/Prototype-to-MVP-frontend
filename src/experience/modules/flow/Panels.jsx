// PLATFORM · Flow side pieces: the test board (lamps), the parts tray and the
// station inspector. Content only supplies words and numbers; every colour,
// lamp and token shape is drawn here.

import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Scissors, Trash2, Cable, X, Move, Gauge as GaugeIcon } from 'lucide-react';
import { TypeIcon, ISSUE, sortIssues } from './Stations';
import { fmt } from './engine';

const GROUP = { rule: 'Aturan', constraint: 'Batasan', goal: 'Sasaran uji' };

/* ── test board: one lamp per rule / constraint / goal ─────────────────── */

export function Lamps({ m, ev, ran, running, a, focus, setFocus, compact }) {
  const groups = ['rule', 'constraint', 'goal'].map((k) => ({ k, list: ev.checks.filter((c) => c.group === k) })).filter((x) => x.list.length);
  const pct = Math.round(ev.score * 100);
  const passAt = Math.round((m.evaluation.pass ?? 0.8) * 100);
  const known = ran;
  return (
    <section className={`flow-lamps ${compact ? 'is-compact' : ''}`} aria-label="Papan uji">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="xp-kicker">Papan uji</div>
          <div className="xp-mono text-[30px] leading-none mt-1" style={{ color: !known ? 'var(--xp-ink-3)' : ev.pass ? 'var(--xp-stable)' : 'var(--xp-caution)' }}>
            {running ? '···' : known ? `${pct}%` : '—'}
          </div>
        </div>
        <div className="text-right xp-mono text-[10px] leading-snug" style={{ color: 'var(--xp-ink-3)' }}>
          lulus ≥ {passAt}%
          <br />
          {known ? (ev.pass ? 'mesin bekerja' : 'belum bekerja') : 'belum diuji'}
        </div>
      </div>
      <div className="flow-meter mt-2" aria-hidden>
        <span style={{ width: `${known ? pct : 0}%`, background: ev.pass ? 'var(--xp-stable)' : 'var(--xp-caution)' }} />
        <i style={{ left: `${passAt}%` }} />
      </div>
      {known && (
        <div className="grid grid-cols-3 gap-2 mt-3 xp-mono text-[10px]" style={{ color: 'var(--xp-ink-3)' }}>
          <div>
            sampai
            <div className="text-[13px]" style={{ color: 'var(--xp-ink)' }}>
              {fmt(a.totals.delivered)}
              <span className="text-[9px]" style={{ color: 'var(--xp-ink-3)' }}>
                /{fmt(a.totals.need || a.totals.supply)}
              </span>
            </div>
          </div>
          <div>
            antre
            <div className="text-[13px]" style={{ color: a.totals.queued + a.totals.waiting > 0 ? 'var(--xp-caution)' : 'var(--xp-ink)' }}>
              {fmt(a.totals.queued + a.totals.waiting)}
            </div>
          </div>
          <div>
            hilang
            <div className="text-[13px]" style={{ color: a.totals.lost + a.totals.stuck > 0 ? 'var(--xp-signal)' : 'var(--xp-ink)' }}>
              {fmt(a.totals.lost + a.totals.stuck)}
            </div>
          </div>
        </div>
      )}
      <div className={compact ? 'flow-lamp-grid mt-3' : 'mt-3 grid gap-3'}>
        {groups.map((gr) => (
          <div key={gr.k}>
            <div className="xp-kicker mb-1">{GROUP[gr.k]}</div>
            <ul className="grid gap-0.5">
              {gr.list.map((c) => {
                const state = !c.known ? 'unknown' : c.ok ? 'ok' : 'bad';
                const on = focus === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      className={`flow-lamp is-${state} ${on ? 'is-on' : ''}`}
                      onPointerEnter={() => setFocus(c.id)}
                      onPointerLeave={() => setFocus((f) => (f === c.id ? null : f))}
                      onFocus={() => setFocus(c.id)}
                      onBlur={() => setFocus((f) => (f === c.id ? null : f))}
                      onClick={() => setFocus((f) => (f === c.id ? null : c.id))}
                      aria-pressed={on}
                      aria-label={`${c.label}: ${state === 'unknown' ? 'belum diuji' : c.ok ? 'terpenuhi' : 'gagal'}${c.value ? `, ${c.value}` : ''}`}
                    >
                      <span className="flow-bulb" aria-hidden />
                      <span className="flex-1 min-w-0 text-left truncate">
                        {c.hard && <Lock className="inline h-3 w-3 mr-1 -mt-0.5 opacity-60" />}
                        {c.label}
                      </span>
                      {c.value && c.known && <span className="xp-mono text-[10px] shrink-0 opacity-80">{c.value}</span>}
                      {!c.known && <span className="xp-mono text-[10px] shrink-0 opacity-60">uji</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── parts tray: cream tokens you drag onto the board ──────────────────── */

export function Tray({ m, g, spent, armed, canAddPart, onDownPart, onKeyPart }) {
  if (!m.parts.length) return null;
  const c = m.constraints ?? {};
  return (
    <div className="flow-tray" role="toolbar" aria-label="Komponen tambahan">
      {m.parts.map((p) => {
        const can = canAddPart(p);
        const on = armed?.kind === 'part' && armed.part.id === p.id;
        return (
          <button
            key={p.id}
            type="button"
            className={`flow-token ${on ? 'is-armed' : ''} ${can.ok ? '' : 'is-off'}`}
            onPointerDown={(e) => onDownPart(e, p)}
            onKeyDown={(e) => onKeyPart(e, p)}
            aria-pressed={on}
            aria-label={`${p.label}, ${m.typeLabel(p.type)}${p.capacity != null ? `, kapasitas ${p.capacity}` : ''}${p.cost != null ? `, biaya ${p.cost} ${m.budgetUnit}` : ''}. Seret ke pipa untuk menyisipkan, atau Enter lalu pilih pipa.${can.ok ? '' : ` ${can.why}.`}`}
            title={can.ok ? p.note ?? '' : can.why}
          >
            <span className="flow-token-ico">
              <TypeIcon type={p.type} size={30} />
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-[12px] font-semibold leading-tight truncate">{p.label}</span>
              <span className="block xp-mono text-[9.5px] leading-tight mt-0.5 opacity-70">
                {p.capacity != null ? `kap ${fmt(p.capacity)} · ` : ''}
                {p.cost != null ? `${fmt(p.cost)} ${m.budgetUnit}` : m.typeLabel(p.type)}
              </span>
            </span>
          </button>
        );
      })}
      <div className="flow-purse xp-mono" aria-label="Sisa sumber daya">
        {c.budget != null && (
          <span style={{ color: spent > c.budget ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
            {fmt(Math.max(0, c.budget - spent))}
            <i> {m.budgetUnit} sisa</i>
          </span>
        )}
        {c.max_nodes != null && (
          <span style={{ color: 'var(--xp-ink-3)' }}>
            {g.nodes.length}/{c.max_nodes}
            <i> node</i>
          </span>
        )}
      </div>
    </div>
  );
}

/* ── inspector: a cream card that pops next to the selected piece ──────── */

export function Inspector({ m, g, a, sel, editing, ran, issueText, place, onClose, onRetype, onRemove, onWire, onMove, onCut, onEdgeType }) {
  const node = sel?.kind === 'node' ? g.nodes.find((n) => n.id === sel.id) : null;
  const edge = sel?.kind === 'edge' ? g.edges.find((e) => e.id === sel.id) : null;
  const show = !!(node || edge) && place;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={sel.id}
          className="flow-insp xp-paper"
          style={place.style}
          initial={{ opacity: 0, y: 6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 4, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 520, damping: 34 }}
          role="dialog"
          aria-label={node ? `Detail ${node.label}` : 'Detail sambungan'}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button type="button" className="flow-insp-x" onClick={onClose} aria-label="Tutup">
            <X className="h-3.5 w-3.5" />
          </button>
          {node && <NodeBody {...{ m, g, a, node, editing, ran, issueText, onRetype, onRemove, onWire, onMove }} />}
          {edge && <EdgeBody {...{ m, g, a, edge, editing, ran, onCut, onEdgeType }} />}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function NodeBody({ m, g, a, node, editing, ran, issueText, onRetype, onRemove, onWire, onMove }) {
  const issues = sortIssues(a.issues[node.id].filter((k) => ran || k === 'orphan'));
  const lines = issues.map((k) => ({ k, t: issueText(m, g, node, a, k) })).filter((x) => x.t);
  const retypes = m.types.filter((t) => t.key !== node.type && t.key !== 'source' && t.key !== 'output');
  return (
    <>
      <div className="flex items-center gap-2 pr-6">
        <TypeIcon type={node.type} size={30} />
        <div className="min-w-0">
          <div className="text-[13.5px] font-semibold leading-tight truncate">{node.label}</div>
          <div className="xp-mono text-[10px] opacity-70">
            {m.typeLabel(node.type)}
            {node.capacity != null ? ` · kapasitas ${fmt(Number(node.capacity))}` : ''}
            {node.type === 'source' ? ` · ${fmt(Number(node.rate ?? 10))} ${m.unit}` : ''}
            {node.type === 'output' && node.need != null ? ` · butuh ${fmt(Number(node.need))}` : ''}
            {node.locked ? ' · dikunci AI' : node.origin === 'user' ? ' · baru' : ''}
          </div>
        </div>
      </div>
      {node.note && <p className="text-[12px] mt-1.5 leading-snug opacity-80">{node.note}</p>}
      {lines.length > 0 ? (
        <ul className="mt-2 grid gap-1">
          {lines.map((x) => (
            <li key={x.k} className={`flow-issue tone-${ISSUE[x.k].tone}`}>
              {x.t}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11.5px] mt-2 opacity-60">{ran ? 'Berjalan normal.' : 'Uji jalan untuk melihat beban di sini.'}</p>
      )}
      {editing && !node.locked && (
        <>
          {retypes.length > 0 && (
            <div className="mt-2.5">
              <div className="xp-mono text-[9.5px] uppercase tracking-wider opacity-60 mb-1">Ganti jenis</div>
              <div className="flex flex-wrap gap-1.5">
                {retypes.map((t) => (
                  <button key={t.key} type="button" className="flow-pill" onClick={() => onRetype(node.id, t.key)}>
                    <TypeIcon type={t.key} size={18} /> {t.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {node.type !== 'output' && (
              <button type="button" className="flow-pill is-dark" onClick={() => onWire(node.id)}>
                <Cable className="h-3.5 w-3.5" /> Sambung
              </button>
            )}
            {node.type !== 'output' && node.type !== 'source' && (
              <button type="button" className="flow-pill" onClick={() => onMove(node.id)}>
                <Move className="h-3.5 w-3.5" /> Pindah ke pipa
              </button>
            )}
            <button type="button" className="flow-pill is-bad" onClick={() => onRemove(node.id)}>
              <Trash2 className="h-3.5 w-3.5" /> Lepas
            </button>
          </div>
        </>
      )}
      {editing && node.locked && (
        <p className="xp-mono text-[10px] mt-2 opacity-60">
          <Lock className="inline h-3 w-3 -mt-0.5" /> Batas realm dari AI — tidak bisa dipindah.
        </p>
      )}
    </>
  );
}

function EdgeBody({ m, g, a, edge, editing, ran, onCut, onEdgeType }) {
  const A = g.nodes.find((n) => n.id === edge.from);
  const B = g.nodes.find((n) => n.id === edge.to);
  const flow = a.ef[edge.id] ?? 0;
  return (
    <>
      <div className="pr-6">
        <div className="xp-mono text-[10px] uppercase tracking-wider opacity-60">{m.edgeLabel(edge.type)}</div>
        <div className="text-[13px] font-semibold leading-tight mt-0.5">
          {A?.label} → {B?.label}
        </div>
        <div className="xp-mono text-[10.5px] mt-1 opacity-75">
          {edge.type === 'dependency' ? `${B?.label} menunggu ${A?.label} berjalan` : ran ? `${fmt(flow)} ${m.unit} mengalir` : 'Uji jalan untuk melihat aliran'}
        </div>
      </div>
      {editing && !edge.locked && (
        <>
          {m.edgeTypes.length > 1 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {m.edgeTypes.map((t) => (
                <button key={t.key} type="button" className={`flow-pill ${t.key === edge.type ? 'is-on' : ''}`} aria-pressed={t.key === edge.type} onClick={() => onEdgeType(edge.id, t.key)}>
                  <GaugeIcon className="h-3 w-3" /> {t.label}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="flow-pill is-bad mt-2" onClick={() => onCut(edge.id)}>
            <Scissors className="h-3.5 w-3.5" /> Putus
          </button>
        </>
      )}
      {editing && edge.locked && (
        <p className="xp-mono text-[10px] mt-2 opacity-60">
          <Lock className="inline h-3 w-3 -mt-0.5" /> Sambungan dikunci AI.
        </p>
      )}
    </>
  );
}
