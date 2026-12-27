// PLATFORM · what things are made of.
//
// The grain is worked out in the material itself, through the whole volume of a
// thing, so a wooden block shows end grain where it was sawn and long grain on
// its side, at any size, without a picture to download.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { STAMPS } from './stamps';

/* the paints of the set: few, strong, always the same meaning */
export const PAINT = { blue: '#1f63c9', red: '#d2362a', green: '#2f8f4e', yellow: '#efb02e', white: '#f3f1ea', ink: '#1d2326', teal: '#1d7f86', plum: '#7a4a8c', clay: '#c2683a', olive: '#7d8a35', slate: '#5a6b78' };

const NOISE = `
varying vec3 vObj; uniform vec3 uSeed;
float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fine(vec3 p){ float w = length(fwidth(p)); return mix(vn(p), .5, clamp(w*1.4-.35, 0., 1.)); }
vec3 bumpy(vec3 at, vec3 n, float h, float k){ vec3 sx = dFdx(at), sy = dFdy(at); vec3 a = cross(sy, n), b = cross(n, sx); float d = dot(sx, a); vec3 g = sign(d)*(dFdx(h)*a + dFdy(h)*b); return normalize(abs(d)*n - k*g); }
`;

/** A standard material with a few lines of its own: `body` sets diffuseColor, rough and hgt. */
function solid({ color = '#fff', rough = 0.6, metal = 0, bump = 0, seed = 0, body = '', head = '', env = 1, map = null, uniforms = {}, ...rest }) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: env, map, ...rest });
  const u = { uSeed: { value: new THREE.Vector3(seed * 7.13, seed * 3.7, seed * 11.9) }, ...uniforms };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat hgt = 0.; float rgh = 1.;\n{ vec3 p = vObj + uSeed; ${body} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor*rgh, .05, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal = bumpy(-vViewPosition, normal, hgt, ${bump.toFixed(4)});`);
  };
  m.customProgramCacheKey = () => body + head + bump;
  return m;
}

const AX = { x: 'p', y: 'vec3(p.y, p.x, p.z)', z: 'vec3(p.z, p.y, p.x)' };
/** Bare wood. axis: the way the tree grew · ring: rings per unit · planks: a board every n units. */
export function wood({ light = '#d9b483', dark = '#a87845', ring = 1.5, axis = 'x', seed = 1, rough = 0.58, planks = 0, across = 'z', gap = 0.05, bump = 0.02, pore = 1 } = {}) {
  const L = new THREE.Color(light), D = new THREE.Color(dark);
  return solid({
    rough, bump, seed,
    uniforms: { uL: { value: L }, uD: { value: D } },
    head: 'uniform vec3 uL, uD;',
    body: `
    float cut = 0.;
    ${planks ? `float pid = floor(p.${across}/${planks.toFixed(3)}); float pf = p.${across}/${planks.toFixed(3)} - pid; float pj = (.5-abs(pf-.5))*${planks.toFixed(3)}; cut = 1.-smoothstep(${(gap * 0.4).toFixed(4)}, ${gap.toFixed(4)}, pj); p += vec3(pid*17.3, pid*5.1, pid*9.7);` : ''}
    vec3 w = ${AX[axis]};
    vec2 heart = vec2(1.7, -2.3);
    vec3 slow = vec3(w.x*.045, w.yz*.32);
    vec2 yz = w.yz - heart + (vec2(vn(slow), vn(slow+9.))-.5)*2.6;
    float r = length(yz)*${ring.toFixed(3)} + (vn(vec3(w.x*.16, w.yz*1.3))-.5)*.5;
    float f = fract(r);
    float wide = clamp(fwidth(r)*1.8-.2, 0., 1.);
    float late = mix(smoothstep(.0, .8, f)*(1.-smoothstep(.8, 1., f)), .4, wide);
    float fib = fine(vec3(w.x*1.1, w.yz*30.)), fib2 = fine(vec3(w.x*.5, w.yz*9.)+30.);
    float por = smoothstep(.72, .86, fine(vec3(w.x*2.2, w.yz*44.)+40.))*${pore.toFixed(2)};
    float broad = vn(vec3(w.x*.05, w.yz*.5)+20.);
    float t = clamp(late*.3 + (fib-.5)*.34 + (fib2-.5)*.42 + (broad-.5)*.7 + .32, 0., 1.);
    vec3 col = mix(uL, uD, t);
    col *= 1.-por*.16;
    col = mix(col, uD*.24, cut);
    diffuseColor.rgb *= col;
    rgh = 1.05 - late*.1 + (fib-.5)*.3;
    hgt = (fib-.5)*.5 - por*.6 - cut*6.;`,
  });
}

/** Paint on wood: the brush went along the grain and the wood still shows a little. */
export function paint(color, { seed = 1, rough = 0.42, axis = 'x', map = null, bump = 0.012, wear = 0.12, ...rest } = {}) {
  return solid({
    color, rough, bump, seed, map, ...rest,
    body: `
    vec3 w = ${AX[axis]};
    float fib = fine(vec3(w.x*1.2, w.yz*22.));
    float cloud = vn(w*vec3(.5, 1.1, 1.1)+4.);
    diffuseColor.rgb *= 1. + (fib-.5)*${wear.toFixed(3)} + (cloud-.5)*.1;
    rgh = 1. + (fib-.5)*.35 + (cloud-.5)*.4;
    hgt = (fib-.5);`,
  });
}

/** Woven or pressed cloth: soaks up light, never shines. */
export function cloth(color, { seed = 1, map = null, scale = 9, bump = 0.05, env = 0.55 } = {}) {
  return solid({
    color, rough: 1, bump, seed, map, env,
    body: `
    float a = fine(p*${scale.toFixed(1)}*vec3(1., 1., 2.4));
    float b = fine(p*${(scale * 1.3).toFixed(1)}*vec3(2.4, 1., 1.)+17.);
    float big = vn(p*.35+3.);
    diffuseColor.rgb *= .93 + (a+b-1.)*.26 + (big-.5)*.1;
    hgt = (a+b)*.5;`,
  });
}

/** Card and paper: nearly flat, faintly fibrous. */
export function paper(color = '#fff', { seed = 1, map = null, rough = 0.82, bump = 0.006, ...rest } = {}) {
  return solid({ color, rough, bump, seed, map, env: 0.85, ...rest, body: 'float a = fine(p*14.); float b = vn(p*.8+5.); diffuseColor.rgb *= .985 + (a-.5)*.05 + (b-.5)*.03; hgt = a;' });
}

/** Thick enamel on steel, sprayed: small orange-peel dents, a few scratches. */
export function enamel(color, { seed = 1, map = null, rough = 0.38, bump = 0.03, metal = 0, scratch = 1, ...rest } = {}) {
  return solid({
    color, rough, bump, seed, map, metal, ...rest,
    body: `
    float peel = fine(p*7.); float big = vn(p*.22+2.);
    float s1 = smoothstep(.965, 1., fine(vec3(p.x*.7+p.z*.4, p.y, p.z*9.-p.x*5.)))*${scratch.toFixed(2)};
    diffuseColor.rgb *= 1. + (big-.5)*.12 + s1*.35;
    rgh = 1. + (big-.5)*.5 + s1; hgt = (peel-.5)*.6 - s1*.3;`,
  });
}

/** Turned steel or brass. */
export function steel(color = '#b9bec2', { seed = 1, rough = 0.34, ...rest } = {}) {
  return solid({ color, rough, metal: 1, bump: 0.004, seed, ...rest, body: 'float a = fine(vec3(p.x*30., p.y*3., p.z*30.)); rgh = 1. + (a-.5)*.7; diffuseColor.rgb *= .96 + a*.08; hgt = a;' });
}

/** Weathered stone. */
export function stone(color = '#9a958b', { seed = 1, bump = 0.14, rough = 0.92, ...rest } = {}) {
  return solid({
    color, rough, bump, seed, ...rest,
    body: 'float a = vn(p*1.7), b = fine(p*6.), c = fine(p*19.); float v = a*.5+b*.32+c*.18; diffuseColor.rgb *= .62 + v*.76; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.86,.93,.78), smoothstep(.55,.8,a)*.7); hgt = v;',
  });
}

/* ── shapes ────────────────────────────────────────────────────────── */
export const block = (w, h, d, r = 0.12, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export function slab(w, d, h, r) {
  // a flat thing with round corners seen from above: a card, a plate, a mat
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + d - r).quadraticCurveTo(x + w, y + d, x + w - r, y + d).lineTo(x + r, y + d).quadraticCurveTo(x, y + d, x, y + d - r).lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  const bev = Math.min(h * 0.3, 0.06);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(-Math.PI / 2).translate(0, bev, 0);
  // the printing lies on the top face, once, from edge to edge
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, 0.5 - p.getZ(i) / d);
  return g;
}
/** Turned on a lathe. The outline may be given from either end; the outside always faces out. */
export function turned(pts, seg = 48) {
  const ring = [...pts, [0, pts.at(-1)[1]], [0, pts[0][1]]];
  const area = ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0);
  return new THREE.LatheGeometry((area < 0 ? [...pts].reverse() : pts).map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

export function mesh(geo, mat, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/* the soft dark where a thing meets the table; the room light alone has none */
let soft = null;
export function shade(w, d, k = 0.5) {
  if (!soft) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    g.filter = 'blur(12px)';
    g.fillStyle = '#000';
    g.fillRect(26, 26, 76, 76);
    soft = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.72, d * 1.72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#17120c', alphaMap: null, map: soft, transparent: true, opacity: k, depthWrite: false, toneMapped: false }));
  m.renderOrder = 1;
  m.userData.keep = true;
  return m;
}

/* ── printing ──────────────────────────────────────────────────────── */
export const FACE = "Archivo, 'Helvetica Neue', Arial, sans-serif";
/** Lines of `text` that fit `w`, at the largest size between min and max that needs at most `rows`. */
export function setType(g, text, { w, rows = 3, max = 60, min = 20, weight = 800, stretch = 'condensed', lead = 1.02, h = Infinity }) {
  const words = String(text).split(/\s+/);
  let best = null;
  for (let px = max; px >= min - 1e-6; px -= Math.max((max - min) / 12, 1e-3)) {
    g.font = `${weight} ${px}px ${FACE}`;
    if ('fontStretch' in g) g.fontStretch = stretch;
    const lines = [];
    let l = '';
    for (const word of words) {
      const t = l ? `${l} ${word}` : word;
      if (l && g.measureText(t).width > w) { lines.push(l); l = word; } else l = t;
    }
    lines.push(l);
    best = { lines, px, lead: px * lead };
    if (lines.length <= rows && lines.length * px * lead <= h && lines.every((x) => g.measureText(x).width <= w)) return best;
  }
  if (best.lines.length > rows) { best.lines = best.lines.slice(0, rows); best.lines[rows - 1] = `${best.lines[rows - 1].replace(/\s+\S*$/, '')}…`; }
  return best;
}
/** Text around (x, y): vertically centred, as large as fits. Sizes are in the units of the drawing. */
export function write(g, text, x, y, { w, h = Infinity, rows = 1, max, min = max * 0.5, weight = 800, color = '#15191b', align = 'left', lead = 1.02, up = false }) {
  const k = 40 / max; // a typeface needs real pixels to be drawn at its right width
  g.save();
  g.translate(x, y);
  g.scale(1 / k, 1 / k);
  const t = setType(g, text, { w: w * k, h: h * k, rows, max: 40, min: min * k, weight, lead });
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  t.lines.forEach((l, i) => g.fillText(l, 0, (up ? i : i - (t.lines.length - 1) / 2) * t.lead + t.px * 0.05));
  g.restore();
  return { rows: t.lines.length, px: t.px / k, h: (t.lines.length * t.lead) / k };
}
export function stamp(g, key, x, y, size, color) {
  const d = STAMPS[key] ?? STAMPS.circle;
  g.save();
  g.translate(x, y);
  g.scale(size / 256, size / 256);
  g.fillStyle = color;
  g.fill(new Path2D(d));
  g.restore();
}
/** A picture drawn once and put on a thing. draw(g, w, h) works in the units given. */
export function printed(w, h, draw, { res = 2, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * res);
  c.height = Math.round(h * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { redraw: () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; } };
  return t;
}
