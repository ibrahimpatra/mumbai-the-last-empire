// Shared static world obstacles and circle-vs-box resolution.
import { clamp } from '../core/util.js';
import { boxes } from '../core/state.js';
import { BOUNDS } from './terrain.js';

export function registerObstacle(x, z, hw, hd = hw, tag = 'prop') {
  const obstacle = { x, z, hw, hd, tag };
  boxes.push(obstacle);
  return obstacle;
}

export function isBlocked(x, z, radius = 0.5) {
  for (const b of boxes) {
    if (Math.abs(x - b.x) > b.hw + radius || Math.abs(z - b.z) > b.hd + radius) continue;
    const nx = clamp(x, b.x - b.hw, b.x + b.hw);
    const nz = clamp(z, b.z - b.hd, b.z + b.hd);
    if ((x - nx) ** 2 + (z - nz) ** 2 < radius * radius) return true;
  }
  return false;
}

export function collide(o, r) {
  let hit = false;
  for (const b of boxes) {
    if (Math.abs(o.x - b.x) > b.hw + r + 1 || Math.abs(o.z - b.z) > b.hd + r + 1) continue;
    const nx = clamp(o.x, b.x - b.hw, b.x + b.hw);
    const nz = clamp(o.z, b.z - b.hd, b.z + b.hd);
    let dx = o.x - nx, dz = o.z - nz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;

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
