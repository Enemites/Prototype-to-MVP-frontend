// PLATFORM · board layout. Content never gives coordinates: zones become
// raised lots on the table, laid out for the screen (one row on wide screens,
// a 2-column grid on phones); actors stand on a front ground line, zone
// signals stand as beacons on a back line, bubbles float above.
// Units are CSS pixels (the svg is drawn 1:1 with its container).

import { zoneOf } from './engine';

export const ROAD = 40; // service road band under the lots

export function layoutBoard(pack, s, width) {
  const c = pack.content;
  const W = Math.max(320, Math.round(width || 1000));
  const portrait = W < 640;
  const n = Math.max(1, c.zones.length);
  const cols = portrait ? (n === 1 ? 1 : 2) : n <= 4 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / cols);
  const pad = portrait ? 8 : 18;
  const gap = portrait ? 10 : 18;
  const top = portrait ? 10 : 14;
  const zw = (W - pad * 2 - gap * (cols - 1)) / cols;
  const slotW = portrait ? 78 : 84;
  const cap = Math.max(1, Math.floor((zw - 12) / slotW));

  // what stands in each zone now
  const members = {};
  for (const z of c.zones) members[z.id] = { front: [], back: [] };
  for (const a of c.actors) {
    const z = s.actors[a.id]?.zone ?? a.zone_id;
    members[z]?.front.push({ id: a.id, kind: 'actor' });
  }
  for (const g of c.signals) {
    if (g.actor_id) continue;
    const z = zoneOf(pack, s, g.id);
    members[z]?.back.push({ id: g.id, kind: 'beacon' });
  }
  for (const m of Object.values(members)) {
    while (m.front.length > cap) m.back.unshift(m.front.pop());
  }
  const deep = Object.values(members).some((m) => m.back.length > 0);
  const zh = portrait ? (deep ? 262 : 196) : deep ? (rows > 1 ? 262 : 300) : rows > 1 ? 210 : 240;
  const H = top + rows * zh + (rows - 1) * gap + 12 + ROAD;

  const zones = {};
  const pos = {};
  c.zones.forEach((z, i) => {
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, n - row * cols);
    const col = i % cols;
    const off = ((cols - inRow) * (zw + gap)) / 2;
    const x = pad + off + col * (zw + gap);
    const y = top + row * (zh + gap);
    zones[z.id] = { x, y, w: zw, h: zh, cx: x + zw / 2, cy: y + zh / 2 };
    const m = members[z.id];
    const front = y + zh - 52;
    const back = front - (portrait ? 92 : 100);
    const place = (list, baseY, scale) => {
      const k = list.length;
      list.forEach((o, j) => {
        const fx = x + (zw * (j + 0.5)) / k + (k === 1 && o.kind === 'beacon' ? zw * 0.18 : 0);
        const crowd = Math.min(1, (zw - 8) / (k * slotW));
        // crowded front rows stagger so name plates never collide
        const stagger = baseY === front && k >= 2 && zw / k < 130 && j % 2 === 1 ? -30 : 0;
        pos[o.id] = { x: fx, y: baseY + stagger, s: scale * Math.max(0.72, crowd), zone: z.id, row: baseY === front ? 'front' : 'back', tight: zw / k < 130 };
      });
    };
    place(m.front, front, portrait ? 0.86 : 1);
    place(m.back, back, portrait ? 0.78 : 0.9);
  });
  // signals on actors float above them
  for (const g of c.signals) {
    if (!g.actor_id || !pos[g.actor_id]) continue;
    const a = pos[g.actor_id];
    const siblings = c.signals.filter((x) => x.actor_id === g.actor_id);
    const j = siblings.indexOf(g);
    pos[g.id] = { x: a.x + (j - (siblings.length - 1) / 2) * 36 * a.s, y: a.y - 70 * a.s, s: a.s, zone: a.zone, onActor: true };
  }
  for (const z of c.zones) if (!pos[z.id]) pos[z.id] = { x: zones[z.id].cx, y: zones[z.id].y + 22, s: 1, zone: z.id, isZone: true };
  return { W, H, zones, pos, portrait, cols, rows };
}

/** Where a bubble/target sits for hit tests and juice. */
export function anchorOf(L, id) {
  const p = L.pos[id];
  if (!p) return null;
  if (p.isZone) return { x: L.zones[id].cx, y: L.zones[id].cy };
  if (p.onActor) return { x: p.x, y: p.y - 14 * p.s };
  return { x: p.x, y: p.y - 30 * p.s };
}
