// Shared materials and tiny mesh helpers for the world.
import * as T from 'three';
import { PI, rnd } from '../core/util.js';
import { scene } from '../core/engine.js';

export const std = (c, r = 0.85) => new T.MeshStandardMaterial({ color: c, roughness: r });

export const plane = (w, d, c, x, y, z) => {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), std(c, 1));
  m.rotation.x = -PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  scene.add(m);
  return m;
};

// Things the sky module switches on at night.
export const nightFx = {
  winMats: [],   // building materials with lit-window emissive maps
  lampMats: [],  // MeshBasicMaterials that glow warmer at night (street lamps, necklace)
  neon: [],      // {mat, color}: always-bright signs that get brighter at night
};

// Window texture (day) + emissive texture (night). Random lit windows.
const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 64; return c; };
const dm = mk(), em = mk(), dx = dm.getContext('2d'), ex = em.getContext('2d');
dx.fillStyle = '#d9d2c4'; dx.fillRect(0, 0, 64, 64);
ex.fillStyle = '#000'; ex.fillRect(0, 0, 64, 64);
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
  const lit = rnd() > 0.25;
  dx.fillStyle = '#2b3c52'; dx.fillRect(i * 16 + 3, j * 16 + 4, 10, 9);
  if (lit) { ex.fillStyle = '#ffd98a'; ex.fillRect(i * 16 + 3, j * 16 + 4, 10, 9); }
}
export const wt = new T.CanvasTexture(dm);
export const et = new T.CanvasTexture(em);
[wt, et].forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; });

const winMat = (c) => {
  const m = new T.MeshStandardMaterial({ color: c, map: wt, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.8 });
  nightFx.winMats.push(m);
  return m;
};
export const bmats = [0xb59f84, 0x8c9aa8, 0xb7806a, 0x8d8f90, 0x73917f].map(winMat);   // modern towers
export const dmats = [0xcdb48a, 0xd49b7a, 0x95bda5, 0xcf8a9c, 0xc4b27a].map(winMat);   // Art Deco pastels

// A glowing sign / neon material. It stays visible in daylight, brighter at night.
export function neonMat(hex) {
  const m = new T.MeshBasicMaterial({ color: hex });
  nightFx.neon.push({ mat: m, color: new T.Color(hex) });
  return m;
}
