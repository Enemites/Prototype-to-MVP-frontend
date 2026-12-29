// PLATFORM · people: one cut shape, and one line that thinks.
//
// Nobody here has eyes or a mouth. A person is a silhouette in a single colour,
// and what goes on inside is a single line drawn in the head: a rising curve is
// a yes, a wave is calm, a zigzag is a no, a scribble is too much. The line is
// one curve that bends from one state into the next, so a change of mind is seen
// happening. It reads at 40 px and at 400 px. Which way somebody faces means
// something too: towards you, or away. Content never ships artwork: `deal`
// hands out silhouettes so that no two neighbours look alike.

import { memo, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const HEAD = 'M56 206C66 190 66 172 54 158C36 142 28 118 31 92C36 54 66 30 104 31C140 32 163 58 163 90C163 101 165 108 169 116L179 134C182 141 178 145 169 146C172 158 170 167 163 173C156 179 144 179 132 177C126 188 126 196 130 206Z';
const BODY = 'M4 240C6 212 32 199 60 192C84 187 108 187 130 193C166 201 190 214 194 240Z';

/* what is on the head, and how high the figure is with it (y on a 240 high sheet) */
const HAIR = {
  polos: { top: 31 },
  hijab: { top: 20, d: 'M108 20C58 17 18 52 18 104C18 150 14 196 -4 240H150C166 214 158 196 138 190C120 176 122 150 130 126C136 104 146 86 163 87C158 44 134 21 108 20Z' },
  peci: { top: 25, d: 'M33 86L42 41Q44 33 52 31C82 23 112 23 139 30Q148 33 151 40L165 84C122 69 76 71 33 86Z' },
  cepol: { top: 24, d: 'M42 16a24 24 0 1 1 -.1 0ZM31 92C36 48 70 23 110 25C142 27 160 48 164 80C122 68 76 82 62 142C40 130 28 116 31 92Z' },
  bob: { top: 21, d: 'M106 21C58 17 21 50 20 104C18 134 22 158 30 175C48 184 74 180 86 168C78 138 90 102 122 86C140 80 154 82 163 88C163 48 142 24 106 21Z' },
  keriting: { top: 9, d: 'M44 150a24 24 0 0 1 -19 -36a24 24 0 0 1 4 -40a26 26 0 0 1 26 -36a28 28 0 0 1 44 -18a28 28 0 0 1 44 12a24 24 0 0 1 22 40C130 76 100 84 84 112C76 130 64 146 44 150Z' },
  janggut: { top: 31, d: 'M112 156C126 164 146 156 170 146C176 160 174 186 158 196C140 200 120 184 112 156Z' },
  ekor: { top: 31, d: 'M38 70C10 80 -2 122 8 162C24 160 44 142 52 116Z' },
};
const CAST = ['polos', 'hijab', 'keriting', 'bob', 'peci', 'cepol', 'janggut', 'ekor'];
const lookOf = (i) => CAST[((i % CAST.length) + CAST.length) % CAST.length];
/** How much of its width a figure is tall: for whoever has to carry something on the head. */
export const tallOf = (i) => (240 - HAIR[lookOf(i)].top) / 200;

/** A silhouette for each of these people; `presents` ('f' | 'm') is only a hint from content. */
const ROLL = { m: [0, 4, 2, 6], f: [1, 3, 5, 7] };
export function deal(people) {
  const used = new Set();
  return people.map((p, i) => {
    const list = ROLL[p.presents] ?? CAST.map((_, j) => j);
    const at = list.find((c) => !used.has(c)) ?? list[i % list.length];
    used.add(at);
    return at;
  });
}

/* ── the line ──────────────────────────────────────────────────────── */
const N = 64;
const TAU = Math.PI * 2;
const zig = (x) => 2 * Math.abs(2 * (x - Math.floor(x + 0.5))) - 1;
const run = (f) => Array.from({ length: N + 1 }, (_, i) => f(i / N));
const LINES = [
  [-1, run((t) => { const a = t * TAU * 4.6, r = 0.55 + 0.42 * Math.sin(t * 11.3); return [r * Math.cos(a) * 0.95 + 0.12 * Math.sin(t * 23), r * Math.sin(a + 0.6 * Math.sin(t * 7)) * 0.86]; })],
  [-0.45, run((t) => [t * 2 - 1, 0.5 * zig(t * 3.5)])],
  [0.1, run((t) => [t * 2 - 1, 0.24 * Math.sin(TAU * t * 1.5)])],
  [0.9, run((t) => [(t * 2 - 1) * 0.92, 0.5 - 1.02 * (t * 2 - 1) ** 2])],
];
function thought(mood) {
  let k = LINES.findIndex(([m]) => m >= mood);
  if (k < 0) k = LINES.length - 1;
  const [mb, b] = LINES[k], [ma, a] = LINES[Math.max(0, k - 1)], s = mb === ma ? 1 : (mood - ma) / (mb - ma);
  return `M${b.map(([x, y], i) => `${(98 + (a[i][0] + (x - a[i][0]) * s) * 40).toFixed(1)} ${(98 + (a[i][1] + (y - a[i][1]) * s) * 34).toFixed(1)}`).join('L')}`;
}
/** The number on its way to where it should be. */
function useGlide(to, still) {
  const [x, setX] = useState(to);
  const at = useRef(to);
  useEffect(() => {
    if (still || at.current === to) { at.current = to; setX(to); return undefined; }
    const from = at.current, t0 = performance.now();
    let id = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - t0) / 380);
      at.current = from + (to - from) * (1 - (1 - k) ** 3);
      setX(at.current);
      if (k < 1) id = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(id);
  }, [to, still]);
  return x;
}

/** mood −1…1 · way 1 | −1 (which way they face) · load 0…1 (something heavy on the head) · bust: false leaves the shoulders to somebody else */
function Face({ i = 0, fill = '#15171a', line = '#fff', mood = 0.1, way = 1, load = 0, talk = false, bust = true, style, className }) {
  const still = !!useReducedMotion();
  const m = useGlide(Math.max(-1, Math.min(1, mood)), still);
  const hair = HAIR[lookOf(i)];
  return (
    <svg viewBox="0 0 200 240" className={className} style={{ overflow: 'visible', clipPath: 'inset(-40% -60% 0 -60%)', ...style }} aria-hidden focusable="false">
      <g className="fc-turn" style={{ transform: way < 0 ? 'scaleX(-1)' : undefined }}>
        {bust && <path d={BODY} fill={fill} />}
        <g className="fc-head" style={{ transform: load ? `translateY(${(load * 13).toFixed(1)}px)` : undefined }}>
          <path d={HEAD} fill={fill} />
          {hair.d && <path d={hair.d} fill={fill} />}
          <path d={thought(m)} pathLength="1" className="fc-line" fill="none" stroke={line} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          {talk && <path className="fc-talk" d="M193 144q10 13 0 27M210 134q18 23 0 47" fill="none" stroke={fill} strokeWidth="7.5" strokeLinecap="round" />}
        </g>
      </g>
    </svg>
  );
}
export default memo(Face);
