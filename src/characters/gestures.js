// Conversation behaviour for story characters: wave when you approach, talk with hand
// gestures, listen with a hand on the chin, and track the player with the head.
import { clamp, lerp, damp, angD } from '../core/util.js';

export function lively(c, s, now, dt, cd, talking, theirTurn, px, pz, walking) {
  if (c.isModel) {   // clip-based people: wave when you approach, gesture while talking, look at the player
    const A = c.A;
    A.gesture = talking ? (theirTurn ? 'talk' : null) : (!walking && cd > 5 && cd < 35 ? 'wave' : null);
    const want = clamp(angD(c.root.rotation.y, Math.atan2(px - s.px, pz - s.pz)), -0.9, 0.9);
    A.lookYaw = lerp(A.lookYaw, cd < 30 ? want : 0, damp(5, dt)); A.lookW = 1; A.headFree = true;
    return;
  }
  c.A.headFree = true;
  const g = c.G || (c.G = { t: 0, l: 0, w: 0 }), k = damp(6, dt), R = c.L[0], L = c.L[1];
  const set = (j, x, z, w) => { j.rotation.x = lerp(j.rotation.x, x, w); j.rotation.z = lerp(j.rotation.z, z, w); };
  g.t = lerp(g.t, talking && theirTurn ? 1 : 0, k);
  g.l = lerp(g.l, talking && !theirTurn ? 1 : 0, k);
  g.w = lerp(g.w, !talking && !walking && cd > 5 && cd < 35 ? 1 : 0, k);
  const want = clamp(angD(c.root.rotation.y, Math.atan2(px - s.px, pz - s.pz)), -0.9, 0.9);
  c.head.rotation.y = lerp(c.head.rotation.y, cd < 30 ? want : Math.sin(now * 0.4) * 0.5, damp(5, dt));
  if (!walking) c.hips.rotation.z = Math.sin(now * 0.9) * 0.04;
  // waving
  set(R.sh, -2.7 + Math.sin(now * 9) * 0.12, -0.35 + Math.sin(now * 9) * 0.25, g.w); set(R.el, -0.5 + Math.sin(now * 9) * 0.5, 0, g.w);
  // talking: both hands gesture, head nods
  set(R.sh, -0.9 + Math.sin(now * 3.1) * 0.35, -0.1, g.t); set(R.el, -1 + Math.sin(now * 4.3) * 0.35, 0, g.t);
  set(L.sh, -0.6 + Math.sin(now * 2.3 + 1) * 0.3, 0.15, g.t); set(L.el, -0.8 + Math.sin(now * 3.7) * 0.3, 0, g.t);
  c.torso.rotation.x = lerp(c.torso.rotation.x, 0.1 + Math.sin(now * 3) * 0.04, g.t);
  c.head.rotation.x = lerp(c.head.rotation.x, Math.sin(now * 5) * 0.07, g.t);
  // listening: hand on chin, slow nod
  set(R.sh, -1.5, -0.25, g.l); set(R.el, -2.3, 0, g.l); set(L.sh, -0.8, -0.5, g.l); set(L.el, -1.5, 0, g.l);
  c.head.rotation.x = lerp(c.head.rotation.x, 0.05 + Math.sin(now * 1.8) * 0.1, g.l);
}
