// Direction and warning signage for the Western Corridor Expressway.
import * as T from 'three';
import { scene } from '../core/engine.js';
import { MASTER_MAP } from './map_layout.js';
import { heightAt } from './terrain.js';
import { registerObstacle } from './collision.js';

function boardTexture(title, subtitle, color = '#14533f') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color; ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#e4e4d8'; ctx.lineWidth = 9; ctx.strokeRect(7, 7, 1010, 242);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 78px Arial, sans-serif';
  ctx.fillText(title, 42, 91, 810);
  ctx.font = 'bold 39px Arial, sans-serif';
  ctx.fillStyle = '#f4e6b5'; ctx.fillText(subtitle, 44, 184, 900);
  // Direction arrow panel.
  ctx.fillStyle = '#f5f1e4'; ctx.fillRect(878, 28, 112, 200);
  ctx.strokeStyle = '#173f35'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(934, 190); ctx.lineTo(934, 74); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(892, 112); ctx.lineTo(934, 66); ctx.lineTo(976, 112); ctx.stroke();
  const texture = new T.CanvasTexture(canvas);
  texture.encoding = T.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}

function gantry(road, t, title, subtitle, color) {
  const curve = new T.CatmullRomCurve3(
    road.points.map(([x, z]) => new T.Vector3(x, 0, z)),
    false,
    'centripetal'
  );
  const p = curve.getPoint(t), tangent = curve.getTangent(t);
  const yaw = Math.atan2(tangent.x, tangent.z);
  const normalLength = Math.hypot(tangent.x, tangent.z) || 1;
  const nx = -tangent.z / normalLength, nz = tangent.x / normalLength;
  const halfSpan = (road.width || 22) * 0.5 + 5.8;
  const lx = p.x + nx * halfSpan, lz = p.z + nz * halfSpan;
  const rx = p.x - nx * halfSpan, rz = p.z - nz * halfSpan;
  const base = (heightAt(lx, lz) + heightAt(rx, rz)) * 0.5;

  const frameMat = new T.MeshStandardMaterial({ color: 0x4d565a, metalness: 0.72, roughness: 0.42 });
  const frame = new T.Group();
  frame.position.set(p.x, base, p.z);
  frame.rotation.y = yaw;
  const post = new T.Mesh(new T.BoxGeometry(0.48, 9.3, 0.48), frameMat);
  post.position.set(-halfSpan, 4.65, 0); post.castShadow = true; post.receiveShadow = true;
  const post2 = post.clone(); post2.position.x = halfSpan;
  const beam = new T.Mesh(new T.BoxGeometry(halfSpan * 2 + 1.2, 0.35, 0.42), frameMat);
  beam.position.set(0, 9.1, 0); beam.castShadow = true;
  const board = new T.Mesh(
    new T.PlaneGeometry(halfSpan * 1.75, 2.45),
    new T.MeshBasicMaterial({ map: boardTexture(title, subtitle, color), side: T.DoubleSide, toneMapped: false })
  );
  board.position.set(0, 7.55, 0.26);
  frame.add(post, post2, beam, board);
  frame.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  scene.add(frame);
  registerObstacle(lx, lz, 0.55, 0.55, 'highway-sign-support');
  registerObstacle(rx, rz, 0.55, 0.55, 'highway-sign-support');
}

export function buildHighwaySigns() {
  const expressway = MASTER_MAP.roads.find(r => r.id === 'western-corridor');
  if (!expressway) return;
  gantry(expressway, 0.2, 'MIRA BAY', 'FORT • BANDRA  /  EXIT 02', '#14533f');
  gantry(expressway, 0.48, 'VALORA HILLS', 'LONAVALA  /  GHAT SECTION', '#14533f');
  gantry(expressway, 0.72, 'TOLL PLAZA AHEAD', 'REDUCE SPEED  /  KEEP LEFT', '#164a78');
  gantry(expressway, 0.91, 'DECCAN CITY', 'PUNE  /  WESTERN CORRIDOR', '#14533f');
  console.info('[world] erected 4 expressway direction and warning gantries');
}
