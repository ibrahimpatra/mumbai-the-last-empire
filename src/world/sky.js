// Day/night cycle: sky colour, sun, moon, lamps, lit windows, neon.
import * as T from 'three';
import { PI, clamp, lerp } from '../core/util.js';
import { P } from '../core/config.js';
import { scene, cam, hemi, moon, pool, sun, sunMesh, bgCol } from '../core/engine.js';
import { nightFx } from './materials.js';

const cN = new T.Color(0x101a30), cD = new T.Color(0x5ea3e2), cO = new T.Color(0xe2a06a);
const col = new T.Color(), sd = new T.Vector3(), tmp = new T.Color();
export const sky = { night: 0 };
const extra = [];  // extra callbacks(night) from districts, e.g. car headlights
export const onNight = (fn) => extra.push(fn);

export function updateSky(h, tg) {
  const a = ((h - 6) / 12) * PI, sh = Math.sin(a);
  sd.set(Math.cos(a), sh, 0.35).normalize();
  const df = clamp((sh + 0.1) / 0.5, 0, 1), ss = Math.exp(-Math.pow(sh / 0.22, 2));
  const nf = (sky.night = clamp(1 - (sh + 0.05) / 0.25, 0, 1));
  col.copy(cN).lerp(cD, df).lerp(cO, ss * 0.65);
  bgCol.copy(col).convertLinearToSRGB(); scene.background = bgCol; scene.fog.color.copy(col);
  sun.intensity = Math.max(0, sh) * (df > 0.55 ? 0.96 : 0.78);
  sun.color.setRGB(1, lerp(1, 0.62, ss), lerp(1, 0.35, ss));
  hemi.intensity = 0.18 + 0.22 * df;
  hemi.color.setHex(df > 0.3 ? 0xbfd8ff : 0x7088c8);
  moon.intensity = nf * 0.52;
  scene.fog.near = lerp(380, 95, nf);
  scene.fog.far = lerp(2300, 900, nf);
  {
    const k0 = Math.floor((tg.x - 8) / P), l0 = Math.floor((tg.z - 8) / P);
    pool.forEach((p, i) => { p.position.set((k0 + (i % 2)) * P + 8, 8.5, (l0 - 1 + Math.floor(i / 2)) * P + 8); p.intensity = nf * 2.4; });
  }
  sun.position.copy(tg).addScaledVector(sd, 150); sun.target.position.copy(tg);
  sunMesh.position.copy(cam.position).addScaledVector(sd, 1000);
  sunMesh.visible = sh > -0.06;
  sunMesh.material.color.setRGB(1, lerp(0.9, 0.5, ss), lerp(0.7, 0.2, ss));
  nightFx.winMats.forEach((m) => (m.emissiveIntensity = nf * 2.6));
  tmp.setRGB(lerp(0.5, 1, nf), lerp(0.5, 0.9, nf), lerp(0.5, 0.6, nf));
  nightFx.lampMats.forEach((m) => m.color.copy(tmp));
  nightFx.neon.forEach((n) => m_neon(n, nf));
  extra.forEach((fn) => fn(nf));
}
function m_neon(n, nf) { n.mat.color.copy(n.color).multiplyScalar(lerp(0.55, 1.15, nf)); }
