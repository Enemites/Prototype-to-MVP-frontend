// PLATFORM · the abacus: every number of the world, countable at a glance.
//
// Twenty beads on a rod. The ones on the left are what is left; a red mark on
// the rail says where it becomes dangerous. While a choice is in the hand, the
// beads it would take slide a little and turn red, the ones it would bring turn
// green. It lies along the top edge of the screen, in its own camera (1 unit =
// 1 px), so it is always seen straight on.

import { THREE } from './stage';
import { PAINT, block, enamel, mesh, paint, turned, wood } from './matter';

const N = 20;
export const ROW = 27;
const PAD = 11;

export function abacusSize(w, h, n) {
  const row = h < 620 ? 23 : ROW;
  return { W: Math.min(w, 640), row, H: n * row + PAD * 2, wide: w > 680 };
}

export function createAbacus(stage, first) {
  const n = first.length;
  const scene = new THREE.Scene();
  scene.environment = stage.scene.environment;
  scene.environmentIntensity = 0.75;
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -400, 400);
  const sun = new THREE.DirectionalLight('#fff6ea', 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 512);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.5;
  sun.shadow.bias = -0.002;
  scene.add(sun, sun.target);
  const g = new THREE.Group();
  scene.add(g);

  // one unit of grain is far smaller than one px: the wood is modelled small and scaled up
  const K = 24;
  const frameMat = wood({ light: '#d3b48a', dark: '#a98256', ring: 0.8, seed: 5, bump: 0.02 });
  const wellMat = wood({ light: '#6b4a31', dark: '#472e1d', ring: 1.3, seed: 9, bump: 0.02 });
  const rodMat = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 1, roughness: 0.3 });
  const coat = {
    have: paint('#f6f3ea', { rough: 0.24, wear: 0.05 }), bad: paint('#dd3b22', { rough: 0.26, wear: 0.05 }), up: paint('#2fa35a', { rough: 0.26, wear: 0.05 }), down: paint('#e0482c', { rough: 0.26, wear: 0.05 }),
    off: wood({ light: '#8a6449', dark: '#664630', ring: 3, seed: 3, rough: 0.6 }), blue: paint(PAINT.blue, { rough: 0.26, wear: 0.05 }),
  };
  const markMat = enamel('#d2362a', { rough: 0.5, scratch: 0 });
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; void main(){ float k = u.y*u.y*smoothstep(0.,.03,u.x)*smoothstep(1.,.97,u.x); gl_FragColor = vec4(.05,.035,.02, .42*k); }' }));
  scene.add(under);

  let rows = [];
  let geo = null;
  let size = null;
  let items = first, ghost = null;
  const layout = (s) => {
    size = abacusSize(s.w, s.h, n);
    const { W, H, row, wide } = size;
    cam.left = 0; cam.right = s.w; cam.top = 0; cam.bottom = -s.h;
    cam.updateProjectionMatrix();
    const x0 = (s.w - W) / 2;
    sun.position.set(s.w / 2 - 160, 130, 300);
    sun.target.position.set(s.w / 2, -H / 2, 0);
    Object.assign(sun.shadow.camera, { left: -W / 2 - 30, right: W / 2 + 30, top: H, bottom: -H, near: 10, far: 700 });
    sun.shadow.camera.updateProjectionMatrix();
    for (const o of [...g.children]) { g.remove(o); o.geometry?.dispose(); }
    const lab = Math.round(Math.min(150, W * 0.34));
    size.lab = lab; size.x0 = x0;
    const board = mesh(block((W + (wide ? 0 : 60)) / K, (H + 30) / K, 14 / K, 0.42), frameMat);
    board.scale.setScalar(K);
    board.position.set(s.w / 2, -H / 2 + 15, -7);
    g.add(board);
    const wx = x0 + lab, ww = W - lab - 10;
    const well = mesh(block(ww / K, (H - PAD * 1.1) / K, 3 / K, 0.16), wellMat, { cast: false });
    well.scale.setScalar(K);
    well.position.set(wx + ww / 2, -H / 2 + 1, -0.6);
    g.add(well);
    // the walls of the well, so the beads sit inside something
    for (const [px, py, bw, bh] of [[wx + ww / 2, -PAD * 0.35, ww + 8, 4], [wx + ww / 2, -H + PAD * 0.6, ww + 8, 4], [wx - 2, -H / 2 + 1, 4, H - PAD], [wx + ww + 2, -H / 2 + 1, 4, H - PAD]]) {
      const b = mesh(block(bw / K, bh / K, 9 / K, 0.06), frameMat);
      b.scale.setScalar(K);
      b.position.set(px, py, 4);
      g.add(b);
    }
    under.scale.set(W + (wide ? 10 : 60), 22, 1);
    under.position.set(s.w / 2, -H - 11, -20);
    const pitch = (ww - 6) / (N + 2.6);
    const rx = pitch * 0.485, ry = row * 0.4;
    geo?.dispose();
    geo = turned([[ry * 0.3, -rx], [ry * 0.62, -rx * 0.96], [ry * 0.9, -rx * 0.55], [ry, 0], [ry * 0.9, rx * 0.55], [ry * 0.62, rx * 0.96], [ry * 0.3, rx]], 28).rotateZ(-Math.PI / 2);
    rows = items.map((m, i) => {
      const y = -PAD - row * (i + 0.5) + 1;
      const rod = mesh(new THREE.CylinderGeometry(1.5, 1.5, ww, 10).rotateZ(Math.PI / 2), rodMat);
      rod.position.set(wx + ww / 2, y, ry * 0.75);
      g.add(rod);
      const L = wx + 3 + pitch * 0.5, R = wx + ww - 3 - pitch * 0.5;
      if (m.danger != null) {
        const mark = mesh(block(3.4 / K, (row * 0.96) / K, 2 / K, 0.03), markMat, { cast: false });
        mark.scale.setScalar(K);
        mark.position.set(L + pitch * (m.danger * N - 0.5), y, 1.2);
        g.add(mark);
      }
      const beads = Array.from({ length: N }, (_, j) => {
        const b = mesh(geo, coat.have);
        b.position.set(0, y, ry * 0.75);
        g.add(b);
        return { b, x: null, to: 0, j, wait: 0 };
      });
      return { beads, L, R, pitch, y, id: m.id };
    });
    place(true);
  };
  const count = (h) => Math.round(Math.max(0, Math.min(1, h)) * N);
  function place(now = false) {
    rows.forEach((r, i) => {
      const m = items[i];
      const have = count(m.health);
      const then = ghost?.[m.id];
      let to = then == null ? have : count(then);
      // a small change is still a change
      if (then != null && to === have && Math.abs(then - m.health) > 0.004) to = Math.max(0, Math.min(N, have + Math.sign(then - m.health)));
      const end = then ?? m.health;
      const bad = m.danger != null && end <= m.danger + 0.001;
      r.beads.forEach((q) => {
        const j = q.j;
        const left = j < have;
        let x = left ? r.L + j * r.pitch : r.R - (N - 1 - j) * r.pitch;
        let c = left ? (m.coat ?? (bad ? 'bad' : 'have')) : 'off';
        if (to < have && j >= to && j < have) { c = 'down'; x += r.pitch * 0.62; }
        if (to > have && j >= have && j < to) { c = 'up'; x -= r.pitch * 0.62; }
        q.b.material = coat[c];
        if (q.x == null || now || stage.calm) { q.x = x; q.b.position.x = x; }
        if (Math.abs(q.to - x) > 0.01) q.wait = Math.abs(j - have) * 0.012;
        q.to = x;
      });
    });
    stage.wake();
  }
  const off = stage.tick((dt) => {
    let live = false;
    for (const r of rows) for (const q of r.beads) {
      if (Math.abs(q.to - q.x) < 0.05) { if (q.x !== q.to) { q.x = q.to; q.b.position.x = q.x; } continue; }
      live = true;
      if (q.wait > 0) { q.wait -= dt; continue; }
      q.x += (q.to - q.x) * (1 - Math.exp(-dt * 19));
      q.b.position.x = q.x;
      q.b.rotation.x += dt * 3 * Math.sign(q.to - q.x);
    }
    return live;
  });
  const overlay = { scene, cam, resize: layout };
  stage.overlays.push(overlay);
  return {
    set(next, g2) { items = next; ghost = g2 ?? null; if (size) place(); },
    get size() { return size; },
    remove() { off(); stage.overlays.splice(stage.overlays.indexOf(overlay), 1); geo?.dispose(); },
  };
}
