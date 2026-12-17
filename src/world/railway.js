// Railway: a straight line along the north edge of the city (z = -14) with a station and a high-speed train
// that arrives, stops at the platform, then leaves into the tunnel portal at the far end and re-appears at the start.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PI, clamp } from '../core/util.js';
import { scene } from '../core/engine.js';
import { std } from './materials.js';
import { pois } from '../core/state.js';

const base = import.meta.env.BASE_URL, TZ = -14, X0 = -30, X1 = 596, STOP = 300, GAUGE = 3.0;
let parts = null;

export async function loadRailway() {
  const L = new GLTFLoader();
  const names = { front: 'hs_front', wagon: 'hs_wagon', track: 'track_straight' };
  const out = {};
  await Promise.all(Object.entries(names).map(async ([k, f]) => {
    try { out[k] = (await L.loadAsync(base + 'assets/trains/' + f + '.glb')).scene; } catch (e) { console.warn('[assets] train', f, e); }
  }));
  if (out.front && out.wagon && out.track) parts = out;
}

// fit a model: long axis along +X, bottom on y=0, centred; returns {g, len, wid}
function fit(src, scale) {
  const h = new T.Group(), inner = src.clone(true); h.add(inner);
  let b = new T.Box3().setFromObject(h), s = b.getSize(new T.Vector3());
  if (s.z > s.x) { inner.rotation.y = PI / 2; h.updateMatrixWorld(true); b = new T.Box3().setFromObject(h); s = b.getSize(new T.Vector3()); }
  const c = b.getCenter(new T.Vector3()); inner.position.set(-c.x, -b.min.y, -c.z);
  const w = new T.Group(); w.add(h); w.scale.setScalar(scale);
  w.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { g: w, len: s.x * scale, wid: s.z * scale, hgt: s.y * scale };
}

export function buildRailway() {
  const noop = { update() {} };
  if (!parts) return noop;
  const tmp = fit(parts.wagon, 1), scale = 3.0 / tmp.wid;   // train ~3 m wide
  // track
  const t0 = fit(parts.track, scale), step = t0.len;
  const nT = Math.ceil((X1 - X0) / step);
  for (let i = 0; i < nT; i++) { const t = i ? fit(parts.track, scale) : t0; t.g.position.set(X0 + step * (i + 0.5), 0.05, TZ); scene.add(t.g); }
  // train: head + 4 wagons, head points +X (flip if the model's nose faces the other way)
  const front = fit(parts.front, scale), cars = [front]; for (let i = 0; i < 4; i++) cars.push(fit(parts.wagon, scale));
  const gap = 0.4, total = cars.reduce((a, c) => a + c.len + gap, 0);
  const train = new T.Group(); scene.add(train);
  let off = 0; cars.forEach((c, i) => { off += c.len / 2; c.g.position.set(-off, 0.1, 0); off += c.len / 2 + gap; train.add(c.g); });
  if (front.g.userData) { /* nose orientation is checked visually; flip with FLIP below */ }
  // station platform with canopy, signs, benches
  const plat = (w, h, d, m, x, y, z) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; scene.add(b); return b; };
  plat(90, 1.0, 5, std(0x9a9a94, 0.9), STOP, 0.5, TZ - 5.5);
  plat(90, 0.15, 5.4, std(0xf2c94c, 0.8), STOP, 1.02, TZ - 3.1).scale.z = 0.05;
  for (let i = 0; i < 10; i++) plat(0.3, 4.5, 0.3, std(0x37474f), STOP - 40 + i * 9, 3.2, TZ - 7);
  plat(92, 0.3, 6.4, std(0xb71c1c, 0.8), STOP, 5.6, TZ - 5.6);
  for (let i = 0; i < 5; i++) plat(2.2, 0.5, 0.6, std(0x5d4037), STOP - 30 + i * 15, 1.5, TZ - 6.5);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#0d47a1'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = 'bold 46px Georgia'; g.textAlign = 'center'; g.fillText('MUMBAI CENTRAL', 256, 62);
  const sgn = new T.Mesh(new T.PlaneGeometry(8, 1.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv) })); sgn.position.set(STOP, 4.2, TZ - 3.1); scene.add(sgn);
  const sg2 = sgn.clone(); sg2.position.z = TZ - 8.1; sg2.rotation.y = PI; scene.add(sg2);
  // tunnel portals
  for (const x of [X0 - 6, X1 + 6]) { plat(10, 9, 22, std(0x6e6a62, 0.95), x, 4.5, TZ); }
  pois.push({ x: STOP, z: TZ - 5, c: '#4aa8ff', l: 'Mumbai Central Stn' });

  let x = X0 - total - 5, v = 0, dwell = 0, stopped = false;
  if (location.search.includes('trainnear')) x = STOP + total / 2 - 60;
  const stopHead = STOP + total / 2;   // head position when the train is centred on the platform
  return {
    update(dt) {
      const d = stopHead - x, cruise = 34;
      let target = cruise;
      if (!stopped && d > 0 && d < 140) target = clamp(Math.sqrt(2 * 5 * Math.max(d, 0)), 0.5, cruise);
      if (!stopped && d <= 0.4) { stopped = true; dwell = 12; }
      if (stopped) { target = 0; dwell -= dt; if (dwell <= 0) { target = cruise; if (v > 6) stopped = false, dwell = 0, x += 1; } }
      v += clamp(target - v, -5 * dt, 3.2 * dt); x += v * dt;
      if (x - total > X1 + 15) { x = X0 - total - 5; v = 0; stopped = false; }
      train.position.set(x, 0, TZ);
      let hx = x; for (const c of cars) { const cx = hx - c.len / 2; c.g.visible = cx > X0 - 2 && cx < X1 + 2; hx -= c.len + gap; }
    },
  };
}
