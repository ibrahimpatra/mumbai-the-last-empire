// Shared static world obstacles and circle-vs-box resolution.
// A fixed spatial hash keeps collisions inexpensive even after the districts are populated.
import { clamp } from '../core/util.js';
import { boxes } from '../core/state.js';
import { BOUNDS } from './terrain.js';

const CELL_SIZE = 72;
let spatial = new Map();
let indexedLength = -1;
const cellKey = (x, z) => `${x},${z}`;

export function registerObstacle(x, z, hw, hd = hw, tag = 'prop') {
  const obstacle = { x, z, hw, hd, tag };
  boxes.push(obstacle);
  indexedLength = -1;
  return obstacle;
}

function ensureSpatialIndex() {
  if (indexedLength === boxes.length) return;
  spatial = new Map();
  boxes.forEach((box, index) => {
    const x0 = Math.floor((box.x - box.hw) / CELL_SIZE);
    const x1 = Math.floor((box.x + box.hw) / CELL_SIZE);
    const z0 = Math.floor((box.z - box.hd) / CELL_SIZE);
    const z1 = Math.floor((box.z + box.hd) / CELL_SIZE);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      const key = cellKey(x, z);
      if (!spatial.has(key)) spatial.set(key, []);
      spatial.get(key).push(index);
    }
  });
  indexedLength = boxes.length;
}

function nearby(x, z, radius) {
  ensureSpatialIndex();
  const found = new Set();
  const x0 = Math.floor((x - radius) / CELL_SIZE);
  const x1 = Math.floor((x + radius) / CELL_SIZE);
  const z0 = Math.floor((z - radius) / CELL_SIZE);
  const z1 = Math.floor((z + radius) / CELL_SIZE);
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const bucket = spatial.get(cellKey(cx, cz));
    if (bucket) for (const index of bucket) found.add(index);
  }
  return found;
}

function circleTouchesBox(x, z, radius, box) {
  if (Math.abs(x - box.x) > box.hw + radius || Math.abs(z - box.z) > box.hd + radius) return false;
  const nx = clamp(x, box.x - box.hw, box.x + box.hw);
  const nz = clamp(z, box.z - box.hd, box.z + box.hd);
  return (x - nx) ** 2 + (z - nz) ** 2 < radius * radius;
}

export function isBlocked(x, z, radius = 0.5) {
  for (const index of nearby(x, z, radius + 1)) {
    if (circleTouchesBox(x, z, radius, boxes[index])) return true;
  }
  return false;
}

export function collide(o, r) {
  let hit = false;
  for (const index of nearby(o.x, o.z, r + 1)) {
    const b = boxes[index];
    if (!circleTouchesBox(o.x, o.z, r, b)) continue;
    const nx = clamp(o.x, b.x - b.hw, b.x + b.hw);
    const nz = clamp(o.z, b.z - b.hd, b.z + b.hd);
    const dx = o.x - nx, dz = o.z - nz;
    const d2 = dx * dx + dz * dz;

    if (d2 > 1e-8) {
      const d = Math.sqrt(d2), push = r - d;
      o.x += (dx / d) * push;
      o.z += (dz / d) * push;
    } else {
      // If the circle centre is inside the box, push it through the nearest face.
      const left = o.x - (b.x - b.hw), right = (b.x + b.hw) - o.x;
      const back = o.z - (b.z - b.hd), front = (b.z + b.hd) - o.z;
      const minX = Math.min(left, right), minZ = Math.min(back, front);
      if (minX < minZ) o.x += (left < right ? -1 : 1) * (minX + r);
      else o.z += (back < front ? -1 : 1) * (minZ + r);
    }
    hit = true;
  }
  o.x = clamp(o.x, BOUNDS.x0 + 4, BOUNDS.x1 - 20);
  o.z = clamp(o.z, BOUNDS.z0 + 20, BOUNDS.z1 - 20);
  return hit;
}
