// PLATFORM · a pictogram with two sides: lit on the left, shaded on the right.
// The silhouettes are Phosphor's (stamps.js); the light is ours.

import { memo, useId } from 'react';
import { STAMPS } from './stamps';

/** The part of the grid a silhouette really covers, measured once. */
const INK = new Map();
export function inkOf(id) {
  if (INK.has(id)) return INK.get(id);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.body.appendChild(document.createElementNS(ns, 'svg'));
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const p = svg.appendChild(document.createElementNS(ns, 'path'));
  p.setAttribute('d', STAMPS[id] ?? STAMPS.dot);
  const { x, y, width: w, height: h } = p.getBBox();
  svg.remove();
  const box = { x, y, w: w || 256, h: h || 256 };
  INK.set(id, box);
  return box;
}

/** fit: cropped to its own ink, so it can stand on something and carry something */
function Stamp({ id, lit = '#fff', dim = '#D9D5E8', fit, className, style }) {
  const c = useId();
  const d = STAMPS[id] ?? STAMPS.dot;
  const b = fit ? inkOf(id) : { x: 0, y: 0, w: 256, h: 256 };
  return (
    <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} className={className} style={style} aria-hidden focusable="false">
      <clipPath id={c}><rect x={b.x + b.w / 2} width="256" height="256" /></clipPath>
      <path d={d} fill={lit} />
      {dim && <path d={d} fill={dim} clipPath={`url(#${c})`} />}
    </svg>
  );
}
export default memo(Stamp);
