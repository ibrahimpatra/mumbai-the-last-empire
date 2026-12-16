// The base city grid: ground, roads, generic buildings, parks, trees, street lamps.
import * as T from 'three';
import { PI, rnd } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { scene } from '../core/engine.js';
import { boxes } from '../core/state.js';
import { std, plane, bmats, dmats, nightFx } from './materials.js';

export const parks = [];
const trees = [];
// Blocks that a landmark module wants to build itself: key "i,j,ox,oz"
export const reserved = new Set();
export const reserve = (i, j, ox, oz) => reserved.add(`${i},${j},${ox},${oz}`);

export const sea = plane(3000, 3000, 0x1d6fa5, -1560, -0.4, W / 2);
sea.material.roughness = 0.15;

export function buildCity() {
  plane(W + 160, W + 160, 0x4f7a3a, W / 2 + 10, -0.02, W / 2);
  plane(60, W + 160, 0xd8c48a, -30, 0, W / 2);  // beach
  plane(W, W, 0x3b3d42, W / 2, 0.02, W / 2);    // asphalt

  // dashed lane markings
  const dash = document.createElement('canvas'); dash.width = 4; dash.height = 32;
  const dc = dash.getContext('2d'); dc.fillStyle = '#f2d24b'; dc.fillRect(0, 0, 4, 16);
  const dtex = new T.CanvasTexture(dash); dtex.wrapT = dtex.wrapS = T.RepeatWrapping; dtex.repeat.set(1, W / 8);
  const lineM = new T.MeshBasicMaterial({ map: dtex, transparent: true });
  for (let k = 0; k <= N; k++) {
    const g = new T.PlaneGeometry(0.6, W); g.rotateX(-PI / 2);
    const a = new T.Mesh(g, lineM), b = a.clone();
    a.position.set(k * P, 0.05, W / 2); b.rotation.y = PI / 2; b.position.set(W / 2, 0.05, k * P);
    scene.add(a, b);
  }

  const padM = std(0x9a9a92, 1);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = i * P + P / 2, cz = j * P + P / 2;
    const pad = new T.Mesh(new T.BoxGeometry(56, 0.06, 56), padM);
    pad.position.set(cx, 0.03, cz); pad.receiveShadow = true; pad.matrixAutoUpdate = false; pad.updateMatrix(); scene.add(pad);
    for (const ox of [-14, 14]) for (const oz of [-14, 14]) {
      const x = cx + ox, z = cz + oz;
      // Always consume the same random numbers so the skyline never changes when landmarks are added.
      const rPark = rnd();
      const park = rPark < 0.14;
      if (park) {
        const tt = [];
        for (let t = 0; t < 6; t++) tt.push([x + (rnd() - 0.5) * 18, z + (rnd() - 0.5) * 18, 0.8 + rnd() * 0.7]);
        if (!reserved.has(`${i},${j},${ox},${oz}`)) { parks.push([x, z]); trees.push(...tt); }
        continue;
      }
      const w = 17 + rnd() * 6, d = 17 + rnd() * 6;
      const h0 = 14 + rnd() * rnd() * 85 * (1.1 - (j / N) * 0.6);
      const mi = Math.floor(rnd() * 5);
      if (reserved.has(`${i},${j},${ox},${oz}`)) continue;
      const h = i === 0 && ox < 0 ? Math.min(h0, 36) : h0;
      const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / 9, (uv.getY(k) * h) / 9);
      const m = new T.Mesh(g, bmats[mi]);
      m.position.set(x, h / 2 + 0.3, z); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
      if (i === 0 && ox < 0) {  // Art Deco setbacks along Marine Drive
        m.material = dmats[(j + i) % 5];
        for (const [s, hh] of [[0.78, 5], [0.5, 4]]) {
          const c = new T.Mesh(new T.BoxGeometry(w * s, hh, d * s), dmats[(j + 1) % 5]);
          c.position.set(x, h + 0.3 + (s > 0.6 ? 2.5 : 7), z); c.castShadow = true; scene.add(c);
        }
      }
      boxes.push({ x, z, hw: w / 2, hd: d / 2 });
    }
  }

  // trees (instanced = one draw call)
  const tm = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 3, 6), std(0x5a3d25), trees.length);
  const cm = new T.InstancedMesh(new T.ConeGeometry(2.2, 6, 7), std(0x2f6b34), trees.length);
  const o = new T.Object3D();
  trees.forEach((t, i) => {
    o.position.set(t[0], 1.8, t[1]); o.scale.setScalar(t[2]); o.updateMatrix(); tm.setMatrixAt(i, o.matrix);
    o.position.y = 5.2 * t[2]; o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  });
  tm.castShadow = cm.castShadow = true; tm.frustumCulled = cm.frustumCulled = false; scene.add(tm, cm);

  // street lamps
  const lampN = (N + 1) * (N + 1);
  const lp = new T.InstancedMesh(new T.CylinderGeometry(0.12, 0.15, 9, 6), std(0x333333), lampN);
  const lh = new T.InstancedMesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ color: 0x888888 }), lampN);
  const o3 = new T.Object3D();
  for (let k = 0; k <= N; k++) for (let l = 0; l <= N; l++) {
    const i = k * (N + 1) + l;
    o3.position.set(k * P + 8, 4.5, l * P + 8); o3.updateMatrix(); lp.setMatrixAt(i, o3.matrix);
    o3.position.y = 9.2; o3.updateMatrix(); lh.setMatrixAt(i, o3.matrix);
  }
  lp.frustumCulled = lh.frustumCulled = false;
  scene.add(lp, lh);
  nightFx.lampMats.push(lh.material);
}
