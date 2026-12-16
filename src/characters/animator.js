// The animation system. One function, animate(), drives any rig made by makeChar().
//  - locomotion layer: idle / walk / run / jump / land / sit / drive, blended by weights
//  - emote layer: wave, dance, cheer, clap, shrug, think, DJ... faded in and out over the base layer
//  - face layer: expressions + lip-flap while talking
import { PI, clamp, lerp, damp } from '../core/util.js';
import { animateActor } from './actor.js';

// ---------- Facial expressions ----------
export const EXPR = {
  neutral:   { brow: 0,    tilt: 0,    smile: 0.12, open: 0,   wide: 1 },
  happy:     { brow: 0.35, tilt: 0,    smile: 1,    open: 0,   wide: 1 },
  laugh:     { brow: 0.5,  tilt: 0,    smile: 1,    open: 0.6, wide: 0.8 },
  sad:       { brow: 0.4,  tilt: -0.9, smile: -0.9, open: 0,   wide: 0.85 },
  angry:     { brow: -0.6, tilt: 1,    smile: -0.6, open: 0.1, wide: 1.1 },
  surprised: { brow: 1,    tilt: 0,    smile: 0,    open: 0.8, wide: 1.45 },
  worried:   { brow: 0.3,  tilt: -0.8, smile: -0.3, open: 0,   wide: 1.1 },
  smirk:     { brow: 0.25, tilt: 0.15, smile: 0.55, open: 0,   wide: 0.9 },
  flirty:    { brow: 0.3,  tilt: 0,    smile: 0.8,  open: 0,   wide: 0.7 },
};
export function setFace(c, name) {
  const e = EXPR[name] || EXPR.neutral;
  c.F.name = name; Object.assign(c.F.tgt, e);
}
export const setTalking = (c, on) => { c.F.talking = on; };

function updateFace(c, dt) {
  const F = c.F, k = damp(10, dt), cur = F.cur, tg = F.tgt;
  for (const key in cur) cur[key] = lerp(cur[key], tg[key], k);
  F.talk = lerp(F.talk, F.talking ? 1 : 0, damp(12, dt));
  const A = c.A;
  // blinking (also closes a little when eyes are 'wide' target is low)
  A.blink -= dt;
  const bl = A.blink < 0 && A.blink > -0.12 ? 0.08 : 1;
  if (A.blink < -0.12) A.blink = 2 + Math.random() * 3.5;
  c.eyes.forEach((e) => e.scale.set(cur.wide, cur.wide * bl, 1));
  // gaze
  const lx = F.look || 0;
  c.pupils.forEach((p) => { p.position.x = lx * 0.012; });
  c.brows.forEach((b) => {
    const s = b.userData.s;
    b.position.y = 0.064 + cur.brow * 0.02;
    b.rotation.z = s * cur.tilt * 0.5 + s * 0.0;
  });
  // speech: jaw flap using layered sines, otherwise the expression's own openness
  const flap = F.talk * (0.35 + 0.35 * Math.abs(Math.sin(A.t * 14)) * (0.6 + 0.4 * Math.sin(A.t * 5.3)));
  const open = clamp(Math.max(cur.open, flap), 0, 1);
  c.mouthIn.visible = open > 0.06;
  c.mouthIn.scale.y = 0.05 + open * 1.1;
  c.lips.forEach((l) => {
    const s = l.userData.s;
    l.rotation.z = s * cur.smile * 0.45;
    l.position.y = -0.058 + cur.smile * 0.004 - open * 0.012 * 0 ;
    l.position.x = s * (0.0155 + Math.abs(cur.smile) * 0.003);
  });
}

// ---------- Emotes (upper-body / full-body overrides) ----------
// Each fn edits target pose q (same shape as base pose p) given emote time t.
const EM = {
  wave(q, t) {
    q.hedZ = 0.07; q.torZ = -0.05;
    const a = q.L[0]; a.sh = -2.7 + Math.sin(t * 9) * 0.12; a.shz = -0.35 + Math.sin(t * 9) * 0.25; a.el = -0.5 + Math.sin(t * 9) * 0.5;
  },
  dance(q, t) {  // Bollywood / bhangra-style: shoulders, alternating raised arms
    const s3 = Math.sin(t * 3), s6 = Math.sin(t * 6);
    q.hipY = 0.9 - 0.05 * Math.abs(s6); q.hipRZ = s3 * 0.14; q.hipRY = s3 * 0.25;
    q.torX = 0.1; q.torZ = -s3 * 0.12; q.torY = -s3 * 0.3; q.hedZ = s3 * 0.12; q.hedY = Math.sin(t * 1.5) * 0.3;
    q.L.forEach((l, i) => {
      const ph = i ? PI : 0, s = i ? -1 : 1;
      l.th = -0.2 + Math.sin(t * 3 + ph) * 0.5; l.kn = 0.5 + Math.max(0, Math.sin(t * 3 + ph + 1.2)) * 0.6;
      l.sh = -2.3 + Math.sin(t * 6 + ph) * 0.5; l.shz = s * 0.5; l.el = -0.9 + Math.sin(t * 6 + ph) * 0.5;
    });
  },
  dance2(q, t) {  // club bounce: knees, pumping arms
    const s4 = Math.sin(t * 4);
    q.hipY = 0.88 - 0.06 * Math.abs(s4); q.hipRY = Math.sin(t * 2) * 0.22; q.torX = 0.15 + s4 * 0.08; q.hedX = -0.1 + s4 * 0.08; q.hedY = Math.sin(t) * 0.25;
    q.L.forEach((l, i) => {
      const s = i ? -1 : 1;
      l.th = -0.25; l.kn = 0.55 + 0.3 * s4; l.sh = -2.0 + Math.sin(t * 4 + i * 1.6) * 0.4; l.shz = s * 0.35; l.el = -1.3 + Math.sin(t * 4 + i * 1.6) * 0.3;
    });
  },
  cheer(q, t) {
    q.hipY = 0.93 - 0.05 * Math.abs(Math.sin(t * 7)); q.hedX = -0.2; q.torX = -0.05;
    q.L.forEach((l, i) => { const s = i ? -1 : 1; l.sh = -2.9; l.shz = s * (0.45 + Math.sin(t * 10) * 0.1); l.el = -0.3; l.th = Math.sin(t * 7 + i) * 0.1; });
  },
  clap(q, t) {
    q.torX = 0.06; q.hedX = 0.02;
    q.L.forEach((l, i) => { const s = i ? -1 : 1; l.sh = -1.3; l.shz = -s * (0.12 + 0.1 * Math.sin(t * 12)); l.el = -1.5; });
  },
  shrug(q, t) {
    q.hedZ = 0.12; q.hedX = 0.05;
    q.L.forEach((l, i) => { const s = i ? -1 : 1; l.sh = -0.5; l.shz = s * 0.55; l.el = -1.5 + Math.sin(t * 2) * 0.05; });
  },
  think(q, t) {
    q.hedX = 0.12; q.hedZ = 0.1; q.torX = 0.06; q.hedY = Math.sin(t * 0.8) * 0.15;
    const a = q.L[0]; a.sh = -0.9; a.shz = -0.1; a.el = -2.3;
    const b = q.L[1]; b.sh = -0.5; b.shz = 0.05; b.el = -1.5;
  },
  dj(q, t) {
    q.torX = 0.14; q.hedX = 0.05 + Math.sin(t * 8) * 0.06; q.hipY = 0.93 - 0.02 * Math.abs(Math.sin(t * 4));
    q.L.forEach((l, i) => { l.th = i ? 0.1 : -0.05; l.sh = -1.2 + Math.sin(t * 3 + i * 2) * 0.12; l.shz = (i ? -1 : 1) * 0.1; l.el = -1.0 + Math.sin(t * 1.7 + i) * 0.25; });
    q.L[1].sh = -1.3 + Math.sin(t * 1.7) * 0.3;
  },
};
export const EMOTES = Object.keys(EM);
const EMOTE_FACE = { wave: 'happy', dance: 'happy', dance2: 'smirk', cheer: 'laugh', clap: 'happy', shrug: 'worried', think: 'neutral', dj: 'smirk' };

export function playEmote(c, name) {
  if (!EM[name]) return;
  const A = c.A; A.emote = name; A.emTgt = 1; A.emT = 0; setFace(c, EMOTE_FACE[name] || 'happy');
}
export function stopEmote(c) { c.A.emTgt = 0; if (c.F.name !== 'neutral') setFace(c, 'neutral'); }
export const isEmoting = (c) => c.A.emTgt > 0;

// ---------- Main per-frame animation ----------
export function animate(c, dt, sp, airborne, seated, steer) {
  if (c.isModel) return animateActor(c, dt, sp, airborne, seated, steer);
  const A = c.A; A.t += dt;
  const wT = seated ? 0 : clamp(sp / 1.4, 0, 1), rT = seated ? 0 : clamp((sp - 3.4) / 2.6, 0, 1);
  A.w = lerp(A.w, wT, damp(9, dt)); A.r = lerp(A.r, rT, damp(7, dt));
  A.air = lerp(A.air, airborne && !seated ? 1 : 0, damp(12, dt));
  A.seat = lerp(A.seat, seated ? 1 : 0, damp(7, dt));
  A.land = Math.max(0, A.land - dt * 3.2);
  A.ph += dt * (5 + sp * 1.15);
  const { w, r, air, seat, land } = A, k = damp(18, dt), idle = 1 - w, breath = Math.sin(A.t * 1.8);
  const lean = 0.04 + r * 0.26 + clamp(A.acc * 0.012, -0.28, 0.3) + land * 0.25;
  const bench = A.seatStyle === 'bench';

  // ---- base pose p ----
  const p = {
    hipY: lerp(0.95 - Math.abs(Math.sin(A.ph)) * 0.045 * w * (1 + r) - 0.22 * land, 0.5, seat),
    hipRZ: Math.sin(A.t * 0.6) * 0.03 * idle, hipRY: 0,
    torX: lerp(lean + breath * 0.012 * idle, 0.06, seat), torZ: clamp(-A.turn * 0.06, -0.15, 0.15), torY: 0,
    hedX: -lean * 0.5 + Math.sin(A.t * 0.7) * 0.04 * idle, hedZ: Math.sin(A.t * 0.5) * 0.04 * idle,
    hedY: Math.sin(A.t * 0.31 + c.A.t0) * 0.28 * idle * (1 - seat),
    L: [],
  };
  c.L.forEach((l, i) => {
    const s = i ? -1 : 1, ph = Math.sin(A.ph + (i ? PI : 0)), ph2 = Math.sin(A.ph + (i ? PI : 0) + 1.2);
    let th = ph * (0.45 + 0.5 * r) * w - 0.7 * land, kn = Math.max(0, ph2) * (0.5 + 0.9 * r) * w + 0.05 + 1.2 * land;
    let ar = -ph * (0.4 + 0.5 * r) * w + Math.sin(A.t * 1.3 + i) * 0.03 * idle, el = -(0.25 + 0.9 * r) * w - 0.12, az = s * 0.05;
    th = lerp(th, i ? 0.25 : -0.9, air); kn = lerp(kn, i ? 0.8 : 1.2, air); ar = lerp(ar, -1.5, air); el = lerp(el, -0.4, air); az = lerp(az, s * 0.3, air);
    th = lerp(th, -1.45, seat); kn = lerp(kn, 1.45, seat);
    ar = lerp(ar, bench ? -0.55 : -1.1, seat); el = lerp(el, bench ? -0.7 : -0.35, seat); az = lerp(az, bench ? s * 0.08 : steer * 0.5, seat);
    p.L.push({ th, kn, sh: ar, shz: az, el });
  });

  // ---- emote layer ----
  if (A.emTgt > 0 || A.em > 0.003) {
    A.em = lerp(A.em, A.emTgt, damp(7, dt));
    if (A.emTgt > 0) A.emT += dt;
    if (A.em < 0.003 && A.emTgt === 0) { A.emote = null; A.em = 0; }
  }
  if (A.emote && A.em > 0.003 && seat < 0.5) {
    const q = { ...p, L: p.L.map((l) => ({ ...l })) };
    EM[A.emote](q, A.emT);
    const e = A.em;
    for (const key of ['hipY', 'hipRZ', 'hipRY', 'torX', 'torZ', 'torY', 'hedX', 'hedZ']) p[key] = lerp(p[key], q[key], e);
    if (q.hedY !== undefined) p.hedY = lerp(p.hedY, q.hedY, e);
    p.L.forEach((l, i) => { for (const key of ['th', 'kn', 'sh', 'shz', 'el']) l[key] = lerp(l[key], q.L[i][key], e); });
  }

  // ---- apply ----
  const J = (j, x, z = 0) => { j.rotation.x = lerp(j.rotation.x, x, k); j.rotation.z = lerp(j.rotation.z, z, k); };
  c.hips.position.y = p.hipY;
  c.hips.rotation.z = lerp(c.hips.rotation.z, p.hipRZ, k);
  c.hips.rotation.y = lerp(c.hips.rotation.y, p.hipRY, k);
  J(c.torso, p.torX, p.torZ); c.torso.rotation.y = lerp(c.torso.rotation.y, p.torY, k);
  J(c.head, p.hedX, p.hedZ);
  if (!A.headFree) c.head.rotation.y = lerp(c.head.rotation.y, p.hedY, damp(6, dt));
  c.L.forEach((l, i) => { const q = p.L[i]; J(l.th, q.th); J(l.kn, q.kn); J(l.sh, q.sh, q.shz); J(l.el, q.el); });
  updateFace(c, dt);
}
