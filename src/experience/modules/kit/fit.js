// PLATFORM · fit-to-screen.
//
// A module page should fit the screen on desktop: when its content is taller
// than the space it has, the content is zoomed down (CSS `zoom`, so layout,
// hit-testing and SVG coordinates stay consistent) instead of being cut off or
// pushed below the fold. Below the floor it scrolls as before. Fixed-position
// drag ghosts inside a zoomed box undo the zoom via `--fit` (see modules.css).

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const DESKTOP = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

/**
 * Zoom `inner` so that it fits the height of `box` (its scroll container).
 * `desktopOnly`: phones keep their natural size and scroll. `pad`: the box's own padding.
 */
export function useFitZoom(box, inner, { floor = 0.52, desktopOnly = true, pad = 0 } = {}) {
  const [zoom, setZoom] = useState(1);
  const cur = useRef(1);
  useLayoutEffect(() => {
    const b = box.current;
    const el = inner.current;
    if (!b || !el || typeof ResizeObserver === 'undefined') return undefined;
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia(DESKTOP) : null;
    let raf = 0;
    let held = false;
    let tries = 0;
    const set = (z) => {
      if (Math.abs(z - cur.current) < 0.004) return;
      cur.current = z;
      setZoom(z);
    };
    const measure = () => {
      raf = 0;
      if (held) return;
      if (desktopOnly && mq && !mq.matches) return set(1);
      const avail = b.clientHeight - pad;
      const h = el.offsetHeight; // laid-out height in the box's own (unzoomed) units
      if (!avail || !h) return undefined;
      const want = Math.max(floor, Math.min(1, Math.floor((avail / h) * 1000) / 1000));
      // zooming out widens the layout, which can shorten it; only grow back on a clear gain
      if (want > cur.current && want - cur.current < 0.02) return undefined;
      if (++tries > 40) return undefined; // never oscillate
      return set(want);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(b);
    ro.observe(el);
    // do not rescale under the player's finger: wait for the gesture to end
    const down = () => (held = true);
    const up = () => {
      held = false;
      tries = 0;
      schedule();
    };
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    mq?.addEventListener?.('change', schedule);
    measure();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      mq?.removeEventListener?.('change', schedule);
    };
  }, [box, inner, floor, desktopOnly, pad]);
  return zoom;
}

/** Style for the zoomed box (and the `--fit` the drag ghosts read). */
export const fitStyle = (z) => (z < 1 ? { zoom: z, '--fit': z } : undefined);

/**
 * Screen pixels per layout pixel for `el` (1 unless an ancestor is zoomed).
 * Use it to turn getBoundingClientRect() differences into CSS lengths.
 */
export function kOf(el) {
  if (!el) return 1;
  const w = el.offsetWidth ?? el.clientWidth;
  if (!w) return 1;
  const k = el.getBoundingClientRect().width / w;
  return k > 0 ? k : 1;
}

/** Layout (unzoomed) width of an element. */
export const layoutWidth = (el) => (el ? el.offsetWidth ?? el.clientWidth ?? el.getBoundingClientRect().width : 0);

/** true while the media query matches; follows the window. */
export function useMedia(q) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return undefined;
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, [q]);
  return on;
}
