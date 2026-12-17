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
   o.castShadow=true;o.receiveShadow=true;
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
  // Continuous dark road bed. Individual plots below now carry their own surface
  // instead of one pale slab covering nearly the whole city.
  const asphalt = new T.Mesh(new T.PlaneGeometry(W, W), asphaltMat);
  asphalt.rotation.x = -PI / 2;
  asphalt.position.set(W / 2, -0.005, W / 2);
  asphalt.receiveShadow = true;
  scene.add(asphalt);

  // Dashed centre lines on the north/south and east/west streets.
  const dash = document.createElement('canvas');
  dash.width = 4; dash.height = 32;
  const dc = dash.getContext('2d');
  dc.fillStyle = '#d5b94c'; dc.fillRect(0, 0, 4, 13);
  const dtex = new T.CanvasTexture(dash);
  dtex.wrapT = dtex.wrapS = T.RepeatWrapping;
  dtex.repeat.set(1, W / 8);
  const lineM = new T.MeshBasicMaterial({ map: dtex, transparent: true, depthWrite: false });
  for (let k = 0; k <= N; k++) {
    const g = new T.PlaneGeometry(0.22, W); g.rotateX(-PI / 2);
    const a = new T.Mesh(g, lineM), b = a.clone();
    a.position.set(k * P, 0.018, W / 2);
    b.rotation.y = PI / 2; b.position.set(W / 2, 0.018, k * P);
    scene.add(a, b);
  }

  // Muted zebra crossings at selected major junctions. The previous version
  // painted every intersection with four broad sets of near-white stripes;
  // the player spawns beside one, so camera turns made the road look washed out.
  const crossingPositions = [];
  for (let k = 0; k <= N; k++) for (let l = 0; l <= N; l++) {
    const major = ((k % 2 === 1 && l % 2 === 1) || (k === 0 && l === 0));
    if (!major) continue;
    for (let s = 0; s < 5; s++) {
      const offset = 3.0 + s * 0.64;
      crossingPositions.push([k * P, 0.018, l * P + offset, 0]);
      crossingPositions.push([k * P + offset, 0.018, l * P, PI / 2]);
    }
  }
  const stripes = new T.InstancedMesh(
    new T.BoxGeometry(7.4, 0.015, 0.17),
    new T.MeshStandardMaterial({ color: 0x697577, roughness: 1, transparent: true, opacity: 0.68, depthWrite: false }),
    crossingPositions.length
  );
  const crossObject = new T.Object3D();
  crossingPositions.forEach((p, i) => {
    crossObject.position.set(p[0], p[1], p[2]);
    crossObject.rotation.set(0, p[3], 0);
    crossObject.updateMatrix();
    stripes.setMatrixAt(i, crossObject.matrix);
  });
  stripes.frustumCulled = false;
  scene.add(stripes);

  const roofData = [], tankData = [], acData = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = i * P + P / 2, cz = j * P + P / 2;
    for (const ox of [-14, 14]) for (const oz of [-14, 14]) {
      const x = cx + ox, z = cz + oz;
      const key = `${i},${j},${ox},${oz}`;
      const isReserved = reserved.has(key);
      const park = rnd() < 0.14;

      // A separate plot keeps the road grid visible and lets parks read as parks.
      const plot = new T.Mesh(new T.BoxGeometry(27.2, 0.12, 27.2), park ? parkMat : concreteMat);
      plot.position.set(x, 0.025, z);
      plot.receiveShadow = true;
      scene.add(plot);

      if (park) {
        const tt = [];
        for (let t = 0; t < 8; t++) {
          tt.push([x + (rnd() - 0.5) * 19, z + (rnd() - 0.5) * 19, 0.75 + rnd() * 0.8]);
        }
        if (!isReserved) { parks.push([x, z]); trees.push(...tt); }
        continue;
      }

      const w = 17 + rnd() * 6, d = 17 + rnd() * 6;
      const h0 = 14 + rnd() * rnd() * 85 * (1.1 - (j / N) * 0.6);
      const mi = Math.floor(rnd() * 5);
      if (isReserved) continue;
      const h = i === 0 && ox < 0 ? Math.min(h0, 36) : h0;
      let actualHeight = h, m;
      if (cityModels.length && rnd() < 0.46 && !(i === 0 && ox < 0)) {
        const pool = cityModels.filter(e => h > 48 ? /skyscraper|large_building|hotel/i.test(e.path) : h > 28 ? /apartment|large_building|low_wide/i.test(e.path) : /low_building|town_house|low_wide/i.test(e.path));
        const list = pool.length ? pool : cityModels, entry = list[Math.floor(rnd() * list.length)];
        const model = entry.model.clone(true);
        const scale = Math.min(22 / Math.max(entry.size.x, entry.size.z, 0.001), h / Math.max(entry.size.y, 0.001));
        model.scale.setScalar(scale); actualHeight = entry.size.y * scale;
        m = new T.Group(); m.add(model);
        m.position.set(x, 0.3, z); m.rotation.y = Math.floor(rnd() * 4) * Math.PI / 2;
        scene.add(m);
      } else {
        const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / 9, (uv.getY(k) * h) / 9);
        m = new T.Mesh(g, bmats[mi]); m.position.set(x, h / 2 + 0.3, z);
        m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
      }

      // Flat roofs, water tanks and small service units break up the box skyline.
      roofData.push([x, actualHeight + 0.43, z, w + 0.7, d + 0.7]);
      if (rnd() < 0.58) {
        const s = 0.75 + rnd() * 0.45;
        tankData.push([x + w * 0.2, actualHeight + 1.45, z - d * 0.2, s]);
      }
      if (rnd() < 0.5) acData.push([x - w * 0.22, actualHeight + 0.78, z + d * 0.18]);

      if (i === 0 && ox < 0) {  // Art Deco setbacks along Marine Drive
        m.material = dmats[(j + i) % 5];
        for (const [s, hh] of [[0.78, 5], [0.5, 4]]) {
          const c = new T.Mesh(new T.BoxGeometry(w * s, hh, d * s), dmats[(j + 1) % 5]);
          c.position.set(x, h + 0.3 + (s > 0.6 ? 2.5 : 7), z);
          c.castShadow = true; scene.add(c);
        }
      }
      boxes.push({ x, z, hw: w / 2, hd: d / 2 });
    }
  }

  // Rooftop clutter is instanced to keep the draw-call increase small.
  if (roofData.length) {
    const roofs = new T.InstancedMesh(new T.BoxGeometry(1, 0.22, 1), roofMat, roofData.length);
    const o = new T.Object3D();
    roofData.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]);
      o.scale.set(p[3], 1, p[4]); o.updateMatrix(); roofs.setMatrixAt(i, o.matrix);
    });
    roofs.castShadow = true; roofs.receiveShadow = true; roofs.frustumCulled = false; scene.add(roofs);
  }
  if (tankData.length) {
    const tanks = new T.InstancedMesh(new T.CylinderGeometry(0.85, 0.95, 1.8, 8), tankMat, tankData.length);
    const o = new T.Object3D();
    tankData.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]); o.scale.setScalar(p[3]); o.updateMatrix(); tanks.setMatrixAt(i, o.matrix);
    });
    tanks.castShadow = true; tanks.frustumCulled = false; scene.add(tanks);
  }
  if (acData.length) {
    const units = new T.InstancedMesh(new T.BoxGeometry(1.8, 0.7, 1.2), acMat, acData.length);
    const o = new T.Object3D();
    acData.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]); o.updateMatrix(); units.setMatrixAt(i, o.matrix);
    });
    units.castShadow = true; units.frustumCulled = false; scene.add(units);
  }

  // Trees (instanced = one draw call per tree part).
  const tm = new T.InstancedMesh(new T.CylinderGeometry(0.25, 0.35, 3, 6), std(0x59402c), trees.length);
  const cm = new T.InstancedMesh(new T.ConeGeometry(2.2, 6, 7), std(0x28643b), trees.length);
  const o = new T.Object3D();
  trees.forEach((t, i) => {
    o.position.set(t[0], 1.8, t[1]); o.scale.setScalar(t[2]); o.updateMatrix(); tm.setMatrixAt(i, o.matrix);
    o.position.y = 5.2 * t[2]; o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  });
  tm.castShadow = cm.castShadow = true;
  tm.frustumCulled = cm.frustumCulled = false;
  scene.add(tm, cm);

  // Street lamps on the inner corners of the block grid.
  const lampN = (N + 1) * (N + 1);
  const lp = new T.InstancedMesh(new T.CylinderGeometry(0.12, 0.15, 9, 6), std(0x30363a), lampN);
  const lh = new T.InstancedMesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ color: 0x9b8a66 }), lampN);
  const o3 = new T.Object3D();
  for (let k = 0; k <= N; k++) for (let l = 0; l <= N; l++) {
    const index = k * (N + 1) + l;
    o3.position.set(k * P + 8, 4.5, l * P + 8); o3.updateMatrix(); lp.setMatrixAt(index, o3.matrix);
    o3.position.y = 9.2; o3.updateMatrix(); lh.setMatrixAt(index, o3.matrix);
  }
  lp.frustumCulled = lh.frustumCulled = false;
  scene.add(lp, lh);
  nightFx.lampMats.push(lh.material);
  addMumbaiStreetLife();
}

// Spawn original, reusable Mumbai street props plus the repository's existing GLB prop packs.
function addMumbaiStreetLife() {
  const placeGLB = (name, x, z, targetHeight, rotation = 0) => {
    const entry = cityProps.get(name);
    if (!entry || entry.size.y < 0.001) return null;
    const model = entry.model.clone(true);
    model.scale.setScalar(targetHeight / entry.size.y);
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const instance = new T.Group();
    instance.add(model);
    instance.position.set(x, 0.035, z);
    instance.rotation.y = rotation;
    scene.add(instance);
    return instance;
  };

  // Use the existing palm and broadleaf tree packs in parks and along the west edge.
  const broadleaf = cityProps.get('trees');
  parks.forEach(([x, z], i) => {
    if (broadleaf && i % 2 === 0) placeGLB('trees', x + (i % 3 - 1) * 4, z + (i % 4 - 1.5) * 3, 6.2 + (i % 3) * 0.6, (i % 4) * Math.PI / 2);
  });
  for (let i = 0; i < 8; i++) placeGLB('palm_trees', 13.5, 22 + i * 70, 8.4, i % 2 ? 0.12 : -0.12);

  // Traffic-light GLB packs are now used at a handful of visible junctions.
  const signals = [[1,1,0],[3,3,Math.PI/2],[5,5,Math.PI],[7,1,-Math.PI/2],[1,5,Math.PI/2],[6,7,0]];
  signals.forEach(([i,j,r]) => placeGLB('traffic_light', i * P + 9.5, j * P + 9.5, 5.4, r));

  // Three original, reusable Indian street assets: autos, cutting-chai carts and BEST shelters.
  const autos = [[79,96,Math.PI],[149,166,Math.PI/2],[289,306,-Math.PI/2],[429,376,0]];
  autos.forEach(([x,z,r]) => {
    const g = buildAutoRickshaw(); g.position.set(x,0.04,z); g.rotation.y=r; scene.add(g);
    boxes.push({x,z,hw:0.9,hd:1.25});
  });
  const carts = [[154,143,Math.PI/2],[294,285,0]];
  carts.forEach(([x,z,r]) => {
    const g = buildChaiCart(); g.position.set(x,0.04,z); g.rotation.y=r; scene.add(g);
    boxes.push({x,z,hw:0.95,hd:0.62});
  });
  const shelters = [[79,240,Math.PI/2],[289,390,0]];
  shelters.forEach(([x,z,r]) => {
    const g = buildBestBusShelter(); g.position.set(x,0.04,z); g.rotation.y=r; scene.add(g);
    boxes.push({x,z,hw:1.45,hd:0.95});
  });
  console.info('[city] placed Mumbai street assets: 4 autos, 2 chai carts, 2 BEST shelters, existing palms/trees/signals');
}
