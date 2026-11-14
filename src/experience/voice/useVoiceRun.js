// PLATFORM · a short run of voice lines, each said when the previous ends.
//
// The engine keeps at most two lines waiting and drops the stale ones, so a
// sequence (a reaction and what it set off, two reasons in a row) is never
// handed over at once: the next line goes to the engine in the onEnd of the
// one before. The engine calls onEnd once for every line it accepts, heard or
// not, so a line without a baked clip never holds the run. Used where the
// world answers a move (crisis, mission board, switchboard, domino, timeline).
// (The arena's briefing / outcome / debrief chains use useVoiceChain in
// stage/Narrative.jsx: one fixed list, said once per mount.)
//   say(lines, { replace, next })  lines = [[text, opts], …]; `replace` = a
//                            new event: what has not been heard yet is dropped
//                            and the new run goes to the engine at once;
//                            `next` = what has not gone out yet is dropped,
//                            the new run follows the line being heard
//   stop()                   drop the rest and withdraw our own line (faded
//                            if it plays, never heard if it still waits)
//   whenIdle(fn, cap)        once nothing of ours is out or waiting (at the
//                            latest after `cap` ms: never gate play on audio)
//   busy · down              a line of ours is out · a finger is on the screen
// Framing lines (narrator, coach…) wait for a finger to lift before they start
// and a touch drops the ones waiting (as the engine fades the one heard). A
// line that went stale or was dropped ends the run (the rest would be late),
// so does a stop (tab hidden, voice off); nothing is said after unmount.

import { useEffect, useState } from 'react';
import { voice } from './engine';

const FADES = new Set(['narrator', 'coach', 'mentor', 'whisper']);
const framing = (o) => FADES.has(o.by ?? 'narrator') && o.pri !== 3 && (o.pri ?? 2) >= 2;
const ENDS_RUN = new Set(['stale', 'dropped', 'stop']);
const HOLD_MS = 2500; // a framing line kept back by a finger is dropped after this

// our line is out but not heard yet (still queued or in its start delay)
const waiting = (id) => !!id && voice.snapshot().current?.id !== id;

function chain() {
  const s = { q: [], gen: 0, cur: 0, curFraming: false, alive: true, down: false, held: 0, idle: null, cap: 0 };
  const settle = () => {
    if (s.cur || s.q.length || !s.idle) return;
    const fn = s.idle;
    s.idle = null;
    clearTimeout(s.cap);
    fn();
  };
  // forget our line: its callbacks no longer count (withdrawn first when `cut`)
  const release = (cut) => {
    const mine = s.cur;
    s.gen += 1;
    s.cur = 0;
    if (mine && cut) voice.cancel(mine);
  };
  const pump = () => {
    s.gen += 1;
    s.cur = 0;
    while (s.alive && s.q.length) {
      const [text, o] = s.q[0];
      if (framing(o)) {
        if (s.down) {
          // a response behind it may speak mid-gesture: the framing ahead gives way
          if (s.q.some(([, x]) => !framing(x))) {
            s.q.shift();
            continue;
          }
          s.held ||= Date.now(); // resumes when the finger lifts
          return;
        }
        if (s.held && Date.now() - s.held > HOLD_MS) {
          s.q.shift(); // too late for it now
          continue;
        }
      }
      s.q.shift();
      s.held = 0;
      const gen = s.gen;
      const id = voice.say(text, {
        ...o,
        onEnd: (info) => {
          if (gen !== s.gen) return;
          if (ENDS_RUN.has(info?.reason)) s.q = [];
          pump();
        },
      });
      if (id != null) {
        s.cur = id;
        s.curFraming = framing(o);
        return;
      }
    }
    s.held = 0;
    settle();
  };
  return {
    s,
    pump,
    settle,
    say(lines, { replace = false, next = false } = {}) {
      if (!s.alive) return;
      const add = lines.filter(([t]) => typeof t === 'string' && t.trim());
      if (replace) {
        s.q = [];
        release(waiting(s.cur));
      } else if (next) s.q = [];
      s.q.push(...add);
      if (!s.cur) pump();
    },
    stop() {
      s.q = [];
      s.idle = null;
      clearTimeout(s.cap);
      s.held = 0;
      release(true);
    },
    whenIdle(fn, cap = 0) {
      clearTimeout(s.cap);
      s.idle = fn;
      if (cap > 0)
        s.cap = setTimeout(() => {
          if (s.idle !== fn) return;
          s.idle = null;
          fn();
        }, cap);
      settle();
    },
    // unmount: nothing more is said (a line already heard ends on its own)
    close() {
      s.alive = false;
      s.q = [];
      s.idle = null;
      s.held = 0;
      clearTimeout(s.cap);
      release(waiting(s.cur));
    },
    get busy() {
      return !!s.cur || s.q.length > 0;
    },
    get down() {
      return s.down;
    },
  };
}

export function useVoiceRun() {
  const [c] = useState(chain);
  useEffect(() => {
    const s = c.s;
    s.alive = true;
    const press = () => {
      s.down = true;
      s.q = s.q.filter(([, o]) => !framing(o));
      // our framing line not heard yet goes too (the engine fades it once it plays)
      if (s.curFraming && waiting(s.cur)) voice.cancel(s.cur);
      c.settle();
    };
    const lift = () => {
      s.down = false;
      if (!s.cur && s.q.length) c.pump();
    };
    const opt = { capture: true, passive: true };
    window.addEventListener('pointerdown', press, opt);
    window.addEventListener('pointerup', lift, opt);
    window.addEventListener('pointercancel', lift, opt);
    return () => {
      c.close();
      window.removeEventListener('pointerdown', press, opt);
      window.removeEventListener('pointerup', lift, opt);
      window.removeEventListener('pointercancel', lift, opt);
    };
  }, [c]);
  return c;
}
