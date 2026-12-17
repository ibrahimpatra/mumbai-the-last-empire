// Terrain: flat city in the middle, beach to the west, Western-Ghats style hills around the rest,
// and a winding ghat road that climbs from the city's east edge to "Skyline Point" viewpoint.
// heightAt(x, z) is the single source of truth for ground height (player, cars, trees, mesh).
import * as T from 'three';
import { PI, rnd } from '../core/util.js';
import { W } from '../core/config.js';
import { scene } from '../core/engine.js';
import { std } from './materials.js';
import { pois } from '../core/state.js';

export const BOUNDS = { x0: -100, x1: 10500, z0: -2500, z1: 7500 };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return hash(i, j) * (1 - u) * (1 - v) + hash(i + 1, j) * u * (1 - v) + hash(i, j + 1) * (1 - u) * v + hash(i + 1, j + 1) * u * v;
}
const fbm = (x, z, o = 4) => { let a = 0.5, s = 0, f = 1; for (let k = 0; k < o; k++) { s += a * vnoise(x * f, z * f); f *= 2.03; a *= 0.5; } return s; };

// ---- the ghat road: a smooth spline that climbs ~90 m ----
const ROAD_W = 13;
const curve = new T.CatmullRomCurve3([[500, 280], [620, 282], [740, 320], [830, 410], [930, 440], [1040, 380], [1120, 280], [1230, 225], [1350, 285], [1470, 380], [1580, 340], [1650, 300]].map(([x, z]) => new T.Vector3(x, 0, z)));
const NPTS = 260, rp = curve.getSpacedPoints(NPTS);
const roadY = (i) => 92 * sm(0.12, 0.95, i / NPTS);
const RY = rp.map((_, i) => roadY(i));
const END = rp[NPTS], END_Y = RY[NPTS];

function roadInfo(x, z) {   // nearest road point -> [distance, road height]
  let bd = 1e9, by = 0;
  for (let i = 0; i < rp.length; i += 2) {   // coarse pass
    const d = (rp[i].x - x) ** 2 + (rp[i].z - z) ** 2; if (d < bd) { bd = d; by = i; }
  }
  let best = 1e9, bh = 0;
  for (let i = Math.max(0, by - 3); i <= Math.min(NPTS - 1, by + 3); i++) {
    const a = rp[i], b = rp[i + 1], abx = b.x - a.x, abz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)));
    const d = Math.hypot(x - a.x - abx * t, z - a.z - abz * t);
    if (d < best) { best = d; bh = RY[i] + (RY[i + 1] - RY[i]) * t; }
  }
  const de = Math.max(0, Math.hypot(x - END.x, z - END.z) - 20);   // viewpoint plateau
  if (de < best) { best = de; bh = END_Y; }
  return [best, bh];
}

// gentle rolling ground inside the city, with real hills; flattened around the hand-built landmarks
const gauss = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * r * r));
export function cityRelief(x, z) {
  if (x < 40) return 0;
  const dB = Math.hypot(x - 175, z - 105) - 62, dC = Math.max(Math.abs(x - 285) - 100, Math.abs(z - 245) - 70, 0), dG = Math.hypot(x - 560, z - 280) - 60;
  const mask = sm(0, 45, Math.min(dB, dC, dG, x - 40));
  if (mask <= 0) return 0;
  const base = (fbm(x * 0.011 + 40, z * 0.011 + 9, 3) - 0.5) * 7;
  return mask * (base + gauss(x, z, 110, 420, 62, 15) + gauss(x, z, 450, 120, 75, 20) + gauss(x, z, 330, 500, 60, 9));
}
export function heightAt(x, z) {
  // Two broad airport platforms are kept deliberately level for future runway construction.
  if (x >= 800 && x <= 2850 && z >= -2250 && z <= -1300) return 2.2;
  if (x >= 7950 && x <= 10150 && z >= -2250 && z <= -1450) return 5.5;

  if (x > 2250) {
    // Western Ghats: a broad, asymmetric mountain spine with folded ridges and lower passes.
    const mountainMask = sm(2850, 4050, x) * (1 - sm(7200, 8250, x));
    const ridgeNoise = 1 - Math.abs(2 * fbm(x * 0.00135 + 11, z * 0.0015 + 2, 4) - 1);
    const broadNoise = fbm(x * 0.0018 + 3, z * 0.0017 + 7, 4);
    const ridgeLine = 0.58 + 0.22 * Math.sin(z * 0.00115) + 0.12 * Math.sin(z * 0.0027 + 1.4);
    const spine = Math.max(0, 1 - Math.abs((x - (5650 + 420 * Math.sin(z * 0.0008))) / 2050));
    let h = 12 + 16 * broadNoise + 12 * fbm(x * 0.009, z * 0.009, 3);
    h += mountainMask * spine * (75 + 185 * (0.48 * ridgeNoise + 0.52 * ridgeLine * ridgeLine));
    // A lower pass and valley floor through the central corridor.
    const pass = Math.exp(-(((x - 6500) / 520) ** 2 + ((z - 80) / 1150) ** 2));
    h -= pass * 48;
    // Rural southern belt is rolling farmland, not a continuation of the mountain wall.
    if (z > 2350) h = h * 0.45 + 9 + 10 * fbm(x * 0.0025, z * 0.0025, 3);
    // Reservoir basins sit below their surrounding valley shoulders.
    h -= 13 * Math.exp(-(((x - 6100) / 520) ** 2 + ((z + 1150) / 350) ** 2));
    h -= 8 * Math.exp(-(((x - 7100) / 360) ** 2 + ((z - 2050) / 220) ** 2));
    h = Math.max(1.5, h);
    if (x < 3300) {
      const legacyDx = Math.max(0, x - W), legacyDz = Math.max(0, -z, z - W), legacyD = Math.hypot(legacyDx, legacyDz);
      const legacyRamp = sm(40, 300, legacyD);
      const legacyM = fbm(x * 0.0042 + 3, z * 0.0042 + 7), legacyRidge = 1 - Math.abs(2 * fbm(x * 0.0031 + 11, z * 0.0031 + 2, 3) - 1);
      const legacyAmp = 55 + 140 * Math.min(1, legacyD / 1100);
      const legacy = legacyRamp * (14 + legacyAmp * (0.45 * legacyM + 0.55 * legacyRidge * legacyRidge)) + legacyRamp * 3.5 * fbm(x * 0.03, z * 0.03, 3);
      return legacy + (h - legacy) * sm(2250, 3300, x);
    }
    return h;
  }

  const dx = Math.max(0, x - W), dz = Math.max(0, -z, z - W), d = Math.hypot(dx, dz);
  if (d <= 0) return cityRelief(x, z);
  const ramp = sm(40, 300, d), edgeH = cityRelief(Math.min(x, W), Math.max(0, Math.min(z, W))) * (1 - sm(0, 90, d));
  const m = fbm(x * 0.0042 + 3, z * 0.0042 + 7), ridge = 1 - Math.abs(2 * fbm(x * 0.0031 + 11, z * 0.0031 + 2, 3) - 1);
  const amp = 55 + 140 * Math.min(1, d / 1100);
  let h = edgeH + ramp * (14 + amp * (0.45 * m + 0.55 * ridge * ridge)) + ramp * 3.5 * fbm(x * 0.03, z * 0.03, 3);
  if (x > 440 && x < 1760 && z > 60 && z < 600) {
    const [dr, ry] = roadInfo(x, z), w = 1 - sm(8, 70, dr);
    if (w > 0) h += (ry - h) * w;
  }
  return h;
}
// sample points along the ghat road for the navigation graph
export const ghatPoints = (every = 12) => rp.filter((_, i) => i % every === 0 || i === NPTS).map((v) => ({ x: v.x, z: v.z }));
export const groundAt = (x, z) => heightAt(x, z);

export function buildTerrain() {
  const step = 35, nx = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / step), nz = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / step);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), idx = [];
  const H = new Float32Array((nx + 1) * (nz + 1));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = BOUNDS.x0 + i * step, z = BOUNDS.z0 + j * step, k = j * (nx + 1) + i;
    const h = heightAt(x, z); H[k] = h;
    pos[k * 3] = x; pos[k * 3 + 1] = h - 0.05 - 0.55 * (1 - sm(0, 140, Math.hypot(Math.max(0, x - W), Math.max(0, -z, z - W)))); pos[k * 3 + 2] = z;
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nrm = g.attributes.normal, c = new T.Color();
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = BOUNDS.x0 + i * step, z = BOUNDS.z0 + j * step, h = H[k], ny = nrm.getY(k);
    const n = fbm(x * 0.05, z * 0.05, 2);
    if (x < 0 && z > -20 && z < W + 20) c.setHex(0xd8c48a);                                  // beach
    else if (ny < 0.6 && h > 12) c.setHex(0x7d7769).lerp(new T.Color(0x5e5a50), n);         // bare rock
    else if (h > 130) c.setHex(0x8a8a64).lerp(new T.Color(0x6d7a4a), n);                     // dry high grass
    else if (h > 18) c.setHex(0x3f6f36).lerp(new T.Color(0x2f5a2e), n);                      // forest floor
    else c.setHex(0x59843f).lerp(new T.Color(0x6b9444), n);                                  // lowland grass
    const [dr] = (x > 440 && x < 1760 && z > 60 && z < 600) ? roadInfo(x, z) : [99];
    if (dr < 16) c.lerp(new T.Color(0x6b5d48), 1 - sm(8, 16, dr));                          // dirt shoulder
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
  mesh.receiveShadow = true; scene.add(mesh);

  // ---- road ribbon ----
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d');
  x.fillStyle = '#34363b'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e8e8e8'; x.fillRect(2, 0, 2, 64); x.fillRect(60, 0, 2, 64);
  x.fillStyle = '#f2d24b'; x.fillRect(31, 0, 2, 34);
  const rt = new T.CanvasTexture(cv); rt.wrapS = rt.wrapT = T.RepeatWrapping; rt.anisotropy = 4;
  const rpos = [], ruv = [], ridx = []; let s = 0;
  for (let i = 0; i <= NPTS; i++) {
    const a = rp[Math.max(0, i - 1)], b = rp[Math.min(NPTS, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1, nxn = -tz / l, nzn = tx / l;
    if (i) s += rp[i].distanceTo(rp[i - 1]);
    for (const side of [-1, 1]) { rpos.push(rp[i].x + nxn * side * ROAD_W / 2, RY[i] + 0.09, rp[i].z + nzn * side * ROAD_W / 2); ruv.push(side < 0 ? 0 : 1, s / 16); }
    if (i < NPTS) { const k = i * 2; ridx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rpos, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ruv, 2)); rg.setIndex(ridx); rg.computeVertexNormals();
  const road = new T.Mesh(rg, new T.MeshStandardMaterial({ map: rt, roughness: 0.9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); road.receiveShadow = true; scene.add(road);
  // roadside crash barrier posts (instanced) + viewpoint plateau
  const posts = []; for (let i = 0; i < NPTS; i += 2) for (const side of [-1, 1]) {
    const a = rp[Math.max(0, i - 1)], b = rp[Math.min(NPTS, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    posts.push([rp[i].x - ((b.z - a.z) / l) * side * (ROAD_W / 2 + 0.6), RY[i], rp[i].z + ((b.x - a.x) / l) * side * (ROAD_W / 2 + 0.6)]);
  }
  const pm = new T.InstancedMesh(new T.BoxGeometry(0.18, 0.9, 0.18), std(0xdddddd, 0.6), posts.length), o = new T.Object3D();
  posts.forEach((p, i) => { o.position.set(p[0], p[1] + 0.5, p[2]); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); }); pm.frustumCulled = false; scene.add(pm);
  const plat = new T.Mesh(new T.CylinderGeometry(21, 21, 0.25, 28), std(0x8c8a84, 0.9)); plat.position.set(END.x, END_Y + 0.1, END.z); plat.receiveShadow = true; scene.add(plat);
  const rail = new T.Mesh(new T.TorusGeometry(20, 0.09, 6, 40), std(0x333333, 0.5)); rail.rotation.x = PI / 2; rail.position.set(END.x, END_Y + 1.1, END.z); scene.add(rail);
  pois.push({ x: END.x, z: END.z, c: '#7bd88f', l: 'Skyline Point' });

  // ---- trees on the hills (instanced) ----
  const TN = 2600, tp = [];
  for (let n = 0; n < TN * 4 && tp.length < TN; n++) {
    const x = BOUNDS.x0 + 80 + rnd() * (BOUNDS.x1 - BOUNDS.x0 - 160), z = BOUNDS.z0 + rnd() * (BOUNDS.z1 - BOUNDS.z0);
    // cluster trees nearer the city so you see them, thinner far away
    const nearMira = Math.hypot(x - 700, z - 300) <= 150 + rnd() * 1300;
    const inGhats = x > 3500 && x < 7700 && rnd() < 0.78;
    const inRural = z > 2350 && rnd() < 0.18;
    if (!nearMira && !inGhats && !inRural) continue;
    if (x < W + 30 && z > -30 && z < W + 30) continue;
    const h = heightAt(x, z); if (h < 6 || h > 260) continue;
    const dr = (x > 440 && x < 1760 && z > 60 && z < 600) ? roadInfo(x, z)[0] : 99; if (dr < 16) continue;
    if (Math.hypot(x - END.x, z - END.z) < 28) continue;
    const e = heightAt(x + 2, z) - h; if (Math.abs(e) > 1.4) continue;
    tp.push([x, h, z, 0.9 + rnd() * 1.1]);
  }
  const tm = new T.InstancedMesh(new T.CylinderGeometry(0.3, 0.45, 4, 5), std(0x5a3d25), tp.length);
  const cm = new T.InstancedMesh(new T.ConeGeometry(2.6, 8, 6), std(0x1c4f24, 1), tp.length);
  tp.forEach((t, i) => {
    o.position.set(t[0], t[1] + 2 * t[3], t[2]); o.scale.setScalar(t[3]); o.updateMatrix(); tm.setMatrixAt(i, o.matrix);
    o.position.y = t[1] + 6.5 * t[3]; o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  });
  tm.frustumCulled = cm.frustumCulled = false; scene.add(tm, cm);
  // viewpoint lamps and sign
  for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; const p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 5, 6), std(0x333333)); p.position.set(END.x + Math.cos(a) * 18, END_Y + 2.6, END.z + Math.sin(a) * 18); scene.add(p); }
}
