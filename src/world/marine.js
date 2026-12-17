// Marine Drive: promenade, sea wall, tetrapods, Queen's Necklace lamps, palms, benches.
import * as T from 'three';
import { rnd } from '../core/util.js';
import { W } from '../core/config.js';
import { scene } from '../core/engine.js';
import { seats } from '../core/state.js';
import { std, plane, nightFx } from './materials.js';
import { registerObstacle } from './collision.js';

export let sea2;

export function buildMarine() {
  plane(10, W, 0xb9b4a8, -6, 0.03, W / 2);
  const sw = new T.Mesh(new T.BoxGeometry(1.2, 1.1, W), std(0xcfcac0, 0.9));
  sw.position.set(-12, 0.55, W / 2); sw.castShadow = sw.receiveShadow = true; scene.add(sw);
  registerObstacle(-12, W / 2, 0.8, W / 2, 'marine-seawall');
  sea2 = plane(2000, W + 400, 0x1d6fa5, -1016, 0.06, W / 2);
  sea2.material.roughness = 0.15;

  // tetrapods (instanced)
  {
    const n = 150, tp = new T.InstancedMesh(new T.OctahedronGeometry(1.2), std(0x8d8a84, 1), n), o = new T.Object3D();
    for (let i = 0; i < n; i++) {
      o.position.set(-14.5 - rnd() * 5, 0.3, rnd() * W);
      o.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      o.scale.setScalar(0.8 + rnd() * 0.6);
      o.updateMatrix(); tp.setMatrixAt(i, o.matrix);
    }
    tp.castShadow = true; tp.frustumCulled = false; scene.add(tp);
  }

  // necklace lamps + palms
  const nz = Math.floor(W / 12);
  const nk = new T.InstancedMesh(new T.SphereGeometry(0.45, 8, 6), new T.MeshBasicMaterial({ color: 0x888888 }), nz);
  const np = new T.InstancedMesh(new T.CylinderGeometry(0.08, 0.1, 4.2, 5), std(0x333333), nz);
  const pt = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.3, 7, 6), std(0x7a5a3a), nz);
  const pc = new T.InstancedMesh(new T.SphereGeometry(1.8, 8, 6), std(0x2e7d32), nz);
  const o4 = new T.Object3D();
  for (let i = 0; i < nz; i++) {
    const z = 6 + i * 12;
    o4.position.set(-10.5, 2.1, z); o4.updateMatrix(); np.setMatrixAt(i, o4.matrix);
    o4.position.y = 4.4; o4.updateMatrix(); nk.setMatrixAt(i, o4.matrix);
    o4.position.set(-2.5, 3.5, z + 6); o4.updateMatrix(); pt.setMatrixAt(i, o4.matrix);
    o4.position.y = 7.2; o4.scale.set(1.3, 0.45, 1.3); o4.updateMatrix(); pc.setMatrixAt(i, o4.matrix);
    o4.scale.set(1, 1, 1);
  }
  [np, nk, pt, pc].forEach((m) => (m.frustumCulled = false));
  pt.castShadow = pc.castShadow = true;
  scene.add(np, nk, pt, pc);
  nightFx.lampMats.push(nk.material);

  // benches facing the sea, one every 36 m
  const bm = std(0x6b4a2b, 0.8), legM = std(0x2a2a2a, 0.6);
  const bn = Math.floor(W / 36);
  const seat = new T.InstancedMesh(new T.BoxGeometry(0.7, 0.08, 2), bm, bn);
  const back = new T.InstancedMesh(new T.BoxGeometry(0.08, 0.55, 2), bm, bn);
  const legs = new T.InstancedMesh(new T.BoxGeometry(0.55, 0.4, 1.8), legM, bn);
  const o5 = new T.Object3D();
  for (let i = 0; i < bn; i++) {
    const z = 18 + i * 36;
    o5.position.set(-8.5, 0.42, z); o5.updateMatrix(); seat.setMatrixAt(i, o5.matrix);
    o5.position.set(-8.15, 0.72, z); o5.updateMatrix(); back.setMatrixAt(i, o5.matrix);
    o5.position.set(-8.5, 0.2, z); o5.updateMatrix(); legs.setMatrixAt(i, o5.matrix);
    seats.push({ x: -8.5, z, yaw: -Math.PI / 2, y: 0.02, name: 'bench' });
    registerObstacle(-8.5, z, 0.5, 1.15, 'promenade-bench');
  }
  [seat, back, legs].forEach((m) => { m.frustumCulled = false; m.castShadow = true; });
  scene.add(seat, back, legs);
}
