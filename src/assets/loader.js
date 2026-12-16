// Loads optional 3D files. A missing file resolves to null instead of crashing the game.
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const base = import.meta.env.BASE_URL;
const exists = async (url) => { try { const r = await fetch(base + url, { method: 'HEAD' }); return r.ok && !/text\/html/.test(r.headers.get('content-type') || ''); } catch (e) { return false; } };

export async function loadModel(url) {
  if (!(await exists(url))) return null;
  try {
    const loader = url.endsWith('.fbx') ? new FBXLoader() : new GLTFLoader();
    const res = await loader.loadAsync(base + url);
    return url.endsWith('.fbx') ? res : res.scene;
  } catch (e) { console.warn('Could not load', url, e); return null; }
}
// Which assets are present? Printed to the console so we can see what was found.
export async function scanAssets(manifest) {
  const list = [manifest.character, ...Object.values(manifest.animations), ...manifest.buildings, ...manifest.vehicles, ...manifest.props];
  const found = [];
  for (const u of list) if (await exists(u)) found.push(u);
  console.info('[assets] found ' + found.length + ' of ' + list.length, found);
  return found;
}
