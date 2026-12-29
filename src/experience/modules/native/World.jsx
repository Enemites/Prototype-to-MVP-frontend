// PLATFORM · the frame of every new Lab surface: one room, one colour.
//
// What is counted lies along the top edge (the rods), what is asked and said
// lies along the bottom edge next to the thumb: question, one sentence, one
// button. Between them there is only the thing itself, drawn by the module in
// plain SVG and DOM. `children(api)` gets the free rectangle to draw in.

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useReadAloud, useSayOnShow } from '../../voice/useVoice';
import Rods, { rodsSize } from './Rods';
import './world.css';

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

/** room: [lit, shade, deep] */
export default function World({ room, items, ghost, words, title, about, cap, right, foot, children, className = '', aboveDock, still = false }) {
  const root = useRef(null);
  const dock = useRef(null);
  const keep = useRef(still); // true: a dock that grows never squeezes the scene
  keep.current = still;
  const [dim, setDim] = useState({ w: 0, h: 0, b: 0, over: 0 });
  const n = items?.length ?? 0;
  const rods = useMemo(() => (n && dim.w ? rodsSize(dim.w, dim.h, n) : null), [n, dim.w, dim.h]);
  useSayOnShow(typeof title === 'string' ? title : '', { by: 'narrator', pri: 2, delay: 350 });

  /* the scene keeps its size: what follows a decision slides over it, and a
     longer sentence never makes the world jump */
  useLayoutEffect(() => {
    const el = root.current;
    let w0 = 0, h0 = 0, b0 = 0;
    const read = () => {
      const w = el.clientWidth;
      if (w !== w0) { w0 = w; h0 = 0; b0 = 0; }
      h0 = Math.max(h0, el.clientHeight);
      const now = dock.current?.offsetHeight ?? 0;
      if (!keep.current || !b0) b0 = Math.max(b0, now);
      const over = keep.current ? Math.max(0, now - b0) : 0;
      setDim((d) => (d.w === w0 && d.h === h0 && d.b === b0 && d.over === over ? d : { w: w0, h: h0, b: b0, over }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (dock.current) ro.observe(dock.current);
    return () => ro.disconnect();
  }, []);

  const top = rods?.H ?? 0;
  const tell = useRef(null);
  tell.current = (id) => cap?.tell(words?.(id) ?? items.find((m) => m.id === id).label);
  const say = useMemo(() => (id) => tell.current(id), []);
  return (
    <div ref={root} className={`wd ${className}`} style={{ '--f': room[0], '--fs': room[1], '--fd': room[2] }}>
      <div className="wd-in" style={{ height: dim.h || '100%' }}>
        {rods && <Rods items={items} ghost={ghost} size={rods} tell={say} />}
        {dim.w > 0 && children?.({ w: dim.w, h: dim.h, top, bottom: dim.b, over: dim.over, room: dim.h - top - dim.b })}
        <div className="wd-dock" ref={dock}>
          {aboveDock}
          <div className="wd-sheet">
            <div className="wd-text">
              <h1><button type="button" onClick={() => about && cap?.tell([title, about])} aria-label={`${title}. Ketuk untuk mendengar latarnya lagi.`}>{lines(title)}</button></h1>
              <Say cap={cap} right={right} />
            </div>
            {foot && <div className="wd-foot">{foot}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

/** On a phone the second sentence of a question starts its own line, so a line never ends in half a thought. */
function lines(t) {
  const i = typeof t === 'string' ? t.search(/[a-z0-9]{3}[.!?]\s+[A-Z]/) : -1;
  return i < 0 ? t : <>{t.slice(0, i + 4)}<br className="wd-br" /> {t.slice(i + 4).trimStart()}</>;
}
