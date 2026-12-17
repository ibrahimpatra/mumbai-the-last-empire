// Model-based people: Aarav (Mixamo GLB) and the Quaternius NPC characters.
// An "actor" is rig-compatible with the old procedural people (root, A, F) so the story, crowd and club code
// can treat both the same. Animation = AnimationMixer clips (cross-faded) + a procedural bone overlay
// for things there is no clip for yet (dancing, cheering, clapping, punching...).
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SkeletonUtils } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { PI, clamp, lerp, damp } from '../core/util.js';

export const models = {};
const base = import.meta.env.BASE_URL;
const FILES = { aarav: 'assets/characters/aarav.glb', businessman: 'assets/characters/businessman.glb', worker: 'assets/characters/worker.glb',
  casual: 'assets/characters/men/casual.glb', hoodie: 'assets/characters/men/hoodie.glb', farmer: 'assets/characters/men/farmer.glb', punk: 'assets/characters/men/punk.glb', beach: 'assets/characters/men/beach.glb',
  woman1: 'assets/characters/women/woman1.glb', woman2: 'assets/characters/women/woman2.glb', wadventurer: 'assets/characters/women/adventurer.glb', wsuit: 'assets/characters/women/suit.glb', wworker: 'assets/characters/women/worker.glb' };
export const MEN = ['worker', 'businessman', 'casual', 'hoodie', 'farmer', 'punk', 'beach'], WOMEN = ['woman1', 'woman2', 'wadventurer', 'wsuit', 'wworker'];

export async function loadModels(onProgress) {
  const loader = new GLTFLoader();
  let done = 0;
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => {
    try { const g = await loader.loadAsync(base + f); models[k] = { scene: g.scene, animations: g.animations }; }
    catch (e) { console.warn('[assets] could not load', f, e); }
    onProgress && onProgress(++done, Object.keys(FILES).length);
  }));
}

const Q = 'CharacterArmature|';
const CLIPS = {
  aarav: { idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', sit: 'sit', greet: 'greet', die: 'die', swim: 'swim' },
  npc: { idle: Q + 'Idle', walk: Q + 'Walk', run: Q + 'Run', greet: Q + 'Wave', die: Q + 'Death', hit: Q + 'HitRecieve', hit2: Q + 'HitRecieve_2', punch: Q + 'Punch_Right', punch2: Q + 'Punch_Left', kick: Q + 'Kick_Left', talk: Q + 'Interact', roll: Q + 'Roll' },
};
const BONES = {   // role -> regex on the bone name with any "mixamorig9" prefix removed
  hips: /^(Hips|Body)$/, spine: /^(Spine|Abdomen)$/, chest: /^(Spine2|Torso)$/, head: /^Head$/,
  armL: /^(LeftArm|UpperArmL)$/, foreL: /^(LeftForeArm|LowerArmL)$/, armR: /^(RightArm|UpperArmR)$/, foreR: /^(RightForeArm|LowerArmR)$/,
  legL: /^(LeftUpLeg|UpperLegL)$/, kneeL: /^(LeftLeg|LowerLegL)$/, legR: /^(RightUpLeg|UpperLegR)$/, kneeR: /^(RightLeg|LowerLegR)$/,
};
const SKINS = [0xc68a5e, 0xa8714a, 0xd9a577, 0x8d5a3b, 0xe0b48a], CLOTHES = [0xc0392b, 0x27ae60, 0xf1c40f, 0x8e44ad, 0xecf0f1, 0xe67e22, 0x16a085, 0x2c3e50, 0x3b4a6b, 0x6d4c41];

export const hasModels = () => !!models.aarav;
export function makeActor(kind, opts = {}) {
  const src = models[kind]; if (!src) return null;
  const scene = SkeletonUtils.clone(src.scene), root = new T.Group();
  root.add(scene);
  const npc = kind !== 'aarav', seed = opts.seed ?? Math.floor(Math.random() * 1000);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    if (!npc) {   // Mixamo export: metalness 1 + no env map renders black, so make it matte
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
        m.metalness = 0; m.roughness = 0.85; m.normalMap = null; m.metalnessMap = null; m.roughnessMap = null;
        if (m.map) m.map.encoding = T.sRGBEncoding;
        if (/hair|lash|brow/i.test(m.name || o.name)) { m.alphaTest = 0.4; m.transparent = false; m.side = T.DoubleSide; }
        m.needsUpdate = true;
      });
    }
    if (npc) {   // clone materials so each person gets their own clothes / skin / hair
      const tint = (m) => {
        m = m.clone(); const n = (m.name || '').toLowerCase();
        if (/skin/.test(n)) m.color.setHex(SKINS[seed % SKINS.length]);
        else if (/hair/.test(n)) m.color.setHex([0x151515, 0x2a1a10, 0x4a2f1b][seed % 3]);
        else if (/suit|shirt|vest|jacket|cloth|top|body/.test(n) && !/tie|white|black/.test(n)) m.color.setHex(CLOTHES[(seed * 7) % CLOTHES.length]);
        else if (/pants|trouser|jeans|leg/.test(n)) m.color.setHex(CLOTHES[(seed * 3 + 5) % CLOTHES.length]);
        return m;
      };
      o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
    }
  });
  const mixer = new T.AnimationMixer(scene), map = CLIPS[npc ? 'npc' : 'aarav'], actions = {};
  for (const [key, name] of Object.entries(map)) {
    const clip = src.animations.find((a) => a.name === name); if (!clip) continue;
    actions[key] = mixer.clipAction(clip);
  }
  const bn = {};
  scene.traverse((o) => { if (!o.isBone) return; const n = o.name.replace(/^mixamorig\d*:?/, ''); for (const k in BONES) if (!bn[k] && BONES[k].test(n)) bn[k] = o; });
  const c = {
    isModel: true, kind, root, scene, mixer, actions, bn, cur: null, curKey: '', seed,
    A: { t: Math.random() * 20, acc: 0, turn: 0, land: 0, em: 0, emTgt: 0, emote: null, emT: 0, seatStyle: 'car', headFree: false, hit: 0, punch: 0, punchKey: 'punch', gesture: null, lookYaw: 0, lookW: 0, ph: 0, w: 0, r: 0, air: 0, seat: 0, t0: 0, blink: 1 },
    F: { cur: {}, tgt: {}, name: 'neutral', talk: 0, look: 0, talking: false },
    dead: false, deadT: 0, bob: 0,
  };
  play(c, 'idle', 0);
  return c;
}

function play(c, key, fade = 0.25, speed = 1, once = false) {
  let a = c.actions[key] || c.actions.idle; if (!a) return;
  if (c.cur === a && !once) { a.timeScale = speed; return; }
  a.reset(); a.enabled = true; a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
  if (once) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(T.LoopRepeat, Infinity); a.clampWhenFinished = false; }
  if (c.cur && c.cur !== a) a.crossFadeFrom(c.cur, fade, false);
  a.play(); c.cur = a; c.curKey = key;
}

const AX = { x: new T.Vector3(1, 0, 0), y: new T.Vector3(0, 1, 0), z: new T.Vector3(0, 0, 1) };
const _pq = new T.Quaternion(), _rq = new T.Quaternion(), _d = new T.Quaternion(), _ax = new T.Vector3();
// Rotate a bone around an axis given in the character's own space (x = its left, y = up, z = forward), whatever the rig's bone axes are.
function rot(c, bone, axis, ang) {
  if (!bone || !ang) return;
  bone.parent.getWorldQuaternion(_pq); c.root.getWorldQuaternion(_rq);
  _ax.copy(axis).applyQuaternion(_rq); _d.setFromAxisAngle(_ax, ang);
  bone.quaternion.premultiply(_pq).premultiply(_d).premultiply(_pq.invert());
  bone.updateMatrixWorld(true);
}
const S = Math.sin;
function overlay(c, name, t, w) {
  const b = c.bn, R = (bone, ax, a) => rot(c, bone, ax, a * w), X = AX.x, Y = AX.y, Z = AX.z;
  switch (name) {
    case 'dance': case 'dance2': {
      const s3 = S(t * 3), q = name === 'dance' ? 6 : 4;
      c.bob = -Math.abs(S(t * q)) * 0.06 * w;
      R(b.hips, Y, s3 * 0.3); R(b.spine, Z, -s3 * 0.12); R(b.chest, Y, -s3 * 0.3); R(b.head, Y, S(t * 1.5) * 0.3);
      R(b.armL, Z, 1.7 + S(t * q) * 0.5); R(b.armR, Z, -(1.7 + S(t * q + PI) * 0.5));
      R(b.foreL, X, -(0.8 + S(t * q) * 0.4)); R(b.foreR, X, -(0.8 + S(t * q + PI) * 0.4));
      R(b.legL, X, -S(t * 3) * 0.45); R(b.legR, X, S(t * 3) * 0.45); R(b.kneeL, X, 0.5 + Math.max(0, S(t * 3 + 1.2)) * 0.5); R(b.kneeR, X, 0.5 + Math.max(0, S(t * 3 + 1.2 + PI)) * 0.5);
      break; }
    case 'cheer': c.bob = -Math.abs(S(t * 7)) * 0.06 * w; R(b.armL, Z, 2.8); R(b.armR, Z, -2.8); R(b.head, X, -0.25); break;
    case 'clap': R(b.armL, X, -1.2); R(b.armR, X, -1.2); R(b.foreL, X, -1.4 + S(t * 12) * 0.2); R(b.foreR, X, -1.4 + S(t * 12) * 0.2); R(b.armL, Z, -0.2 + S(t * 12) * 0.15); R(b.armR, Z, 0.2 - S(t * 12) * 0.15); break;
    case 'shrug': R(b.armL, Z, 0.55); R(b.armR, Z, -0.55); R(b.foreL, X, -1.5); R(b.foreR, X, -1.5); R(b.head, Z, 0.12); break;
    case 'think': R(b.armR, X, -1.0); R(b.foreR, X, -2.3); R(b.head, X, 0.12); R(b.head, Z, 0.1); R(b.head, Y, S(t * 0.8) * 0.15); break;
    case 'dj': R(b.spine, X, 0.14); R(b.armL, X, -1.2); R(b.armR, X, -1.2); R(b.foreL, X, -1.0); R(b.foreR, X, -1.0 + S(t * 1.7) * 0.25); R(b.head, X, S(t * 8) * 0.06); break;
    case 'punch': { const p = Math.sin(clamp(t, 0, 1) * PI); R(b.chest, Y, -0.5 * p); R(b.armR, X, -1.5 * p); R(b.foreR, X, -0.4 * p); R(b.armL, X, -0.8 * p); R(b.foreL, X, -1.6 * p); break; }
    case 'punch2': { const p = Math.sin(clamp(t, 0, 1) * PI); R(b.chest, Y, 0.5 * p); R(b.armL, X, -1.5 * p); R(b.foreL, X, -0.4 * p); R(b.armR, X, -0.8 * p); R(b.foreR, X, -1.6 * p); break; }
    case 'talk': R(b.armR, X, -0.7 + S(t * 3) * 0.3); R(b.foreR, X, -1.1 + S(t * 4.3) * 0.3); R(b.armL, X, -0.5 + S(t * 2.3 + 1) * 0.25); R(b.foreL, X, -0.9 + S(t * 3.7) * 0.3); R(b.head, X, S(t * 5) * 0.05); break;
  }
}

export function animateActor(c, dt, sp, airborne, seated, steer) {
  const A = c.A; A.t += dt;
  let key, speed = 1, once = false;
  if (c.dead) { key = 'die'; once = true; c.deadT += dt; }
  else if (A.hit > 0) { A.hit -= dt; key = 'hit'; once = true; }
  else if (A.punch > 0 && c.actions[A.punchKey]) { key = A.punchKey; speed = 1.5; once = true; }
  else if (seated) { key = 'sit'; once = true; }
  else if (airborne) { key = 'jump'; speed = 1.7; }
  else if (A.gesture === 'wave' || (A.emote === 'wave' && A.emTgt > 0)) key = 'greet';
  else if (A.gesture === 'talk' && c.actions.talk) key = 'talk';
  else if (sp > 4.0) { key = 'run'; speed = clamp(sp / 5.2, 0.7, 1.4); }
  else if (sp > 0.35) { key = 'walk'; speed = clamp(sp / 1.5, 0.6, 2.0); }
  else key = 'idle';
  if (A.punch > 0) A.punch -= dt;
  // restart one-shots only when the key changes (or a new punch starts)
  if (key !== c.curKey || (once && A.restart)) { play(c, key, key === 'die' ? 0.1 : 0.22, speed, once); A.restart = false; }
  else if (c.cur) c.cur.timeScale = speed;
  c.mixer.update(dt);

  // ---- procedural overlay ----
  if (A.emTgt > 0 || A.em > 0.003) {
    A.em = lerp(A.em, A.emTgt, damp(7, dt)); if (A.emTgt > 0) A.emT += dt;
    if (A.em < 0.003 && A.emTgt === 0) { A.emote = null; A.em = 0; }
  }
  c.bob = 0; c.root.updateMatrixWorld(true);
  const w = A.em;
  const ovName = A.emote && w > 0.003 && A.emote !== 'wave' && !seated ? A.emote : null;
  if (ovName) overlay(c, ovName, A.emT, w);
  if (A.punch > 0 && !c.actions[A.punchKey]) overlay(c, A.punchKey, 1 - A.punch / 0.35, 1);
  if (A.gesture === 'talk' && !c.actions.talk) overlay(c, 'talk', A.t, 1);
  if (A.lookW > 0.01 && !seated) rot(c, c.bn.head, AX.y, A.lookYaw * A.lookW);
  c.scene.position.y = c.bob;
}
