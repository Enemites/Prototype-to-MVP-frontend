// PLATFORM · Spatial: page elements that stand on the land.
//
// The world is a picture; names, amounts and buttons are ordinary elements that
// follow a point of it. Everything here moves without React: the world calls
// back after each frame and the elements are placed directly.

import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import { spatialGlyph } from './icons';

/** Stands at a point of the land: { x, y, up } or a function that returns one.
 *  keep: pixels it needs on both sides, so it never hangs off the screen. */
export function Stand({ world, at, className, children, keep = 0, ...rest }) {
  const el = useRef(null);
  const point = useRef(at);
  point.current = at;
  useLayoutEffect(() => {
    if (!world) return undefined;
    const out = {};
    let lx = NaN;
    let ly = NaN;
    const place = () => {
      const p = typeof point.current === 'function' ? point.current() : point.current;
      if (!p || !el.current) return;
      world.project(p.x, p.y, p.up, out);
      const w = world.width();
      if (keep && out.x > -24 && out.x < w + 24) out.x = Math.max(keep, Math.min(w - keep, out.x));
      if (Math.abs(out.x - lx) < 0.15 && Math.abs(out.y - ly) < 0.15) return;
      lx = out.x;
      ly = out.y;
      el.current.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`;
    };
    place();
    return world.onFrame(place);
  }, [world, keep]);
  return (
    <div ref={el} className={`bd-stand ${className ?? ''}`} {...rest}>
      {children}
    </div>
  );
}

/** A team's face: its trade on a round shield. */
export const Badge = memo(function Badge({ glyph, side, size = 34 }) {
  const Icon = spatialGlyph(glyph);
  return (
    <span className="bd-badge" data-side={side} style={{ width: size, height: size }}>
      <Icon width={size * 0.56} height={size * 0.56} color="#fff" strokeWidth={2.2} />
    </span>
  );
});

const STEPS = 22;
/** A throw from a to b: points on the screen, and its shadow on the land. */
function arc(world, a, b, upto = 1) {
  const far = Math.hypot(b.x - a.x, b.y - a.y);
  const high = Math.min(210, 40 + far * 0.34);
  const o = {};
  let air = '';
  let land = '';
  let tip = null;
  let last = null;
  const n = Math.max(2, Math.ceil(STEPS * upto));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * upto;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    const base = a.up + (b.up - a.up) * t;
    world.project(x, y, base, o);
    land += `${i ? 'L' : 'M'}${o.x.toFixed(1)},${o.y.toFixed(1)}`;
    world.project(x, y, base + Math.sin(Math.PI * t) * high, o);
    air += `${i ? 'L' : 'M'}${o.x.toFixed(1)},${o.y.toFixed(1)}`;
    last = tip;
    tip = { x: o.x, y: o.y };
  }
  return { air, land, tip, ang: (Math.atan2(tip.y - last.y, tip.x - last.x) * 180) / Math.PI };
}

/** The arrow you pull: it flies over the land and snaps onto a place. */
export function Pull({ world, from, to, ok }) {
  const g = useRef(null);
  const live = useRef({});
  live.current = { from, to };
  useEffect(() => {
    const draw = () => {
      const { from: a, to: b } = live.current;
      const A = a();
      const B = b();
      if (!A || !B || !g.current) return;
      const r = arc(world, A, B);
      const [shade, edge, line, head] = g.current.children;
      shade.setAttribute('d', r.land);
      edge.setAttribute('d', r.air);
      line.setAttribute('d', r.air);
      head.setAttribute('transform', `translate(${r.tip.x},${r.tip.y}) rotate(${r.ang})`);
    };
    draw();
    return world.onFrame(draw);
  }, [world]);
  return (
    <svg className="bd-air" aria-hidden>
      <g ref={g} className="bd-pull" data-ok={ok || undefined}>
        <path className="bd-pull-shade" />
        <path className="bd-pull-edge" />
        <path className="bd-pull-line" />
        <path d="M-20,-15 L5,0 L-20,15 L-14,0 z" className="bd-pull-tip" />
      </g>
    </svg>
  );
}

/** A fingertip that throws the team to the best place, over and over, until you do. */
export function Guide({ world, from, to }) {
  const g = useRef(null);
  useEffect(() => {
    const t0 = performance.now() + 700;
    const draw = () => {
      if (!g.current) return;
      const t = ((performance.now() - t0) / 1000) % 2.7;
      const A = from();
      const B = to();
      const on = t > 0 && t < 2.3 && A && B;
      g.current.style.opacity = on ? Math.min(1, t * 6, (2.3 - t) * 4) : 0;
      if (!on) return;
      const k = Math.max(0.02, Math.min(1, (t - 0.35) / 1.15));
      const r = arc(world, A, B, k * k * (3 - 2 * k));
      const [shade, line, hand] = g.current.children;
      shade.setAttribute('d', r.land);
      line.setAttribute('d', r.air);
      hand.setAttribute('transform', `translate(${r.tip.x},${r.tip.y}) scale(${t < 0.35 ? 1.25 - t * 0.7 : t > 1.5 ? 1 + Math.min(0.2, (t - 1.5) * 0.8) : 1})`);
    };
    draw();
    return world.onFrame(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, from, to]);
  return (
    <svg className="bd-air" aria-hidden>
      <g ref={g} className="bd-guide" style={{ opacity: 0 }}>
        <path className="bd-pull-shade" />
        <path className="bd-guide-line" />
        <g>
          <circle r="17" />
          <path d="M-3.6,-1 V-13 a3.6,3.6 0 0 1 7.2,0 V-3 l8.4,2.2 a4.4,4.4 0 0 1 3.2,5.2 l-1.8,8.6 a6,6 0 0 1 -5.9,4.8 h-5.6 a7,7 0 0 1 -5.5,-2.7 l-7.4,-9.6 a3,3 0 0 1 4.6,-3.8 z" transform="translate(1,15) scale(1.15)" />
        </g>
      </g>
    </svg>
  );
}
