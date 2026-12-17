// The base city grid: textured asphalt, distinct building plots, green parks,
// a readable street network, rooftop detail, trees and street lighting.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PI, rnd } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { scene } from '../core/engine.js';
import { boxes } from '../core/state.js';
import { std, plane, bmats, dmats, nightFx } from './materials.js';
import { buildAutoRickshaw, buildChaiCart, buildBestBusShelter } from './mumbai_street_assets.js';
import { registerObstacle } from './collision.js';
import { junction, LOTS, ROADS, hashAt } from './layout.js';
import { heightAt } from './terrain.js';

export const parks = [];
const trees = [];
const cityModels = [];
const cityProps = new Map();
const cityModelPaths = [
 'assets/buildings/citykit/low_building.glb','assets/buildings/citykit/low_wide.glb',
 'assets/buildings/citykit/large_building.glb','assets/buildings/citykit/skyscraper.glb',
 'assets/buildings/citypack/apartment_building.glb','assets/buildings/citypack/hotel_building.glb',
 'assets/buildings/citypack/town_house.glb','assets/buildings/citypack/bar.glb',
 'assets/buildings/big_building.glb','assets/buildings/large_building_a.glb',
 'assets/buildings/large_building_b.glb','assets/buildings/skyscraper.glb'
];
const cityPropPaths = ['assets/props/palm_trees.glb','assets/props/trees.glb','assets/props/traffic_light.glb'];
export async function loadCityModels() {
 const loader = new GLTFLoader();
 const allPaths = [...cityModelPaths, ...cityPropPaths];
 await Promise.all(allPaths.map(async path => { try {
  const model=(await loader.loadAsync(import.meta.env.BASE_URL+path)).scene;
  model.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(model), size=bounds.getSize(new T.Vector3()), center=bounds.getCenter(new T.Vector3());
  model.position.set(-center.x,-bounds.min.y,-center.z);
  model.traverse(o=>{if(o.isMesh){
   o.castShadow=!path.startsWith('assets/buildings/');o.receiveShadow=true;
   const mats=Array.isArray(o.material)?o.material:[o.material];
   mats.forEach(m=>{if(m && m.color){m.color.multiplyScalar(path.startsWith('assets/buildings/')?0.84:0.92);m.roughness=Math.max(m.roughness??0.8,0.62);m.metalness=Math.min(m.metalness??0,0.2);m.needsUpdate=true;}});
  }});
  const entry={model,size,path};
  if (path.startsWith('assets/props/')) cityProps.set(path.split('/').pop().replace('.glb',''),entry);
  else cityModels.push(entry);
 } catch(e){console.warn('[city] model unavailable',path,e);} }));
 console.info('[city] authored architecture loaded:',cityModels.length,'existing prop packs loaded:',[...cityProps.keys()].join(', '));
}

// Blocks that a landmark module wants to build itself: key "i,j,ox,oz"
export const reserved = new Set();
export const reserve = (i, j, ox, oz) => reserved.add(`${i},${j},${ox},${oz}`);

export const sea = plane(3000, 3000, 0x1d6fa5, -1560, -0.4, W / 2);
sea.material.roughness = 0.15;

function makeSurfaceTexture(base, flecks, count, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.12 + random() * 0.24;
    ctx.fillStyle = flecks[Math.floor(random() * flecks.length)];
    const w = 1 + random() * 3.5, h = 1 + random() * 3.5;
    ctx.fillRect(random() * 256, random() * 256, w, h);
  }
  ctx.globalAlpha = 1;
  const texture = new T.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.anisotropy = 8;
  texture.encoding = T.sRGBEncoding;
  return texture;
}

const asphaltMap = makeSurfaceTexture('#292e32', ['#41464a', '#1d2226', '#55585a'], 2600, 21);
asphaltMap.repeat.set(18, 18);
const concreteMap = makeSurfaceTexture('#666963', ['#85857b', '#4f5552', '#77796f'], 1100, 43);
const parkMap = makeSurfaceTexture('#315a38', ['#477448', '#24492e', '#63834b'], 1700, 89);
const asphaltMat = new T.MeshStandardMaterial({ map: asphaltMap, roughness: 0.97, metalness: 0.02 });
const concreteMat = new T.MeshStandardMaterial({ map: concreteMap, roughness: 1 });
const parkMat = new T.MeshStandardMaterial({ map: parkMap, roughness: 1 });
const roofMat = std(0x565a58, 0.96);
const tankMat = std(0x737a78, 0.78);
const acMat = std(0x4d5353, 0.9);

export function buildCity() {
  // ---- junctions: displaced from the logical grid so blocks differ in size and streets wander ----
  const J = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const q = junction(i, j); return new T.Vector3(q.x, heightAt(q.x, q.z), q.z); }));
  const roadMaterial = new T.MeshStandardMaterial({ map: asphaltMap, roughness: 0.97, metalness: 0.01 });
  const lineMaterial = new T.MeshBasicMaterial({ color: 0xd8cda9, transparent: true, opacity: 0.72, depthWrite: false });
  const dashes = [];

  // A road ribbon that follows the ground: sampled every ~8 m, with centre-line dashes.
  const roadStrip = (pts, width, markings) => {
    const samples = [];
    for (let s = 1; s < pts.length; s++) {
      const a = pts[s - 1], b = pts[s], len = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(2, Math.ceil(len / 8));
      for (let k = s === 1 ? 0 : 1; k <= steps; k++) { const t = k / steps; samples.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); }
    }
    const pos = [], uv = [], idx = []; let run = 0;
    samples.forEach((p, k) => {
      const a = samples[Math.max(0, k - 1)], b = samples[Math.min(samples.length - 1, k + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, y = heightAt(p.x, p.z) + 0.05;
      if (k) run += Math.hypot(p.x - samples[k - 1].x, p.z - samples[k - 1].z);
      pos.push(p.x + nx * width / 2, y, p.z + nz * width / 2, p.x - nx * width / 2, y, p.z - nz * width / 2); uv.push(0, run / 10, 1, run / 10);
      if (k < samples.length - 1) { const q = k * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      if (markings && k % 2 === 0 && k < samples.length - 1) dashes.push([p.x, y + 0.03, p.z, Math.atan2(tx, tz)]);
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, roadMaterial); m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  };
  for (let i = 0; i <= N; i++) { const pts = J[i].map((v) => ({ x: v.x, z: v.z })), w = i === 0 || i === N ? 10.5 : 8.2; roadStrip(pts, w, true); ROADS.push({ pts, w }); }
  for (let j = 0; j <= N; j++) { const pts = J.map((row) => ({ x: row[j].x, z: row[j].z })), w = j === 0 || j === N ? 10.5 : 8.2; roadStrip(pts, w, true); ROADS.push({ pts, w }); }
  // junction discs smooth the corners where ribbons meet
  const disc = new T.InstancedMesh(new T.CylinderGeometry(6.2, 6.2, 0.07, 16), roadMaterial, (N + 1) * (N + 1)), od = new T.Object3D();
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { od.position.set(J[i][j].x, J[i][j].y + 0.03, J[i][j].z); od.updateMatrix(); disc.setMatrixAt(i * (N + 1) + j, od.matrix); }
  disc.receiveShadow = true; disc.frustumCulled = false; scene.add(disc);
  const dm = new T.InstancedMesh(new T.BoxGeometry(0.18, 0.025, 3.1), lineMaterial, dashes.length);
  dashes.forEach((d, k) => { od.position.set(d[0], d[1], d[2]); od.rotation.set(0, d[3], 0); od.updateMatrix(); dm.setMatrixAt(k, od.matrix); });
  dm.frustumCulled = false; scene.add(dm);
  od.rotation.set(0, 0, 0);

  // zebra crossings on every arm of the inner junctions
  const zebra = [];
  for (let i = 1; i < N; i++) for (let j = 1; j < N; j++) {
    if ((i + j) % 2) continue;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = J[i + di][j + dj], c = J[i][j], dx = n.x - c.x, dz = n.z - c.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
      for (let q = -3; q <= 3; q++) zebra.push([c.x + ux * 8.2 - uz * q * 1.05, c.z + uz * 8.2 + ux * q * 1.05, Math.atan2(ux, uz)]);
    }
  }
  const zm = new T.InstancedMesh(new T.BoxGeometry(0.5, 0.02, 3.0), new T.MeshStandardMaterial({ color: 0xd9dcd8, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false }), zebra.length);
  zebra.forEach((z, k) => { od.position.set(z[0], heightAt(z[0], z[1]) + 0.09, z[1]); od.rotation.set(0, z[2], 0); od.updateMatrix(); zm.setMatrixAt(k, od.matrix); });
  zm.frustumCulled = false; scene.add(zm); od.rotation.set(0, 0, 0);

  // ---- blocks -> lots -> buildings. Lots are cut from the *real* block quad, so they never overlap a road ----
  const roofData = [], tankData = [], acData = [];
  const bil = (c00, c10, c01, c11, u, v) => ({ x: (c00.x * (1 - u) + c10.x * u) * (1 - v) + (c01.x * (1 - u) + c11.x * u) * v, z: (c00.z * (1 - u) + c10.z * u) * (1 - v) + (c01.z * (1 - u) + c11.z * u) * v });
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const c00 = J[i][j], c10 = J[i + 1][j], c01 = J[i][j + 1], c11 = J[i + 1][j + 1];
    const ax = new T.Vector3().subVectors(c10, c00).add(new T.Vector3().subVectors(c11, c01)).normalize();
    const lx = (c00.distanceTo(c10) + c01.distanceTo(c11)) / 2, lz = (c00.distanceTo(c01) + c10.distanceTo(c11)) / 2, ang = Math.atan2(ax.z, ax.x);
    const ringBlock = (i === 0 || j === 0 || i === N - 1 || j === N - 1) && hashAt(i * 3.1, j * 7.7) > 0.6;
    for (const [u, v, ox, oz] of [[0.25, 0.25, -14, -14], [0.75, 0.25, 14, -14], [0.25, 0.75, -14, 14], [0.75, 0.75, 14, 14]]) {
      const q = bil(c00, c10, c01, c11, u, v), x = q.x, z = q.z, y0 = heightAt(x, z);
      const lw = Math.max(8, lx / 2 - 8.2), ld = Math.max(8, lz / 2 - 8.2), isReserved = reserved.has(`${i},${j},${ox},${oz}`);
      const park = ringBlock || rnd() < 0.14;
      const slab = new T.Mesh(new T.BoxGeometry(lw + 3, 3.2, ld + 3), park ? parkMat : concreteMat);
      slab.position.set(x, y0 - 1.5, z); slab.rotation.y = -ang; slab.receiveShadow = true; scene.add(slab);
      LOTS.push({ x, z, w: lw + 3, d: ld + 3, r: ang, park });
      const bx = Math.abs(Math.cos(ang)) * (lw + 3) / 2 + Math.abs(Math.sin(ang)) * (ld + 3) / 2, bz = Math.abs(Math.sin(ang)) * (lw + 3) / 2 + Math.abs(Math.cos(ang)) * (ld + 3) / 2;
      if (park) {
        if (!isReserved) {
          parks.push([x, z]);
          const n = ringBlock ? 5 : 8; for (let t = 0; t < n; t++) trees.push([x + (rnd() - 0.5) * lw * 0.7, z + (rnd() - 0.5) * ld * 0.7, 0.75 + rnd() * 0.8]);
        }
        continue;
      }
      if (isReserved) continue;
      const w = lw * (0.62 + rnd() * 0.32), d = ld * (0.62 + rnd() * 0.32);
      const f = Math.max(Math.exp(-(((x - 200) / 170) ** 2 + ((z - 420) / 170) ** 2)), 0.75 * Math.exp(-(((x - 420) / 120) ** 2 + ((z - 170) / 120) ** 2)));
      const h0 = 9 + f * 62 * Math.pow(rnd(), 0.7) + rnd() * 12, west = i === 0 && ox < 0, h = west ? Math.min(h0, 36) : h0;
      let actualHeight = h, m;
      if (cityModels.length && rnd() < 0.28 && !west) {
        const pool = cityModels.filter(e => h > 48 ? /skyscraper|large_building|hotel/i.test(e.path) : h > 28 ? /apartment|large_building|low_wide/i.test(e.path) : /low_building|town_house|low_wide/i.test(e.path));
        const list = pool.length ? pool : cityModels, entry = list[Math.floor(rnd() * list.length)];
        const model = entry.model.clone(true);
        const scale = Math.min(Math.min(lw, ld) * 0.85 / Math.max(entry.size.x, entry.size.z, 0.001), h / Math.max(entry.size.y, 0.001));
        model.scale.setScalar(scale); actualHeight = entry.size.y * scale;
        m = new T.Group(); m.add(model); m.position.set(x, y0 + 0.1, z); m.rotation.y = -ang + Math.floor(rnd() * 4) * Math.PI / 2; scene.add(m);
      } else {
        const g = new T.BoxGeometry(w, h + 3, d), uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / 9, (uv.getY(k) * (h + 3)) / 9);
        m = new T.Mesh(g, bmats[Math.floor(rnd() * 5)]); m.position.set(x, y0 + h / 2 - 1.4, z); m.rotation.y = -ang + (rnd() - 0.5) * 0.12;
        m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
      }
      roofData.push([x, y0 + actualHeight + 0.43, z, w + 0.7, d + 0.7, -ang]);
      if (rnd() < 0.58) tankData.push([x + w * 0.2, y0 + actualHeight + 1.45, z - d * 0.2, 0.75 + rnd() * 0.45]);
      if (rnd() < 0.5) acData.push([x - w * 0.22, y0 + actualHeight + 0.78, z + d * 0.18]);
      if (west) {  // Art Deco setbacks along Marine Drive
        m.material = dmats[(j + i) % 5];
        for (const [s, hh] of [[0.78, 5], [0.5, 4]]) { const c = new T.Mesh(new T.BoxGeometry(w * s, hh, d * s), dmats[(j + 1) % 5]); c.position.set(x, y0 + h + (s > 0.6 ? 2.5 : 7), z); c.castShadow = true; scene.add(c); }
      }
      boxes.push({ x, z, hw: bx * 0.92, hd: bz * 0.92 });
    }
  }

  // Rooftop clutter is instanced to keep the draw-call increase small.
  if (roofData.length) {
    const roofs = new T.InstancedMesh(new T.BoxGeometry(1, 0.22, 1), roofMat, roofData.length), o = new T.Object3D();
    roofData.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.set(p[3], 1, p[4]); o.rotation.set(0, p[5], 0); o.updateMatrix(); roofs.setMatrixAt(i, o.matrix); });
    roofs.castShadow = true; roofs.receiveShadow = true; roofs.frustumCulled = false; scene.add(roofs);
  }
  if (tankData.length) {
    const tanks = new T.InstancedMesh(new T.CylinderGeometry(0.85, 0.95, 1.8, 8), tankMat, tankData.length), o = new T.Object3D();
    tankData.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3]); o.updateMatrix(); tanks.setMatrixAt(i, o.matrix); });
    tanks.castShadow = true; tanks.frustumCulled = false; scene.add(tanks);
  }
  if (acData.length) {
    const units = new T.InstancedMesh(new T.BoxGeometry(1.8, 0.7, 1.2), acMat, acData.length), o = new T.Object3D();
    acData.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.updateMatrix(); units.setMatrixAt(i, o.matrix); });
    units.castShadow = true; units.frustumCulled = false; scene.add(units);
  }

  // Park trees (instanced), planted on the ground, never near a road
  const tm = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 3, 6), std(0x59402c), trees.length);
  const cm = new T.InstancedMesh(new T.ConeGeometry(2.2, 6, 7), std(0x28643b), trees.length), o = new T.Object3D();
  trees.forEach((t, i) => {
    const gy = heightAt(t[0], t[1]); registerObstacle(t[0], t[1], 1.2 * t[2], 1.2 * t[2], 'park-tree');
    o.position.set(t[0], gy + 1.8, t[1]); o.scale.setScalar(t[2]); o.updateMatrix(); tm.setMatrixAt(i, o.matrix);
    o.position.y = gy + 5.2 * t[2]; o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  });
  tm.castShadow = cm.castShadow = true; tm.frustumCulled = cm.frustumCulled = false; scene.add(tm, cm);

  // Street lamps on the pavement corner of every junction (never on the carriageway)
  const lampN = (N + 1) * (N + 1);
  const lp = new T.InstancedMesh(new T.CylinderGeometry(0.12, 0.15, 9, 6), std(0x30363a), lampN);
  const lh = new T.InstancedMesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ color: 0x9b8a66 }), lampN), o3 = new T.Object3D();
  for (let k = 0; k <= N; k++) for (let l = 0; l <= N; l++) {
    const jn = J[k][l], lx = jn.x + (k === N ? -6 : 6), lz = jn.z + (l === N ? -6 : 6), gy = heightAt(lx, lz), index = k * (N + 1) + l;
    registerObstacle(lx, lz, 0.38, 0.38, 'street-lamp');
    o3.position.set(lx, gy + 4.5, lz); o3.updateMatrix(); lp.setMatrixAt(index, o3.matrix);
    o3.position.y = gy + 9.2; o3.updateMatrix(); lh.setMatrixAt(index, o3.matrix);
  }
  lp.frustumCulled = lh.frustumCulled = false; scene.add(lp, lh);
  nightFx.lampMats.push(lh.material);
  addMumbaiStreetLife(J);
}

// Spawn original, reusable Mumbai street props plus the repository's existing GLB prop packs.
function addMumbaiStreetLife(J) {
  const placeGLB = (name, x, z, targetHeight, rotation = 0) => {
    const entry = cityProps.get(name);
    if (!entry || entry.size.y < 0.001) return null;
    const model = entry.model.clone(true);
    model.scale.setScalar(targetHeight / entry.size.y);
    model.traverse(o => { if (o.isMesh) { o.castShadow = name === 'traffic_light'; o.receiveShadow = true; } });
    const instance = new T.Group();
    instance.add(model);
    instance.position.set(x, heightAt(x, z) + 0.035, z);
    instance.rotation.y = rotation;
    scene.add(instance);
    const radius = name === 'traffic_light' ? 0.48 : targetHeight * 0.16;
    registerObstacle(x, z, radius, radius, name === 'traffic_light' ? 'traffic-light' : 'street-tree');
    return instance;
  };
  const broadleaf = cityProps.get('trees');
  parks.forEach(([x, z], i) => {
    if (broadleaf && i % 4 === 0) placeGLB('trees', x + (i % 3 - 1) * 3, z + (i % 4 - 1.5) * 2.5, 6.2 + (i % 3) * 0.6, (i % 4) * Math.PI / 2);
  });
  // Palms stand on the Marine Drive promenade, on the sea side of the west road
  for (let j = 0; j < N; j++) { const a = J[0][j], b = J[0][j + 1], x = (a.x + b.x) / 2 + 9, z = (a.z + b.z) / 2; placeGLB('palm_trees', x, z, 8.4, j % 2 ? 0.12 : -0.12); }
  // Signals stand on the pavement corner of selected junctions
  [[1,1,0],[3,3,Math.PI/2],[5,5,Math.PI],[7,1,-Math.PI/2]].forEach(([i,j,r]) => placeGLB('traffic_light', J[i][j].x + 5.6, J[i][j].z - 5.6, 5.4, r));
  // Autos, chai cart and BEST shelter sit on kerbs at junction corners
  const kerb = (i, j, ox, oz) => ({ x: J[i][j].x + ox, z: J[i][j].z + oz });
  [[1,2,-5.6,5.6,Math.PI],[4,5,5.6,5.6,-Math.PI/2],[6,5,-5.6,-5.6,0]].forEach(([i,j,ox,oz,r]) => {
    const p = kerb(i, j, ox, oz), g = buildAutoRickshaw(); g.position.set(p.x, heightAt(p.x, p.z) + 0.04, p.z); g.rotation.y = r; scene.add(g);
    registerObstacle(p.x, p.z, 1.15, 1.55, 'parked-auto');
  });
  { const p = kerb(2, 3, 5.8, 5.8), g = buildChaiCart(); g.position.set(p.x, heightAt(p.x, p.z) + 0.04, p.z); g.rotation.y = Math.PI / 2; scene.add(g); registerObstacle(p.x, p.z, 1.15, 0.95, 'chai-cart'); }
  { const p = kerb(1, 4, 6.2, 12), g = buildBestBusShelter(); g.position.set(p.x, heightAt(p.x, p.z) + 0.04, p.z); g.rotation.y = Math.PI / 2; scene.add(g); registerObstacle(p.x, p.z, 1.55, 1.2, 'bus-shelter'); }
}
