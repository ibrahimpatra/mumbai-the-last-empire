// Character rig: a procedural skeleton (hips > torso > head, arms, legs) with a real face.
// Every person in the game (Aarav, pedestrians, contacts, dancers) is built by makeChar().
// Later a Mixamo/Blender GLB can replace the meshes while keeping the same joint names.
import * as T from 'three';
import { PI } from '../core/util.js';
import { std } from '../world/materials.js';

export const grp = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
export const bx = (w, h, d, c, y = 0, z = 0) => {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), std(c));
  m.position.set(0, y, z); m.castShadow = true; return m;
};
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), std(c, 0.7));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; return m;
};
const dark = new T.MeshBasicMaterial({ color: 0x1a0d0d });
const white = new T.MeshBasicMaterial({ color: 0xf4f0ea });

export const SKINS = [0xc68a5e, 0xa8714a, 0xd9a577, 0x8d5a3b, 0xe0b48a];

/**
 * opts: { skin, female, dress, longHair, hairColor }
 * Returns the rig object: joints (root, hips, torso, head, L[i].{th,kn,sh,el}), face parts, animation state A and face state F.
 */
export function makeChar(shirt = 0x2f5d9e, pants = 0x2b2f3a, hair = 0x151515, opts = {}) {
  const skin = opts.skin ?? SKINS[0];
  const root = new T.Group(), hips = grp(root, 0, 0.95, 0), torso = grp(hips, 0, 0.05, 0);
  torso.add(bx(opts.female ? 0.4 : 0.46, 0.6, opts.female ? 0.23 : 0.26, shirt, 0.32));

  // head + hair
  const head = grp(torso, 0, 0.72, 0);
  head.add(ball(0.14, skin, 0, 0, 0));
  const hr = new T.Mesh(new T.SphereGeometry(0.15, 14, 8, 0, 2 * PI, 0, PI / 2), std(hair));
  hr.position.y = 0.02; hr.castShadow = true; head.add(hr);
  if (opts.longHair || opts.female) { const lh = bx(0.27, 0.34, 0.1, hair, -0.12, -0.1); head.add(lh); }
  head.add(ball(0.02, skin, 0, -0.005, 0.139, 1, 1.2, 1));  // nose

  // eyes: white + pupil, grouped so the whole eye can blink / widen
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) {
    const g = grp(head, s * 0.05, 0.02, 0.124);
    const w = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), white); w.scale.set(1, 0.8, 0.5); g.add(w);
    const p = new T.Mesh(new T.SphereGeometry(0.016, 6, 6), dark); p.position.z = 0.008; g.add(p);
    eyes.push(g); pupils.push(p);
  }
  // eyebrows
  const brows = [-1, 1].map((s) => {
    const b = new T.Mesh(new T.BoxGeometry(0.06, 0.012, 0.01), new T.MeshBasicMaterial({ color: hair }));
    b.position.set(s * 0.05, 0.064, 0.119); b.userData.s = s; head.add(b); return b;
  });
  // mouth: two half-lips that bend into a smile/frown, plus an opening for speech
  const lipM = new T.MeshBasicMaterial({ color: opts.female ? 0xb23a48 : 0x7a3b30 });
  const lips = [-1, 1].map((s) => {
    const l = new T.Mesh(new T.BoxGeometry(0.03, 0.011, 0.01), lipM);
    l.position.set(s * 0.0155, -0.058, 0.129); l.userData.s = s; head.add(l); return l;
  });
  const mouthIn = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), dark);
  mouthIn.position.set(0, -0.06, 0.12); mouthIn.scale.set(1.3, 0.05, 0.5); mouthIn.visible = false; head.add(mouthIn);

  // body
  const L = [1, -1].map((s) => {
    const th = grp(hips, s * 0.12, 0, 0);
    th.add(bx(0.17, 0.47, 0.19, pants, -0.23));
    const kn = grp(th, 0, -0.46, 0);
    kn.add(bx(0.15, 0.46, 0.17, pants, -0.23));
    kn.add(bx(0.15, 0.08, 0.27, 0x111111, -0.47, 0.05));
    const sh = grp(torso, s * (opts.female ? 0.27 : 0.3), 0.55, 0);
    sh.add(bx(0.12, 0.3, 0.12, shirt, -0.14));
    const el = grp(sh, 0, -0.3, 0);
    el.add(bx(0.1, 0.28, 0.1, skin, -0.14));
    el.add(ball(0.05, skin, 0, -0.3, 0));  // hand
    return { th, kn, sh, el };
  });
  if (opts.dress) {
    const d = new T.Mesh(new T.CylinderGeometry(0.2, 0.34, 0.55, 12), std(opts.dress, 0.7));
    d.position.y = -0.2; d.castShadow = true; hips.add(d);
  }
  return {
    root, hips, torso, head, eyes, pupils, brows, lips, mouthIn, L, skin,
    // animation state (see animator.js)
    A: { t0: Math.random() * 10, ph: 0, w: 0, r: 0, air: 0, seat: 0, land: 0, acc: 0, turn: 0, blink: 1 + Math.random() * 3, t: Math.random() * 20,
         em: 0, emTgt: 0, emote: null, emT: 0, seatStyle: 'car', headFree: false },
    // face state: current and target expression values
    F: { cur: { brow: 0, tilt: 0, smile: 0.1, open: 0, wide: 1 }, tgt: { brow: 0, tilt: 0, smile: 0.1, open: 0, wide: 1 }, name: 'neutral', talk: 0, look: 0 },
  };
}
