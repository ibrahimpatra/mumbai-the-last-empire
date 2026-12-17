// Renderer, scene, camera and lights. Everything else imports from here.
import * as T from 'three';
import { $ } from './util.js';

export const ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true });
ren.shadowMap.type = T.PCFSoftShadowMap;
ren.shadowMap.enabled = true;
ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 0.8;   // stops the bright daytime sun blowing everything out to white
export const scene = new T.Scene();
export const cam = new T.PerspectiveCamera(60, 1, 0.3, 1600);
scene.fog = new T.Fog(0x88aadd, 90, 650);

export const hemi = new T.HemisphereLight(0xbfd8ff, 0x3a3a30, 0.6);
export const moon = new T.DirectionalLight(0x8fa8ff, 0);
moon.position.set(0.4, 1, 0.5);
export const pool = [0, 1, 2, 3, 4, 5].map(() => {
  const l = new T.PointLight(0xffd9a0, 0, 60, 1.2);
  scene.add(l);
  return l;
});
export const sun = new T.DirectionalLight(0xffffff, 1);
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 500 });
sun.shadow.bias = -0.0006;
export const sunMesh = new T.Mesh(
  new T.SphereGeometry(30, 16, 12),
  new T.MeshBasicMaterial({ color: 0xffd080, fog: false })
);
scene.add(hemi, moon, sun, sun.target, sunMesh);

// Graphics quality: 1 = high (shadows + retina), 0 = low
export const gfx = { Q: 1 };
export function setQ() {
  ren.setPixelRatio(gfx.Q ? Math.min(devicePixelRatio, 2) : 1);
  sun.castShadow = !!gfx.Q;
  ren.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
addEventListener('resize', setQ);
