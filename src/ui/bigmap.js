// Full-screen interactive map (press M). Drag to pan, wheel to zoom, click to set a waypoint and get a route.
import { $, PI, clamp } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { S, pl, boxes, pois } from '../core/state.js';
import { lockPointer, unlockPointer } from '../core/input.js';
import { parks } from '../world/city.js';
import { car } from '../vehicles/car.js';
import { heightAt, ghatPoints, BOUNDS } from '../world/terrain.js';
import { nav, setWaypoint, clearWaypoint } from '../world/nav.js';
import { G, inr } from '../story/save.js';

const root = $('bigmap'), cv = $('bm'), g = cv.getContext('2d'), list = $('bmlist');
const WX0 = -70, WX1 = 1760, WZ0 = -260, WZ1 = 760, RES = 4;
let open = false, relief = null, cx = 280, cz = 280, zoom = 0.9, drag = null, moved = false;
export const bigMapOpen = () => open;

function buildRelief() {   // hill-shaded height image, built once
  const w = Math.ceil((WX1 - WX0) / RES), h = Math.ceil((WZ1 - WZ0) / RES), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), H = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = heightAt(WX0 + i * RES, WZ0 + j * RES);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, wx = WX0 + i * RES, hh = H[k];
    const sh = ((H[j * w + Math.min(w - 1, i + 1)] - H[j * w + Math.max(0, i - 1)]) * -0.5 + (H[Math.min(h - 1, j + 1) * w + i] - H[Math.max(0, j - 1) * w + i]) * -0.35) * 0.9;
    let r, gg, b;
    if (wx < -58) { r = 24; gg = 92; b = 150; }
    else if (wx < 0 && hh < 1) { r = 216; gg = 196; b = 138; }
    else { const t = clamp(hh / 120, 0, 1); r = 84 + t * 62; gg = 132 - t * 14; b = 70 + t * 36; }
    const f = clamp(1 + sh * 0.05, 0.55, 1.5); im.data[k * 4] = clamp(r * f, 0, 255); im.data[k * 4 + 1] = clamp(gg * f, 0, 255); im.data[k * 4 + 2] = clamp(b * f, 0, 255); im.data[k * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0); relief = c;
}

const sx = (x) => (x - cx) * zoom + cv.width / 2, sz = (z) => (z - cz) * zoom + cv.height / 2;
const wx = (X) => (X - cv.width / 2) / zoom + cx, wz = (Y) => (Y - cv.height / 2) / zoom + cz;

function draw() {
  if (!open) return; requestAnimationFrame(draw);
  const w = cv.width, h = cv.height; g.clearRect(0, 0, w, h); g.fillStyle = '#0c3a63'; g.fillRect(0, 0, w, h);
  g.imageSmoothingEnabled = true; g.drawImage(relief, sx(WX0), sz(WZ0), (WX1 - WX0) * zoom, (WZ1 - WZ0) * zoom);
  // city
  g.fillStyle = '#3a3c42'; g.fillRect(sx(0), sz(0), W * zoom, W * zoom);
  g.fillStyle = '#8f8f88'; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) g.fillRect(sx(i * P + 7), sz(j * P + 7), 56 * zoom, 56 * zoom);
  g.fillStyle = '#2f8a3e'; parks.forEach((p) => g.fillRect(sx(p[0] - 12), sz(p[1] - 12), 24 * zoom, 24 * zoom));
  if (zoom > 0.7) { g.fillStyle = 'rgba(40,40,52,.6)'; boxes.forEach((b) => g.fillRect(sx(b.x - b.hw), sz(b.z - b.hd), b.hw * 2 * zoom, b.hd * 2 * zoom)); }
  // ghat road + railway
  const gp = ghatPoints(4); g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#2b2d33'; g.lineWidth = Math.max(3, 15 * zoom); g.beginPath(); gp.forEach((q, i) => (i ? g.lineTo(sx(q.x), sz(q.z)) : g.moveTo(sx(q.x), sz(q.z)))); g.stroke();
  g.strokeStyle = '#f1e6b0'; g.lineWidth = Math.max(1, 3 * zoom); g.beginPath(); gp.forEach((q, i) => (i ? g.lineTo(sx(q.x), sz(q.z)) : g.moveTo(sx(q.x), sz(q.z)))); g.stroke();
  g.strokeStyle = '#111'; g.lineWidth = Math.max(2, 3 * zoom); g.setLineDash([8, 6]); g.beginPath(); g.moveTo(sx(-30), sz(-14)); g.lineTo(sx(596), sz(-14)); g.stroke(); g.setLineDash([]);
  // route
  if (nav.pts.length > 1) {
    g.strokeStyle = '#000'; g.lineWidth = Math.max(6, 9 * zoom); g.beginPath(); nav.pts.forEach((q, i) => (i ? g.lineTo(sx(q.x), sz(q.z)) : g.moveTo(sx(q.x), sz(q.z)))); g.stroke();
    g.strokeStyle = '#ffd24a'; g.lineWidth = Math.max(3, 5 * zoom); g.stroke();
  }
  // labels
  g.font = '600 ' + clamp(10 + zoom * 3, 11, 16) + 'px Rajdhani, system-ui'; g.shadowColor = '#000'; g.shadowBlur = 4; g.textBaseline = 'middle';
  pois.forEach((p) => { g.fillStyle = p.c; g.beginPath(); g.arc(sx(p.x), sz(p.z), 6, 0, PI * 2); g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#fff'; g.fillText(p.l, sx(p.x) + 11, sz(p.z)); });
  g.fillStyle = '#e0f2ff'; g.fillText('ARABIAN SEA', sx(-62) - 110 * Math.min(zoom, 1), sz(280)); g.fillText('WESTERN GHATS', sx(1250), sz(60)); g.fillText('MARINE DRIVE', sx(-52), sz(W * 0.15));
  g.shadowBlur = 0;
  const px = S.pxv ?? pl.x, pz = S.pzv ?? pl.z;
  const dot = (x, z, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(sx(x), sz(z), r, 0, PI * 2); g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); };
  dot(car.x, car.z, '#ff4040', 6);
  if (S.tx || S.tz) { dot(S.tx, S.tz, '#ffd200', 8); }
  if (nav.wp) { dot(nav.wp.x, nav.wp.z, '#4aa8ff', 9); g.fillStyle = '#fff'; g.font = '700 13px Rajdhani, system-ui'; g.fillText(nav.label, sx(nav.wp.x) + 13, sz(nav.wp.z) - 12); }
  // player arrow
  g.save(); g.translate(sx(px), sz(pz)); g.rotate(-(pl.mode === 'car' ? car.h : pl.yaw) + PI); g.fillStyle = '#ffb347'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
  $('bmzoom').textContent = Math.round(zoom * 100) + '%';
  const c = $('bmcur'); if (cur) { c.textContent = 'x ' + Math.round(cur.x) + ' · z ' + Math.round(cur.z) + ' · height ' + Math.round(heightAt(cur.x, cur.z)) + ' m'; }
}
let cur = null;

function buildList() {
  const items = [];
  if (S.tx || S.tz) items.push({ l: 'Mission objective', x: S.tx, z: S.tz, c: '#ffd200' });
  items.push({ l: 'My car', x: car.x, z: car.z, c: '#ff4040' });
  pois.forEach((p) => items.push(p));
  list.innerHTML = '<h3>Destinations</h3>' + items.map((it, i) => `<button data-i="${i}"><i style="background:${it.c}"></i>${it.l}</button>`).join('') + '<button class="clr" data-clr="1">Clear route</button>';
  list.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.clr) return clearWaypoint(); const it = items[+b.dataset.i]; setWaypoint(it.x, it.z, it.l); cx = it.x; cz = it.z; };
}

function size() { cv.width = innerWidth; cv.height = innerHeight; }
export function toggleMap(force) {
  if (!S.started) return;
  if (!open && (S.phone || S.lock)) return;
  open = force ?? !open; S.phone = open; S.lock = open; root.style.display = open ? 'block' : 'none';
  if (open) { if (!relief) buildRelief(); size(); buildList(); cx = S.pxv ?? pl.x; cz = S.pzv ?? pl.z; zoom = 0.9; unlockPointer(); draw(); } else lockPointer();
}
addEventListener('resize', () => open && size());
addEventListener('keydown', (e) => {
  if (!S.started) return;
  if (e.code === 'KeyM') toggleMap();
  if (!open) return;
  if (e.code === 'Escape') toggleMap(false);
  if (e.code === 'KeyC') { cx = S.pxv ?? pl.x; cz = S.pzv ?? pl.z; }
  if (e.code === 'Backspace') clearWaypoint();
});
cv.addEventListener('mousedown', (e) => { drag = { x: e.clientX, y: e.clientY }; moved = false; });
addEventListener('mouseup', (e) => {
  if (drag && open && !moved && e.target === cv && e.button === 0) { const x = wx(e.clientX), z = wz(e.clientY); setWaypoint(x, z, 'Waypoint'); }
  drag = null;
});
cv.addEventListener('contextmenu', (e) => { e.preventDefault(); clearWaypoint(); });
cv.addEventListener('mousemove', (e) => {
  cur = { x: wx(e.clientX), z: wz(e.clientY) };
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  if (moved) { cx -= dx / zoom; cz -= dy / zoom; drag.x = e.clientX; drag.y = e.clientY; }
});
cv.addEventListener('wheel', (e) => {
  e.preventDefault(); const bx = wx(e.clientX), bz = wz(e.clientY); zoom = clamp(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.28, 6);
  cx = bx - (e.clientX - cv.width / 2) / zoom; cz = bz - (e.clientY - cv.height / 2) / zoom;
}, { passive: false });
