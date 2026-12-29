// PLATFORM · the chip itself: screens, blocks, sources and the wires between them.
//
// Where a block lies has no meaning (the spec has no positions), so the platform
// puts them on fixed spots and routes the wires. Upright on a phone, from the
// thumb up to the screens; sideways on a wide window.

import { useMemo, useRef } from 'react';
import Stamp from '../../native/Stamp';
import { BlockArt, Screen } from './Art';
import { capOf, flowOf } from './model';
import { draw, middle, near, router } from './route';

const WIRE = ['#2C4FC9', '#7A3FB8', '#0B7F8C', '#B4501E'];
const ORDER = [3, 8, 0, 5, 9, 2, 6, 1, 7, 4]; // which of ten grains is dirty first
const GAP = 13;
export const BAND = 52;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

/** `which` of ten dots as a dash pattern: a dash of length 0 with round ends is a dot. */
function dots(which) {
  const l = [...which].sort((a, b) => a - b);
  if (!l.length) return null;
  return { dash: l.map((x, i) => `0 ${((l[i + 1] ?? l[0] + 10) - x) * GAP}`).join(' '), off: -l[0] * GAP };
}

function layout(w, h, m, count) {
  const wide = w >= 760, W = wide ? Math.min(w, 1180) : w, x0 = (w - W) / 2;
  const src = m.nodes.filter((n) => n.role === 'source'), snk = m.nodes.filter((n) => n.role === 'sink'), nb = m.nodes.filter((n) => n.role === 'block').length;
  const cross = Math.max(2, Math.ceil(count / 2)), rect = {}, spots = [];
  const A = { x: x0, y: BAND, w: W, h: h - BAND };
  const place = (layer, c) => spots.push({ layer, c });
  for (let i = 0; i < Math.min(nb, cross); i++) place(0, nb === 1 ? Math.floor((cross - 1) / 2) : Math.round((i * (cross - 1)) / (Math.min(nb, cross) - 1)));
  for (const layer of [1, 0]) for (let c = 0; c < cross; c++) if (!spots.some((q) => q.layer === layer && q.c === c)) place(layer, c);
  if (!wide) {
    const sh = lim(A.h * 0.255, 72, 136), so = lim(A.h * 0.125, 42, 64), bh = lim(A.h * 0.145, 46, 80), chan = 24, bw = Math.min(126, (W - chan * (cross + 1)) / cross);
    const sw = Math.min(sh * 1.12, (W - 30 - (snk.length - 1) * 8) / snk.length), y0 = A.y + 9, y1 = A.y + A.h - so - 8, g = (y1 - y0 - sh - 2 * bh) / 3;
    snk.forEach((n, i) => { rect[n.id] = { x: x0 + 11 + ((W - 22) * (i + 0.5)) / snk.length - sw / 2, y: y0, w: sw, h: sh }; });
    const ow = Math.min(120, (W - 24) / src.length - 14);
    src.forEach((n, i) => { rect[n.id] = { x: x0 + (W * (i + 0.5)) / src.length - ow / 2, y: y1, w: ow, h: so }; });
    spots.forEach((q) => Object.assign(q, { x: x0 + (W * (q.c + 0.5)) / cross - bw / 2 + (q.c - (cross - 1) / 2) * -Math.max(0, (W / cross - bw) * 0.12), y: q.layer ? y0 + sh + g : y1 - g - bh, w: bw, h: bh }));
  } else {
    const sh = Math.min(176, (A.h - 12) / snk.length - 12), sw = Math.min(210, sh * 1.3), ow = 130, oh = Math.min(92, A.h / src.length - 20), bh = Math.min(96, A.h / cross - 34), bw = 148;
    snk.forEach((n, i) => { rect[n.id] = { x: x0 + W - sw - 30, y: A.y + (A.h * (i + 0.5)) / snk.length - sh / 2, w: sw, h: sh }; });
    src.forEach((n, i) => { rect[n.id] = { x: x0 + 30, y: A.y + (A.h * (i + 0.5)) / src.length - oh / 2, w: ow, h: oh }; });
    const a = x0 + 30 + ow, b = x0 + W - sw - 30, g = (b - a - 2 * bw) / 3;
    spots.forEach((q) => Object.assign(q, { x: a + g + q.layer * (bw + g), y: A.y + (A.h * (q.c + 0.5)) / cross - bh / 2, w: bw, h: bh }));
  }
  return { A, wide, rect, spots };
}

export default function Floor({ api, geo, m, s, r, plan, pr, spots, grab, carry, sel, can, no, news, slash, night, cast, done, cheer, culprit, teach, on, tap, cutWire, speed }) {
  const el = useRef(null);
  const h = api.h - api.bottom;
  const L = useMemo(() => layout(api.w, h, m, m.nodes.filter((n) => n.role === 'block').length + m.shelf.length), [api.w, h, m]);
  const rects = useMemo(() => ({ ...L.rect, ...Object.fromEntries(Object.entries(spots).filter(([id]) => s.nodes[id]).map(([id, i]) => [id, L.spots[i]])) }), [L, spots, s.nodes]);
  const box = useMemo(() => ({ ...L.A, cell: L.wide ? 17 : 13 }), [L]);
  const cells = useMemo(() => { const R = router(box, rects); return { R, pts: Object.fromEntries(Object.values(s.wires).filter((w) => rects[w.from] && rects[w.to]).map((w) => [w.id, R.wire(w.from, w.to)])) }; }, [box, rects, s.wires]);
  const pts = cells.pts;
  const taken = new Set(Object.entries(spots).filter(([id]) => s.nodes[id]).map(([, i]) => i));
  const mid = (q) => [q.x + q.w / 2, q.y + q.h / 2];
  const nearest = (x, y) => L.spots.map((q, i) => [i, Math.hypot(mid(q)[0] - x, mid(q)[1] - y)]).filter(([i]) => !taken.has(i)).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null;
  /* A block put into a wire makes room for itself: positions mean nothing to the graph, only to the eye. */
  const spotOf = (id) => { const i = spots[id]; return i == null || !s.nodes[id] ? null : { i, ...L.spots[i] }; };
  const at = (layer, c) => { const i = L.spots.findIndex((z) => z.layer === layer && z.c === c); return i < 0 || taken.has(i) ? null : i; };
  const room = (x, y, w) => {
    const b = w && spotOf(w.to), a = w && spotOf(w.from);
    if (b?.layer === 0 && at(1, b.c) != null) return { at: b.i, shift: { [w.to]: at(1, b.c) } };
    if (a?.layer === 0 && !b && at(1, a.c) != null) return { at: at(1, a.c) };
    if (a?.layer === 1 && !b && at(0, a.c) != null) return { at: a.i, shift: { [w.from]: at(0, a.c) } };
    const i = nearest(x, y);
    return i == null ? null : { at: i };
  };
  geo.current = {
    room, el: { getBoundingClientRect: () => el.current.getBoundingClientRect() }, pts, y1: h,
    node: (x, y, reach = 9) => Object.entries(rects).filter(([id]) => s.nodes[id].role !== 'sink' || s.nodes[id].open).map(([id, q]) => [id, Math.max(q.x - x, x - q.x - q.w, q.y - y, y - q.y - q.h)]).filter(([, d]) => d < reach).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null,
    wireAt: (x, y) => Object.entries(pts).map(([id, p]) => [id, near(p, x, y).d]).filter(([, d]) => d < 30).sort((a, b) => a[1] - b[1])[0]?.[0],
  };
  const q = pr ?? r, st = plan ?? s;
  const col = (id) => WIRE[Math.max(0, m.flows.findIndex((f) => f.id === flowOf(st, id))) % WIRE.length];
  const via = grab?.via ?? [];
  const extra = via.slice(1).map((id, i) => [via[i], id]).filter(([a, b]) => rects[a] && rects[b]);
  const target = carry && geo.current.wireAt(carry.x, carry.y), slot = carry && carry.y < h ? room(carry.x, carry.y, target && s.wires[target])?.at : null;
  const plug = carry && m.shelf.find((b) => b.id === carry.id);

  /* the first stroke, shown by a hand */
  const lesson = useMemo(() => {
    if (Object.keys(s.wires).length || s.seq > 1) return null;
    const k = Object.values(s.nodes).find((n) => n.role === 'sink' && n.open), a = k && Object.values(s.nodes).find((n) => n.role === 'source' && k.takes.includes(n.flow));
    if (!a) return null;
    const good = (n) => (typeof n.clean === 'object' ? n.clean[a.flow] ?? 0 : n.clean), b = Object.values(s.nodes).filter((n) => n.role === 'block').sort((p, z) => good(z) - good(p))[0];
    const R = router(box, rects);
    return draw(b ? [...R.wire(a.id, b.id, false), ...R.wire(b.id, k.id, false).slice(1)] : R.wire(a.id, k.id, false));
  }, [s.wires, s.nodes, s.seq, box, rects]);

  const cutAt = sel?.wire && pts[sel.wire] ? middle(pts[sel.wire], Object.values(rects)) : null;
  return (
    <div ref={el} className="ps-floor" style={{ height: h }} data-done={done || undefined} data-cheer={cheer || undefined} data-wide={L.wide || undefined} {...on}>
      {L.spots.map((p, i) => !taken.has(i) && <span key={i} className="ps-spot" data-on={slot === i || undefined} data-show={!!(carry || sel?.shelf) || undefined} style={{ left: p.x, top: p.y, width: p.w, height: p.h }} />)}
      <svg className="ps-wires" width={api.w} height={h} aria-hidden>
        {Object.values(s.wires).map((w) => pts[w.id] && <path key={w.id} d={draw(pts[w.id])} className="ps-case" data-on={(sel?.wire === w.id || target === w.id) || undefined} />)}
        {Object.values(s.wires).map((w) => {
          if (!pts[w.id]) return null;
          const d = draw(pts[w.id]), vol = r.flow[w.id] ?? 0, from = r.at[w.from], n = s.nodes[w.to], dirt = Math.round((1 - (from?.purity ?? 1)) * 10), bad = ORDER.slice(0, dirt), ok = ORDER.slice(dirt);
          if (vol < 0.01) return <path key={w.id} d={d} className="ps-dry" />;
          const jam = n.role === 'block' ? Math.max(0, (r.at[w.to]?.strain ?? 0) - 1) : 0, t = (s.nodes[w.from].role === 'block' ? 0.7 + 0.8 * s.nodes[w.from].delay * (s.turbo[w.from] ? 0.4 : s.hot[w.from] > 0 ? 2.5 : 1) : 1.4) * (1 + jam * 2.2), g = dots(ok), b = dots(bad);
          return (
            <g key={w.id} fill="none" strokeLinecap="round">
              <path d={d} stroke={col(w.from)} strokeWidth={5 + Math.min(4, vol) * 1.9} style={{ transition: 'stroke-width .28s' }} />
              {g && <path d={d} stroke="#fff" strokeWidth="4.6" strokeDasharray={g.dash} className="ps-dots" style={{ '--o': g.off, '--z': g.off - GAP * 10, animationDuration: `${t.toFixed(2)}s` }} />}
              {b && <path d={d} stroke="#1B1830" strokeWidth="5.6" strokeDasharray={b.dash} className="ps-dots" style={{ '--o': b.off, '--z': b.off - GAP * 10, animationDuration: `${t.toFixed(2)}s` }} />}
            </g>
          );
        })}
        {extra.map(([a, b]) => <path key={`${a}${b}`} d={draw(cells.R.wire(a, b, false))} className="ps-new" />)}
        {grab && (() => { const c = mid(rects[via.at(-1)]), inside = geo.current.node(grab.x, grab.y) === via.at(-1); return inside ? null : <path d={`M${c[0]} ${c[1]} L${grab.x} ${grab.y}`} className="ps-new" />; })()}
        {slash && <path d={`M${slash.a} L${slash.b}`} className="ps-slash" />}
      </svg>
      {Object.values(s.nodes).map((n) => {
        const p = rects[n.id];
        if (!p) return null;
        const common = {
          type: 'button', className: `ps-node ps-${n.role}`, style: { left: p.x, top: p.y, width: p.w, height: p.h }, onClick: (e) => e.detail === 0 && tap(n.id),
          'data-can': can?.[n.id] || undefined, 'data-cannot': (can && can[n.id] === false && via[0] !== n.id && sel?.node !== n.id) || undefined, 'data-on': (sel?.node === n.id || via.includes(n.id)) || undefined, 'data-no': no === n.id || undefined, 'data-news': news.includes(n.id) || undefined, 'data-down': n.down || undefined, 'data-blame': culprit === n.id || undefined,
        };
        if (n.role === 'sink') {
          const x = q.sinks[n.id];
          return <button key={n.id} {...common} disabled={!n.open} data-off={!n.open || undefined} data-ok={x?.ok || undefined} aria-label={n.open ? `${n.name}: ${x?.ok ? 'sudah pas' : n.words?.[x?.wrong] ?? 'belum pas'}` : `${n.name}, mati`}>{n.open && <Screen n={n} st={x} cast={cast[1 + m.nodes.filter((k) => k.role === 'sink').findIndex((k) => k.id === n.id)]} night={night && n.view === 'photo'} />}<span className="wd-name">{n.name}</span></button>;
        }
        if (n.role === 'source') {
          const d = Math.round((1 - n.purity) * 10);
          return <button key={n.id} {...common} aria-label={`${n.name}, sumber`}><Stamp id={n.icon} lit={n.down ? '#8A84A0' : '#fff'} dim={n.down ? '#746E8C' : '#C9C3DC'} /><span><b className="wd-name">{n.name}</b><i className="ps-dirt">{ORDER.map((o, i) => <u key={i} data-bad={o >= 0 && ORDER.indexOf(i) < d || undefined} />)}</i></span>{!n.down && <em className="ps-knob" />}</button>;
        }
        const a = q.at[n.id], hot = s.hot[n.id] > 0, heat = hot ? 1 : s.heat[n.id] ?? 0, busy = capOf(st, st.nodes[n.id] ?? n) > 0 ? a?.strain ?? 0 : 0;
        return (
          <button key={n.id} {...common} data-hot={hot || undefined} data-over={busy > 1.02 || undefined} data-turbo={s.turbo[n.id] || undefined} aria-label={`${n.name}${n.down ? ', mati' : hot ? ', kepanasan' : busy > 1.02 ? ', kewalahan' : ''}. ${n.hint}`}>
            {!n.cools && <i className="ps-heat" style={{ height: `${(heat * 100).toFixed(0)}%` }} />}
            <BlockArt art={n.art} load={n.down ? 0 : Math.min(1, busy)} color={hot ? '#fff' : busy > 1.02 ? '#F0402F' : col(n.id)} off={n.down} />
            <span className="wd-name">{n.name}</span>
            {s.turbo[n.id] && <Stamp id="bolt" lit="#FFC629" dim="#EBA70C" className="ps-bolt" />}
            {n.down && <Stamp id="ban" lit="#F0402F" dim="#C3271A" className="ps-bolt" />}
            {s.ready[n.id] > 0 && <Stamp id="hourglass" lit="#1B1830" dim={null} className="ps-bolt" />}
            {!n.down && !n.cools && <em className="ps-knob" />}
          </button>
        );
      })}
      {lesson && teach && !grab && !sel && <span className="ps-hand" style={{ offsetPath: `path('${lesson}')` }}><Stamp id="point" lit="#fff" dim="#D5CFE4" /></span>}
      {grab && <span className="ps-end" style={{ left: grab.x, top: grab.y }} />}
      {plug && <span className="ps-carry" style={{ left: carry.x, top: carry.y, width: L.spots[0].w, height: L.spots[0].h }}><BlockArt art={plug.art} load={0.5} color="#1B1830" /><span className="wd-name">{plug.name}</span></span>}
      {cutAt && <button type="button" className="ps-act" style={{ left: lim(cutAt[0], 62, api.w - 62), top: cutAt[1] }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => cutWire(sel.wire)}><Stamp id="scissors" lit="#1B1830" dim={null} />Potong</button>}
      {sel?.node && s.nodes[sel.node]?.role === 'block' && !s.nodes[sel.node].down && !s.nodes[sel.node].cools && !(s.hot[sel.node] > 0) && (() => { const p = rects[sel.node]; return <button type="button" className="ps-act" style={{ left: lim(p.x + p.w / 2, 72, api.w - 72), top: p.y + p.h + 20 }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => speed(sel.node)}><Stamp id="bolt" lit="#1B1830" dim={null} />{s.turbo[sel.node] ? 'Pelankan' : 'Percepat'}</button>; })()}
    </div>
  );
}
