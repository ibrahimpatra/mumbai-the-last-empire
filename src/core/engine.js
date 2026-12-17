// Renderer, scene, camera and lights. Everything else imports from here.
import * as T from 'three';
import { $ } from './util.js';

// Hex colours throughout the game are display (sRGB) colours. With sRGB output they must be converted to
// linear once, otherwise everything comes out washed-out and white. Patch it in one place.
const _setHex = T.Color.prototype.setHex;
T.Color.prototype.setHex = function (hex) { _setHex.call(this, hex); return this.convertSRGBToLinear(); };

export const ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true;
ren.shadowMap.type = T.PCFSoftShadowMap;
// Three r128 defaults to linear output unless this is explicit. Sending linear
// values straight to the display washes out the intended material/sky palette.
ren.outputEncoding = T.sRGBEncoding;
ren.toneMapping = T.ACESFilmicToneMapping;
ren.toneMappingExposure = 0.85;
ren.physicallyCorrectLights = false;

export const scene = new T.Scene();
scene.background = new T.Color(0x738c99);
scene.fog = new T.Fog(0x738c99, 240, 1350);
export const bgCol = new T.Color();

export const cam = new T.PerspectiveCamera(60, 1, 0.3, 1800);
export const hemi = new T.HemisphereLight(0xc5d9e8, 0x34372c, 0.42);
export const moon = new T.DirectionalLight(0x91a9d4, 0);
moon.position.set(0.4, 1, 0.5);
export const pool = [0, 1, 2, 3, 4, 5].map(() => {
  const light = new T.PointLight(0xffd9a0, 0, 60, 1.2);
  scene.add(light);
  return light;
});
export const sun = new T.DirectionalLight(0xffffff, 0.82);
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 10, far: 650 });
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 3;
export const sunMesh = new T.Mesh(
  new T.SphereGeometry(26, 16, 12),
  new T.MeshBasicMaterial({ color: 0xffd080, fog: false, toneMapped: false })
);
scene.add(hemi, moon, sun, sun.target, sunMesh);

// Graphics quality: 1 = high (shadows + retina), 0 = low.
export const gfx = { Q: 1 };
export function setQ() {
  ren.setPixelRatio(gfx.Q ? Math.min(devicePixelRatio, 2) : 1);
  sun.castShadow = !!gfx.Q;
  ren.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
addEventListener('resize', setQ);
