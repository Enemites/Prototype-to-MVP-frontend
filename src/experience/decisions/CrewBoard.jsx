import { useEffect, useRef, useState } from 'react';
import { motion, LayoutGroup, useAnimationControls } from 'framer-motion';
import { payloadOf } from '../model';
import { sfx, haptic } from '../sound';
import { Person as Figure } from '../people/Person';

/**
 * Drag and drop as a board of people. Every person shows what they can do
 * for each job; every job shows what it needs and how far it is. Tap a job to
 * send the highlighted person there (the next one steps up by itself), or
 * drag. Output keeps the canonical {assignments:[{item_id, zone_id, quantity}]}.
 */
export function CrewBoard({ module, onChange, onPreview }) {
  const p = payloadOf(module);
  const items = p.items ?? [];
  const zones = p.zones ?? [];
  const jobs = zones.filter((z) => z.need);
  const [where, setWhere] = useState(() => Object.fromEntries((p.default_assignments ?? []).map((a) => [a.item_id, a.zone_id])));
  const [picked, setPicked] = useState(() => items.find((i) => !(p.default_assignments ?? []).some((a) => a.item_id === i.id))?.id ?? null);
  const [hot, setHot] = useState(null);
  const person = items.find((i) => i.id === picked);
  const inZone = (z, w = where) => items.filter((i) => w[i.id] === z);

  function place(itemId, zoneId) {
    if (!itemId) return false;
    const zone = zones.find((z) => z.id === zoneId);
    if (zone?.capacity && where[itemId] !== zoneId && inZone(zoneId).length >= zone.capacity) {
      sfx.down();
      haptic([20, 30, 20]);
      return false;
    }
    const next = { ...where, [itemId]: zoneId };
    if (!zoneId) delete next[itemId];
    setWhere(next);
    // whoever is still waiting steps up, so placing six people takes six taps
    const wait = items.filter((i) => !next[i.id]);
    setPicked(zoneId ? (wait[0]?.id ?? null) : itemId);
    sfx.drop();
    const list = Object.entries(next).map(([item_id, zone_id]) => ({ item_id, zone_id, quantity: items.find((i) => i.id === item_id)?.quantity ?? 1 }));
    onChange?.(list.length ? { assignments: list, remaining: items.length - list.length } : null);
    onPreview?.(list.length ? { assignments: list } : null);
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
  const handlers = (it) => ({
    picked: picked === it.id,
    onPick: () => {
      sfx.lift();
      setPicked(picked === it.id ? null : it.id);
    },
    onDragOver: (x, y) => setHot(zoneAt(x, y) ?? null),
    onDrop: (x, y) => {
      setHot(null);
      const z = zoneAt(x, y);
      return z === undefined ? false : place(it.id, z);
    },
  });
  const pool = items.filter((i) => !where[i.id]);

  return (
    <LayoutGroup>
      <div className="w-full">
        {p.prompt && <p className="xp-kicker mb-2">{p.prompt}</p>}
        <div data-zone="" className="xp-pool" data-empty={!pool.length || undefined}>
          {pool.length ? pool.map((it) => <Token key={it.id} item={it} jobs={jobs} {...handlers(it)} />) : <p className="xp-pool-note">Mau menukar? Ketuk namanya.</p>}
        </div>
        <p className="xp-pool-cue" role="status" hidden={!person && !pool.length}>
          {person ? (
            <>
              Ke mana <b>{person.label}</b>?
            </>
          ) : (
            'Pilih satu orang, lalu pilih tempatnya.'
          )}
        </p>
        <div className="xp-zones" data-n={zones.length}>
          {zones.map((z) => {
            const here = inZone(z.id);
            const sum = here.reduce((n, i) => n + (i.skill?.[z.id] ?? 0), 0);
            const gain = person && where[person.id] !== z.id ? (person.skill?.[z.id] ?? 0) : null;
            const full = z.capacity && here.length >= z.capacity;
            const state = !z.need ? null : sum >= z.need ? 'full' : sum >= Math.ceil(z.need * 0.6) ? 'half' : 'low';
            const say = z.need ? (state === 'full' ? 'cukup' : state === 'half' ? `kurang ${z.need - sum}, jalan separuh` : `kurang ${z.need - sum}`) : `${here.length}${z.capacity && !z.rest ? ` dari ${z.capacity}` : ''} orang`;
            return (
              <div key={z.id} data-zone={z.id} className="xp-zone" data-hot={hot === z.id || undefined} data-open={(person && !full) || undefined}>
                <button type="button" className="xp-zone-hit" onClick={() => picked && place(picked, z.id)} aria-label={`${z.label}: ${say}.${person ? ` Tempatkan ${person.label} di sini` : ''}`} />
                <div className="xp-zone-head">
                  <span className="xp-zone-label">{z.label}</span>
                  <span className="xp-zone-say" data-state={state}>
                    {say}
                  </span>
                </div>
                {z.hint && <p className="xp-zone-hint">{z.hint}</p>}
                {z.need && (
                  <div className="xp-need" role="img" aria-label={`${sum} dari ${z.need} ${z.unit}`}>
                    {Array.from({ length: Math.max(z.need, sum) }, (_, i) => (
                      <i key={i} data-on={i < sum || undefined} data-ghost={(gain && i >= sum && i < sum + gain) || undefined} data-over={i >= z.need || undefined} />
                    ))}
                    <span>
                      butuh {z.need} {z.unit}
                    </span>
                  </div>
                )}
                {here.length > 0 && (
                  <div className="xp-zone-people">
                    {here.map((it) => (
                      <Token key={it.id} item={it} small add={z.need ? (it.skill?.[z.id] ?? 0) : null} {...handlers(it)} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </LayoutGroup>
  );
}

function Token({ item, jobs = [], small, add, picked, onPick, onDragOver, onDrop }) {
  const controls = useAnimationControls();
  const [dragging, setDragging] = useState(false);
  const droppedAt = useRef(0);
  const skills = jobs.filter((z) => item.skill);
  const best = [...skills].sort((a, b) => (item.skill[b.id] ?? 0) - (item.skill[a.id] ?? 0))[0];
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
        if (onDrop(info.point.x - window.scrollX, info.point.y - window.scrollY) === false) controls.start({ x: [0, -6, 6, 0], transition: { duration: 0.25 } });
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (!dragging && Date.now() - droppedAt.current > 200) onPick();
      }}
      whileDrag={{ scale: 1.06, zIndex: 50 }}
      className={`xp-paper xp-token${small ? ' xp-token-s' : ''}`}
      data-token={item.id}
      data-picked={picked || undefined}
      style={{ zIndex: dragging ? 50 : 1 }}
      aria-pressed={picked}
    >
      <span className="xp-token-who">
        <Figure who={{ id: item.id, name: item.label, role: item.role }} mood={picked ? 0.5 : 0.15} size={small ? 24 : 30} round />
        <span className="min-w-0">
          <b>{item.label}</b>
          {!small && item.role && <em>{item.role}</em>}
        </span>
        {small && add != null && <span className="xp-token-add">{add}</span>}
      </span>
      {!small &&
        skills.map((z) => {
          const n = item.skill[z.id] ?? 0;
          return (
            <span key={z.id} className="xp-skill" data-best={z === best || undefined}>
              <span>{z.unit}</span>
              <span aria-hidden>{n ? '●'.repeat(n) : '–'}</span>
              <span className="sr-only">{n}</span>
            </span>
          );
        })}
    </motion.button>
  );
}
