// Developer tool: inspect a 3D file (bones, meshes, animations, size). Used from a headless browser.
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
window.inspect = async (url) => {
  const isF = url.endsWith('.fbx');
  const res = await (isF ? new FBXLoader() : new GLTFLoader()).loadAsync(url);
  const root = isF ? res : res.scene, anims = isF ? res.animations : res.animations;
  const bones = [], meshes = []; let tris = 0; const box = new THREE.Box3().setFromObject(root);
  root.traverse((o) => { if (o.isBone) bones.push(o.name); if (o.isMesh || o.isSkinnedMesh) { meshes.push(o.name + (o.isSkinnedMesh ? '(skinned)' : '') + ' mat:' + (Array.isArray(o.material) ? o.material.length : o.material.name)); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  const size = box.getSize(new THREE.Vector3());
  return { url, bones: bones.length, boneSample: bones.slice(0, 6), meshes: meshes.slice(0, 8), meshCount: meshes.length, tris: Math.round(tris), size: size.toArray().map((v) => +v.toFixed(2)), min: box.min.toArray().map((v) => +v.toFixed(2)), anims: anims.map((a) => a.name + ' ' + a.duration.toFixed(2) + 's ' + a.tracks.length + 'tr'), trackSample: anims[0] ? anims[0].tracks.slice(0, 3).map((t) => t.name) : [] };
};
window.ready = true;
