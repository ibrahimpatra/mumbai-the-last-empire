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
export const bmats = [0xe8d9c0, 0xb8c4d0, 0xd9a98f, 0xc7c7c7, 0x9fb6a5].map(winMat);   // modern towers
export const dmats = [0xf3e3c3, 0xf6c7a8, 0xbfe3d0, 0xf2b8c6, 0xe9dba5].map(winMat);   // Art Deco pastels

// A glowing sign / neon material. It stays visible in daylight, brighter at night.
export function neonMat(hex) {
  const m = new T.MeshBasicMaterial({ color: hex });
  nightFx.neon.push({ mat: m, color: new T.Color(hex) });
  return m;
}
