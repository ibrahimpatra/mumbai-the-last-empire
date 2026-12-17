// CRAWFORD BAZAAR: a pedestrian market street filling block (2,1). Covered stalls with striped awnings,
// goods, string lights that glow at night, shop-fronts behind, vendors and a slow shopping crowd.
import * as T from 'three';
import { PI, rnd } from '../core/util.js';
import { P } from '../core/config.js';
import { scene } from '../core/engine.js';
import { boxes, pois } from '../core/state.js';
import { std, neonMat, nightFx, bmats, dmats } from './materials.js';
import { reserve } from './city.js';
import { makePerson } from '../characters/people.js';
import { SKINS } from '../characters/rig.js';
import { animate } from '../characters/animator.js';

const BI = 2, BJ = 1, CX = BI * P + P / 2, CZ = BJ * P + P / 2, Z0 = CZ - 28, Z1 = CZ + 28;
export const BAZAAR = { x: CX, z: CZ };
export function reserveBazaar() { for (const ox of [-14, 14]) for (const oz of [-14, 14]) reserve(BI, BJ, ox, oz); }

const box = (w, h, d, mat, x, y, z, solid = false, shadow = true) => {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; scene.add(m);
  if (solid) boxes.push({ x, z, hw: w / 2, hd: d / 2 }); return m;
};
function label(text, color, bg, w, h, x, y, z, ry) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = color; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
  g.font = 'bold 54px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, 256, 68);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}

export function buildBazaar() {
  // paved walkway (terracotta tiles) + side lanes
  const tc = document.createElement('canvas'); tc.width = tc.height = 64; const tg = tc.getContext('2d');
  tg.fillStyle = '#b4623e'; tg.fillRect(0, 0, 64, 64); tg.strokeStyle = '#8c4a2e'; tg.lineWidth = 2;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) tg.strokeRect(i * 16, j * 16, 16, 16);
  const tt = new T.CanvasTexture(tc); tt.wrapS = tt.wrapT = T.RepeatWrapping; tt.repeat.set(3, 22);
  const walk = new T.Mesh(new T.PlaneGeometry(12, 56), new T.MeshStandardMaterial({ map: tt, roughness: 0.9 })); walk.rotation.x = -PI / 2; walk.position.set(CX, 0.1, CZ); walk.receiveShadow = true; scene.add(walk);

  const cols = [0xd9381e, 0xf2a900, 0x1f8a70, 0x2a5bd7, 0xc2185b, 0xff7043, 0x7b1fa2, 0x00897b];
  const goods = [0xe53935, 0xfb8c00, 0xfdd835, 0x43a047, 0x8e24aa, 0xf4511e];
  const stalls = [], vendors = [];
  const poleM = std(0x5d4037, 0.8), woodM = std(0x8d6e63, 0.9);
  let n = 0;
  for (const side of [-1, 1]) for (let k = 0; k < 8; k++) {
    const sx = CX + side * 7.2, sz = Z0 + 3.2 + k * 6.6, col = cols[(k + (side > 0 ? 3 : 0)) % cols.length];
    // counter (long axis along z, customer side faces the walkway) + poles + striped awning
    box(1.4, 1.0, 3.8, woodM, sx, 0.5, sz, true);
    for (const pz of [-1.9, 1.9]) for (const px of [-0.6, -side * 1.9 + 0]) box(0.12, 3.0, 0.12, poleM, sx + (px === -0.6 ? -side * 1.5 : side * 0.7), 1.5, sz + pz, false, false);
    const aw = new T.Mesh(new T.BoxGeometry(3.6, 0.1, 4.4), std(col, 0.9)); aw.position.set(sx - side * 0.5, 3.1, sz); aw.rotation.z = side * 0.14; aw.castShadow = true; scene.add(aw);
    box(0.05, 0.35, 4.4, std(0xffffff, 0.9), sx - side * 2.3, 2.85, sz, false, false);
    for (let g = 0; g < 5; g++) {   // goods: fruit / cloth rolls / spice cones
      const gm = std(goods[(k + g + (side > 0 ? 2 : 0)) % goods.length], 0.7), r = rnd();
      const geo = r < 0.4 ? new T.SphereGeometry(0.28, 8, 6) : r < 0.7 ? new T.CylinderGeometry(0.18, 0.18, 0.7, 8) : new T.ConeGeometry(0.32, 0.5, 8);
      const m = new T.Mesh(geo, gm); m.position.set(sx - side * 0.1, 1.28, sz - 1.4 + g * 0.7); if (r >= 0.4 && r < 0.7) m.rotation.x = PI / 2; m.castShadow = true; scene.add(m);
    }
    box(0.7, 0.6, 0.7, woodM, sx + side * 1.2, 0.3, sz + 2.4, true);   // crate
    stalls.push({ sx, sz, side });
    if (n++ % 2 === 0) {
      const v = makePerson('npc', { seed: 300 + n, shirt: cols[(n * 3) % 8], pants: 0x333333, hair: 0x151515, skin: SKINS[n % SKINS.length] });
      v.root.position.set(sx + side * 1.2, 0.1, sz); v.root.rotation.y = side > 0 ? -PI / 2 : PI / 2; scene.add(v.root); vendors.push(v);
    }
  }
  // shop-fronts behind the stalls (windows lit at night)
  for (const side of [-1, 1]) {
    const w = 9, d = 54, x = CX + side * 20.5, h = 11;
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * d) / 9, (uv.getY(i) * h) / 9);
    const m = new T.Mesh(g, dmats[(side > 0 ? 1 : 3)]); m.position.set(x, h / 2 + 0.2, CZ); m.castShadow = m.receiveShadow = true; scene.add(m);
    boxes.push({ x, z: CZ, hw: w / 2, hd: d / 2 });
    for (let k = 0; k < 8; k++) box(0.3, 2.6, 4.2, std(cols[(k + 2) % 8], 0.8), x - side * (w / 2 + 0.1), 1.5, Z0 + 3.2 + k * 6.6 + 1.2, false, false);   // roller-shutter shops
    // balconies
    for (let f = 0; f < 2; f++) for (let k = 0; k < 8; k++) box(1.0, 0.15, 4, std(0x6d4c41), x - side * (w / 2 + 0.5), 4.6 + f * 3.2, Z0 + 3.2 + k * 6.6 + 1.2, false, false);
  }
  // end arches
  for (const zz of [Z0 - 1, Z1 + 1]) {
    box(1, 7.5, 1, std(0xe0c9a3, 0.8), CX - 6.4, 3.75, zz, true); box(1, 7.5, 1, std(0xe0c9a3, 0.8), CX + 6.4, 3.75, zz, true);
    box(14.2, 1.6, 1.1, std(0xe0c9a3, 0.8), CX, 7.4, zz, false);
    label('CRAWFORD BAZAAR', '#ffd24a', '#5a1a14', 9, 2.2, CX, 7.4, zz + (zz < CZ ? -0.6 : 0.6), zz < CZ ? PI : 0);
  }
  // string lights (warm bulbs) zig-zagging across the walkway + hanging pennant flags
  const bulbs = []; for (let k = 0; k < 18; k++) { const z = Z0 + 2 + k * 3.1; for (let s = 0; s <= 8; s++) bulbs.push([CX - 7 + s * 1.75, 5.6 - Math.sin((s / 8) * PI) * 0.9, z]); }
  const bm = neonMat(0xffc866), bi = new T.InstancedMesh(new T.SphereGeometry(0.12, 6, 4), bm, bulbs.length), o = new T.Object3D();
  bulbs.forEach((b, i) => { o.position.set(...b); o.updateMatrix(); bi.setMatrixAt(i, o.matrix); }); bi.frustumCulled = false; scene.add(bi);
  const flags = new T.InstancedMesh(new T.ConeGeometry(0.22, 0.6, 3), new T.MeshBasicMaterial({ color: 0xffffff }), 160); const fc = new T.Color();
  for (let i = 0; i < 160; i++) { o.position.set(CX - 6.4 + (i % 8) * 1.8, 6.2, Z0 + 2 + Math.floor(i / 8) * 2.7); o.rotation.set(PI, 0, 0); o.updateMatrix(); flags.setMatrixAt(i, o.matrix); fc.setHex(cols[i % 8]); flags.setColorAt(i, fc); }
  flags.frustumCulled = false; scene.add(flags);
  const glow = new T.PointLight(0xffc27a, 0, 55, 1.3); glow.position.set(CX, 5, CZ); scene.add(glow);

  // shoppers pacing the walkway
  const shoppers = [];
  for (let i = 0; i < 9; i++) {
    const c = makePerson('npc', { seed: 400 + i, shirt: cols[i % 8], pants: 0x2b2f3a, hair: 0x151515, skin: SKINS[i % SKINS.length], female: i % 3 === 0 });
    scene.add(c.root); shoppers.push({ c, z: Z0 + 4 + rnd() * 48, d: rnd() < 0.5 ? 1 : -1, x: CX + (rnd() - 0.5) * 8, sp: 0.9 + rnd() * 0.5, w: 0 });
  }
  pois.push({ x: CX, z: CZ, c: '#ffb74d', l: 'Crawford Bazaar' });

  return {
    update(dt, now, px, pz, nf) {
      const near = Math.hypot(px - CX, pz - CZ) < 85;
      glow.intensity = near ? nf * 2.2 : 0;
      for (const s of shoppers) {
        s.c.root.visible = near; if (!near) continue;
        s.w -= dt; let v = s.w > 0 ? 0 : s.sp;
        if (s.w <= 0 && Math.random() < dt * 0.15) s.w = 1.5 + Math.random() * 3;
        s.z += s.d * v * dt; if (s.z > Z1 - 2) s.d = -1; if (s.z < Z0 + 2) s.d = 1;
        s.c.root.position.set(s.x, 0.1, s.z); s.c.root.rotation.y = s.d > 0 ? 0 : PI;
        animate(s.c, dt, v, false, false, 0);
      }
      for (const v of vendors) { v.root.visible = near; if (near) animate(v, dt, 0, false, false, 0); }
    },
  };
}
