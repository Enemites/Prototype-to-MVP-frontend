// PLATFORM · Spatial: what grows and stands on the land by itself.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry } from '../terrain';

/** Paint a part and make its lower side darker, so it sits in its own shade. */
export function tint(geo, hex, { low = 0.72, top = null, from = null, to = null } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  g.computeBoundingBox();
  const a = from ?? g.boundingBox.min.y;
  const b = to ?? g.boundingBox.max.y;
  const base = new THREE.Color(hex);
  const hi = new THREE.Color(top ?? hex);
  const p = g.attributes.position;
  const out = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, Math.min(1, (p.getY(i) - a) / (b - a || 1)));
    c.copy(base).lerp(hi, t).multiplyScalar(low + (1 - low) * t);
    out.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  return g;
}

function pineGeo() {
  const parts = [tint(new THREE.CylinderGeometry(1.5, 2, 7, 5).translate(0, 3, 0), '#7a5236')];
  [[11.5, 15, 5, '#1f6b4b', '#2f8a58'], [9, 13.5, 14, '#287a50', '#43a062'], [6, 12, 23, '#33905a', '#6dbb6c']].forEach(([r, h, y, lo, hi], i) => parts.push(tint(new THREE.ConeGeometry(r, h, 7).rotateY(i * 0.5).translate(0, y + h / 2, 0), lo, { low: 0.62, top: hi })));
  return mergeGeometries(parts);
}
function oakGeo(rnd) {
  const parts = [tint(new THREE.CylinderGeometry(1.7, 2.4, 9, 5).translate(0, 4, 0), '#80573a')];
  for (const [x, y, z, r] of [[0, 17, 0, 10], [-6.5, 13, 3, 7.4], [6.4, 13.4, 1.6, 7.6], [1, 12.6, -6, 7]]) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    const p = g.attributes.position;
    const jig = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
      if (!jig.has(key)) jig.set(key, 0.9 + rnd() * 0.2);
      const s = jig.get(key);
      p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.86, p.getZ(i) * s);
    }
    g.computeVertexNormals();
    parts.push(tint(g.translate(x, y, z), '#4f9440', { low: 0.6, top: '#a6cf56', from: 6, to: 27 }));
  }
  return mergeGeometries(parts);
}

export function buildTrees(f, uTime) {
  const rnd = mulberry(99);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = `uniform float uTime;\n${sh.vertexShader}`.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float sway = sin(uTime*1.25 + instanceMatrix[3].x*.021 + instanceMatrix[3].z*.013);
      transformed.x += sway*position.y*.03; transformed.z += sway*position.y*.012;`
    );
  };
  const group = new THREE.Group();
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  for (const [kind, geo] of [['pine', pineGeo()], ['oak', oakGeo(rnd)]]) {
    const list = f.trees.filter((t) => t.kind === kind);
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => {
      const s = t.h * (kind === 'pine' ? 1 : 0.96);
      m.compose(new THREE.Vector3(t.x, f.heightAt(t.x, t.y) - 1, t.y), q.setFromAxisAngle(up, t.spin), new THREE.Vector3(s, s * (0.92 + t.tone * 0.22), s));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setHSL(0.27 + (t.tone - 0.5) * 0.05, 0.12, 0.86 + t.tone * 0.13));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

/** Folded, snow-tipped mountains that stand like walls between two areas. */
export function buildPeaks(f) {
  const parts = [];
  const tone = (hex) => new THREE.Color(hex);
  const SNOW = tone('#ffffff');
  const ICE = tone('#dbe8f3');
  const ROCK = [tone('#a79c93'), tone('#968b84'), tone('#b8ab9d')];
  const MOSS = tone('#7f9a55');
  for (const k of f.peaks) {
    const rnd = mulberry(k.seed);
    const R = k.size * 0.74;
    const H = k.size * 1.16;
    const N = 11;
    const L = 7;
    const base = f.heightAt(k.x, k.y) - 5;
    const fold = Array.from({ length: N }, (_, i) => (i % 2 ? 0.76 : 1.12) + (rnd() - 0.5) * 0.24);
    const lean = [(rnd() - 0.5) * R * 0.3, (rnd() - 0.5) * R * 0.2];
    const v = [];
    for (let l = 0; l <= L; l++) {
      const t = l / L;
      const row = [];
      for (let i = 0; i < N; i++) {
        const a = k.spin + (i / N) * Math.PI * 2 + (rnd() - 0.5) * 0.16;
        const r = R * (1 - t) ** 1.02 * (1 + (fold[i] - 1) * (1 - Math.abs(t - 0.35) * 0.9)) * (1 + (rnd() - 0.5) * 0.1);
        const x = k.x + Math.cos(a) * r + lean[0] * t;
        const z = k.y + Math.sin(a) * r + lean[1] * t;
        row.push(l === 0 ? [x, f.heightAt(x, z) - 6, z] : l === L ? [k.x + lean[0], base + H, k.y + lean[1]] : [x, base + H * t ** 0.94 + (rnd() - 0.5) * H * 0.07, z]);
      }
      v.push(row);
    }
    const pos = [];
    const col = [];
    const cap = 0.56 + rnd() * 0.08;
    const face = (a, b, c) => {
      pos.push(...a, ...b, ...c);
      const h = ((a[1] + b[1] + c[1]) / 3 - base) / H;
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      const lit = nx < 0;
      const j = rnd();
      const paint = H > 48 && h > cap + (j - 0.5) * 0.16 ? (lit ? SNOW : ICE) : h < 0.17 ? MOSS.clone().lerp(ROCK[1], h * 3) : ROCK[Math.floor(j * 3)];
      const shade = 0.8 + 0.2 * Math.min(1, h * 1.6);
      for (let n = 0; n < 3; n++) col.push(paint.r * shade, paint.g * shade, paint.b * shade);
    };
    for (let l = 0; l < L; l++)
      for (let i = 0; i < N; i++) {
        const n = (i + 1) % N;
        face(v[l][i], v[l + 1][i], v[l][n]);
        if (l < L - 1) face(v[l + 1][i], v[l + 1][n], v[l][n]);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    parts.push(g);
  }
  if (!parts.length) return new THREE.Group();
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildBridges(f) {
  const parts = [];
  for (const b of f.bridges) {
    const w = b.wide ? 17 : 12;
    const len = b.len + 22;
    const set = (g) => g.rotateY(-b.ang).translate(b.x, Math.max(9, f.heightAt(b.x, b.y) + 5), b.y);
    parts.push(set(tint(new THREE.BoxGeometry(len, 3, w).translate(0, 1.5, 0), '#c59a63', { low: 0.8 })));
    for (const s of [-1, 1]) {
      parts.push(set(tint(new THREE.BoxGeometry(len, 1.6, 1.6).translate(0, 7, (s * w) / 2), '#8d6238')));
      for (let i = 0; i <= 4; i++) parts.push(set(tint(new THREE.BoxGeometry(1.8, 6, 1.8).translate(-len / 2 + (len * i) / 4, 5, (s * w) / 2), '#8d6238')));
    }
    for (const s of [-0.28, 0.28]) parts.push(set(tint(new THREE.BoxGeometry(4, 14, w - 2).translate(len * s, -7, 0), '#9a8c7a')));
  }
  if (!parts.length) return new THREE.Group();
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
