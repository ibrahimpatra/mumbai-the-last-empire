// Organic city layout. The logical street grid (i*P, j*P) is kept for gameplay logic, but every junction is
// displaced so blocks are different sizes and streets wander. warp() maps a logical grid position to the
// real world position by smoothly blending the junction displacements, so traffic, pedestrians, props,
// the GPS and the minimap all agree with the roads that were actually built.
import { P, N } from '../core/config.js';

const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };
// junctions that must stay put: the Bazaar, Bandra club/backlot blocks and the ghat-road entrance
const FIXED = new Set(['2,1', '3,1', '2,2', '3,2', '3,3', '4,3', '5,3', '3,4', '4,4', '5,4', '8,4', '1,1', '1,2']);
export const JX = [], JZ = [];
for (let i = 0; i <= N; i++) { JX.push([]); JZ.push([]); for (let j = 0; j <= N; j++) {
  const edge = i === 0 || j === 0 || i === N || j === N, a = edge ? 14 : 11;
  let dx = (hash(i, j) - 0.5) * 2 * a + (hash(i + 9, j + 4) - 0.5) * 6, dz = (hash(i + 31, j + 7) - 0.5) * 2 * a + (hash(i + 3, j + 21) - 0.5) * 6;
  if (i === 0) dx = 0;            // the Marine Drive seafront stays straight
  if (FIXED.has(i + ',' + j)) { dx = 0; dz = 0; }
  JX[i].push(dx); JZ[i].push(dz);
} }
export const junction = (i, j) => ({ x: i * P + JX[i][j], z: j * P + JZ[i][j] });

const clampi = (v, a, b) => Math.max(a, Math.min(b, v));
export function warp(x, z, out = {}) {
  const gx = clampi(x / P, 0, N - 1e-6), gz = clampi(z / P, 0, N - 1e-6), i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const f = (A) => A[i][j] * (1 - u) * (1 - v) + A[i + 1][j] * u * (1 - v) + A[i][j + 1] * (1 - u) * v + A[i + 1][j + 1] * u * v;
  out.x = x + f(JX); out.z = z + f(JZ); return out;
}

// every plot built in the city, filled in by city.js (used by the minimap / big map)
export const LOTS = [];
// open land / parks that ragged the city outline
export const hashAt = hash;

// road centre-lines (junction chains) for map drawing: [{pts:[{x,z}], w}]
export const ROADS = [];
