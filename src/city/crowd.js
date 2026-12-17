// City life: 30 pedestrians and 14 traffic cars sharing the same rig + animator.
// People walk the pavements, pause (and think / shrug while waiting), dodge each other,
// get knocked down by fast cars; traffic slows for people and the player.
import * as T from 'three';
import { PI, rnd, lerp, damp, angD, clamp } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { scene } from '../core/engine.js';
import { S, pl } from '../core/state.js';
import { std } from '../world/materials.js';
import { makePerson } from '../characters/people.js';
import { SKINS } from '../characters/rig.js';
import { animate, playEmote, stopEmote, isEmoting } from '../characters/animator.js';
import { setFace } from '../characters/animator.js';
import { car } from '../vehicles/car.js';
import { applyCarModel, CAR_KEYS } from '../vehicles/models.js';
import { collide } from '../world/collision.js';
import { warp } from '../world/layout.js';
import { heightAt } from '../world/terrain.js';
const _w = {}, _w2 = {};

export const npcs = [], trf = [];
const shirts = [0xc0392b, 0x27ae60, 0xf1c40f, 0x8e44ad, 0xecf0f1, 0xe67e22, 0x16a085];
const pnts = [0x2b2f3a, 0x3b4a6b, 0x5a4632, 0x222222];
const idleEmotes = ['think', 'shrug', 'think'];

export function buildCrowd() {
  for (let i = 0; i < 30; i++) {
    const female = i % 3 === 0;
    const c = makePerson('npc', { seed: i, shirt: shirts[i % 7], pants: pnts[i % 4], hair: rnd() < 0.5 ? 0x151515 : 0x4a2f1b, skin: SKINS[i % SKINS.length], female, dress: female && i % 2 === 0 ? shirts[(i + 3) % 7] : undefined });
    c.root.scale.setScalar(0.92 + rnd() * 0.15); scene.add(c.root);
    const ax = i % 2, d = rnd() < 0.5 ? 1 : -1;
    c.root.rotation.order = 'YXZ';
    setFace(c, i % 4 === 0 ? 'happy' : 'neutral');
    npcs.push({
      c, ax, d, off: 0, lane: d * 0.7, down: 0, fall: 0, kvx: 0, kvz: 0,
      line: (1 + Math.floor(rnd() * (N - 1))) * P + (rnd() < 0.5 ? 9 : -9),
      p: rnd() * W, sp: 1.2 + rnd() * 0.5, wait: rnd() * 4, v: 0,
      yaw: Math.atan2(ax ? 0 : d, ax ? d : 0), run: rnd() < 0.1,
    });
  }
  const tcols = [0xf1c40f, 0x2c3e50, 0xecf0f1, 0x1abc9c, 0x95a5a6, 0xe67e22];
  for (let i = 0; i < 14; i++) {
    const g = new T.Group();
    const b = new T.Mesh(new T.BoxGeometry(1.9, 0.7, 4.1), std(tcols[i % 6], 0.4));
    const cb = new T.Mesh(new T.BoxGeometry(1.6, 0.6, 2.1), std(0x222a33, 0.2));
    b.position.y = 0.6; cb.position.set(0, 1.2, -0.2); b.castShadow = true; g.add(b, cb); scene.add(g);
    const ax = i % 2, d = rnd() < 0.5 ? 1 : -1;
    applyCarModel(g, CAR_KEYS[(i * 5 + 2) % CAR_KEYS.length]);
    trf.push({ g, ax, d, v: 5, line: Math.floor(rnd() * (N + 1)) * P + (ax ? d * 3.5 : -d * 3.5), p: rnd() * W, sp: 8 + rnd() * 6, h: ax ? (d > 0 ? 0 : PI) : (d * PI) / 2 });
  }
}

// Carjack: take over a traffic car. Your old car's colour goes to the traffic car, which re-enters traffic elsewhere.
export function nearestTraffic(x, z, r = 4) {
  let b = null, bd = r;
  for (const t of trf) { const d = Math.hypot(t.g.position.x - x, t.g.position.z - z); if (d < bd) { bd = d; b = t; } }
  return b;
}
export function hijack(t) {
  const mine = car.g.userData.model, theirs = t.g.userData.model;
  car.x = t.g.position.x; car.z = t.g.position.z; car.h = t.h; car.v = t.v * 0.6;
  if (theirs) { applyCarModel(car.g, theirs); if (mine) applyCarModel(t.g, mine); }
  t.p = (t.p + 180 + Math.random() * 200) % W; t.v = 0;
}
export function updateCrowd(dt, px, pz) {
  S.hitT -= dt;
  const hs = Math.sin(car.h), hc = Math.cos(car.h);
  npcs.forEach((n, i) => {
    { const lx = n.ax ? n.line + n.off : n.p, lz = n.ax ? n.p : n.line + n.off; warp(lx, lz, _w); n.x = _w.x; n.z = _w.z; }
    const R = n.c.root; R.visible = Math.hypot(n.x - px, n.z - pz) < 120;
    if (!R.visible) return;
    if (n.down <= 0 && pl.mode === 'car' && Math.abs(car.v) > 2.5) {
      const dx = n.x - car.x, dz = n.z - car.z;
      if (Math.abs(dx * hs + dz * hc) < 2.6 && Math.abs(dx * hc - dz * hs) < 1.5) {
        n.down = 5; n.kvx = hs * car.v * 0.8; n.kvz = hc * car.v * 0.8; car.v *= 0.9; S.hitT = 3;
        stopEmote(n.c); setFace(n.c, 'surprised'); if (n.c.isModel) { n.c.dead = true; n.c.deadT = 0; }
      }
    }
    if (n.down > 0) {
      n.down -= dt; const e = Math.exp(-2.5 * dt); n.kvx *= e; n.kvz *= e;
      n.p += (n.ax ? n.kvx : n.kvz) * dt; n.off += (n.ax ? n.kvz : n.kvx) * dt;
      n.fall = lerp(n.fall, n.down > 0.9 ? 1 : 0, damp(n.down > 0.9 ? 14 : 4, dt));
      n.v = 0; n.c.A.acc = 0; animate(n.c, dt, 0, false, false, 0);
      if (n.down <= 0) { setFace(n.c, 'angry'); if (n.c.isModel) { n.c.dead = false; n.c.curKey = ''; } }
    } else {
      const mx = n.ax ? n.d : 0, mz = n.ax ? 0 : n.d;
      let stop = n.wait > 0; n.wait -= dt;
      if (n.wait <= 0 && Math.random() < dt * 0.04) n.wait = 2 + Math.random() * 4;
      // natural pauses: think or shrug while waiting, then get moving again
      if (n.wait > 0 && !isEmoting(n.c) && Math.random() < dt * 0.5) playEmote(n.c, idleEmotes[Math.floor(Math.random() * 3)]);
      else if (n.wait <= 0 && isEmoting(n.c)) stopEmote(n.c);
      for (let j = 0; j < npcs.length; j++) {
        if (j === i) continue;
        const o = npcs[j];
        if (o.x === undefined || o.down > 0 || !o.c.root.visible) continue;
        const dx = o.x - n.x, dz = o.z - n.z, d = Math.hypot(dx, dz);
        if (d > 1.6) continue;
        if (d < 0.8) n.off += ((n.ax ? -dz : -dx) >= 0 ? 1 : -1) * (0.8 - d) * 0.5;
        if (j < i && dx * mx + dz * mz > 0 && Math.abs(dx * mz - dz * mx) < 0.55) stop = true;
      }
      if (pl.mode === 'ground') {
        const dx = n.x - pl.x, dz = n.z - pl.z, d = Math.hypot(dx, dz);
        if (d < 0.75 && d > 0.01) { pl.x -= (dx / d) * (0.75 - d) * 0.5; pl.z -= (dz / d) * (0.75 - d) * 0.5; n.off += ((n.ax ? dz : dx) / d) * (0.75 - d) * 0.5; }
      }
      n.v = lerp(n.v, stop ? 0 : n.sp * (n.run ? 3 : 1), damp(6, dt));
      n.p += n.d * n.v * dt; if (n.p > W - 5) n.d = -1; if (n.p < 5) n.d = 1;
      n.lane = n.d * 0.7; n.off = lerp(n.off, n.lane, damp(1.2, dt)); n.fall = lerp(n.fall, 0, damp(8, dt));
      n.yaw += angD(n.yaw, Math.atan2(n.ax ? 0 : n.d, n.ax ? n.d : 0)) * damp(8, dt);
      n.c.A.acc = 0; animate(n.c, dt, n.v, false, false, 0);
    }
    if (n.down <= 0) {
      const lx = n.ax ? n.line + n.off : n.p, lz = n.ax ? n.p : n.line + n.off;
      warp(lx, lz, _w); const pedestrian = { x: _w.x, z: _w.z }, ox = _w.x, oz = _w.z;
      if (collide(pedestrian, 0.55)) {
        const dx = pedestrian.x - ox, dz = pedestrian.z - oz;
        if (n.ax) { n.off += dx; n.p += dz; } else { n.p += dx; n.off += dz; }
        n.v = Math.min(n.v, 0.25); n.x = pedestrian.x; n.z = pedestrian.z;
      }
    }
    let yawFix = 0;
    { const lx = n.ax ? n.line + n.off : n.p, lz = n.ax ? n.p : n.line + n.off, dx = n.ax ? 0 : n.d, dz = n.ax ? n.d : 0;
      warp(lx + dx, lz + dz, _w2); warp(lx, lz, _w); yawFix = Math.atan2(_w2.x - _w.x, _w2.z - _w.z) - Math.atan2(dx, dz); }
    R.position.set(n.x, heightAt(n.x, n.z) + 0.06 + n.fall * 0.18, n.z);
    R.rotation.y = n.yaw + yawFix; R.rotation.x = n.c.isModel ? 0 : (-n.fall * PI) / 2;
  });

  trf.forEach((t, i) => {
    const hx = Math.sin(t.h), hz = Math.cos(t.h), gp = t.g.position; let lim = t.sp;
    const chk = (x, z, w, m) => {
      const dx = x - gp.x, dz = z - gp.z, al = dx * hx + dz * hz;
      if (al > 0 && al < 12 && Math.abs(dx * hz - dz * hx) < w) lim = Math.min(lim, t.sp * clamp((al - m) / 7, 0, 1));
    };
    npcs.forEach((n) => { if (n.c.root.visible) chk(n.x, n.z, 1.7, 4.5); });
    for (let j = 0; j < i; j++) chk(trf[j].g.position.x, trf[j].g.position.z, 2.3, 6);
    chk(car.x, car.z, 2.4, 6.5); if (pl.mode === 'ground') chk(pl.x, pl.z, 1.7, 4.5);
    t.v += (lim - t.v) * damp(lim < t.v ? 3.5 : 0.9, dt); t.p += t.d * t.v * dt;
    if (t.p > W + 10) t.p = -10; if (t.p < -10) t.p = W + 10;
    warp(t.ax ? t.line : t.p, t.ax ? t.p : t.line, _w); let x = _w.x, z = _w.z;
    const trafficPosition = { x, z };
    if (collide(trafficPosition, 1.22)) {
      // Move traffic onto the adjacent parallel lane instead of passing through a prop.
      const ddx = trafficPosition.x - x, ddz = trafficPosition.z - z;
      if (t.ax) { t.line += ddx; t.p += ddz; } else { t.line += ddz; t.p += ddx; }
      x = trafficPosition.x; z = trafficPosition.z; t.v = Math.min(t.v, 1.2);
    }
    { const lx = t.ax ? t.line : t.p, lz = t.ax ? t.p : t.line, dx2 = t.ax ? 0 : t.d, dz2 = t.ax ? t.d : 0;
      warp(lx + dx2, lz + dz2, _w2); warp(lx, lz, _w);
      t.g.rotation.y = t.h + Math.atan2(_w2.x - _w.x, _w2.z - _w.z) - Math.atan2(dx2, dz2); }
    gp.set(x, heightAt(x, z), z);
    let dx = car.x - x, dz = car.z - z, d = Math.hypot(dx, dz);
    if (d < 3.4 && d > 0.01) { car.x += (dx / d) * (3.4 - d) * 0.5; car.z += (dz / d) * (3.4 - d) * 0.5; car.v *= 0.75; }
    if (pl.mode === 'ground') { dx = pl.x - x; dz = pl.z - z; d = Math.hypot(dx, dz); if (d < 1.6 && d > 0.01) { pl.x += (dx / d) * (1.6 - d); pl.z += (dz / d) * (1.6 - d); } }
  });
}
