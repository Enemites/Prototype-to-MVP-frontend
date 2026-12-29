// PLATFORM · the frame of every new Lab surface.
//
// The world fills the screen. What is counted lies along the top edge (the
// abacus), what is asked and said lies along the bottom edge, next to the
// thumb: question, one sentence, one button. Between them there is only the
// thing itself. Scenes are built by `make(stage)`; React tells them what is true
// through `state` and puts invisible buttons where things stand (`children`).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { sfx, haptic } from '../../sound';
import { useReadAloud, useSayOnShow } from '../../voice/useVoice';
import { useCalm } from './kit';
import { createStage, prepare } from './stage';
import { abacusSize, createAbacus } from './abacus';
import './world.css';

/** Beads that moved are heard, one row after the other. */
function useClicks(items) {
  const last = useRef({});
  useEffect(() => {
    if (!items) return undefined;
    const moved = items.filter((m) => last.current[m.id] != null && Math.abs(last.current[m.id] - m.health) > 0.004).map((m) => [m.id, m.health > last.current[m.id]]);
    last.current = Object.fromEntries(items.map((m) => [m.id, m.health]));
    if (!moved.length || items[0]?.quiet) return undefined;
    const ts = moved.map(([, up], i) => setTimeout(() => (up ? sfx.gain(i) : sfx.loss()), i * 85));
    if (moved.some(([, up]) => !up)) haptic(14);
    return () => ts.forEach(clearTimeout);
  }, [items]);
}

export function Say({ cap, right }) {
  useReadAloud([cap.text]);
  return (
    <button type="button" className="wd-say" data-tone={cap.tone} onClick={cap.next} aria-live="polite" data-testid="caption">
      {cap.by && <b>{cap.by}{right}</b>}
      <span>{cap.text}</span>
      {cap.more && <i aria-hidden />}
    </button>
  );
}

export default function World({ make, state, items, ghost, words, title, about, cap, right, foot, children, className = '', aboveDock, still = false }) {
  const calm = useCalm();
  const root = useRef(null);
  const canvas = useRef(null);
  const dock = useRef(null);
  const st = useRef({});
  const keep = useRef(still); // true: a dock that grows never squeezes the scene; the scene may slide out of its way (scene.clear)
  keep.current = still;
  const [api, setApi] = useState(null);
  const [dim, setDim] = useState({ w: 0, h: 0, b: 0, over: 0 });
  const [fail, setFail] = useState(false);
  const n = items?.length ?? 0;
  const ab = useMemo(() => (n && dim.w ? abacusSize(dim.w, dim.h, n) : null), [n, dim.w, dim.h]);
  useSayOnShow(typeof title === 'string' ? title : '', { by: 'narrator', pri: 2, delay: 350 });
  useClicks(items);

  /* the scene keeps its size: what follows a decision slides over it, and a
     longer sentence never makes the world jump */
  useLayoutEffect(() => {
    const el = root.current;
    let w0 = 0, h0 = 0, b0 = 0;
    const read = () => {
      const w = el.clientWidth;
      if (w !== w0) { w0 = w; h0 = 0; b0 = 0; }
      h0 = Math.max(h0, el.clientHeight);
      if (!keep.current || !b0) b0 = Math.max(b0, dock.current?.offsetHeight ?? 0);
      const over = keep.current ? Math.max(0, (dock.current?.offsetHeight ?? 0) - b0) : 0;
      setDim((d) => (d.w === w0 && d.h === h0 && d.b === b0 && d.over === over ? d : { ...d, w: w0, h: h0, b: b0, over })); // keep k: dropping it would remount the buttons under a finger
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (dock.current) ro.observe(dock.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let gone = false;
    let stage = null;
    prepare().then(() => {
      if (gone) return;
      try {
        stage = createStage(canvas.current, { calm });
        const scene = make(stage);
        const bar = n ? createAbacus(stage, items) : null;
        stage.env();
        st.current = { stage, scene, bar };
        setApi({ stage, scene });
      } catch (e) {
        console.warn('3D tidak tersedia', e);
        setFail(true);
      }
    });
    return () => { gone = true; st.current = {}; stage && (st.current.scene?.dispose?.(), stage.dispose()); setApi(null); };
    // a scene belongs to one pack; Lab remounts the module for another one
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const top = ab ? ab.H + 8 : 10;
  const side = dim.w > 900 ? 30 : 8;
  useLayoutEffect(() => {
    if (!api || !dim.w) return;
    api.stage.resize(dim.w, dim.h, { t: top, b: dim.b + 8, l: side, r: side });
    api.scene.layout?.({ w: dim.w, h: dim.h, top, bottom: dim.b, aspect: (dim.w - side * 2) / Math.max(60, dim.h - top - dim.b - 8) });
    setDim((d) => ({ ...d, k: (d.k ?? 0) + 1 })); // the buttons follow the camera
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, dim.w, dim.h, dim.b, top]);
  useEffect(() => {
    if (!api?.scene.clear || !dim.w) return;
    api.stage.slide(dim.over ? api.scene.clear(dim.h - dim.b - dim.over) : 0, () => setDim((d) => ({ ...d, k: (d.k ?? 0) + 1 })), calm);
  }, [api, dim.w, dim.h, dim.b, dim.over, calm]);
  useEffect(() => { api && api.scene.set?.(state); }, [api, state]);
  useEffect(() => { st.current.bar?.set(items, ghost); }, [api, items, ghost]);

  const px = (v) => { const p = api.stage.toScreen(v); return { left: p.x, top: p.y }; };
  return (
    <div ref={root} className={`wd ${className}`}>
      <div className="wd-in" style={{ height: dim.h || '100%' }}>
        <canvas ref={canvas} className="wd-canvas" data-on={!!api || undefined} aria-hidden />
        {fail && <p className="wd-fail">Perangkat ini tidak bisa menggambar tiga dimensi. Buka versi Lama lewat tombol di atas.</p>}
        {ab && (
          <div className="wd-top" style={{ width: ab.W, height: ab.H }}>
            {items.map((m, i) => (
              <button key={m.id} type="button" style={{ top: 11 + i * ab.row, height: ab.row }} onClick={() => cap?.tell(words?.(m.id) ?? m.label)} data-long={m.label.length > 16 || undefined}
                aria-label={`${m.label}: ${m.now ?? `${Math.round(m.health * 100)}%`}${m.danger != null && m.health <= m.danger ? ', dalam bahaya' : ''}`}>
                <span style={{ width: Math.round(Math.min(150, ab.W * 0.34)) - 8 }}>{m.label}</span>
              </button>
            ))}
          </div>
        )}
        {api && dim.k > 0 && children?.({ ...api, w: dim.w, h: dim.h, top, bottom: dim.b, px, k: dim.k })}
        <div className="wd-dock" ref={dock}>
          {aboveDock}
          <div className="wd-text">
            <h1><button type="button" onClick={() => about && cap?.tell([title, about])} aria-label={`${title}. Ketuk untuk mendengar latarnya lagi.`}>{title}</button></h1>
            <Say cap={cap} right={right} />
          </div>
          {foot && <div className="wd-foot">{foot}</div>}
        </div>
      </div>
    </div>
  );
}
