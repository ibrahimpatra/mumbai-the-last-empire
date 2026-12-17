// Real car models (GLB). Each is auto-fitted: forward = +Z, ~4.4 m long, wheels on the ground.
// applyCarModel(group, key) hides the placeholder box car in that group and mounts the model instead.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';

const base = import.meta.env.BASE_URL;
// flip: model's nose points -Z after the auto long-axis rotation; len: target length in metres
export const CARS = {
  gtr: { f: 'nissan_gtr', len: 4.7 }, mx180: { f: 'nissan_180mx', len: 4.4 }, challenger: { f: 'challenger', len: 5.0 },
  l200: { f: 'l200', len: 5.2 }, hatch: { f: 'hatchback', len: 3.9 }, convertible: { f: 'convertible', len: 4.4 },
  rx7: { f: 'mazda_rx7', len: 4.3 }, suv: { f: 'suv', len: 4.5 }, sports: { f: 'sports_car', len: 4.2 },
};
export const CAR_KEYS = Object.keys(CARS);
const cache = {};

export async function loadCarModels() {
  const loader = new GLTFLoader();
  await Promise.all(CAR_KEYS.map(async (k) => {
    try {
      const g = await loader.loadAsync(base + 'assets/vehicles/' + CARS[k].f + '.glb');
      const holder = new T.Group(); holder.add(g.scene);
      let box = new T.Box3().setFromObject(holder), s = box.getSize(new T.Vector3());
      if (s.x > s.z) { g.scene.rotation.y = Math.PI / 2; holder.updateMatrixWorld(true); box = new T.Box3().setFromObject(holder); s = box.getSize(new T.Vector3()); }
      const sc = CARS[k].len / s.z, c = box.getCenter(new T.Vector3());
      g.scene.position.set(-c.x, -box.min.y, -c.z); g.scene.scale.setScalar(1);
      holder.scale.setScalar(sc); if (CARS[k].flip) holder.rotation.y = Math.PI;
      const wrap = new T.Group(); wrap.add(holder);
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.metalness > 0.5) m.metalness = 0.5; }); } });
      cache[k] = wrap;
    } catch (e) { console.warn('[assets] car', k, e); }
  }));
}

export function applyCarModel(g, key) {
  const src = cache[key]; if (!src) return false;
  g.children.forEach((c) => { if (!c.userData.carmodel && (c.isMesh || c.type === 'Group')) c.visible = false; });   // hide the placeholder box car
  const old = g.children.find((c) => c.userData.carmodel); if (old) g.remove(old);
  const m = SkeletonUtils.clone(src); m.userData.carmodel = true; m.userData.key = key; g.add(m); g.userData.model = key; return true;
}
