// Rotating circular minimap + the full map used by the phone.
import { $, PI } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { S, boxes, pois } from '../core/state.js';
import { parks } from '../world/city.js';
import { car } from '../vehicles/car.js';
import { nav } from '../world/nav.js';
import { LOTS, ROADS } from '../world/layout.js';

const MX = (x) => (x + 80) * 0.5, MZ = (z) => (z + 30) * 0.5;
const mc = $('mm').getContext('2d');
export const mapC = document.createElement('canvas');
mapC.width = (W + 110) * 0.5; mapC.height = (W + 60) * 0.5;

export function buildMinimap() {
  const g = mapC.getContext('2d');
  g.fillStyle = '#1d6fa5'; g.fillRect(0, 0, mapC.width, mapC.height);
  g.fillStyle = '#d8c48a'; g.fillRect(MX(-60), 0, 30, mapC.height);
  g.fillStyle = '#4f7a3a'; g.fillRect(MX(0), 0, mapC.width, mapC.height);
  g.fillStyle = '#6b6f66'; g.fillRect(MX(0), MZ(0), W * 0.5, W * 0.5);
  LOTS.forEach((l) => { g.save(); g.translate(MX(l.x), MZ(l.z)); g.rotate(-l.r); g.fillStyle = l.park ? '#2f8a3e' : '#8a8a84'; g.fillRect(-l.w / 4, -l.d / 4, l.w / 2, l.d / 2); g.restore(); });
  g.strokeStyle = '#3b3d42'; g.lineJoin = 'round';
  ROADS.forEach((r) => { g.lineWidth = r.w * 0.5; g.beginPath(); r.pts.forEach((q, k) => (k ? g.lineTo(MX(q.x), MZ(q.z)) : g.moveTo(MX(q.x), MZ(q.z)))); g.stroke(); });
  pois.forEach((p) => { g.fillStyle = p.c; g.beginPath(); g.arc(MX(p.x), MZ(p.z), 4, 0, 2 * PI); g.fill(); });
}

export function drawMinimap(px, pz) {
  mc.save(); mc.clearRect(0, 0, 150, 150); mc.beginPath(); mc.arc(75, 75, 75, 0, 2 * PI); mc.clip();
  mc.fillStyle = '#0a1a2a'; mc.fillRect(0, 0, 150, 150);
  mc.translate(75, 75); mc.rotate(S.yaw); mc.drawImage(mapC, -MX(px), -MZ(pz));
  if (nav.pts.length > 1) { mc.strokeStyle = '#ffd24a'; mc.lineWidth = 3; mc.lineJoin = 'round'; mc.beginPath(); nav.pts.forEach((q, i) => (i ? mc.lineTo(MX(q.x) - MX(px), MZ(q.z) - MZ(pz)) : mc.moveTo(MX(q.x) - MX(px), MZ(q.z) - MZ(pz)))); mc.stroke(); }
  if (nav.wp) { const wx_ = MX(nav.wp.x) - MX(px), wz_ = MZ(nav.wp.z) - MZ(pz), wl = Math.hypot(wx_, wz_), wc = Math.min(wl, 66) / (wl || 1); mc.fillStyle = '#4aa8ff'; mc.strokeStyle = '#000'; mc.lineWidth = 2; mc.beginPath(); mc.arc(wx_ * wc, wz_ * wc, 5, 0, 2 * PI); mc.fill(); mc.stroke(); }
  mc.fillStyle = '#ff4040'; mc.fillRect(MX(car.x) - MX(px) - 3, MZ(car.z) - MZ(pz) - 3, 6, 6);
  const rx = MX(S.tx) - MX(px), rz = MZ(S.tz) - MZ(pz), l = Math.hypot(rx, rz), c = Math.min(l, 66) / (l || 1);
  mc.fillStyle = '#ffd200'; mc.beginPath(); mc.arc(rx * c, rz * c, 5, 0, 2 * PI); mc.fill();
  mc.restore();
  mc.fillStyle = '#ffb347'; mc.beginPath(); mc.moveTo(75, 66); mc.lineTo(81, 82); mc.lineTo(75, 78); mc.lineTo(69, 82); mc.fill();
}

// Full-map drawing for the phone's Map app
export function drawFullMap(canvas, px, pz) {
  const g = canvas.getContext('2d'), s = canvas.width / mapC.width;
  g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(mapC, 0, 0, canvas.width, mapC.height * s);
  const dot = (x, z, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(MX(x) * s, MZ(z) * s, r, 0, 2 * PI); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke(); };
  dot(car.x, car.z, '#ff4040', 4); dot(S.tx, S.tz, '#ffd200', 5); dot(px, pz, '#4aa3ff', 5);
  g.font = '10px system-ui'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 3;
  pois.forEach((p) => g.fillText(p.l, MX(p.x) * s + 7, MZ(p.z) * s + 3));
  g.fillText('Marine Drive', 6, MZ(W / 2) * s);
}
