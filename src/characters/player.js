// Aarav Malhotra: on-foot controller (walk, run, jump, land, turn), car enter/exit,
// sitting on benches / sofas / chairs, and emotes (keys 1-6).
import { PI, clamp, lerp, damp, angD } from '../core/util.js';
import { scene } from '../core/engine.js';
import { S, pl, seats } from '../core/state.js';
import { kd, takePress } from '../core/input.js';
import { collide } from '../world/collision.js';
import { makePerson } from './people.js';
import { animate, playEmote, stopEmote, isEmoting, setFace } from './animator.js';
import { car, updateCar, doorPos } from '../vehicles/car.js';
import { nearestTraffic, hijack } from '../city/crowd.js';
import { inClub } from '../world/bandra.js';
import { heightAt } from '../world/terrain.js';

export let hero;
export function createHero() { hero = makePerson('hero', { shirt: 0x2f5d9e }); scene.add(hero.root); placeHero(); return hero; }
export const placeHero = () => hero.root.position.set(pl.x, 0, pl.z);

const EMOTE_KEYS = { Digit1: 'wave', Digit2: 'dance', Digit3: 'cheer', Digit4: 'clap', Digit5: 'shrug', Digit6: 'think' };
export const EMOTE_HELP = '1 wave · 2 dance · 3 cheer · 4 clap · 5 shrug · 6 think';
let prevSp = 0;
let nearSeat = null, nearTrf = null;
export const hint = { text: '' };   // action prompt shown by the HUD

function findSeat() {
  let best = null, bd = 1.9;
  for (const s of seats) { const d = Math.hypot(s.x - pl.x, s.z - pl.z); if (d < bd) { bd = d; best = s; } }
  return best;
}

export function updatePlayer(dt) {
  const driving = pl.mode === 'car';
  // ---- car physics (runs even when parked so it coasts to a stop) ----
  updateCar(dt, driving ? (kd('KeyW', 'ArrowUp') ? 1 : 0) - (kd('KeyS', 'ArrowDown') ? 1 : 0) : 0,
    driving ? (kd('KeyA', 'ArrowLeft') ? 1 : 0) - (kd('KeyD', 'ArrowRight') ? 1 : 0) : 0, driving && kd('Space'));

  let dx = 0, dz = 0, top = 0, seated = pl.mode === 'enter2' || driving;
  hint.text = '';
  const carNear = Math.hypot(car.x - pl.x, car.z - pl.z) < 4.5;
  if (pl.mode === 'ground') {
    nearSeat = findSeat(); nearTrf = nearestTraffic(pl.x, pl.z, 4);
    const iz = (kd('KeyW', 'ArrowUp') ? 1 : 0) - (kd('KeyS', 'ArrowDown') ? 1 : 0), ix = (kd('KeyD', 'ArrowRight') ? 1 : 0) - (kd('KeyA', 'ArrowLeft') ? 1 : 0);
    dx = -Math.sin(S.yaw) * iz + Math.cos(S.yaw) * ix; dz = -Math.cos(S.yaw) * iz - Math.sin(S.yaw) * ix;
    top = kd('ShiftLeft', 'ShiftRight') ? 6.4 : 2.9;
    // scripted walk (used by dialogue so Aarav steps up to the person he is talking to)
    if (S.lock && S.autoWalk) {
      const ax = S.autoWalk.x - pl.x, az = S.autoWalk.z - pl.z, ad = Math.hypot(ax, az);
      if (ad > S.autoWalk.d) { dx = ax / ad; dz = az / ad; top = 2.4; }
    }
    if (kd('Space') && pl.grounded) { pl.vy = 6.8; pl.grounded = false; if (isEmoting(hero)) stopEmote(hero); }
    if (S.fDown) {
      if (carNear && Math.abs(car.v) < 5) { pl.mode = 'enter1'; if (isEmoting(hero)) stopEmote(hero); }
      else if (!carNear && nearTrf && !S.lock) {
        hijack(nearTrf); pl.mode = 'enter2'; pl.et = 0; car.g.add(hero.root); pl.vx = pl.vz = 0; hero.A.seatStyle = 'car'; if (isEmoting(hero)) stopEmote(hero);
      }
      else if (nearSeat && !S.lock) { pl.mode = 'sit'; pl.seat = nearSeat; hero.A.seatStyle = 'bench'; if (isEmoting(hero)) stopEmote(hero); }
    }
    if (!S.lock) {
      if (carNear) hint.text = 'Press F to get in'; else if (nearTrf) hint.text = 'Press F to take this car'; else if (nearSeat) hint.text = 'Press F to sit';
      for (const code in EMOTE_KEYS) if (takePress(code)) {
        const name = code === 'Digit2' && inClub(pl.x, pl.z) ? 'dance2' : EMOTE_KEYS[code];
        if (isEmoting(hero) && hero.A.emote === name) stopEmote(hero); else playEmote(hero, name);
      }
      if (isEmoting(hero) && (top && (dx || dz))) stopEmote(hero);   // moving cancels an emote
    }
  } else if (pl.mode === 'enter1') {
    const d = doorPos(); dx = d.x - pl.x; dz = d.z - pl.z; top = 3;
    if (Math.hypot(dx, dz) < 0.45) { pl.mode = 'enter2'; pl.et = 0; car.g.add(hero.root); pl.vx = pl.vz = 0; seated = true; hero.A.seatStyle = 'car'; }
  }

  if (pl.mode === 'enter1' || pl.mode === 'ground') {
    const l = Math.hypot(dx, dz) || 1; if (top) { dx /= l; dz /= l; }
    const k = damp(pl.grounded ? (top ? 9 : 12) : 2, dt);
    pl.vx = lerp(pl.vx, dx * top, k); pl.vz = lerp(pl.vz, dz * top, k);
    const sp = Math.hypot(pl.vx, pl.vz); let turn = 0;
    if (sp > 0.4) { const ty = Math.atan2(pl.vx, pl.vz); turn = angD(pl.yaw, ty); pl.yaw += turn * damp(11, dt); }
    else if (S.lock && S.faceTo) pl.yaw += angD(pl.yaw, Math.atan2(S.faceTo.x - pl.x, S.faceTo.z - pl.z)) * damp(6, dt);
    hero.A.turn = lerp(hero.A.turn, turn, damp(8, dt));
    hero.A.acc = lerp(hero.A.acc, (sp - prevSp) / Math.max(dt, 0.001), damp(10, dt)); prevSp = sp;
    pl.x += pl.vx * dt; pl.z += pl.vz * dt; if (pl.mode === 'ground') collide(pl, 0.45);
    const gy = heightAt(pl.x, pl.z);
    if (pl.grounded) {
      pl.vy = 0; pl.y = lerp(pl.y, gy, damp(25, dt));
      if (pl.y - gy > 0.8) pl.grounded = false;   // stepped off an edge
    } else {
      pl.vy -= 18 * dt; pl.y += pl.vy * dt;
      if (pl.y <= gy) { if (pl.vy < -3) hero.A.land = clamp(-pl.vy / 9, 0.25, 1); pl.y = gy; pl.vy = 0; pl.grounded = true; }
    }
    hero.root.position.set(pl.x, pl.y, pl.z); hero.root.rotation.y = pl.yaw;
    animate(hero, dt, sp, !pl.grounded, false, 0);
  } else if (pl.mode === 'enter2') {
    pl.et = Math.min(1, pl.et + dt / 0.5); const e = pl.et * pl.et * (3 - 2 * pl.et);
    hero.root.position.set(lerp(-1.7, -0.45, e), lerp(0, 0.25, e), 0.1);
    hero.root.rotation.y = lerp(hero.root.rotation.y, 0, damp(10, dt));
    animate(hero, dt, 0, false, true, 0); if (pl.et >= 1) pl.mode = 'car';
  } else if (pl.mode === 'sit') {
    const s = pl.seat;
    pl.x = lerp(pl.x, s.x, damp(8, dt)); pl.z = lerp(pl.z, s.z, damp(8, dt)); pl.y = lerp(pl.y, s.y, damp(8, dt)); pl.yaw += angD(pl.yaw, s.yaw) * damp(8, dt);
    hero.root.position.set(pl.x, pl.y, pl.z); hero.root.rotation.y = pl.yaw; pl.vx = pl.vz = 0;
    animate(hero, dt, 0, false, true, 0);
    if (!S.lock) hint.text = 'Press F to stand up';
    if (S.fDown && !S.lock) {   // stand up in front of the seat
      pl.x = s.x + Math.sin(s.yaw) * 0.9; pl.z = s.z + Math.cos(s.yaw) * 0.9; pl.y = 0; pl.mode = 'ground'; pl.seat = null; pl.vx = pl.vz = 0; hero.root.position.set(pl.x, 0, pl.z);
    }
  } else {   // driving
    hero.root.position.set(-0.45, 0.25, 0.1); animate(hero, dt, 0, false, true, car.st);
    hint.text = 'Press F to get out (slow down first)';
    if (S.fDown && Math.abs(car.v) < 4) {
      const d = doorPos(); car.g.remove(hero.root); scene.add(hero.root);
      pl.x = d.x; pl.z = d.z; pl.y = heightAt(d.x, d.z); pl.yaw = car.h; pl.vx = pl.vz = 0; pl.mode = 'ground';
      hero.root.rotation.y = car.h; hero.root.position.set(pl.x, pl.y, pl.z);
    }
  }
  S.fDown = false;
  // which building is the player inside? (the camera stays inside the room)
  S.interior = pl.mode !== 'car' && pl.mode !== 'enter2' && inClub(pl.x, pl.z) ? 'club' : null;
}
export { setFace };
