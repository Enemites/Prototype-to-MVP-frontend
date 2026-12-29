// PLATFORM · people, cut from a few big flat shapes.
//
// One light, from the left: the shaded half of the face draws the nose by
// itself, so a face needs no outline and no gradient. Who somebody is comes from
// silhouette (head, hair, coat); what they feel comes from brows, eyes and mouth
// only, so it can be read at 40 px and at 400 px. Content never ships artwork:
// `lookOf(i)` deals a cast in which no two neighbours share a silhouette.

import { memo, useId } from 'react';

const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};

const SKIN = ['#F2BE94', '#C98A5E', '#A2673F', '#E0A377', '#8A5233', '#F6CDA8'];
const INK = '#1B1830';

/* the head: half its width at brow, cheek and jaw, and where the chin ends */
const HEADS = {
  kotak: 'M52 78 Q52 44 100 44 Q148 44 148 78 L148 136 Q148 172 118 176 L82 176 Q52 172 52 136 Z',
  telur: 'M54 92 Q54 44 100 44 Q146 44 146 92 Q146 146 122 170 Q100 188 78 170 Q54 146 54 92 Z',
  bulat: 'M44 110 Q44 46 100 46 Q156 46 156 110 Q156 174 100 174 Q44 174 44 110 Z',
  panjang: 'M60 80 Q60 40 100 40 Q140 40 140 80 L138 146 Q134 190 100 190 Q66 190 62 146 Z',
  segi: 'M52 74 Q54 44 100 44 Q146 44 148 74 L146 128 L118 180 L82 180 L54 128 Z',
};

/* back = behind the head, front = over it */
const HAIR = {
  cepak: { front: 'M48 92 Q44 34 100 32 Q156 34 152 92 L146 92 Q144 70 128 66 L70 66 Q56 72 54 92 Z' },
  belah: { front: 'M46 98 Q38 30 104 26 Q164 28 153 98 L146 96 Q146 78 134 70 Q96 74 76 52 Q72 78 54 82 L54 98 Z' },
  jambul: { front: 'M50 90 Q42 56 62 44 Q60 14 108 18 Q160 14 152 58 Q156 76 150 90 L144 72 Q110 74 92 58 Q80 74 56 72 Z' },
  bob: { back: 'M36 100 Q32 26 100 26 Q168 26 164 100 L166 164 Q150 176 134 168 L66 168 Q50 176 34 164 Z', front: 'M52 92 Q48 34 100 34 Q152 34 148 92 Q130 84 118 62 Q96 86 52 92 Z' },
  cepol: { back: 'M100 -4 a27 27 0 1 0 .1 0 Z', front: 'M48 96 Q42 30 100 28 Q158 30 152 96 Q146 66 100 62 Q54 66 48 96 Z' },
  keriting: { back: 'M36 96 a26 26 0 0 1 10 -44 a30 30 0 0 1 38 -26 a30 30 0 0 1 46 2 a28 28 0 0 1 30 32 a26 26 0 0 1 4 42 a22 22 0 0 1 -14 30 L50 132 a24 24 0 0 1 -14 -36 Z', front: 'M52 88 a18 18 0 0 1 14 -24 a20 20 0 0 1 32 -6 a20 20 0 0 1 32 6 a18 18 0 0 1 18 24 L148 60 L100 36 L54 58 Z' },
  botak: { front: 'M45 122 Q40 100 47 84 L55 86 L55 124 Z M155 122 Q160 100 153 84 L145 86 L145 124 Z' },
  panjang: { back: 'M34 104 Q28 24 100 24 Q172 24 166 104 L176 226 L24 226 Z', front: 'M50 100 Q44 32 100 30 Q156 32 150 100 Q142 62 104 56 Q62 62 50 100 Z' },
  peci: { front: 'M50 70 L56 22 Q100 10 144 22 L150 70 Q100 58 50 70 Z', under: 'M48 98 L49 68 L56 68 L55 98 Z M152 98 L151 68 L144 68 L145 98 Z' },
  hijab: { back: 'M30 122 Q26 20 100 20 Q174 20 170 122 Q172 178 190 214 L10 214 Q28 178 30 122 Z', hood: 'M100 20 Q174 20 170 122 Q170 214 100 228 Q30 214 30 122 Q26 20 100 20 Z M100 56 Q62 56 60 104 Q60 168 100 174 Q140 168 140 104 Q138 56 100 56 Z' },
};
const CAST = [
  { head: 'segi', hair: 'belah', coat: 'jas', skin: 0, tint: '#2A2036' },
  { head: 'telur', hair: 'hijab', coat: 'polos', skin: 3, tint: '#F4F1EA' },
  { head: 'kotak', hair: 'botak', coat: 'rompi', skin: 1, tint: '#6B5A55', more: 'kumis' },
  { head: 'bulat', hair: 'bob', coat: 'kerah', skin: 5, tint: '#3A1F1B', more: 'kacamata' },
  { head: 'panjang', hair: 'peci', coat: 'kerah', skin: 2, tint: '#1B1830', more: 'janggut' },
  { head: 'telur', hair: 'cepol', coat: 'jas', skin: 4, tint: '#1D1722' },
  { head: 'kotak', hair: 'keriting', coat: 'polos', skin: 2, tint: '#33201C' },
  { head: 'bulat', hair: 'cepak', coat: 'rompi', skin: 0, tint: '#4A3526', more: 'kacamata' },
];
export const lookOf = (i) => CAST[((i % CAST.length) + CAST.length) % CAST.length];

/** A cast for these people, one silhouette each; `presents` ('f' | 'm') is only a hint from content. */
const ROLL = { m: [0, 2, 4, 7, 6], f: [1, 3, 5, 6] };
export function deal(people) {
  const used = new Set();
  return people.map((p, i) => {
    const list = [...(ROLL[p.presents] ?? []), ...(p.presents ? [] : [3, 0, 1, 2, 5, 4, 6, 7])];
    const at = list.find((c) => !used.has(c)) ?? list[i % list.length];
    used.add(at);
    return at;
  });
}

/** mood −1…1 · look −1…1 (where the eyes go) · load 0…1 (something heavy on the head) */
function Face({ i = 0, look: L, coat = '#2F6BFF', mood = 0, gaze = 0, load = 0, talk = false, blink = false, shade, style, className }) {
  const id = useId();
  const c = { ...lookOf(i), ...L };
  const skin = typeof c.skin === 'number' ? SKIN[c.skin % SKIN.length] : c.skin;
  const dark = mix(skin, '#7A2A2E', 0.3);
  const hair = HAIR[c.hair];
  const head = HEADS[c.head];
  const deep = shade ?? mix(coat, INK, 0.28), veil = c.hair === 'hijab';
  const m = Math.max(-1, Math.min(1, mood));
  const brow = m < 0 ? -m * 15 : m * -7, by = 92 - (m > 0 ? m * 5 : 0) + (m < 0 ? 3 : 0);
  const ex = gaze * 7, ey = 110 + load * 2;
  const my = 150, w = 17;
  const open = talk || m > 0.75;
  const sink = load * 15;
  return (
    <svg viewBox="0 0 200 240" className={className} style={{ overflow: 'visible', ...style }} aria-hidden focusable="false">
      <defs>
        <clipPath id={`${id}h`}><path d={head} /></clipPath>
        <clipPath id={`${id}b`}><path d="M4 240 Q6 196 62 188 L138 188 Q194 196 196 240 Z" /></clipPath>
      </defs>
      {hair.back && !veil && <path d={hair.back} fill={c.tint} transform={`translate(0 ${sink})`} />}
      <g clipPath={`url(#${id}b)`}>
        <rect y="180" width="200" height="60" fill={coat} />
        <path d="M100 180 H200 V240 H100 Z" fill={deep} />
        {c.coat === 'jas' && <><path d="M70 184 L100 240 L130 184 Z" fill="#FBFAF6" /><path d="M94 196 h12 l5 44 h-22 Z" fill={INK} /></>}
        {c.coat === 'kerah' && <path d="M66 184 L100 214 L134 184 L140 200 L112 226 L100 214 L88 226 L60 200 Z" fill="#FBFAF6" />}
        {c.coat === 'rompi' && <><path d="M40 180 h20 v60 h-20 Z M140 180 h20 v60 h-20 Z" fill="#FBFAF6" /><path d="M84 184 L100 208 L116 184 Z" fill={dark} /></>}
      </g>
      {!veil && <path d={`M80 ${150 + sink} H120 V196 Q100 210 80 196 Z`} fill={dark} />}
      <g transform={`translate(0 ${sink})`}>
        {veil && <path d={hair.back} fill={mix(c.tint, INK, 0.16)} />}
        {!veil && <path d="M46 104 a11 13 0 0 0 4 25 Z" fill={skin} />}
        {!veil && <path d="M154 104 a11 13 0 0 1 -4 25 Z" fill={dark} />}
        <path d={head} fill={skin} />
        {/* the shaded half: its edge is the nose */}
        <path clipPath={`url(#${id}h)`} d="M100 20 L100 104 L115 131 Q115 137 100 137 L100 220 L200 220 L200 20 Z" fill={dark} />
        {hair.under && <path d={hair.under} fill="#5A4A45" />}
        {hair.front && <path d={hair.front} fill={c.tint} />}
        {veil && <path fillRule="evenodd" d={hair.hood} fill={c.tint} />}
        {veil && <path d="M140 104 Q140 168 100 174 L100 228 Q170 214 170 122 Q174 60 140 34 Q150 70 140 104 Z" fill={mix(c.tint, INK, 0.13)} />}
        {c.more === 'janggut' && <path clipPath={`url(#${id}h)`} d="M50 128 Q64 146 74 140 Q100 132 126 140 Q136 146 150 128 L150 200 L50 200 Z M84 150 Q100 143 116 150 Q100 162 84 150 Z" fillRule="evenodd" fill="#2A2230" />}
        {/* what they feel */}
        <g fill={INK}>
          {blink || load > 0.75
            ? <path d={`M${70 + ex} ${ey} q9 7 18 0 M${112 + ex} ${ey} q9 7 18 0`} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            : <><rect x={74 + ex} y={ey - 9} width="10" height="19" rx="5" /><rect x={116 + ex} y={ey - 9} width="10" height="19" rx="5" /></>}
          <rect x="65" y={by - 8} width="27" height="8" rx="3" transform={`rotate(${brow} 88 ${by})`} />
          <rect x="108" y={by - 8} width="27" height="8" rx="3" transform={`rotate(${-brow} 112 ${by})`} />
        </g>
        {c.more === 'kumis' && <path d="M72 146 Q82 132 100 138 Q118 132 128 146 Q112 150 100 146 Q88 150 72 146 Z" fill={c.tint} />}
        {open
          ? <path d={m < -0.2 ? `M${100 - w} ${my + 8} Q100 ${my - 10} ${100 + w} ${my + 8} Z` : `M${100 - w} ${my - 3} H${100 + w} Q${100 + w - 2} ${my + 15} 100 ${my + 15} Q${100 - w + 2} ${my + 15} ${100 - w} ${my - 3} Z`} fill={INK} transform={c.more === 'kumis' ? 'translate(0 6)' : undefined} />
          : <path d={`M${100 - w} ${my + (m < 0 ? 5 : 0)} Q100 ${my + m * 17 + (m < 0 ? 2 : 0)} ${100 + w} ${my + (m < 0 ? 5 : 0)}`} fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" transform={c.more === 'kumis' ? 'translate(0 8)' : undefined} />}
        {c.more === 'kacamata' && <g fill="none" stroke={INK} strokeWidth="5"><rect x="58" y="96" width="38" height="31" rx="12" /><rect x="104" y="96" width="38" height="31" rx="12" /><path d="M96 108 h8" /></g>}
        {load > 0.55 && <path d="M150 74 q11 15 0 21 q-11 -6 0 -21 Z" fill="#7FD0F5" />}
      </g>
    </svg>
  );
}
export default memo(Face);
export { mix, INK };
