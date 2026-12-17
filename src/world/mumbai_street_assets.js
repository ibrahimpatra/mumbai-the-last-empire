// Original Mumbai street props built from reusable PBR meshes.
// These are game-ready procedural assets: no external copyrighted models required.
import * as T from 'three';

const mat = (color, roughness = 0.78, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const M = {
  rickshawGreen: mat(0x087c45, 0.62),
  rickshawYellow: mat(0xf2bd27, 0.58),
  rubber: mat(0x171a1b, 0.94),
  steel: mat(0x737c80, 0.38, 0.72),
  darkSteel: mat(0x30383b, 0.65, 0.55),
  glass: new T.MeshPhysicalMaterial({ color: 0x6c9eaa, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.62, side: T.DoubleSide }),
  seat: mat(0x26201b, 0.92),
  wood: mat(0x82532f, 0.84),
  woodLight: mat(0xb17b48, 0.82),
  cream: mat(0xe7dfc8, 0.86),
  red: mat(0xb82925, 0.72),
  blue: mat(0x1d4261, 0.6),
  black: mat(0x111518, 0.82),
  white: mat(0xd8d4c8, 0.7),
  chrome: mat(0xb8c0c4, 0.3, 0.8),
};

function addMesh(group, geometry, material, x, y, z, rx = 0, ry = 0, rz = 0) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}
const box = (g, w, h, d, material, x, y, z, rx = 0, ry = 0, rz = 0) =>
  addMesh(g, new T.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz);
const cylinder = (g, rt, rb, h, material, x, y, z, segments = 12, rx = 0, ry = 0, rz = 0) =>
  addMesh(g, new T.CylinderGeometry(rt, rb, h, segments), material, x, y, z, rx, ry, rz);

function signTexture(line1, line2, fill = '#173a31', ink = '#fff1c7') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#d9b45b';
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, 502, 150);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = 'bold 48px Arial, sans-serif';
  ctx.fillText(line1, 256, 59);
  ctx.font = 'bold 25px Arial, sans-serif';
  ctx.fillText(line2, 256, 112);
  const texture = new T.CanvasTexture(canvas);
  texture.encoding = T.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}
function addSign(group, width, height, texture, x, y, z, ry = 0) {
  const material = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide, toneMapped: false });
  return addMesh(group, new T.PlaneGeometry(width, height), material, x, y, z, 0, ry, 0);
}

export function buildAutoRickshaw() {
  const g = new T.Group();
  g.name = 'Mumbai Auto Rickshaw';
  // Lower body, driver nose, rear engine cover and passenger footboard.
  box(g, 1.42, 0.62, 2.18, M.rickshawGreen, 0, 0.83, -0.03);
  box(g, 1.18, 0.37, 0.62, M.rickshawGreen, 0, 1.25, 0.77, -0.12);
  box(g, 1.42, 0.16, 1.55, M.rickshawYellow, 0, 1.94, -0.12);
  box(g, 1.52, 0.08, 1.63, M.rickshawYellow, 0, 1.84, -0.12);
  box(g, 1.35, 0.1, 1.75, M.black, 0, 0.48, -0.06);
  // Passenger bench and backrest.
  box(g, 1.08, 0.16, 0.72, M.seat, 0, 1.22, -0.42);
  box(g, 1.08, 0.62, 0.13, M.seat, 0, 1.48, -0.81);
  // Front windscreen and side canopy rails.
  box(g, 1.08, 0.53, 0.055, M.glass, 0, 1.51, 0.92, -0.16);
  for (const x of [-0.64, 0.64]) {
    box(g, 0.075, 0.92, 0.075, M.rickshawYellow, x, 1.43, 0.72);
    box(g, 0.075, 0.92, 0.075, M.rickshawYellow, x, 1.43, -0.75);
    box(g, 0.07, 0.42, 1.36, M.rickshawGreen, x, 0.9, -0.12);
    box(g, 0.06, 0.05, 1.38, M.rickshawYellow, x, 1.18, -0.12);
  }
  // Rear screen, hood trim and canopy edge.
  box(g, 1.08, 0.46, 0.05, M.glass, 0, 1.51, -0.91);
  box(g, 1.56, 0.08, 0.1, M.darkSteel, 0, 1.78, 0.75);
  box(g, 1.52, 0.08, 0.1, M.darkSteel, 0, 1.78, -0.95);
  // Front apron, lamps, indicators and bumper.
  box(g, 0.88, 0.3, 0.09, M.rickshawYellow, 0, 0.96, 1.08, -0.1);
  for (const x of [-0.42, 0.42]) {
    addMesh(g, new T.CylinderGeometry(0.105, 0.105, 0.08, 16), M.white, x, 1.02, 1.145, Math.PI / 2);
    addMesh(g, new T.SphereGeometry(0.07, 10, 8), M.red, x * 1.55, 0.92, 1.13);
    addMesh(g, new T.SphereGeometry(0.065, 10, 8), M.red, x, 1.02, -1.14);
  }
  box(g, 1.42, 0.09, 0.12, M.chrome, 0, 0.59, 1.12);
  // Three road wheels with detailed hubs.
  const tire = new T.TorusGeometry(0.34, 0.105, 10, 22);
  const hub = new T.CylinderGeometry(0.205, 0.205, 0.17, 16);
  for (const [x, z] of [[-0.75, -0.58], [0.75, -0.58], [0, 1.12]]) {
    addMesh(g, tire, M.rubber, x, 0.4, z, 0, Math.PI / 2, 0);
    addMesh(g, hub, M.chrome, x, 0.4, z, 0, 0, Math.PI / 2);
    addMesh(g, new T.CylinderGeometry(0.07, 0.07, 0.19, 12), M.darkSteel, x, 0.4, z, 0, 0, Math.PI / 2);
  }
  // Mirrors, handlebar, side rails and small number plate.
  for (const x of [-0.72, 0.72]) {
    cylinder(g, 0.025, 0.025, 0.34, M.darkSteel, x, 1.65, 0.84, 8, 0, 0, Math.PI / 5);
    addMesh(g, new T.SphereGeometry(0.095, 12, 8), M.chrome, x * 1.1, 1.82, 0.89);
  }
  box(g, 0.46, 0.13, 0.04, M.black, 0, 0.72, 1.19);
  addSign(g, 0.4, 0.1, signTexture('MH 02', 'MUMBAI'), 0, 0.72, 1.215);
  return g;
}

export function buildChaiCart() {
  const g = new T.Group();
  g.name = 'Mumbai Cutting Chai Cart';
  // Cart body and timber counter.
  box(g, 1.52, 0.72, 0.84, M.wood, 0, 0.78, 0);
  box(g, 1.68, 0.13, 0.95, M.woodLight, 0, 1.2, 0);
  box(g, 1.42, 0.46, 0.08, M.darkSteel, 0, 0.77, 0.47);
  // Four legs and cross braces.
  for (const x of [-0.68, 0.68]) for (const z of [-0.32, 0.32]) {
    box(g, 0.075, 0.64, 0.075, M.darkSteel, x, 0.34, z);
  }
  // Roof poles, canopy and alternating cloth stripes.
  for (const x of [-0.78, 0.78]) {
    cylinder(g, 0.035, 0.045, 1.02, M.darkSteel, x, 1.72, -0.05, 8);
  }
  box(g, 1.88, 0.1, 1.2, M.red, 0, 2.2, -0.04);
  const stripeMats = [M.cream, M.red, M.cream, M.red, M.cream, M.red];
  for (let i = 0; i < 6; i++) {
    box(g, 1.88 / 6 + 0.015, 0.025, 1.24, stripeMats[i], -0.94 + (i + 0.5) * (1.88 / 6), 2.265, -0.04);
  }
  // Kettle, tea glasses, small burner and serving tray.
  cylinder(g, 0.22, 0.24, 0.38, M.chrome, -0.32, 1.46, -0.06, 18);
  cylinder(g, 0.16, 0.19, 0.08, M.chrome, -0.32, 1.69, -0.06, 16);
  addMesh(g, new T.TorusGeometry(0.13, 0.025, 8, 16, Math.PI), M.chrome, -0.32, 1.68, -0.06, 0, 0, Math.PI / 2);
  cylinder(g, 0.07, 0.11, 0.16, M.black, 0.38, 1.34, 0.02, 12);
  for (let i = 0; i < 3; i++) {
    cylinder(g, 0.055, 0.07, 0.14, M.glass, 0.12 + i * 0.18, 1.35, 0.3, 12);
    cylinder(g, 0.05, 0.05, 0.07, mat(0x9b5a2c, 0.36), 0.12 + i * 0.18, 1.39, 0.3, 12);
  }
  // Push handles and two rubber wheels.
  for (const x of [-0.61, 0.61]) {
    cylinder(g, 0.045, 0.045, 0.42, M.darkSteel, x, 0.72, -0.63, 8, Math.PI / 2);
    addMesh(g, new T.TorusGeometry(0.22, 0.07, 8, 18), M.rubber, x, 0.36, -0.4, Math.PI / 2, 0, 0);
    addMesh(g, new T.CylinderGeometry(0.11, 0.11, 0.13, 12), M.chrome, x, 0.36, -0.4, 0, 0, Math.PI / 2);
  }
  addSign(g, 1.35, 0.36, signTexture('MUMBAI CHAI', 'CUTTING • HOT TEA', '#6c271c'), 0, 1.03, 0.49);
  return g;
}

export function buildBestBusShelter() {
  const g = new T.Group();
  g.name = 'BEST Bus Shelter';
  // Four powder-coated posts and the red route canopy.
  for (const x of [-1.22, 1.22]) for (const z of [-0.72, 0.72]) {
    box(g, 0.075, 2.55, 0.075, M.darkSteel, x, 1.27, z);
  }
  box(g, 2.62, 0.16, 1.68, M.red, 0, 2.53, 0);
  box(g, 2.68, 0.12, 0.18, M.cream, 0, 2.39, 0.77);
  // Rear rain screen and side glass, with slim metal mullions.
  box(g, 2.38, 1.45, 0.045, M.glass, 0, 1.54, -0.72);
  for (const x of [-0.8, 0, 0.8]) box(g, 0.035, 1.45, 0.06, M.darkSteel, x, 1.54, -0.75);
  for (const x of [-1.22, 1.22]) box(g, 0.045, 1.4, 1.38, M.glass, x, 1.55, 0);
  // Bench, supports and concrete base.
  box(g, 1.82, 0.12, 0.42, M.blue, 0, 0.78, -0.1);
  box(g, 1.82, 0.1, 0.13, M.cream, 0, 0.88, -0.31);
  for (const x of [-0.72, 0.72]) box(g, 0.07, 0.68, 0.07, M.darkSteel, x, 0.42, -0.1);
  box(g, 2.6, 0.12, 1.65, mat(0x77766f, 0.95), 0, 0.06, 0);
  addSign(g, 1.9, 0.48, signTexture('BEST BUS STOP', 'ROUTE 66  •  FORT', '#982c25'), 0, 2.08, 0.81);
  box(g, 0.52, 0.12, 0.04, M.black, -0.85, 1.28, 0.78);
  return g;
}
