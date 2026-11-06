// PLATFORM · the territory board.
//
// Territory is drawn on a hex board laid over the painted land, the way
// strategy games show who holds what: every land hex belongs to a region
// (grown from the terrain in terrain.js), takes the colour of whoever controls
// that region, and the hexes right around a held site take the holder's
// colour even inside someone else's region — so every capture visibly paints
// the map. Borders run along hex edges: thin dashed lines between regions,
// thick glowing lines where one holder's territory meets another's.

const SQ3 = Math.sqrt(3);
const CACHE = new WeakMap();

// odd-r offset neighbours, by edge direction 0..5 = E, SE, SW, W, NW, NE
const NB = (c, r) => {
  const o = r & 1;
  return [
    [c + 1, r],
    [c + o, r + 1],
    [c + o - 1, r + 1],
    [c - 1, r],
    [c + o - 1, r - 1],
    [c + o, r - 1],
  ];
};

/** The static board for a geography: hexes, regions, grid and region borders. */
export function hexBoard(geo, R = 26) {
  if (CACHE.has(geo)) return CACHE.get(geo);
  const { land, areas } = geo;
  const w = SQ3 * R;
  const cols = Math.ceil(land.W / w) + 2;
  const rows = Math.ceil(land.H / (1.5 * R)) + 2;
  const hexes = [];
  const index = new Map();
  for (let r = -1; r < rows; r++)
    for (let c = -1; c < cols; c++) {
      const cx = c * w + (r & 1 ? w / 2 : 0);
      const cy = r * 1.5 * R;
      if (cx < -w || cy < -R * 2 || cx > land.W + w || cy > land.H + R * 2) continue;
      const inSheet = cx > -w * 0.4 && cy > -R * 0.6 && cx < land.W + w * 0.4 && cy < land.H + R * 0.6;
      const sx = Math.max(0, Math.min(land.W - 1, cx));
      const sy = Math.max(0, Math.min(land.H - 1, cy));
      const isLand = inSheet && land.isWater(sx, sy) !== 1;
      let region = isLand ? areas.regionAt(sx, sy) : null;
      if (isLand && !region)
        for (const [dx, dy] of [[R * 0.5, 0], [-R * 0.5, 0], [0, R * 0.5], [0, -R * 0.5]]) {
          region = areas.regionAt(Math.max(0, Math.min(land.W - 1, sx + dx)), Math.max(0, Math.min(land.H - 1, sy + dy)));
          if (region) break;
        }
      const corners = Array.from({ length: 6 }, (_, i) => {
        const a = ((60 * i - 30) * Math.PI) / 180;
        return [+(cx + R * Math.cos(a)).toFixed(1), +(cy + R * Math.sin(a)).toFixed(1)];
      });
      const h = { i: hexes.length, c, r, cx, cy, land: isLand && !!region, region, corners };
      index.set(`${c},${r}`, h.i);
      hexes.push(h);
    }
  for (const h of hexes) h.nb = NB(h.c, h.r).map(([c, r]) => index.get(`${c},${r}`) ?? -1);

  const seg = (h, e) => `M${h.corners[e][0]},${h.corners[e][1]}L${h.corners[(e + 1) % 6][0]},${h.corners[(e + 1) % 6][1]}`;
  let grid = '';
  let regionEdges = '';
  for (const h of hexes) {
    if (!h.land) continue;
    for (let e = 0; e < 6; e++) {
      const n = h.nb[e] >= 0 ? hexes[h.nb[e]] : null;
      if (n && n.land && n.i < h.i) continue; // each shared edge once
      grid += seg(h, e);
    }
  }
  // region borders: edges 0..2 of every hex cover each shared edge exactly once
  for (const h of hexes) {
    if (!h.land) continue;
    for (let e = 0; e < 3; e++) {
      const n = h.nb[e] >= 0 ? hexes[h.nb[e]] : null;
      if (n && n.land && n.region !== h.region) regionEdges += seg(h, e);
    }
  }
  const poly = (h) => `M${h.corners.map((p) => p.join(',')).join('L')}Z`;
  // per region: its hexes (for hover) and its outline
  const regions = {};
  for (const h of hexes) {
    if (!h.land) continue;
    const g = (regions[h.region] ??= { fill: '', edge: '', n: 0 });
    g.fill += poly(h);
    g.n++;
    for (let e = 0; e < 6; e++) {
      const n = h.nb[e] >= 0 ? hexes[h.nb[e]] : null;
      if (!n || !n.land || n.region !== h.region) g.edge += seg(h, e);
    }
  }
  const board = { R, hexes, grid, regionEdges, regions, seg, poly };
  CACHE.set(geo, board);
  return board;
}

/** Who holds each hex: region control, then claims around held sites. */
export function hexOwners(board, sites, control) {
  const { hexes, R } = board;
  const own = hexes.map((h) => {
    if (!h.land) return null;
    const o = control?.[h.region]?.owner;
    return o === 'player' || o === 'enemy' || o === 'npc' || o === 'contested' ? o : null;
  });
  const best = new Float32Array(hexes.length).fill(Infinity);
  const reach = R * 1.95;
  for (const x of Object.values(sites)) {
    if (!x.owner || !x.pos) continue;
    for (const h of hexes) {
      if (!h.land) continue;
      const d = Math.hypot(h.cx - x.pos.x, h.cy - x.pos.y);
      if (d <= reach && d < best[h.i]) {
        best[h.i] = d;
        own[h.i] = x.owner;
      }
    }
  }
  return own;
}

/** Fill and border paths per holder. */
export function territoryPaths(board, own) {
  const { hexes, seg, poly } = board;
  const fill = {};
  const edge = {};
  for (const h of hexes) {
    const o = own[h.i];
    if (!o) continue;
    fill[o] = (fill[o] ?? '') + poly(h);
    for (let e = 0; e < 6; e++) {
      const n = h.nb[e];
      if (n >= 0 && own[n] === o) continue;
      edge[o] = (edge[o] ?? '') + seg(h, e);
    }
  }
  return { fill, edge };
}
