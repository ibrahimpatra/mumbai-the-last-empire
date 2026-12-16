// Developer tool: turns Aarav (53 MB FBX) + the Mixamo animation FBX files into ONE small GLB.
// Run through tools/convert-run.cjs in a headless browser. Not part of the game bundle.
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

const dims = (t) => { if (!t) return '-'; const i = t.image; return i ? (i.width || i.naturalWidth || (i.data ? 'data' : '?')) + 'x' + (i.height || i.naturalHeight || '?') : 'noimage'; };
const cache = new Map();
const shrink = (tex, max, alpha = false) => {
  const key = tex && tex.image ? tex.image.src + max : null; if (key && cache.has(key)) return cache.get(key);
  const out = shrink0(tex, max, alpha); if (key && out) cache.set(key, out); return out;
};
const shrink0 = (tex, max, alpha) => {
  if (!tex || !tex.image || !(tex.image.width || tex.image.naturalWidth)) return null;
  const img = tex.image, w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, s = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.flipY = tex.flipY; t.encoding = tex.encoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (!alpha) t.format = THREE.RGBFormat; return t;
};
window.convert = async (charUrl, anims, opts = {}) => {
  const log = [];
  let done; const loaded = new Promise((r) => (done = r));
  const mgr = new THREE.LoadingManager(); mgr.onLoad = () => done();
  const L = new FBXLoader(mgr);
  const fbx = await L.loadAsync(charUrl);
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 15000))]);   // wait for embedded textures to decode
  fbx.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const out = mats.map((m) => {
      log.push(`${o.name}: ${m.type} map=${dims(m.map)} normal=${dims(m.normalMap)} spec=${m.specularMap ? 1 : 0} alpha=${m.transparent}`);
      const n = new THREE.MeshStandardMaterial({ name: m.name, color: m.map ? 0xffffff : m.color, roughness: 0.85, metalness: 0 });
      const hair = /hair|lash/i.test(m.name + o.name);
      n.map = shrink(m.map, opts.map || 1024, hair); if (m.normalMap && opts.normal !== false) n.normalMap = shrink(m.normalMap, opts.normal || 512);
      if (hair) { n.transparent = true; n.alphaTest = 0.4; n.side = THREE.DoubleSide; n.roughness = 0.6; }
      return n;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  const clips = [];
  for (const [name, url] of Object.entries(anims)) {
    const a = await L.loadAsync(url); const clip = a.animations[0]; clip.name = name;
    for (const t of clip.tracks) if (/Hips\.position$/.test(t.name)) { const v = t.values, x0 = v[0], z0 = v[2]; for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; } }   // in place: no drifting
    clip.optimize && clip.optimize();
    clips.push(clip);
  }
  const holder = new THREE.Group(); holder.name = 'Aarav'; holder.scale.setScalar(0.01); holder.add(fbx);
  const glb = await new Promise((res, rej) => new GLTFExporter().parse(holder, res, { binary: true, animations: clips, embedImages: true, onlyVisible: false }, rej));
  const bytes = new Uint8Array(glb); let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { log, clips: clips.map((c) => c.name + ' ' + c.duration.toFixed(2)), bytes: bytes.length, b64: btoa(s) };
};
window.ready = true;
