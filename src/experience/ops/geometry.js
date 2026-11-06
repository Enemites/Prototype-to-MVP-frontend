// Shared geometry for the live map: link curves, sampling, seeded layouts.

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Control points for a gentle, cable-like curve between two points. */
export function linkCurve(a, b, bend = 0.18) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // perpendicular sag, like a cable hanging between pylons
  const nx = -dy / len;
  const ny = dx / len;
  const sag = len * bend * (dx >= 0 ? 1 : -1) * 0.5;
  const c1 = { x: a.x + dx * 0.33 + nx * sag, y: a.y + dy * 0.33 + ny * sag };
  const c2 = { x: a.x + dx * 0.66 + nx * sag, y: a.y + dy * 0.66 + ny * sag };
  return { a, c1, c2, b, d: `M${a.x},${a.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${b.x},${b.y}`, len };
}

export function bezierAt(c, t) {
  const u = 1 - t;
  return {
    x: u * u * u * c.a.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * c.b.x,
    y: u * u * u * c.a.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * c.b.y,
  };
}

export function samples(c, every = 56) {
  const n = Math.max(2, Math.round(c.len / every));
  return Array.from({ length: n + 1 }, (_, i) => bezierAt(c, i / n));
}

/** Building footprints for a district, seeded so they never jump. */
export function district(kind, cx, cy, seed) {
  const r = mulberry(seed);
  const out = [];
  if (kind === 'housing') {
    // organic blob of small houses with a few streets left empty
    for (let i = 0; i < 150 && out.length < 96; i++) {
      const ang = r() * Math.PI * 2;
      const rad = Math.sqrt(r()) * 108;
      const x = cx + Math.cos(ang) * rad * 1.25;
      const y = cy + Math.sin(ang) * rad * 0.85;
      if (Math.abs((x - cx) % 46) < 5 || Math.abs((y - cy) % 38) < 4) continue; // streets
      if (out.some((b) => Math.abs(b.x - x) < 10 && Math.abs(b.y - y) < 9)) continue;
      out.push({ x, y, w: 7 + r() * 4, h: 6 + r() * 3, k: r(), a: Math.atan2(y - cy, x - cx) });
    }
  } else if (kind === 'industry') {
    for (let i = 0; i < 7; i++) out.push({ x: cx - 92 + (i % 4) * 48 + r() * 6, y: cy - 30 + Math.floor(i / 4) * 40 + r() * 4, w: 38, h: 24, k: r(), a: 0 });
  } else if (kind === 'hospital') {
    out.push({ x: cx, y: cy, w: 44, h: 30, k: 0.02, a: 0, main: true });
    for (let i = 0; i < 4; i++) out.push({ x: cx - 40 + i * 26, y: cy + 34, w: 16, h: 12, k: 0.1 + r() * 0.3, a: 0 });
  } else if (kind === 'datacenter') {
    for (let i = 0; i < 3; i++) out.push({ x: cx - 34 + i * 34, y: cy, w: 26, h: 54, k: 0.05 + r() * 0.2, a: 0 });
  }
  return out;
}

export const nightOf = (t) => Math.max(0, Math.min(1, (t - 12) / 50));
