import { useEffect, useRef, useState } from 'react';
import { motion, LayoutGroup, useAnimationControls } from 'framer-motion';
import { payloadOf, toneColor } from '../model';
import { sfx, haptic } from '../sound';
import { Person as Figure } from '../people/Person';

/**
 * Drag and drop as a board of tokens (people, money, megawatts…).
 * Drag a token onto a zone — or tap a token, then tap a zone.
 * Output keeps the canonical {assignments:[{item_id, zone_id, quantity}]}.
 */
export function CrewBoard({ module, onChange, onPreview }) {
  const p = payloadOf(module);
  const items = p.items ?? [];
  const zones = p.zones ?? [];
  const [where, setWhere] = useState(() => Object.fromEntries((p.default_assignments ?? []).map((a) => [a.item_id, a.zone_id])));
  const [picked, setPicked] = useState(null);
  const [hot, setHot] = useState(null);

  const toOutput = (w) => ({
    assignments: Object.entries(w)
      .filter(([, z]) => z)
      .map(([item_id, zone_id]) => ({ item_id, zone_id, quantity: items.find((i) => i.id === item_id)?.quantity ?? 1 })),
  });

  const count = (zoneId, w = where) => Object.values(w).filter((z) => z === zoneId).length;

  function place(itemId, zoneId) {
    if (!itemId) return false;
    const zone = zones.find((z) => z.id === zoneId);
    if (zone?.capacity && where[itemId] !== zoneId && count(zoneId) >= zone.capacity) {
      sfx.down();
      haptic([20, 30, 20]);
      return false;
    }
    const next = { ...where, [itemId]: zoneId ?? undefined };
    if (!zoneId) delete next[itemId];
    setWhere(next);
    setPicked(null);
    sfx.drop();
    const out = toOutput(next);
    const remaining = items.length - out.assignments.length;
    onChange?.(out.assignments.length ? { ...out, remaining } : null);
    onPreview?.(out.assignments.length ? out : null);
    return true;
  }

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setPicked(null);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const zoneAt = (x, y) => {
    const el = document.elementsFromPoint(x, y).find((n) => n.dataset?.zone != null);
    return el ? el.dataset.zone || null : undefined;
  };

  const token = (it) => (
    <Token
      key={it.id}
      item={it}
      picked={picked === it.id}
      onPick={() => {
        sfx.lift();
        setPicked(picked === it.id ? null : it.id);
      }}
      onDragOver={(x, y) => setHot(zoneAt(x, y) ?? null)}
      onDrop={(x, y) => {
        setHot(null);
        const z = zoneAt(x, y);
        if (z === undefined) return false;
        return place(it.id, z);
      }}
    />
  );

  const pool = items.filter((i) => !where[i.id]);

  return (
    <LayoutGroup>
      <div className="w-full max-w-[880px] mx-auto px-4">
        {p.prompt && <p className="xp-kicker text-center mb-3">{p.prompt}</p>}
        <div
          data-zone=""
          onClick={() => picked && place(picked, null)}
          className="min-h-[64px] rounded-[12px] border border-dashed px-3 py-2.5 flex flex-wrap gap-2 items-center justify-center transition-colors"
          style={{ borderColor: hot === null && pool.length < items.length ? 'var(--xp-line-3)' : 'var(--xp-line-2)' }}
        >
          {pool.length ? pool.map(token) : <span className="xp-serif italic text-[13px]" style={{ color: 'var(--xp-ink-3)' }}>Semua sudah ditempatkan.</span>}
        </div>
        <div className={`mt-3 grid gap-2.5 grid-cols-1 ${zones.length >= 3 ? 'sm:grid-cols-3' : zones.length === 2 ? 'sm:grid-cols-2' : ''}`}>
          {zones.map((z) => {
            const n = count(z.id);
            const full = z.capacity && n >= z.capacity;
            const isHot = hot === z.id || (picked && !full);
            return (
              <motion.div
                key={z.id}
                data-zone={z.id}
                onClick={() => picked && place(picked, z.id)}
                className="relative rounded-[12px] border p-3 min-h-[84px] sm:min-h-[128px] flex flex-col cursor-pointer"
                animate={{
                  borderColor: hot === z.id ? 'var(--xp-ink)' : isHot ? 'var(--xp-line-3)' : 'var(--xp-line)',
                  backgroundColor: hot === z.id ? 'rgba(237,232,221,0.07)' : 'rgba(20,20,19,0.6)',
                }}
                role="button"
                aria-label={`${z.label}, ${n}${z.capacity ? ` dari ${z.capacity}` : ''} terisi`}
              >
                <div className="flex items-start justify-between gap-2 pointer-events-none">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: toneColor[z.tone] ?? 'var(--xp-ink-2)' }} />
                      <span className="text-[13px] font-semibold truncate">{z.label}</span>
                    </div>
                    {z.hint && (
                      <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--xp-ink-3)' }}>
                        {z.hint}
                      </div>
                    )}
                  </div>
                  {z.capacity && (
                    <span className="xp-mono text-[10.5px] shrink-0" style={{ color: full ? 'var(--xp-caution)' : 'var(--xp-ink-3)' }}>
                      {n}/{z.capacity}
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">{items.filter((i) => where[i.id] === z.id).map(token)}</div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </LayoutGroup>
  );
}

function Token({ item, picked, onPick, onDragOver, onDrop }) {
  const controls = useAnimationControls();
  const [dragging, setDragging] = useState(false);
  const droppedAt = useRef(0);
  return (
    <motion.button
      type="button"
      layout
      layoutId={`tok-${item.id}`}
      drag
      dragSnapToOrigin
      dragElastic={1}
      dragMomentum={false}
      animate={controls}
      onDragStart={() => {
        setDragging(true);
        sfx.lift();
      }}
      onDrag={(e, info) => onDragOver(info.point.x - window.scrollX, info.point.y - window.scrollY)}
      onDragEnd={(e, info) => {
        setDragging(false);
        droppedAt.current = Date.now();
        const ok = onDrop(info.point.x - window.scrollX, info.point.y - window.scrollY);
        if (ok === false) controls.start({ x: [0, -6, 6, 0], transition: { duration: 0.25 } });
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!dragging && Date.now() - droppedAt.current > 200) onPick();
      }}
      whileDrag={{ scale: 1.12, zIndex: 50, boxShadow: '0 16px 30px rgba(0,0,0,0.6)' }}
      className="xp-paper relative flex items-center gap-2 pl-1 pr-3 h-[38px] rounded-full touch-none"
      style={{ outline: picked ? '2px solid var(--xp-ink)' : 'none', outlineOffset: 3, zIndex: dragging ? 50 : 1 }}
      aria-pressed={picked}
      aria-label={`${item.label}, ${item.role ?? ''}`}
    >
      <span className="relative z-[1] grid place-items-center h-[34px] w-[34px] rounded-full overflow-hidden -my-1" style={{ background: 'var(--xp-paper-ink)' }}>
        <Figure who={{ id: item.id, name: item.label, role: item.role }} mood={picked ? 0.55 : 0.15} size={34} round />
      </span>
      <span className="relative z-[1] leading-none text-left">
        <span className="block text-[12.5px] font-semibold">{item.label}</span>
        {item.role && (
          <span className="block xp-mono text-[9.5px] mt-0.5" style={{ color: 'var(--xp-paper-ink-3)' }}>
            {item.role}
          </span>
        )}
      </span>
    </motion.button>
  );
}
