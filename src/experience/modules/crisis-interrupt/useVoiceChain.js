// PLATFORM · a short run of voice lines, each said when the previous ends.
//
// The engine keeps at most two lines waiting and drops the stale ones, so a
// sequence (a reaction and what it set off, two reasons in a row) is never
// handed over at once: the next line goes to the engine in the onEnd of the
// one before. Shared by the modules where the world answers (crisis,
// mission board, domino, timeline) until it can live in voice/useVoice.js.
//   say(lines, { replace })  lines = [[text, opts], …]; `replace` = a new
//                            event: what has not been said yet is dropped
//   stop()                   drop the rest and cut our own line if it plays
//   whenIdle(fn)             once nothing of ours is playing or waiting
//   busy · down              a line of ours is out · a finger is on the screen
// A touch drops waiting framing lines (as the engine fades the one heard);
// nothing is said after unmount; text without a baked clip never holds the
// run (it is silent, so the next line follows at once).

import { useEffect, useState } from 'react';
import { voice } from '../../voice/engine';

const FADES = new Set(['narrator', 'coach', 'mentor', 'whisper']);
const fades = (o) => FADES.has(o.by ?? 'narrator') && o.pri !== 3 && (o.pri ?? 2) >= 2;
// how long the engine lets a line wait before it is stale (engine TTL + slack)
const waitMs = (o) => ((o.pri ?? 2) <= 1 ? 1500 : 4000) + (o.delay ?? 160) + 1500;

function chain() {
  const s = { q: [], gen: 0, cur: 0, dog: 0, tick: 0, alive: true, down: false, idle: null };
  const settle = () => {
    if (s.cur || s.q.length || !s.idle) return;
    const fn = s.idle;
    s.idle = null;
    fn();
  };
  // forget the line we wait for (its callbacks no longer count)
  const drop = () => {
    s.gen += 1;
    s.cur = 0;
    clearTimeout(s.dog);
    clearTimeout(s.tick);
  };
  const pump = () => {
    drop();
    while (s.alive && s.q.length) {
      const [text, o] = s.q.shift();
      s.gen += 1;
      const gen = s.gen;
      const d = voice.duration(text);
      // after the engine's own handlers (a touch may still be dropping lines)
      const next = () => {
        if (gen !== s.gen) return;
        clearTimeout(s.tick);
        s.tick = setTimeout(() => gen === s.gen && pump(), 0);
      };
      const id = voice.say(text, {
        ...o,
        onStart: () => {
          if (gen !== s.gen) return;
          clearTimeout(s.dog);
          s.dog = setTimeout(next, (d / (voice.rate || 1)) * 1000 + 2500);
        },
        onEnd: next,
      });
      if (id != null && d > 0) {
        s.cur = id;
        // never started: the engine dropped it as stale, and the rest is stale too
        s.dog = setTimeout(() => {
          if (gen !== s.gen) return;
          s.q = [];
          drop();
          settle();
        }, waitMs(o));
        return;
      }
    }
    settle();
  };
  return {
    s,
    say(lines, { replace = false } = {}) {
      if (!s.alive) return;
      const add = lines.filter(([t]) => typeof t === 'string' && t.trim());
      if (replace) {
        s.q = [];
        drop();
      }
      s.q.push(...add);
      if (!s.cur) pump();
    },
    stop() {
      const mine = s.cur;
      s.q = [];
      s.idle = null;
      drop();
      if (mine && voice.snapshot().current?.id === mine) voice.skip();
    },
    whenIdle(fn) {
      s.idle = fn;
      settle();
    },
    get busy() {
      return !!s.cur || s.q.length > 0;
    },
    get down() {
      return s.down;
    },
  };
}

export function useVoiceChain() {
  const [c] = useState(chain);
  useEffect(() => {
    const s = c.s;
    s.alive = true;
    const press = () => {
      s.down = true;
      s.q = s.q.filter(([, o]) => !fades(o));
    };
    const lift = () => {
      s.down = false;
    };
    const opt = { capture: true, passive: true };
    window.addEventListener('pointerdown', press, opt);
    window.addEventListener('pointerup', lift, opt);
    window.addEventListener('pointercancel', lift, opt);
    return () => {
      s.alive = false;
      s.q = [];
      s.idle = null;
      s.gen += 1;
      s.cur = 0;
      clearTimeout(s.dog);
      clearTimeout(s.tick);
      window.removeEventListener('pointerdown', press, opt);
      window.removeEventListener('pointerup', lift, opt);
      window.removeEventListener('pointercancel', lift, opt);
    };
  }, [c]);
  return c;
}
