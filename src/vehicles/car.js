// The player's driveable car (hatchback-style placeholder; a Blender model can replace the meshes).
import * as T from 'three';
import { PI, clamp, lerp, damp } from '../core/util.js';
import { P } from '../core/config.js';
import { scene } from '../core/engine.js';
import { std } from '../world/materials.js';
import { grp } from '../characters/rig.js';
import { onNight } from '../world/sky.js';
import { collide } from '../world/collision.js';
import { heightAt } from '../world/terrain.js';

export const car = { g: new T.Group(), x: P, z: P + 14, y: 0, h: 0, v: 0, st: 0, wheels: [] };
{
  const g = car.g;
  const body = new T.Mesh(new T.BoxGeometry(2, 0.6, 4.3), std(0xc0272d, 0.35));
  const cab = new T.Mesh(new T.BoxGeometry(1.75, 0.62, 2.3), new T.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.35, roughness: 0.1 }));
  body.position.y = 0.6; cab.position.set(0, 1.2, -0.15); body.castShadow = true; g.add(body, cab);
  for (const [x, z] of [[-1, 1.4], [1, 1.4], [-1, -1.4], [1, -1.4]]) {
    const st = grp(g, x, 0.38, z), sp = grp(st, 0, 0, 0);
    const w = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 0.3, 14), std(0x111111));
    w.rotation.z = PI / 2; w.castShadow = true; sp.add(w);
    car.wheels.push({ st, sp, front: z > 0 });
  }
  for (const x of [-0.7, 0.7]) {
    const hl = new T.Mesh(new T.BoxGeometry(0.4, 0.15, 0.05), new T.MeshBasicMaterial({ color: 0xffffcc }));
    hl.position.set(x, 0.7, 2.17); g.add(hl);
  }
  car.lamp = new T.SpotLight(0xfff2cc, 0, 70, 0.5, 0.5);
  car.lamp.position.set(0, 0.8, 2); car.lamp.target.position.set(0, 0, 18);
  g.add(car.lamp, car.lamp.target);
  car.body = body;
  scene.add(g);
  onNight((nf) => { car.lamp.intensity = nf * 2.8; });
}

// Call once per frame. throttle: -1..1, steer: -1..1, brake: bool
export function updateCar(dt, throttle, steer, brake) {
  if (throttle > 0) car.v += (car.v < 0 ? 24 : 13) * dt;
  else if (throttle < 0) car.v -= (car.v > 0 ? 24 : 8) * dt;
  else car.v *= Math.exp(-0.45 * dt);
  if (brake) car.v *= Math.exp(-2.6 * dt);
  car.v = clamp(car.v - car.v * Math.abs(car.v) * 0.0012 * dt * 10, -10, 36);
  car.st = lerp(car.st, steer, damp(7, dt));
  const speedRatio = clamp(Math.abs(car.v) / 36, 0, 1);
  const steeringGrip = 1 - speedRatio * 0.3;
  car.h += car.st * 1.85 * steeringGrip * dt * clamp(car.v / 6, -1, 1);
  car.x += Math.sin(car.h) * car.v * dt; car.z += Math.cos(car.h) * car.v * dt;
  if (collide(car, 1.6)) car.v *= 0.55;
  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  car.y = lerp(car.y, heightAt(car.x, car.z), damp(18, dt));
  const hf = heightAt(car.x + fx * 1.8, car.z + fz * 1.8), hb = heightAt(car.x - fx * 1.8, car.z - fz * 1.8);
  car.g.rotation.order = 'YXZ'; car.g.rotation.x = lerp(car.g.rotation.x, -Math.atan2(hf - hb, 3.6), damp(10, dt));
  car.g.position.set(car.x, car.y, car.z); car.g.rotation.y = car.h;
  car.body.rotation.z = car.st * clamp(car.v / 30, -1, 1) * 0.075;
  car.wheels.forEach((w) => { w.sp.rotation.x += (car.v * dt) / 0.38; if (w.front) w.st.rotation.y = car.st * 0.5; });
}
export const doorPos = () => ({ x: car.x - Math.cos(car.h) * 1.8, z: car.z + Math.sin(car.h) * 1.8 });
