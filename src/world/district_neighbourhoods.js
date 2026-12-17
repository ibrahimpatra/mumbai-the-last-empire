// Procedural 3D neighbourhoods for the authored district footprints.
// Buildings are placed inside each irregular district polygon and kept clear of
// its street corridors. Instancing keeps the regional city population performant.
import * as T from 'three';
import { scene } from '../core/engine.js';
import { MASTER_MAP } from './map_layout.js';
import { DISTRICT_FOOTPRINTS, DISTRICT_ROADS } from './district_network.js';
import { heightAt } from './terrain.js';
import { registerObstacle } from './collision.js';

const UNIT_BOX = new T.BoxGeometry(1, 1, 1);
const unitRoof = new T.BoxGeometry(1, 1, 1);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const hash = (x, z, seed = 0) => {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
};
const mix = (a, b, t) => a + (b - a) * t;

function pointInPolygon(x, z, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i], [xj, zj] = polygon[j];
    const crosses = (zi > z) !== (zj > z) &&
      x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-8) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

function segmentDistance(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const den = dx * dx + dz * dz || 1;
  const t = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / den);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

function nearestRoad(x, z, roads) {
  let best = Infinity, heading = 0;
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i - 1], b = road.points[i];
    const d = segmentDistance(x, z, a, b);
    if (d < best) {
      best = d;
      heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    }
  }
  return { distance: best, heading };
}

function facadeTexture(wall, glass, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 256, 256);
  // Fine plaster / concrete variation gives the facades a non-flat surface.
  let state = seed >>> 0;
  const rand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.035 + rand() * 0.07;
    ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#111111';
    ctx.fillRect(rand() * 256, rand() * 256, 1 + rand() * 4, 1 + rand() * 3);
  }
  ctx.globalAlpha = 1;
  const rows = 7, cols = 6, cw = 256 / cols, ch = 256 / rows;
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const x = col * cw + 7, y = row * ch + 7;
    ctx.fillStyle = '#343a3d';
    ctx.fillRect(x, y, cw - 14, ch - 14);
    ctx.fillStyle = glass;
    ctx.fillRect(x + 2, y + 2, cw - 18, ch - 19);
    ctx.fillStyle = 'rgba(255,238,190,.3)';
    ctx.fillRect(x + 3, y + 3, (cw - 20) * 0.34, 2);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.encoding = T.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}

const STYLES = {
  coast:      { pitch: 58, density: 0.83, w: [22, 34], d: [18, 29], h: [18, 55], wall: '#d5c5ae', glass: '#8ba7ad', roof: 0x817b70, seed: 11 },
  heritage:   { pitch: 43, density: 0.92, w: [13, 22], d: [12, 20], h: [8, 22], wall: '#c9a47e', glass: '#526a70', roof: 0x765d4c, seed: 23 },
  residential:{ pitch: 57, density: 0.82, w: [19, 30], d: [17, 27], h: [18, 43], wall: '#c2b8a3', glass: '#536d77', roof: 0x77766d, seed: 31 },
  business:   { pitch: 78, density: 0.78, w: [27, 45], d: [24, 38], h: [48, 125], wall: '#8b9da7', glass: '#42616f', roof: 0x4f5c65, seed: 41 },
  dense:      { pitch: 38, density: 0.96, w: [12, 20], d: [11, 18], h: [7, 25], wall: '#bd9278', glass: '#475e61', roof: 0x66584e, seed: 53 },
  industrial: { pitch: 82, density: 0.88, w: [34, 54], d: [27, 46], h: [9, 19], wall: '#8d8980', glass: '#495960', roof: 0x555957, seed: 61 },
  resort:     { pitch: 92, density: 0.54, w: [22, 35], d: [18, 30], h: [9, 22], wall: '#c6b99b', glass: '#6e8a8b', roof: 0x776e5d, seed: 71 },
  forest:     { pitch: 108,density: 0.3,  w: [18, 30], d: [16, 26], h: [7, 15], wall: '#8d9a79', glass: '#536b69', roof: 0x4d6249, seed: 79 },
  lake:       { pitch: 96, density: 0.42, w: [20, 34], d: [17, 28], h: [7, 18], wall: '#c8bea5', glass: '#60878c', roof: 0x77796d, seed: 83 },
  town:       { pitch: 48, density: 0.82, w: [14, 24], d: [13, 21], h: [7, 20], wall: '#c2a17e', glass: '#52656b', roof: 0x746452, seed: 89 },
  viewpoint:  { pitch: 116,density: 0.22, w: [17, 28], d: [15, 23], h: [6, 13], wall: '#b8b49a', glass: '#567276', roof: 0x656c5c, seed: 97 },
  rural:      { pitch: 128,density: 0.36, w: [16, 28], d: [14, 24], h: [5, 12], wall: '#bca986', glass: '#52675d', roof: 0x786f56, seed: 101 },
  education:  { pitch: 68, density: 0.68, w: [25, 40], d: [22, 34], h: [16, 52], wall: '#c1b49a', glass: '#637d85', roof: 0x6d716b, seed: 107 },
};

const batches = new Map();
function addBuilding(style, record) {
  if (!batches.has(style)) batches.set(style, []);
  batches.get(style).push(record);
}

function addSidewalk(road, side, material) {
  const pts = road.points.map(([x, z]) => new T.Vector3(x, 0, z));
  const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
  const samples = Math.max(18, Math.ceil(curve.getLength() / 18));
  const positions = [], indices = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples, p = curve.getPoint(t), tangent = curve.getTangent(t);
    const len = Math.hypot(tangent.x, tangent.z) || 1;
    const nx = -tangent.z / len * side, nz = tangent.x / len * side;
    const offset = road.width * 0.5 + 2.0;
    const x = p.x + nx * offset, z = p.z + nz * offset;
    const y = heightAt(x, z) + 0.22;
    positions.push(x + nx * 1.65, y, z + nz * 1.65, x - nx * 1.65, y, z - nz * 1.65);
    if (i < samples) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
}

export function buildDistrictNeighbourhoods() {
  const districtById = new Map(MASTER_MAP.districts.map(d => [d.id, d]));
  const roadByDistrict = new Map();
  for (const road of DISTRICT_ROADS) {
    if (!roadByDistrict.has(road.district)) roadByDistrict.set(road.district, []);
    roadByDistrict.get(road.district).push(road);
  }

  const sidewalkMat = new T.MeshStandardMaterial({ color: 0x8a877f, roughness: 1 });
  const treeMat = new T.MeshStandardMaterial({ color: 0x4a3a2b, roughness: 1 });
  const canopyMat = new T.MeshStandardMaterial({ color: 0x2d6037, roughness: 1 });
  const treeSites = [];
  let placed = 0;

  for (const footprint of DISTRICT_FOOTPRINTS) {
    const district = districtById.get(footprint.id);
    const style = STYLES[district.kind] || STYLES.residential;
    const roads = roadByDistrict.get(district.id) || [];
    const minX = Math.min(...footprint.points.map(p => p[0]));
    const maxX = Math.max(...footprint.points.map(p => p[0]));
    const minZ = Math.min(...footprint.points.map(p => p[1]));
    const maxZ = Math.max(...footprint.points.map(p => p[1]));
    const jitterX = style.pitch * 0.27, jitterZ = style.pitch * 0.27;

    for (let row = 0, z0 = minZ + style.pitch * 0.5; z0 < maxZ; row++, z0 += style.pitch) {
      for (let col = 0, x0 = minX + style.pitch * 0.5; x0 < maxX; col++, x0 += style.pitch) {
        const seed = style.seed + row * 211 + col * 67 + district.id.length * 13;
        const x = x0 + (hash(col, row, seed) - 0.5) * jitterX * 2;
        const z = z0 + (hash(row, col, seed + 17) - 0.5) * jitterZ * 2;
        if (hash(col, row, seed + 41) > style.density) continue;
        if (!pointInPolygon(x, z, footprint.points)) continue;

        const width = mix(style.w[0], style.w[1], hash(col, row, seed + 2));
        const depth = mix(style.d[0], style.d[1], hash(row, col, seed + 3));
        const angleNoise = (hash(col, row, seed + 5) - 0.5) * 0.22;
        const near = nearestRoad(x, z, roads);
        if (near.distance < (width + depth) * 0.22 + 16) continue;
        const yaw = near.heading + Math.PI * 0.5 + angleNoise;
        const halfX = Math.abs(Math.cos(yaw)) * width * 0.5 + Math.abs(Math.sin(yaw)) * depth * 0.5;
        const halfZ = Math.abs(Math.sin(yaw)) * width * 0.5 + Math.abs(Math.cos(yaw)) * depth * 0.5;
        const corners = [
          [x - halfX, z - halfZ], [x + halfX, z - halfZ],
          [x + halfX, z + halfZ], [x - halfX, z + halfZ],
        ];
        if (!corners.every(([cx, cz]) => pointInPolygon(cx, cz, footprint.points))) continue;

        const h = mix(style.h[0], style.h[1], Math.pow(hash(row, col, seed + 7), district.kind === 'business' ? 0.62 : 1.35));
        const ground = heightAt(x, z);
        addBuilding(district.kind, {
          x, z, width, depth, height: h, yaw, ground,
          tint: 0.86 + hash(col, row, seed + 9) * 0.25,
          roofTint: 0.84 + hash(row, col, seed + 11) * 0.28,
        });
        registerObstacle(
          x, z,
          halfX, halfZ,
          'district-building'
        );
        placed++;

        // A small annex / shop unit breaks up some larger residential and heritage lots.
        if ((district.kind === 'heritage' || district.kind === 'dense' || district.kind === 'town') &&
            hash(col, row, seed + 13) > 0.62) {
          const side = hash(row, col, seed + 19) > 0.5 ? 1 : -1;
          const ax = x + Math.cos(yaw) * (width * 0.5 + 5) * side;
          const az = z - Math.sin(yaw) * (width * 0.5 + 5) * side;
          if (pointInPolygon(ax, az, footprint.points) && nearestRoad(ax, az, roads).distance > 13) {
            const aw = 8 + hash(col, row, seed + 23) * 4, ad = 8 + hash(row, col, seed + 29) * 4;
            const ah = 4 + hash(col, row, seed + 31) * 4;
            addBuilding(district.kind, {
              x: ax, z: az, width: aw, depth: ad, height: ah, yaw,
              ground: heightAt(ax, az), tint: 0.9, roofTint: 0.82,
            });
            registerObstacle(ax, az, aw * 0.55, ad * 0.55, 'district-shop');
            placed++;
          }
        }
      }
    }

    for (const road of roads) {
      const isUrban = !['forest', 'lake', 'viewpoint', 'rural'].includes(district.kind);
      if (isUrban) {
        addSidewalk(road, -1, sidewalkMat);
        addSidewalk(road, 1, sidewalkMat);
      }
      if (!['business', 'industrial', 'heritage', 'dense'].includes(district.kind)) {
        const points = road.points.map(([x, z]) => new T.Vector3(x, 0, z));
        const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
        const length = curve.getLength();
        const count = Math.max(1, Math.floor(length / 78));
        for (let i = 1; i < count; i++) {
          const p = curve.getPoint(i / count);
          const tangent = curve.getTangent(i / count);
          const side = i % 2 ? -1 : 1;
          const nx = -tangent.z / (Math.hypot(tangent.x, tangent.z) || 1) * side;
          const nz = tangent.x / (Math.hypot(tangent.x, tangent.z) || 1) * side;
          const offset = road.width * 0.5 + 7.5;
          const tx = p.x + nx * offset, tz = p.z + nz * offset;
          if (!pointInPolygon(tx, tz, footprint.points)) continue;
          if (nearestRoad(tx, tz, roads).distance < road.width * 0.5 + 5) continue;
          const scale = 0.85 + hash(i, count, style.seed) * 0.45;
          const y = heightAt(tx, tz);
          treeSites.push({ x: tx, z: tz, y, scale });
          registerObstacle(tx, tz, 1.35 * scale, 1.35 * scale, 'street-tree');
        }
      }
    }
  }

  for (const [styleName, items] of batches) {
    const style = STYLES[styleName] || STYLES.residential;
    const texture = facadeTexture(style.wall, style.glass, style.seed);
    const material = new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.9,
      metalness: styleName === 'business' ? 0.18 : 0.02,
    });
    const body = new T.InstancedMesh(UNIT_BOX, material, items.length);
    body.castShadow = true; body.receiveShadow = true; body.frustumCulled = false;
    const roof = new T.InstancedMesh(unitRoof, new T.MeshStandardMaterial({ color: style.roof, roughness: 0.96 }), items.length);
    roof.castShadow = true; roof.receiveShadow = true; roof.frustumCulled = false;
    const dummy = new T.Object3D();
    const tint = new T.Color();
    items.forEach((b, i) => {
      dummy.position.set(b.x, b.ground + b.height * 0.5, b.z);
      dummy.rotation.set(0, b.yaw, 0);
      dummy.scale.set(b.width, b.height, b.depth);
      dummy.updateMatrix(); body.setMatrixAt(i, dummy.matrix);
      tint.setRGB(b.tint, b.tint, b.tint); body.setColorAt(i, tint);

      dummy.position.set(b.x, b.ground + b.height + 0.48, b.z);
      dummy.scale.set(b.width + 0.8, 0.72, b.depth + 0.8);
      dummy.updateMatrix(); roof.setMatrixAt(i, dummy.matrix);
      tint.setRGB(b.roofTint, b.roofTint, b.roofTint); roof.setColorAt(i, tint);
    });
    body.instanceMatrix.needsUpdate = true; roof.instanceMatrix.needsUpdate = true;
    if (body.instanceColor) body.instanceColor.needsUpdate = true;
    if (roof.instanceColor) roof.instanceColor.needsUpdate = true;
    scene.add(body, roof);
  }

  if (treeSites.length) {
    const trunks = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.32, 3.4, 7), treeMat, treeSites.length);
    const crowns = new T.InstancedMesh(new T.ConeGeometry(2.4, 6.8, 8), canopyMat, treeSites.length);
    const dummy = new T.Object3D();
    treeSites.forEach((tree, i) => {
      dummy.position.set(tree.x, tree.y + 1.7 * tree.scale, tree.z);
      dummy.scale.setScalar(tree.scale); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.y = tree.y + 5.3 * tree.scale;
      dummy.updateMatrix(); crowns.setMatrixAt(i, dummy.matrix);
    });
    trunks.castShadow = crowns.castShadow = true;
    trunks.receiveShadow = crowns.receiveShadow = true;
    trunks.frustumCulled = crowns.frustumCulled = false;
    scene.add(trunks, crowns);
  }

  console.info(`[world] populated ${DISTRICT_FOOTPRINTS.length} districts with ${placed} 3D buildings and ${treeSites.length} roadside trees`);
}
