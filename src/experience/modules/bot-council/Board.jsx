// PLATFORM · Bot Council — the table surface: claim map, advisor card,
// reasons and the decree line. All visuals are platform; every word comes
// from the content pack.

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pin, PinOff, Check, AlertTriangle, Stamp, Ban, Swords, Link2, Hourglass, PenLine, CornerDownRight, Ear } from 'lucide-react';
import { decisionOf, decisionClaims, synthesisFor } from './model';
import { PERSONA_ICON } from './Chamber';
import { useMouth } from '../../voice/useVoice';
import { whoKey } from '../../voice/cast';
import { Person as Figure } from '../../people/Person';

const sign = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : '0');
const goodOf = (m, v) => (v === 0 ? 0 : Math.sign(v) === m.better ? 1 : -1);

export function Portrait({ a, size = 26, ring }) {
  const I = PERSONA_ICON[a.persona];
  return (
    <span className="bc-portrait" style={{ width: size, height: size, background: a.coat, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} aria-hidden>
      {/* the same person as at the desk: their colours, their face */}
      <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center">
        <Figure who={{ ...a, look: { skin: a.skin, coat: a.coat, hair: a.hair } }} mood={0.15} size={size} round />
      </span>
      {I && size >= 30 && (
        <span className="bc-portrait-badge">
          <I className="h-2.5 w-2.5" />
        </span>
      )}
      <PortraitVoice a={a} />
    </span>
  );
}

/** A soft ring on the portrait while this advisor's voice line plays (only this span re-renders). */
function PortraitVoice({ a }) {
  const m = useMouth(whoKey(a));
  return m >= 0 ? <span className="bc-portrait-voice" data-m={m} /> : null;
}

/* ------------------------------------------------------------------ */
/* Claim map: every advisor's claim on every metric, on one axis each.  */
/* Disagreement becomes visible as distance.                            */
/* ------------------------------------------------------------------ */
export function ClaimBoard({ model, st, ghostId, onHover }) {
  const dClaims = decisionClaims(model, st);
  const ghostA = ghostId && !st.followed.includes(ghostId) ? model.advisors.find((a) => a.id === ghostId) : null;
  const focus = ghostId ?? st.selected;
  const d = decisionOf(st);
  const syn = d === 'synthesize' ? synthesisFor(model, st.followed[0], st.followed[1]) : null;
  if (!model.params.show_claims || !model.metrics.length) return null;
  return (
    <section className="bc-panel" aria-label="Peta klaim para penasihat">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="xp-kicker">Peta klaim</h3>
        <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>
          klaim mereka, bukan kepastian
        </span>
      </div>
      <div className="mt-2 grid gap-1">
        {model.metrics.map((m) => (
          <ClaimRow key={m.id} m={m} model={model} st={st} focus={focus} dValue={dClaims?.[m.id]} ghost={ghostA ? { a: ghostA, v: ghostA.claims[m.id] } : null} syn={syn} onHover={onHover} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 xp-mono text-[9.5px]" style={{ color: 'var(--xp-ink-3)' }}>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-tok" /> cincin = keyakinan
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-dec" /> putusanmu
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bc-legend-ghost" /> jika diikuti
        </span>
      </div>
    </section>
  );
}

function ClaimRow({ m, model, st, focus, dValue, ghost, syn, onHover }) {
  const vals = model.advisors.map((a) => ({ a, v: a.claims[m.id] })).filter((x) => Number.isFinite(x.v));
  const R = Math.max(5, Math.ceil(Math.max(1, ...vals.map((x) => Math.abs(x.v)), ...model.syntheses.map((s) => Math.abs(s.claims[m.id] ?? 0))) / 5) * 5);
  const P = (v) => 7 + (0.5 + v / (2 * R)) * 86;
  // stack near-equal claims so every face stays visible
  const placed = useMemo(() => {
    const sorted = [...vals].sort((p, q) => p.v - q.v);
    const out = [];
    sorted.forEach((x, i) => {
      const prev = out[i - 1];
      const lane = prev && Math.abs(P(x.v) - P(prev.v)) < 6.5 ? (prev.lane === 0 ? -1 : prev.lane === -1 ? 1 : 0) : 0;
      out.push({ ...x, lane });
    });
    return out;
  }, [vals.map((x) => x.v).join(','), R]); // eslint-disable-line react-hooks/exhaustive-deps
  const goodRight = m.better > 0;
  const summary = vals.map((x) => `${x.a.name} ${sign(x.v)}`).join(', ');
  return (
    <div className="bc-row" role="img" aria-label={`${m.label}: ${summary}.${dValue != null ? ` Putusanmu ${sign(dValue)}.` : ''}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-semibold" style={{ color: 'var(--xp-ink)' }}>
          {m.label}
          {m.unit && (
            <span className="xp-mono text-[9.5px] ml-1" style={{ color: 'var(--xp-ink-4)' }}>
              {m.unit}
            </span>
          )}
        </span>
        <AnimatePresence mode="wait">
          {dValue != null ? (
            <motion.span key={`d${dValue}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="xp-mono text-[11px]" style={{ color: goodOf(m, dValue) > 0 ? 'var(--xp-stable)' : goodOf(m, dValue) < 0 ? 'var(--xp-signal)' : 'var(--xp-ink-2)' }}>
              {syn ? 'gabungan' : 'putusan'} {sign(dValue)}
            </motion.span>
          ) : ghost && Number.isFinite(ghost.v) ? (
            <motion.span key={`g${ghost.a.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="xp-mono text-[11px]" style={{ color: 'var(--xp-info)' }}>
              jika {ghost.a.name}: {sign(ghost.v)}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </div>
      <div className="bc-axis">
        <span className="bc-axis-good" style={goodRight ? { left: '50%', right: '7%', background: 'linear-gradient(90deg, rgba(98,255,182,0.02), rgba(98,255,182,0.13))' } : { left: '7%', right: '50%', background: 'linear-gradient(270deg, rgba(98,255,182,0.02), rgba(98,255,182,0.13))' }} />
        <span className="bc-axis-line" />
        <span className="bc-axis-zero" />
        <span className="bc-axis-end" style={{ left: 0 }}>
          −{R}
        </span>
        <span className="bc-axis-end" style={{ right: 0 }}>
          +{R}
        </span>
        <span className="bc-axis-better" style={goodRight ? { right: '7%' } : { left: '7%' }}>
          {goodRight ? 'lebih baik →' : '← lebih baik'}
        </span>
        {ghost && Number.isFinite(ghost.v) && dValue !== ghost.v && <span className="bc-mark-ghost" style={{ left: `${P(ghost.v)}%` }} />}
        {dValue != null && <motion.span className="bc-mark-dec" initial={false} animate={{ left: `${P(dValue)}%` }} transition={{ type: 'spring', stiffness: 200, damping: 18 }} />}
        {placed.map(({ a, v, lane }) => {
          const off = st.rejectAll || st.rejected.includes(a.id);
          const fol = st.followed.includes(a.id);
          const dim = (focus && focus !== a.id && !fol) || off;
          const conf = st.conf[a.id] ?? a.confidence;
          return (
            <motion.span
              key={a.id}
              className={`bc-tok ${fol ? 'is-fol' : ''} ${off ? 'is-off' : ''}`}
              style={{ background: a.coat, '--ring': `${1 + conf * 3}px` }}
              initial={false}
              animate={{ left: `${P(v)}%`, y: lane * 11, scale: fol ? 1.18 : focus === a.id ? 1.12 : 1, opacity: dim ? 0.32 : 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              title={`${a.name}: ${sign(v)} (yakin ${Math.round(conf * 100)}%)`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onHover?.(a.id)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && onHover?.(null)}
            >
              {a.initial}
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Roster: who is at the table (shown when nobody is speaking)          */
/* ------------------------------------------------------------------ */
export function Roster({ model, st, onSelect, onHover }) {
  return (
    <section className="bc-panel" aria-label="Anggota dewan">
      <div className="flex items-baseline justify-between">
        <h3 className="xp-kicker">Di meja dewan</h3>
        <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-ink-4)' }}>
          {st.inspected.length}/{model.advisors.length} didengar
        </span>
      </div>
      <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1.5">
        {model.advisors.map((a) => {
          const conf = st.conf[a.id] ?? a.confidence;
          const heard = st.inspected.includes(a.id);
          return (
            <li key={a.id}>
              <button type="button" className="bc-roster" onClick={() => onSelect(a.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && onHover(a.id)} onPointerLeave={(e) => e.pointerType === 'mouse' && onHover(null)}>
                <Portrait a={a} size={30} />
                <span className="min-w-0 flex-1 text-left leading-tight">
                  <span className="block text-[13px] font-bold truncate">
                    {a.name} <span className="font-normal" style={{ color: 'var(--xp-ink-3)' }}>· {a.role}</span>
                  </span>
                  <span className="block xp-serif text-[12.5px] truncate" style={{ color: 'var(--xp-ink-2)' }}>
                    {a.stance}
                  </span>
                </span>
                {model.params.show_confidence && <ConfidenceLamp v={conf} />}
                <span className="bc-ear" data-on={heard}>
                  {heard ? <Check className="h-3 w-3" /> : <Ear className="h-3 w-3" />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ConfidenceLamp({ v }) {
  return (
    <span className="flex flex-col items-center gap-0.5 flex-none" title={`keyakinan ${Math.round(v * 100)}%`}>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: '#ffd27d', opacity: 0.2 + v * 0.8, boxShadow: `0 0 ${4 + v * 10}px rgba(255,210,125,${v * 0.7})` }} />
      <span className="xp-mono text-[9px]" style={{ color: 'var(--xp-ink-3)' }}>
        {Math.round(v * 100)}%
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Advisor card: the one speaking, in full                              */
/* ------------------------------------------------------------------ */
export function AdvisorCard({ model, st, a, done, onClose, onFollow, onUnfollow, onReject, onChallenge, onPin, onCombine }) {
  const conf = st.conf[a.id] ?? a.confidence;
  const fol = st.followed.includes(a.id);
  const off = st.rejectAll || st.rejected.includes(a.id);
  const challenged = st.challenged.includes(a.id);
  const pair = st.followed.length === 1 && !fol ? synthesisFor(model, st.followed[0], a.id) : null;
  const partner = pair ? model.advisors.find((x) => x.id === st.followed[0]) : null;
  const t = a.track;
  return (
    <motion.article key={a.id} className="xp-paper relative p-4 sm:p-5" initial={{ opacity: 0, y: 14, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 24 }} aria-label={`Penasihat ${a.name}`}>
      <div className="relative z-[1]">
        <div className="flex items-start gap-3">
          <Portrait a={a} size={40} ring={fol ? '#d7b46a' : undefined} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[18px] font-extrabold" style={{ fontVariationSettings: "'wdth' 82" }}>
              {a.name}
            </div>
            <div className="xp-mono text-[10px] tracking-[0.1em] uppercase mt-0.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
              {a.role}
              {a.priority && ` · mengutamakan ${a.priority}`}
            </div>
          </div>
          <button type="button" className="bc-x" onClick={onClose} aria-label="Tutup kartu penasihat">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-3 text-[17px] sm:text-[18px] font-bold leading-snug" style={{ fontVariationSettings: "'wdth' 86" }}>
          “{a.stance}”
        </p>
        {a.argument && (
          <p className="xp-serif mt-1.5 text-[14px] leading-relaxed" style={{ color: 'var(--xp-paper-ink-2)' }}>
            {a.argument}
          </p>
        )}

        {a.evidence.length > 0 && (
          <div className="mt-3">
            <div className="xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
              Bukti · sematkan sebagai alasan
            </div>
            <ul className="mt-1.5 grid gap-1">
              {a.evidence.map((e) => {
                const pinned = st.pinned.includes(e.id);
                return (
                  <li key={e.id}>
                    <button type="button" className={`bc-evi ${pinned ? 'is-pinned' : ''}`} onClick={() => onPin(e.id)} disabled={done} aria-pressed={pinned} aria-label={`${e.kind === 'weakness' ? 'Kelemahan' : 'Pendukung'}: ${e.text}. ${pinned ? 'Lepas dari alasan' : 'Sematkan sebagai alasan'}`}>
                      <span className="bc-evi-k" data-kind={e.kind}>
                        {e.kind === 'weakness' ? <AlertTriangle className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                      </span>
                      <span className="flex-1 text-left text-[13px] leading-snug">{e.text}</span>
                      <span className="bc-evi-pin">{pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {a.risk && (
          <p className="mt-2.5 text-[12.5px] leading-snug flex gap-1.5" style={{ color: '#9a5a12' }}>
            <AlertTriangle className="h-3.5 w-3.5 flex-none mt-[1px]" /> {a.risk}
          </p>
        )}

        {/* claims + confidence + record */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {model.metrics.map((m) => {
            const v = a.claims[m.id];
            if (!Number.isFinite(v)) return null;
            const g = goodOf(m, v);
            return (
              <span key={m.id} className="xp-mono text-[11px] rounded-md px-1.5 py-0.5 border" style={{ borderColor: 'var(--xp-paper-line)', color: g > 0 ? '#1f7a55' : g < 0 ? '#b23f14' : 'var(--xp-paper-ink-2)' }}>
                {m.label} {sign(v)}
              </span>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {model.params.show_confidence && (
            <div>
              <div className="xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                Keyakinan
              </div>
              <div className="mt-1 h-2 rounded-full overflow-hidden" style={{ background: 'var(--xp-paper-line)' }}>
                <motion.div className="h-full rounded-full" style={{ background: '#c99a3e' }} initial={false} animate={{ width: `${conf * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
              </div>
              <div className="xp-mono text-[11px] mt-0.5">
                {Math.round(conf * 100)}%
                {challenged && a.challenge && conf !== a.confidence && (
                  <span style={{ color: 'var(--xp-paper-ink-3)' }}> (tadinya {Math.round(a.confidence * 100)}%)</span>
                )}
              </div>
            </div>
          )}
          {model.params.show_track_record && t && (
            <div>
              <div className="xp-mono text-[9.5px] tracking-[0.14em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                Rekam jejak
              </div>
              <div className="mt-1 flex gap-1">
                {Array.from({ length: Math.min(10, t.total) }, (_, k) => (
                  <span key={k} className="h-2 w-2 rounded-full" style={{ background: k < t.right ? '#1f9b6a' : '#d2552a' }} />
                ))}
              </div>
              <div className="xp-mono text-[11px] mt-0.5">
                {t.right}/{t.total} tepat
              </div>
            </div>
          )}
        </div>

        {a.action && (
          <div className="mt-3 xp-mono text-[11px] flex items-start gap-1.5" style={{ color: 'var(--xp-paper-ink-2)' }}>
            <CornerDownRight className="h-3.5 w-3.5 flex-none" /> usul: {a.action}
          </div>
        )}

        {/* challenge */}
        {a.challenge && !done && (
          <AnimatePresence mode="wait">
            {challenged ? (
              <motion.div key="ans" className="mt-3 rounded-lg p-2.5 text-[13px] leading-snug" style={{ background: 'rgba(26,25,21,0.06)', border: '1px dashed var(--xp-paper-line)' }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <div className="xp-mono text-[9.5px] tracking-[0.12em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                  Kamu: {a.challenge.question}
                </div>
                <div className="mt-1 xp-serif">↩ {a.challenge.response}</div>
              </motion.div>
            ) : (
              <motion.button key="ask" type="button" className="bc-challenge" onClick={() => onChallenge(a.id)} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                <Swords className="h-3.5 w-3.5 flex-none" />
                <span className="text-left">
                  <span className="block xp-mono text-[9.5px] tracking-[0.12em] uppercase" style={{ color: 'var(--xp-paper-ink-3)' }}>
                    Tantang
                  </span>
                  <span className="block text-[13px] font-semibold leading-snug">{a.challenge.question}</span>
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        )}

        {/* actions */}
        {!done && (
          <div className="mt-4 flex flex-wrap gap-2">
            {fol ? (
              <button type="button" className="bc-act" onClick={onUnfollow}>
                <Stamp className="h-4 w-4" /> Tarik stempel
              </button>
            ) : (
              <button type="button" className="bc-act bc-act-solid" onClick={() => onFollow(a.id)} aria-keyshortcuts="F">
                <Stamp className="h-4 w-4" /> Ikuti {a.name}
              </button>
            )}
            {pair && (
              <button type="button" className="bc-act bc-act-gold" onClick={() => onCombine(a.id)} title={pair.stance}>
                <Link2 className="h-4 w-4" /> Gabung dengan {partner?.name}
              </button>
            )}
            <button type="button" className="bc-act" onClick={() => onReject(a.id)} aria-pressed={off} aria-keyshortcuts="X">
              <Ban className="h-4 w-4" /> {off ? 'Batal tolak' : 'Tolak'}
            </button>
          </div>
        )}
        {pair && (
          <p className="mt-2 text-[12px] xp-serif" style={{ color: 'var(--xp-paper-ink-2)' }}>
            Gabungan “{pair.label}”: {pair.stance}
          </p>
        )}
      </div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/* Reasons: pinned evidence, or your own words                          */
/* ------------------------------------------------------------------ */
export function Reasons({ model, st, done, onPin, onCustom }) {
  const [writing, setWriting] = useState(!!st.custom);
  const all = model.advisors.flatMap((a) => a.evidence.map((e) => ({ ...e, a })));
  const pinned = st.pinned.map((id) => all.find((e) => e.id === id)).filter(Boolean);
  const need = model.rules.require_reason;
  return (
    <section className="bc-panel" aria-label="Alasanmu">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="xp-kicker">Alasanmu</h3>
        {need && !pinned.length && !st.custom.trim() && (
          <span className="xp-mono text-[10px]" style={{ color: 'var(--xp-caution)' }}>
            wajib · sematkan bukti
          </span>
        )}
      </div>
      {pinned.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          <AnimatePresence>
            {pinned.map((e) => (
              <motion.li key={e.id} layout initial={{ opacity: 0, scale: 0.7, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
                <span className="bc-reason">
                  <span className="bc-reason-dot" style={{ background: e.a.coat }}>
                    {e.a.initial}
                  </span>
                  <span className="text-[12px] leading-snug">{e.text}</span>
                  {!done && (
                    <button type="button" className="bc-reason-x" onClick={() => onPin(e.id)} aria-label={`Lepas alasan: ${e.text}`}>
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="mt-1.5 text-[12.5px] xp-serif" style={{ color: 'var(--xp-ink-3)' }}>
          Ketuk ikon <Pin className="inline h-3 w-3 -mt-0.5" /> pada bukti di kartu penasihat. Bukti yang kamu sematkan menjadi alasan putusan.
        </p>
      )}
      {!done &&
        (writing ? (
          <div className="xp-paper relative mt-2 px-3 py-2">
            <textarea
              className="xp-textarea relative z-[1] !text-[14px]"
              rows={2}
              maxLength={240}
              value={st.custom}
              onChange={(e) => onCustom(e.target.value)}
              placeholder="Dengan kata-katamu sendiri… (menggantikan bukti)"
              aria-label="Alasan dengan kata-katamu sendiri"
              autoFocus
            />
          </div>
        ) : (
          <button type="button" className="mt-2 inline-flex items-center gap-1.5 text-[12px] underline-offset-2 hover:underline" style={{ color: 'var(--xp-ink-3)' }} onClick={() => setWriting(true)}>
            <PenLine className="h-3.5 w-3.5" /> tulis dengan kata-katamu
          </button>
        ))}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Decree line: the decision in one sentence + the two table-wide moves */
/* ------------------------------------------------------------------ */
export function Decree({ model, st, done, onRejectAll, onDefer }) {
  const d = decisionOf(st);
  const A = model.advisors.find((a) => a.id === st.followed[0]);
  const B = model.advisors.find((a) => a.id === st.followed[1]);
  const syn = d === 'synthesize' ? synthesisFor(model, st.followed[0], st.followed[1]) : null;
  const text =
    d === 'follow_advisor'
      ? `Ikuti ${A?.name} — ${A?.action || A?.stance}`
      : d === 'synthesize'
        ? `Gabungkan ${A?.name} + ${B?.name} — ${syn?.label}`
        : d === 'reject_all'
          ? 'Tolak semua saran — kamu menentukan arah sendiri'
          : d === 'defer'
            ? 'Tunda putusan — dewan berkumpul lagi nanti'
            : 'Belum ada putusan';
  const allow = model.rules.allowed;
  return (
    <div className="flex items-center gap-2 min-w-0">
      <span className="bc-decree-icon" data-on={!!d}>
        {d === 'defer' ? <Hourglass className="h-3.5 w-3.5" /> : d === 'reject_all' ? <Ban className="h-3.5 w-3.5" /> : <Stamp className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="xp-kicker !text-[9px]">Putusanmu</div>
        <AnimatePresence mode="wait">
          <motion.div key={text} className="text-[13px] font-semibold truncate" style={{ color: d ? 'var(--xp-ink)' : 'var(--xp-ink-3)' }} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.16 }}>
            {text}
          </motion.div>
        </AnimatePresence>
      </div>
      {!done && allow.has('reject_all') && (
        <button type="button" className="bc-pill" aria-pressed={st.rejectAll} onClick={onRejectAll}>
          <Ban className="h-3.5 w-3.5" /> <span className="hidden min-[400px]:inline">Tolak semua</span>
        </button>
      )}
      {!done && allow.has('defer') && (
        <button type="button" className="bc-pill" aria-pressed={st.deferred} onClick={onDefer}>
          <Hourglass className="h-3.5 w-3.5" /> <span className="hidden min-[400px]:inline">Tunda</span>
        </button>
      )}
    </div>
  );
}
