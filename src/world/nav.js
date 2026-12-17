// Navigation: road graph (city lattice + the ghat road), shortest-route search, waypoint state,
// remaining-distance/ETA, and a glowing route ribbon drawn on the ground in the 3D world.
import * as T from 'three';
import { P, N } from '../core/config.js';
import { scene } from '../core/engine.js';
import { S, pl } from '../core/state.js';
import { heightAt, ghatPoints } from './terrain.js';

export const nav = { wp: null, pts: [], cum: [], len: 0, label: '' };

// ---- graph ----
const nodes = [], adj = [];
const addNode = (x, z) => { nodes.push({ x, z }); adj.push([]); return nodes.length - 1; };
const link = (a, b) => { const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); adj[a].push([b, d]); adj[b].push([a, d]); };
for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) addNode(i * P, j * P);
const L = (i, j) => i * (N + 1) + j;
for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { if (i < N) link(L(i, j), L(i + 1, j)); if (j < N) link(L(i, j), L(i, j + 1)); }
{
  const gp = ghatPoints(10).filter((q) => q.x > N * P + 20);
  let prev = L(N, N / 2);
  for (const q of gp) { const id = addNode(q.x, q.z); link(prev, id); prev = id; }
}
const nearest = (x, z) => { let b = 0, bd = 1e12; nodes.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = i; } }); return b; };

export function findRoute(x0, z0, x1, z1) {
  const a = nearest(x0, z0), b = nearest(x1, z1), dist = new Array(nodes.length).fill(1e12), prev = new Array(nodes.length).fill(-1), done = new Array(nodes.length).fill(false);
  dist[a] = 0;
  for (let k = 0; k < nodes.length; k++) {
    let u = -1; for (let i = 0; i < nodes.length; i++) if (!done[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || u === b) break; done[u] = true;
    for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
  }
  const path = []; for (let u = b; u >= 0; u = prev[u]) path.unshift({ x: nodes[u].x, z: nodes[u].z });
  return [{ x: x0, z: z0 }, ...path, { x: x1, z: z1 }];
}

// ---- 3D route ribbon + destination beacon ----
const ribMat = new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.5, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
const ribbon = new T.Mesh(new T.BufferGeometry(), ribMat); ribbon.frustumCulled = false; ribbon.visible = false; scene.add(ribbon);
const beacon = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 90, 16, 1, true), new T.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide })); beacon.visible = false; scene.add(beacon);

function rebuildRibbon() {
  const pos = [], idx = [];
  for (let s = 1; s < nav.pts.length; s++) {
    const a = nav.pts[s - 1], b = nav.pts[s], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.1) continue;
    const nx = (-(b.z - a.z) / l) * 1.4, nz = ((b.x - a.x) / l) * 1.4, steps = Math.max(1, Math.ceil(l / 5)), base = pos.length / 3;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = heightAt(x, z) + 0.28, k = pos.length / 3;
      pos.push(x + nx, y, z + nz, x - nx, y, z - nz);
      if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  ribbon.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); ribbon.geometry = g;
}

export function setWaypoint(x, z, label = 'Waypoint') {
  const sx = S.pxv ?? pl.x, sz = S.pzv ?? pl.z;
  nav.wp = { x, z }; nav.label = label; nav.pts = findRoute(sx, sz, x, z);
  nav.cum = [0]; for (let i = 1; i < nav.pts.length; i++) nav.cum.push(nav.cum[i - 1] + Math.hypot(nav.pts[i].x - nav.pts[i - 1].x, nav.pts[i].z - nav.pts[i - 1].z));
  nav.len = nav.cum[nav.cum.length - 1];
  rebuildRibbon(); ribbon.visible = true; beacon.visible = true; beacon.position.set(x, heightAt(x, z) + 45, z);
}
export function clearWaypoint() { nav.wp = null; nav.pts = []; ribbon.visible = false; beacon.visible = false; }

// per-frame: remaining distance, arrival check
export function navUpdate(px, pz, now) {
  S.pxv = px; S.pzv = pz;
  if (!nav.wp) return null;
  if (Math.hypot(px - nav.wp.x, pz - nav.wp.z) < 12) { clearWaypoint(); return { arrived: true }; }
  let bi = 0, bd = 1e12;
  for (let i = 0; i < nav.pts.length; i++) { const d = (nav.pts[i].x - px) ** 2 + (nav.pts[i].z - pz) ** 2; if (d < bd) { bd = d; bi = i; } }
  const rem = nav.len - nav.cum[bi] + Math.sqrt(bd);
  beacon.material.opacity = 0.28 + Math.sin(now * 3) * 0.08;
  return { rem, label: nav.label };
}
