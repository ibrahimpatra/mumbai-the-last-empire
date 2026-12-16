// Small math helpers shared by every module.
export const PI = Math.PI;
export const $ = (id) => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
// Frame-rate independent smoothing factor: lerp(a, b, damp(speed, dt))
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
// Shortest signed angle from a to b
export const angD = (a, b) => {
  let d = (b - a) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return d;
};
// Seeded random so the city is identical on every load
let seed = 11;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
