// BANDRA district (block 3,3 and 4,3): the Neon Mahal nightclub (walk-in, with DJ, dancers, bar, sofas)
// and Filmistan: a sound-stage building plus an outdoor film-shoot backlot with a live scene being shot.
import * as T from 'three';
import { PI, clamp, rnd } from '../core/util.js';
import { P } from '../core/config.js';
import { scene } from '../core/engine.js';
import { boxes, seats, pois } from '../core/state.js';
import { std, neonMat, nightFx } from './materials.js';
import { registerObstacle } from './collision.js';
import { reserve } from './city.js';
import { makePerson } from '../characters/people.js';
import { SKINS } from '../characters/rig.js';
import { animate, playEmote, stopEmote, setFace } from '../characters/animator.js';

// ---- layout (world coordinates) ----
export const CLUB = { x0: 245, x1: 269, z0: 219, z1: 243, door: { x: 269, z: 231 }, floor: { x: 258, z: 231, r: 5 }, name: 'Neon Mahal' };
export const STUDIO = { x0: 245, x1: 269, z0: 247, z1: 271 };
export const LOT = { x0: 287, x1: 315, z0: 217, z1: 273 };
export const ZOYA_POS = { x: 258, z: 228.2 };
export const KAPOOR_POS = { x: 297, z: 241 };
export const inClub = (x, z) => x > CLUB.x0 + 0.4 && x < CLUB.x1 - 0.4 && z > CLUB.z0 + 0.4 && z < CLUB.z1 - 0.4;

// landmark blocks must be reserved before buildCity() runs
export function reserveBandra() {
  reserve(3, 3, 14, -14); reserve(3, 3, 14, 14); reserve(4, 3, -14, -14); reserve(4, 3, -14, 14);
}

const add = (m, x, y, z, shadow = true) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = shadow; scene.add(m); return m; };
const box = (w, h, d, mat, x, y, z, solid = false) => {
  const m = add(new T.Mesh(new T.BoxGeometry(w, h, d), mat), x, y, z);
  if (solid) boxes.push({ x, z, hw: w / 2, hd: d / 2 });
  return m;
};
function textTex(text, color, bg, w = 512, h = 128, font = 'bold 72px Impact, Arial Black, sans-serif') {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 18; g.fillStyle = color; g.fillText(text, w / 2, h / 2 + 4); g.fillText(text, w / 2, h / 2 + 4);
  const t = new T.CanvasTexture(c); return t;
}
function sign(text, color, w, h, x, y, z, ry, bg = null) {
  const mat = new T.MeshBasicMaterial({ map: textTex(text, color, bg), transparent: !bg });
  nightFx.neon.push({ mat, color: new T.Color(0xffffff) });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
}
const person = (x, z, yaw, shirt, pants, hair, opts) => {
  const c = makePerson('npc', { seed: Math.floor(Math.abs(x * 7 + z * 13)), shirt, pants, hair, ...opts }); c.root.position.set(x, 0.06, z); c.root.rotation.y = yaw; scene.add(c.root); return c;
};

export function buildBandra() {
  const live = {};  // per-frame updaters
  const crowd = []; // dancers
  const wallM = std(0x2a1740, 0.9), roofM = std(0x1b1030, 0.9);
  const pinkM = neonMat(0xff2fb8), cyanM = neonMat(0x22e0ff), redM = neonMat(0xff2030);

  // ================= NEON MAHAL NIGHTCLUB =================
  const { x0, x1, z0, z1 } = CLUB, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, H = 7, th = 0.5;
  // outer walls (east wall has a 4 m door gap)
  box(x1 - x0, H, th, wallM, cx, H / 2, z0 + th / 2, true);               // north
  box(x1 - x0, H, th, wallM, cx, H / 2, z1 - th / 2, true);               // south
  box(th, H, z1 - z0, wallM, x0 + th / 2, H / 2, cz, true);               // west
  const dz = CLUB.door.z, gap = 2.1;                                       // east wall in two parts + lintel
  box(th, H, dz - gap - z0, wallM, x1 - th / 2, H / 2, (z0 + dz - gap) / 2, true);
  box(th, H, z1 - (dz + gap), wallM, x1 - th / 2, H / 2, (z1 + dz + gap) / 2, true);
  box(th, H - 3.6, gap * 2, wallM, x1 - th / 2, 3.6 + (H - 3.6) / 2, dz);
  box(x1 - x0, 0.6, z1 - z0, roofM, cx, H + 0.3, cz);                      // roof
  // floor
  const floor = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), std(0x14101c, 0.35)); floor.rotation.x = -PI / 2; add(floor, cx, 0.07, cz, false); floor.receiveShadow = true;
  // neon trim around the building + door frame
  for (const [w, h, d, x, y, z] of [[x1 - x0, 0.25, 0.25, cx, H + 0.7, z0], [x1 - x0, 0.25, 0.25, cx, H + 0.7, z1], [0.25, 0.25, z1 - z0, x0, H + 0.7, cz], [0.25, 0.25, z1 - z0, x1, H + 0.7, cz],
    [0.25, 3.6, 0.25, x1 + 0.05, 1.8, dz - gap], [0.25, 3.6, 0.25, x1 + 0.05, 1.8, dz + gap], [0.25, 0.25, gap * 2 + 0.25, x1 + 0.05, 3.6, dz]]) box(w, h, d, pinkM, x, y, z, false).castShadow = false;
  sign('NEON MAHAL', '#ff4fd8', 14, 3.5, x1 + 0.35, 5.3, dz, PI / 2);
  sign('NEON MAHAL', '#22e0ff', 14, 3.5, cx, 5.3, z0 - 0.3, PI);
  sign('★ VIP LOUNGE ★', '#ffd24a', 6, 1.2, x1 + 0.3, 2.9 + 1.2, dz - 6, PI / 2);

  // ---- entrance revamp: porch canopy, red carpet, velvet ropes, bouncers, sliding glass doors, windows ----
  {
    const glassM = new T.MeshStandardMaterial({ color: 0x66d9ff, roughness: 0.1, metalness: 0.6, transparent: true, opacity: 0.45 });
    const frameM = std(0x15101f, 0.4), goldM = std(0xd4af37, 0.3);
    const leaves = [-1, 1].map((sd) => {
      const g = new T.Group(); g.position.set(x1 - 0.2, 0, dz + sd * gap / 2);
      const pane = new T.Mesh(new T.BoxGeometry(0.1, 3.4, gap), glassM); pane.position.y = 1.75; g.add(pane);
      const fr = new T.Mesh(new T.BoxGeometry(0.16, 3.5, 0.12), frameM); fr.position.set(0, 1.75, -sd * gap / 2 + sd * 0.0); g.add(fr);
      const hd = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.0, 6), goldM); hd.position.set(0.14, 1.7, -sd * gap * 0.38); g.add(hd);
      scene.add(g); return { g, sd, base: dz + sd * gap / 2, o: 0 };
    });
    live.doors = (dt, px, pz) => {
      const want = Math.hypot(px - x1, pz - dz) < 6 ? 1 : 0;
      for (const l of leaves) { l.o += (want - l.o) * Math.min(1, dt * 5); l.g.position.z = l.base + l.sd * l.o * (gap / 2 + 0.15); }
    };
    // porch: canopy on posts, red carpet to the kerb, rope stanchions
    box(5, 0.25, 8, std(0x2a1740, 0.7), x1 + 2.4, 4.2, dz, false);
    for (const sd of [-1, 1]) box(0.25, 4.2, 0.25, goldM, x1 + 4.7, 2.1, dz + sd * 3.6, true);
    box(0.15, 0.3, 8, pinkM, x1 + 4.9, 4.2, dz, false).castShadow = false;
    const carpet = new T.Mesh(new T.PlaneGeometry(6.5, 3), std(0xa0101e, 0.95)); carpet.rotation.x = -PI / 2; add(carpet, x1 + 3.2, 0.12, dz, false);
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { const px_ = x1 + 0.8 + i * 1.7; box(0.1, 1.0, 0.1, goldM, px_, 0.5, dz + sd * 1.7, false, false); if (i) box(1.7, 0.05, 0.05, std(0x8b0000, 0.8), px_ - 0.85, 0.9, dz + sd * 1.7, false, false); }
    // bouncers
    for (const sd of [-1, 1]) { const b = person(x1 + 1.2, dz + sd * 2.6, -PI / 2, 0x0a0a0a, 0x0a0a0a, 0x111111, { skin: SKINS[sd > 0 ? 2 : 5] }); crowd.push({ c: b }); }
    // windows with pink glow on the long walls + brick pilasters
    const winM = neonMat(0x7a2cff);
    for (const zz of [z0 - 0.02, z1 + 0.02]) for (let i = 0; i < 4; i++) { box(3, 2.2, 0.08, winM, x0 + 4 + i * 5.2, 3.6, zz, false, false); box(0.5, H, 0.4, frameM, x0 + 1.5 + i * 5.2, H / 2, zz, false, false); }
    box(7, 0.6, 5, std(0x2a1740, 0.8), x1 + 2.2, 0.3, dz, false, false);   // step platform
  }

  // dance floor: animated colour tiles
  const dfC = document.createElement('canvas'); dfC.width = dfC.height = 64; const dfG = dfC.getContext('2d');
  const dfT = new T.CanvasTexture(dfC); dfT.magFilter = T.NearestFilter;
  const df = new T.Mesh(new T.PlaneGeometry(10.4, 10.4), new T.MeshBasicMaterial({ map: dfT })); df.rotation.x = -PI / 2; add(df, CLUB.floor.x, 0.1, CLUB.floor.z, false);
  let dfT0 = 0;
  live.floor = (now) => {
    if (now - dfT0 < 0.14) return; dfT0 = now;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const hue = (now * 40 + i * 28 + j * 17 + Math.sin(now + i) * 40) % 360, on = (i + j + Math.floor(now * 2.5)) % 2;
      dfG.fillStyle = `hsl(${hue},90%,${on ? 55 : 30}%)`; dfG.fillRect(i * 8, j * 8, 8, 8);
    }
    dfT.needsUpdate = true;
  };
  // DJ stage + booth on the west side, facing east
  box(4, 0.5, 10, std(0x221a33, 0.5), x0 + 2.8, 0.25, cz, true);
  box(1.2, 1.1, 4, std(0x111111, 0.4), x0 + 4.2, 1.05, cz, false);
  box(1.0, 0.05, 3.6, cyanM, x0 + 4.2, 1.62, cz, false).castShadow = false;
  for (const zz of [-4, 4]) { box(1.2, 2.4, 1.2, std(0x0d0d0d, 0.6), x0 + 1.6, 1.7, cz + zz, false); box(0.7, 0.7, 0.05, cyanM, x0 + 2.22, 2.1, cz + zz, false).castShadow = false; }
  const dj = person(x0 + 3.6, cz, PI / 2, 0x111111, 0x1b1b1b, 0x101010, { skin: SKINS[1] }); dj.root.position.y = 0.5; playEmote(dj, 'dj'); crowd.push({ c: dj, dj: true });
  // bar on the north wall
  box(11, 1.15, 1.1, std(0x3a2214, 0.4), 259, 0.58, z0 + 2.6, true);
  box(11, 0.06, 1.2, std(0xd9a441, 0.2), 259, 1.18, z0 + 2.6, false);
  box(11, 2.4, 0.3, std(0x2a1a10, 0.6), 259, 2.6, z0 + 0.9, false);
  for (let i = 0; i < 9; i++) box(0.22, 0.5, 0.22, std([0xff7043, 0x66bb6a, 0x42a5f5, 0xffee58][i % 4], 0.2), 254.5 + i * 1.1, 3.1 - (i % 2) * 0.6, z0 + 1.0, false);
  box(11, 0.2, 0.2, cyanM, 259, 4.1, z0 + 0.8, false).castShadow = false;
  for (let i = 0; i < 5; i++) { const s = box(0.5, 0.06, 0.5, std(0xaa2244, 0.5), 255 + i * 2.1, 0.8, z0 + 4.0, false); box(0.1, 0.8, 0.1, std(0x222222), 255 + i * 2.1, 0.4, z0 + 4.0, false); s.castShadow = true; }
  const barman = person(259, z0 + 1.7, 0, 0xf5f5f5, 0x111111, 0x1a1a1a, { skin: SKINS[2] }); setFace(barman, 'happy'); crowd.push({ c: barman, bar: true });
  // VIP sofas on the south wall (sit with F)
  for (let i = 0; i < 3; i++) {
    const sx = 252 + i * 6.4, sz = z1 - 1.6;
    box(3.4, 0.45, 1.3, std(0x8a1c4a, 0.6), sx, 0.3, sz, false);
    box(3.4, 0.7, 0.3, std(0x8a1c4a, 0.6), sx, 0.75, sz + 0.55, false);
    box(1.0, 0.4, 0.9, std(0x222233, 0.3), sx, 0.2, sz - 1.7, false);  // little table
    boxes.push({ x: sx, z: sz + 0.45, hw: 1.7, hd: 0.2 });
    seats.push({ x: sx - 0.9, z: sz, yaw: PI, y: 0.04, name: 'sofa' }, { x: sx + 0.9, z: sz, yaw: PI, y: 0.04, name: 'sofa' });
  }
  // speakers
  for (const zz of [z0 + 3, z1 - 3]) box(1.2, 2.2, 1.2, std(0x0d0d0d, 0.6), x1 - 1.4, 1.1, zz, true);
  // disco ball + beams + coloured lights
  const ball = add(new T.Mesh(new T.SphereGeometry(0.7, 14, 10), new T.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.9, roughness: 0.15, emissive: 0x333344 })), CLUB.floor.x, 6.0, CLUB.floor.z, false);
  const rod = box(0.05, 1, 0.05, std(0x888888), CLUB.floor.x, 6.8, CLUB.floor.z, false);
  const beams = new T.Group(); beams.position.set(CLUB.floor.x, 6.8, CLUB.floor.z); scene.add(beams);
  const beamMats = [];
  for (let i = 0; i < 6; i++) {
    const m = new T.MeshBasicMaterial({ color: 0xff2fb8, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }); beamMats.push(m);
    const cone = new T.Mesh(new T.ConeGeometry(1.5, 7.5, 12, 1, true), m); cone.geometry.translate(0, -3.75, 0); cone.rotation.set(0.5, (i / 6) * PI * 2, 0.35); cone.rotation.order = 'YXZ'; beams.add(cone);
  }
  const lightA = new T.PointLight(0xff2fb8, 0, 26, 1.4), lightB = new T.PointLight(0x22e0ff, 0, 26, 1.4);
  lightA.position.set(CLUB.floor.x - 3, 5.5, CLUB.floor.z); lightB.position.set(CLUB.floor.x + 3, 5.5, CLUB.floor.z); scene.add(lightA, lightB);
  // dancers
  const dcols = [0xe91e63, 0x00bcd4, 0xffeb3b, 0x9c27b0, 0xff5722, 0x4caf50, 0x3f51b5, 0xf44336, 0xffffff];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * PI * 2, rr = 1.6 + (i % 3) * 1.3, female = i % 2 === 0;
    const x = CLUB.floor.x + Math.cos(a) * rr, z = CLUB.floor.z + Math.sin(a) * rr;
    const c = person(x, z, Math.atan2(CLUB.floor.x - x, CLUB.floor.z - z) + (rnd() - 0.5) * 1.5, dcols[i % 9], 0x222233, female ? 0x1b0f0a : 0x151515,
      { skin: SKINS[i % SKINS.length], female, dress: female ? dcols[(i + 4) % 9] : undefined });
    playEmote(c, i % 3 === 0 ? 'dance' : 'dance2'); c.A.emT = rnd() * 10; if (i % 4 === 0) setFace(c, 'laugh');
    crowd.push({ c });
  }
  live.dance = (dt, near) => { for (const d of crowd) { if (near || d.c.root.position.distanceToSquared(scene.userData.focus || d.c.root.position) < 6400) animate(d.c, dt, 0, false, false, 0); } };

  // ================= FILMISTAN STUDIOS (sound stage) =================
  {
    const { x0: a0, x1: a1, z0: b0, z1: b1 } = STUDIO, scx = (a0 + a1) / 2, scz = (b0 + b1) / 2;
    box(a1 - a0, 16, b1 - b0, std(0xd9d2c6, 0.9), scx, 8, scz, true);
    box(a1 - a0 + 1, 1.2, b1 - b0 + 1, std(0x8b2c2c, 0.8), scx, 16.4, scz, false);
    box(11, 7, 0.4, std(0x4b4f58, 0.5), scx, 3.5, b1 + 0.2 - 0.0, false);                         // roller door on south face
    for (let i = 0; i < 6; i++) box(10.8, 0.06, 0.05, std(0x30343b), scx, 0.8 + i * 1.1, b1 + 0.45, false);
    sign('FILMISTAN STUDIOS', '#ffd24a', 15, 3.4, scx, 10.2, b1 + 0.42, 0, '#1a1a1a');
    const lamp = box(1.4, 0.7, 0.3, redM, scx, 8.2, b1 + 0.4, false); lamp.castShadow = false;
    sign('NOW SHOOTING', '#ff3030', 6, 1.0, scx, 7.4, b1 + 0.42, 0, '#1a1a1a');
    live.shootLamp = (now) => { redM.color.setRGB(1, 0.12, 0.15).multiplyScalar(Math.sin(now * 3) > 0 ? 1.2 : 0.35); };
  }

  // ---- backlot dressing: vanity vans, light stands, crowd barriers, director chairs, craft table ----
  {
    const vanM = std(0xf2f2f2, 0.6), tyre = std(0x111111), blue = std(0x2a5bd7, 0.7);
    for (const [vx, vz, vr] of [[292, 214, 0], [300, 214, 0], [330, 250, PI / 2]]) {
      const g = new T.Group(); const body = new T.Mesh(new T.BoxGeometry(7, 3, 2.6), vanM); body.position.y = 2; g.add(body);
      const stripe = new T.Mesh(new T.BoxGeometry(7.05, 0.5, 2.65), blue); stripe.position.y = 1.7; g.add(stripe);
      for (const wx of [-2.3, 2.3]) for (const wz of [-1.3, 1.3]) { const w = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.3, 10), tyre); w.rotation.x = PI / 2; w.position.set(wx, 0.5, wz); g.add(w); }
      g.position.set(vx, 0, vz); g.rotation.y = vr; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(g);
      boxes.push({ x: vx, z: vz, hw: vr ? 1.4 : 3.6, hd: vr ? 3.6 : 1.4 });
    }
    for (const [lx, lz] of [[303, 222], [320, 222], [303, 242], [320, 242]]) {
      registerObstacle(lx, lz, 0.42, 0.42, 'film-light-stand');
      box(0.12, 5, 0.12, std(0x222222), lx, 2.5, lz, false, false); box(1.1, 0.8, 0.5, neonMat(0xfff3c4), lx, 5.2, lz, false, false);
      const sp = new T.PointLight(0xfff3c4, 0, 22, 1.5); sp.position.set(lx, 5, lz); scene.add(sp); (live.sets ||= []).push(sp);
    }
    for (let i = 0; i < 8; i++) {
      const bx = 294 + i * 2.4;
      box(2.2, 1, 0.12, std(i % 2 ? 0xffd24a : 0x222222, 0.7), bx, 0.5, 258, false, false);
      registerObstacle(bx, 258, 1.12, 0.2, 'film-crowd-barrier');
    }
    for (let i = 0; i < 3; i++) { const cx_ = 340 + i * 1.3, cz_ = 226; box(0.6, 0.1, 0.6, std(0x222222), cx_, 0.55, cz_, false, false); box(0.6, 0.7, 0.05, std(0xd9381e), cx_, 0.95, cz_ - 0.3, false, false); }
    box(3, 0.9, 1.2, std(0xffffff, 0.8), 340, 0.45, 233, true);   // craft-services table
  }

  // ================= BACKLOT: live film shoot =================
  const setX = 311, setZ = 231;
  {
    // fake old-Bombay chawl facade (solid) with balconies and laundry
    box(0.8, 11, 20, std(0xcf9b6a, 0.95), setX, 5.5, setZ, true);
    for (let f = 0; f < 3; f++) for (let k = 0; k < 4; k++) {
      box(0.5, 1.5, 2.2, std(0x2f6f6a, 0.8), setX - 0.6, 2.2 + f * 3.2, setZ - 7.5 + k * 5, false);
      box(1.4, 0.15, 3, std(0x7d5a3c, 0.8), setX - 1.0, 1.2 + f * 3.2, setZ - 7.5 + k * 5, false);
      box(0.05, 0.9, 2.2, std([0xe53935, 0xfdd835, 0x1e88e5, 0x43a047][(f + k) % 4], 1), setX - 1.6, 2.2 + f * 3.2, setZ - 7.5 + k * 5, false);
    }
    box(0.4, 1.4, 8, std(0xf1e6d0), setX - 0.6, 0.7, setZ + 14, false);
    sign('FILMISTAN BACKLOT', '#ffd24a', 12, 2.4, 288.2, 5, 245, PI / 2, '#1a1a1a');
    // camera on dolly track, crane-less but with operator
    box(0.3, 0.1, 14, std(0x555555), 297, 0.08, setZ, false);
    const dolly = new T.Group(); dolly.position.set(297, 0.1, setZ); scene.add(dolly);
    const dm = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), std(c, 0.5)); m.position.set(x, y, z); m.castShadow = true; dolly.add(m); return m; };
    dm(1.2, 0.2, 1.2, 0x333333, 0, 0.2, 0); dm(0.25, 1.1, 0.25, 0x222222, 0, 0.85, 0); dm(0.7, 0.45, 0.9, 0x1a1a1a, 0, 1.55, 0); dm(0.35, 0.35, 0.5, 0x111111, 0.5, 1.6, 0); dm(0.4, 0.25, 0.5, 0x111111, -0.2, 1.8, 0.2);
    const camMan = person(295.7, setZ, PI / 2, 0x37474f, 0x263238, 0x111111, { skin: SKINS[3] }); camMan.root.parent.remove(camMan.root); dolly.add(camMan.root); camMan.root.position.set(-1.3, 0.04, 0); camMan.root.rotation.y = PI / 2; setFace(camMan, 'neutral');
    live.dolly = (now) => { dolly.position.z = setZ + Math.sin(now * 0.25) * 4; };
    // light stands with softboxes
    for (const [lx, lz, ry] of [[303, 224, 0.4], [303, 238, -0.4], [298, 244, -PI / 2 + 0.7]]) {
      const g = new T.Group(); g.position.set(lx, 0, lz); g.rotation.y = ry + PI / 2; scene.add(g);
      const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.08, 4.2, 6), std(0x222222)); pole.position.y = 2.1; g.add(pole);
      const sb = new T.Mesh(new T.BoxGeometry(0.2, 1.4, 1.8), new T.MeshBasicMaterial({ color: 0xfff3cf })); sb.position.set(0, 4.3, 0); g.add(sb);
      nightFx.neon.push({ mat: sb.material, color: new T.Color(0xfff3cf) });
    }
    const setLight = new T.PointLight(0xffe8c0, 0, 45, 1.2); setLight.position.set(302, 6, setZ); scene.add(setLight);
    live.setLight = (nf) => { setLight.intensity = 0.5 + nf * 2.4; };
    // director's chairs
    for (const zz of [239.5, 242.5]) {
      box(0.7, 0.07, 0.7, std(0x1a237e), 292.5, 0.62, zz, false); box(0.07, 0.6, 0.7, std(0x1a237e), 292.1, 1.0, zz, false);
      for (const [ox, oz] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) box(0.05, 0.6, 0.05, std(0x5d4037), 292.5 + ox, 0.3, zz + oz, false);
      seats.push({ x: 292.5, z: zz, yaw: PI / 2, y: 0.18, name: 'chair' });
      registerObstacle(292.5, zz, 0.48, 0.48, 'director-chair');
    }
    // the actors: a scene cycling through emotions
    const actor = person(303.5, setZ - 1.4, PI / 2 + 0.5, 0xf5ecd2, 0xf5ecd2, 0x151515, { skin: SKINS[2] });
    const actress = person(305.0, setZ + 1.0, -PI / 2 - 0.4, 0xd81b60, 0x4a148c, 0x1b0f0a, { skin: SKINS[4], female: true, dress: 0xd81b60 });
    const beats = [['happy', 'flirty', null, null], ['surprised', 'worried', null, 'shrug'], ['sad', 'sad', 'think', null], ['angry', 'angry', null, 'shrug'], ['laugh', 'laugh', 'cheer', 'clap'], ['neutral', 'neutral', 'wave', null]];
    let beat = -1;
    const clapper = person(300.2, setZ - 4, PI / 2, 0xfdd835, 0x263238, 0x222222, { skin: SKINS[0] });
    live.scene = (dt, now) => {
      const b = Math.floor(now / 4.4) % beats.length;
      if (b !== beat) {
        beat = b; const [fa, fb, ea, eb] = beats[b];
        setFace(actor, fa); setFace(actress, fb); if (ea) playEmote(actor, ea); else stopEmote(actor); if (eb) playEmote(actress, eb); else stopEmote(actress);
        setFace(actor, fa); setFace(actress, fb);
        if (b === 0) playEmote(clapper, 'clap'); else if (b === 1) stopEmote(clapper);
      }
      animate(actor, dt, 0, false, false, 0); animate(actress, dt, 0, false, false, 0); animate(clapper, dt, 0, false, false, 0); animate(camMan, dt, 0, false, false, 0);
    };
  }

  pois.push({ x: cx, z: cz, c: '#ff4fd8', l: 'Neon Mahal' }, { x: (STUDIO.x0 + STUDIO.x1) / 2, z: (STUDIO.z0 + STUDIO.z1) / 2, c: '#ffd24a', l: 'Filmistan' }, { x: 300, z: 232, c: '#ffd24a', l: 'Backlot' });

  return {
    zoyaDancer: null,
    update(dt, now, px, pz, nf) {
      const near = Math.hypot(px - cx, pz - cz) < 90, nearLot = Math.hypot(px - 300, pz - 232) < 90, inside = inClub(px, pz);
      scene.userData.focus = new T.Vector3(px, 0, pz); if (live.doors) live.doors(dt, px, pz); if (live.sets) for (const l of live.sets) l.intensity = nearLot ? nf * 1.5 : 0;
      lightA.intensity = near ? 1.6 + Math.sin(now * 4) * 0.9 : 0; lightB.intensity = near ? 1.6 + Math.cos(now * 4) * 0.9 : 0;
      if (near) {
        live.floor(now); live.dance(dt, inside); ball.rotation.y = now * 0.6; beams.rotation.y = now * 0.45;
        beamMats.forEach((m, i) => m.color.setHSL(((now * 0.12 + i / 6) % 1), 1, 0.55));
        pinkM.color.setRGB(1, 0.18, 0.72).multiplyScalar(0.8 + Math.sin(now * 5) * 0.25);
      }
      live.shootLamp(now);
      if (nearLot) { live.scene(dt, now); live.dolly(now); }
      live.setLight(nf);
      crowd.forEach((d) => { d.c.root.visible = near; });
    },
    inside: (x, z) => inClub(x, z),
  };
}
