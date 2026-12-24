// PLATFORM · Spatial: land and sea.
//
// One mesh for the island, one plane for the sea. All paint happens on the
// graphics chip from distance maps, so every edge stays crisp at any zoom, and
// a conquered area is painted by a wave that starts at the place that fell.

import * as THREE from 'three';
import { FINE, PAD } from './field';

export const MAX = 14; // areas a pack may have
const c = (hex) => new THREE.Color(hex);

const NOISE = /* glsl */ `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vnoise(p)*.55 + vnoise(p*2.1+7.3)*.28 + vnoise(p*4.3+1.7)*.17; }
`;

function mapsOf(f) {
  const n = f.w * f.h;
  const a = new Uint16Array(n * 4);
  const b = new Uint8Array(n * 4);
  const H = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < f.h; j++)
    for (let i = 0; i < f.w; i++) {
      const k = j * f.w + i;
      a[k * 4] = H(f.shore[k]);
      a[k * 4 + 1] = H(f.river[k]);
      a[k * 4 + 2] = H(f.road[k]);
      a[k * 4 + 3] = H(Math.min(400, f.edge[k]));
      const x = (i + 0.5) * FINE - PAD;
      const y = (j + 0.5) * FINE - PAD;
      const inside = x > 0 && y > 0 && x < f.W && y < f.H;
      b[k * 4] = Math.max(0, f.who[k]);
      b[k * 4 + 1] = f.other[k] < 0 ? 255 : f.other[k];
      b[k * 4 + 2] = inside ? f.fieldAt(x, y) * 255 : 0;
      b[k * 4 + 3] = inside ? f.forestAt(x, y) * 255 : 0;
    }
  const far = new THREE.DataTexture(a, f.w, f.h, THREE.RGBAFormat, THREE.HalfFloatType);
  far.magFilter = far.minFilter = THREE.LinearFilter;
  far.needsUpdate = true;
  const who = new THREE.DataTexture(b, f.w, f.h, THREE.RGBAFormat, THREE.UnsignedByteType);
  who.magFilter = who.minFilter = THREE.NearestFilter;
  who.needsUpdate = true;
  return { far, who };
}

export function buildGround(f, uTime) {
  const maps = mapsOf(f);
  const u = {
    uTime,
    uFar: { value: maps.far },
    uWho: { value: maps.who },
    uSize: { value: new THREE.Vector2(f.w * FINE, f.h * FINE) },
    uCol: { value: Array.from({ length: MAX }, () => c('#ffffff')) },
    uWas: { value: Array.from({ length: MAX }, () => c('#ffffff')) },
    uA: { value: Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, 0, 0)) }, // strength now, before, striped, highlighted
    uSide: { value: new Float32Array(MAX) },
    uFrom: { value: Array.from({ length: MAX }, () => new THREE.Vector3(0, 0, 4000)) }, // wave origin, radius
    uNight: { value: 0 },
  };

  // ── the island ──────────────────────────────────────────────────────────
  const S = 8;
  const M = 72;
  const nx = Math.round((f.W + M * 2) / S);
  const ny = Math.round((f.H + M * 2) / S);
  const geo = new THREE.PlaneGeometry(f.W + M * 2, f.H + M * 2, nx, ny);
  geo.rotateX(-Math.PI / 2);
  geo.translate(f.W / 2, 0, f.H / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, f.heightAt(p.getX(i), p.getZ(i)));
  // drop what lies deep under water
  const idx = [];
  const at = geo.index.array;
  for (let i = 0; i < at.length; i += 3) if (Math.max(p.getY(at[i]), p.getY(at[i + 1]), p.getY(at[i + 2])) > -16) idx.push(at[i], at[i + 1], at[i + 2]);
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = transformed;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vP;
uniform float uTime, uNight; uniform sampler2D uFar, uWho; uniform vec2 uSize;
uniform vec3 uCol[${MAX}], uWas[${MAX}], uFrom[${MAX}]; uniform vec4 uA[${MAX}]; uniform float uSide[${MAX}];
${NOISE}
vec3 lin(float r, float g, float b){ return pow(vec3(r,g,b)/255., vec3(2.2)); }
`
      )
      .replace(
        '#include <color_fragment>',
        `
vec2 q = vP.xz; vec2 uv = (q + ${PAD.toFixed(1)}) / uSize;
vec4 m = texture2D(uFar, uv); vec4 w = texture2D(uWho, uv);
float big = fbm(q*.0085), mid = vnoise(q*.045+9.), fine = vnoise(q*.23), dust = vnoise(q*.7);
vec3 fn = normalize(cross(dFdx(vP), dFdy(vP))); float steep = 1. - abs(fn.y);

// grass: sunny knolls, cooler hollows, a few mown patches
vec3 g = mix(lin(128.,176.,72.), lin(176.,205.,88.), smoothstep(.34,.66,big));
g = mix(g, lin(98.,156.,74.), smoothstep(.56,.82,mid)*.55);
g *= .93 + .14*fine;
g *= .97 + .06*step(.62, dust);

// fields around the houses
vec2 fc = mat2(.906,.423,-.423,.906)*q/vec2(58.,40.); vec2 fi = floor(fc); vec2 ff = fract(fc);
float fr = hash(fi+3.7);
if (w.b > .55 && fr > .46 && m.y < -12. && m.x > 18.) {
  vec3 crop = fr > .86 ? lin(226.,196.,92.) : fr > .7 ? lin(150.,190.,70.) : fr > .58 ? lin(196.,160.,96.) : lin(116.,170.,82.);
  float row = smoothstep(.2,.5,abs(fract(ff.y*5.)-.5)*2.);
  crop *= mix(.8, 1.06, row);
  float inside = smoothstep(.0,.05,ff.x)*smoothstep(1.,.95,ff.x)*smoothstep(.0,.07,ff.y)*smoothstep(1.,.93,ff.y);
  g = mix(g, crop, inside*(.92-.5*uA[int(w.r*255.+.5)].x));
}
g = mix(g, lin(74.,122.,62.), w.a*.62);

// whose ground
int a = int(w.r*255.+.5); int b = int(w.g*255.+.5);
float d = m.w;
float sa = uSide[a]; float sb = b < ${MAX} ? uSide[b] : -1.;
float away = distance(q, uFrom[a].xy) + (mid-.5)*46.;
float in_ = smoothstep(uFrom[a].z+7., uFrom[a].z-7., away);
vec3 col = mix(uWas[a], uCol[a], in_);
float k = mix(uA[a].y, uA[a].x, in_);
float bars = smoothstep(.42,.5,abs(fract((q.x+q.y)/44.)-.5)*2.);
k *= mix(1., .18+.82*bars, uA[a].z);
float lum = dot(g, vec3(.3,.59,.11));
g = mix(g, vec3(lum*1.08), k*.5);
g = mix(g, col*(.34+1.75*lum), k*.6);
float same = step(abs(sa-sb), .4);
float line = 1.-smoothstep(6.6,8.2,d);
float seam = 1.-smoothstep(1.7,2.9,d);
float glow = exp(-max(0.,d-2.)/21.);
float own = step(.5, k + uA[a].z);
g = mix(g, col*1.05, own*(1.-same*.86)*max(line, glow*.6));
g = mix(g, vec3(1.), (1.-own)*line*smoothstep(2.6,3.4,d)*.42*step(.45, fract((q.x-q.y)/26.)));
g = mix(g, lin(52.,48.,44.), seam*max(own, step(.5,sb))*(1.-same)*.75);
g += uCol[a]*uA[a].w*(.16+.1*sin(uTime*5.));
float front = exp(-pow((away-uFrom[a].z)/13., 2.))*step(uFrom[a].z, 1500.);
g = mix(g, vec3(1.), front*.85);

// rock, sand, roads
vec3 rock = mix(lin(150.,132.,108.), lin(196.,176.,142.), smoothstep(.3,.7,vnoise(vec2(q.x*.05+q.y*.05, vP.y*.22))));
g = mix(g, rock, smoothstep(.27,.42,steep));
float beach = m.x - 7. - big*20.;
vec3 sand = mix(lin(240.,220.,168.), lin(222.,196.,140.), fine*.6);
g = mix(sand, g, smoothstep(-3.,5.,beach));
g = mix(lin(176.,150.,104.), g, smoothstep(-1.,5.,m.x));
float rd = m.z + (mid-.5)*1.6;
g = mix(g, lin(120.,98.,62.), smoothstep(-5.5,-1.5,rd)*.55);
g = mix(g, mix(lin(232.,212.,168.), lin(214.,188.,140.), fine), smoothstep(-1.6,.4,rd));

// rivers and lakes
float r = m.y + (mid-.5)*2.;
g = mix(g, lin(206.,184.,132.), smoothstep(-7.,-1.,r));
float wet = smoothstep(-1.,.8,r);
vec3 wa = mix(lin(116.,214.,214.), lin(38.,150.,190.), smoothstep(1.,9.,r));
float rip = vnoise(q*.12 + vec2(uTime*.5,uTime*.35)) * vnoise(q*.17 - vec2(uTime*.35,uTime*.6));
wa += smoothstep(.42,.52,rip)*.35;
wa = mix(wa, vec3(.95), smoothstep(2.6,.6,r)*smoothstep(-.5,.6,r)*.7);
g = mix(g, wa, wet);
totalEmissiveRadiance += wa*wet*.12*(1.-uNight*.7);

// clouds pass over
float cl = smoothstep(.5,.72, fbm(q*.0026 + vec2(uTime*.012, uTime*.006)));
g *= 1. - cl*.2;
diffuseColor.rgb = g;
`
      );
  };
  const land = new THREE.Mesh(geo, mat);
  land.receiveShadow = true;

  // ── the sea ─────────────────────────────────────────────────────────────
  const span = 9000;
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(span, span).rotateX(-Math.PI / 2).translate(f.W / 2, 0, f.H / 2),
    new THREE.ShaderMaterial({
      uniforms: { uTime, uFar: u.uFar, uSize: u.uSize, uNight: u.uNight, uHaze: { value: c('#cdeef2') }, uMidp: { value: new THREE.Vector2(f.W / 2, f.H / 2) }, uSpan: { value: Math.max(f.W, f.H) } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `
varying vec3 vP; uniform float uTime, uNight, uSpan; uniform sampler2D uFar; uniform vec2 uSize, uMidp; uniform vec3 uHaze;
${NOISE}
vec3 lin(float r, float g, float b){ return pow(vec3(r,g,b)/255., vec3(2.2)); }
void main(){
  vec2 q = vP.xz; vec2 uv = (q + ${PAD.toFixed(1)}) / uSize;
  vec2 cu = clamp(uv, .004, .996);
  float d = -texture2D(uFar, cu).x + length((uv-cu)*uSize);
  d += (fbm(q*.012+uTime*.02)-.5)*26.*smoothstep(4.,60.,d);
  vec3 col = mix(lin(150.,232.,220.), lin(70.,196.,208.), smoothstep(4.,52.,d));
  col = mix(col, lin(34.,146.,186.), smoothstep(40.,190.,d));
  col = mix(col, lin(24.,116.,164.), smoothstep(160.,620.,d));
  // light on the swell
  float s = vnoise(q*vec2(.022,.05) + vec2(uTime*.22, uTime*.1)) * vnoise(q*vec2(.03,.07) - vec2(uTime*.16, -uTime*.13));
  col += (smoothstep(.2,.55,s)-.35)*.05;
  col += smoothstep(.66,.72, vnoise(q*vec2(.045,.13)+uTime*.3)*vnoise(q*vec2(.06,.16)-uTime*.2))*.2*smoothstep(16.,60.,d);
  // surf: two lines that roll in, and a white seam where water meets land
  float n = vnoise(q*.05)*9.;
  float roll = fract((d + n)/30. + uTime*.13);
  float surf = smoothstep(.8,.9,roll)*(1.-smoothstep(.94,1.,roll))*(1.-smoothstep(20.,52.,d))*step(.34, vnoise(q*.09 + 3.));
  col = mix(col, vec3(1.), surf*.7);
  col = mix(col, vec3(1.), (1.-smoothstep(2.,6.,d + n*.25))*.85);
  col = mix(col, uHaze, smoothstep(.62, 1.9, distance(q, uMidp)/uSpan)*.75*step(q.y, uMidp.y) );
  col = mix(col, col*vec3(.2,.3,.56), uNight);
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    })
  );
  return { land, sea, u, dispose: () => [maps.far, maps.who, geo, mat, sea.geometry, sea.material].forEach((x) => x.dispose()) };
}
