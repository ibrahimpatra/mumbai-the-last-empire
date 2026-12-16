// Circle-vs-box collision against every registered building / wall.
import { clamp } from '../core/util.js';
import { W } from '../core/config.js';
import { boxes } from '../core/state.js';
import { BOUNDS } from './terrain.js';

export function collide(o, r) {
  let hit = false;
  for (const b of boxes) {
    if (Math.abs(o.x - b.x) > b.hw + r + 1 || Math.abs(o.z - b.z) > b.hd + r + 1) continue;
    const nx = clamp(o.x, b.x - b.hw, b.x + b.hw), nz = clamp(o.z, b.z - b.hd, b.z + b.hd);
    const dx = o.x - nx, dz = o.z - nz, d2 = dx * dx + dz * dz;
    if (d2 < r * r && d2 > 1e-6) {
      const d = Math.sqrt(d2);
      o.x += (dx / d) * (r - d); o.z += (dz / d) * (r - d); hit = true;
    }
  }
  o.x = clamp(o.x, BOUNDS.x0 + 4, BOUNDS.x1 - 20); o.z = clamp(o.z, BOUNDS.z0 + 20, BOUNDS.z1 - 20);
  return hit;
}
