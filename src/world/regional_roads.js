// Regional transport blockout: physical road ribbons follow the shared master-map splines.
// These are world-space roads, not map-screen decoration. Future road engineering will replace
// the blockout sections with cuttings, retaining walls, tunnel interiors, interchanges and props.
import * as T from 'three';
import { scene } from '../core/engine.js';
import { MASTER_MAP } from './map_layout.js';
import { DISTRICT_ROADS } from './district_network.js';
import { heightAt } from './terrain.js';

const roadMaterials = {
  expressway: new T.MeshStandardMaterial({ color: 0x30343a, roughness: 0.94, metalness: 0 }),
  arterial: new T.MeshStandardMaterial({ color: 0x393d40, roughness: 0.96, metalness: 0 }),
  bridge: new T.MeshStandardMaterial({ color: 0x343a40, roughness: 0.9, metalness: 0 }),
  local: new T.MeshStandardMaterial({ color: 0x414347, roughness: 0.98, metalness: 0 }),
  lane: new T.MeshStandardMaterial({ color: 0x45474a, roughness: 1, metalness: 0 }),
  promenade: new T.MeshStandardMaterial({ color: 0x55575a, roughness: 0.96, metalness: 0 }),
  freight: new T.MeshStandardMaterial({ color: 0x34383b, roughness: 0.96, metalness: 0 }),
};
const shoulderMaterial = new T.MeshStandardMaterial({ color: 0x77756c, roughness: 1 });
const markingMaterial = new T.MeshBasicMaterial({ color: 0xd6c99a, transparent: true, opacity: 0.78 });

function ribbon(points, width, material, yOffset = 0.45, bridge = false) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal');
  const samples = Math.max(80, Math.ceil(curve.getLength() / 18));
  const positions = [], indices = [], marks = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples, p = curve.getPoint(t), tangent = curve.getTangent(t);
    const len = Math.hypot(tangent.x, tangent.z) || 1;
    const nx = -tangent.z / len, nz = tangent.x / len;
    const baseY = bridge && p.x < 0 ? 17 : heightAt(p.x, p.z) + yOffset;
    positions.push(p.x + nx * width * 0.5, baseY, p.z + nz * width * 0.5);
    positions.push(p.x - nx * width * 0.5, baseY, p.z - nz * width * 0.5);
    if (i < samples) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    if (width >= 10 && i % 8 === 0 && i < samples) {
      const mark = new T.Mesh(new T.BoxGeometry(0.55, 0.045, 5.5), markingMaterial);
      mark.position.set(p.x, baseY + 0.07, p.z);
      mark.rotation.y = -Math.atan2(tangent.z, tangent.x);
      marks.push(mark);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  scene.add(mesh);
  marks.forEach(mark => scene.add(mark));

  // Simple bridge piers are only placed over the western water span.
  if (bridge) {
    const piers = [];
    for (let i = 0; i <= samples; i += 18) {
      const p = curve.getPoint(i / samples);
      if (p.x < -80) piers.push([p.x, p.z]);
    }
    const pierMesh = new T.InstancedMesh(
      new T.BoxGeometry(3.2, 17, 4.2),
      shoulderMaterial,
      piers.length
    );
    const dummy = new T.Object3D();
    piers.forEach(([x, z], i) => {
      dummy.position.set(x, 8.5, z);
      dummy.updateMatrix();
      pierMesh.setMatrixAt(i, dummy.matrix);
    });
    pierMesh.frustumCulled = false;
    scene.add(pierMesh);
  }
}

export function buildRegionalRoads() {
  for (const road of [...MASTER_MAP.roads, ...DISTRICT_ROADS]) {
    const isExpressway = road.kind === 'expressway';
    const isBridge = road.kind === 'bridge';
    const width = road.width ?? (isExpressway ? 22 : isBridge ? 23 : 11);
    ribbon(
      road.points,
      width,
      roadMaterials[road.kind] || roadMaterials.arterial,
      0.55,
      isBridge
    );
  }
  console.info(`[world] rendered ${MASTER_MAP.roads.length + DISTRICT_ROADS.length} regional and district road splines`);
}
