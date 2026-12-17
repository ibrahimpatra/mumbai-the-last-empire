// MUMBAI: THE LAST EMPIRE — v0.3
// main.js only wires the modules together and runs the frame loop.
//   core/       renderer, shared state, input, maths helpers
//   world/      city grid, Marine Drive, Bandra (club + film studio), sky, collision
//   characters/ rig (skeleton + face), animator (walk/run/emotes/expressions), player, gestures
//   vehicles/   car      city/ crowd + traffic      story/ missions, dialogue, save
//   ui/         minimap, phone, audio
import * as T from 'three';
import { PI, $, clamp, lerp, damp } from './core/util.js';
import { P, ZONES } from './core/config.js';
import { ren, scene, cam, gfx, setQ } from './core/engine.js';
import { S, pl } from './core/state.js';
import { flushPresses, lockPointer } from './core/input.js';
import { buildCity } from './world/city.js';
import { toggleMap } from './ui/bigmap.js';
import { navUpdate } from './world/nav.js';
import { loadRailway, buildRailway } from './world/railway.js';
import { reserveBazaar, buildBazaar, BAZAAR } from './world/bazaar.js';
import { buildTerrain, heightAt } from './world/terrain.js';
import { buildMarine, sea2 } from './world/marine.js';
import { reserveBandra, buildBandra, CLUB, inClub } from './world/bandra.js';
import { sea } from './world/city.js';
import { updateSky, sky } from './world/sky.js';
import { car } from './vehicles/car.js';
import { hero, createHero, updatePlayer, hint, EMOTE_HELP } from './characters/player.js';
import { loadModels } from './characters/actor.js';
import { loadCarModels, applyCarModel } from './vehicles/models.js';
import { buildCrowd, updateCrowd } from './city/crowd.js';
import { load, save, G } from './story/save.js';
import { initStory, updateStory, isTalking } from './story/missions.js';
import { buildMinimap, drawMinimap } from './ui/minimap.js';
import { initPhone, phoneTick, capturePhoto, phoneOpen } from './ui/phone.js';
import { startAudio, updateAudio, audio } from './ui/audio.js';
import { ASSETS } from './assets/manifest.js';
import { scanAssets } from './assets/loader.js';
import { loadCityModels } from './world/city.js';
import { buildRegionalRoads } from './world/regional_roads.js';
import { buildDistrictBoundaries } from './world/district_network.js';
import { buildDistrictNeighbourhoods } from './world/district_neighbourhoods.js';
import { buildHighwaySigns } from './world/highway_signage.js';

// ---------- build the world (landmarks must be reserved before the city is generated) ----------
let bandra, bazaar, rail;
async function boot() {
  await loadCityModels();
  reserveBandra();
  reserveBazaar();
  buildCity();
  buildTerrain();
  buildRegionalRoads();
  buildDistrictBoundaries();
  buildDistrictNeighbourhoods();
  buildHighwaySigns();
  buildMarine();
  bandra = buildBandra();
  bazaar = buildBazaar();
  rail = buildRailway();
  load();
  createHero();
  applyCarModel(car.g, 'gtr');
  buildCrowd();
  initStory();
  buildMinimap();
  initPhone();
  setQ();
  scanAssets(ASSETS);
  if (location.search.includes('debug')) window.__g = { applyCarModel, heightAt, S, pl, car, hero, G, cam, scene, bandra, T, ren };
  $('go').disabled = false; $('go').textContent = 'Start Game';
  loop();
}
$('go').disabled = true; $('go').textContent = 'Loading Aarav…';
Promise.all([loadModels((d, n) => { $('go').textContent = 'Loading characters ' + d + '/' + n + '…'; }), loadCarModels(), loadRailway()]).then(boot).catch((err) => { console.error('[boot] failed', err); $('go').textContent = 'Game loading failed — refresh to retry'; });

$('go').onclick = () => { S.started = true; $('start').style.display = 'none'; lockPointer(); startAudio(); };
$('hint').textContent = 'WASD move · Shift run · Space jump · F car / sit · ' + EMOTE_HELP + ' · P phone · M map · T +1h · G graphics · N music';
addEventListener('keydown', (e) => { if (e.code === 'KeyN' && S.started) (audio.on = !audio.on); });

// ---------- camera ----------
const tg = new T.Vector3(), want = new T.Vector3(), look = new T.Vector3(), shotLook = new T.Vector3();
let cdist = 5.5, hudT = 0, saveT = 15, fov = 60;
look.set(pl.x, 1.4, pl.z);

function updateCamera(dt, now, px, pz, driving) {
  const gy = driving ? car.y : heightAt(px, pz);
  tg.set(px, gy + (driving ? 1.5 : 1.35) + (pl.mode === 'ground' ? (pl.y - gy) * 0.5 : 0), pz);
  if (S.cinematic) {
    const c = S.cinematic;
    want.set(c.x, c.y, c.z); cam.position.lerp(want, damp(4, dt));
    shotLook.set(c.lx, c.ly, c.lz); look.lerp(shotLook, damp(5, dt));
    fov = lerp(fov, 42, damp(3, dt));
  } else {
    if (driving && now - S.lastMouse > 1.5) { let d = (car.h + PI - S.yaw) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; S.yaw += d * damp(2.5, dt); }
    const inside = S.interior === 'club';
    const speed = driving ? Math.abs(car.v) : Math.hypot(pl.vx, pl.vz);
    cdist = lerp(cdist, driving ? 8.5 + clamp(speed / 36, 0, 1) * 0.55 : inside ? 3.0 : 4.1, damp(driving ? 3.6 : 4.2, dt));
    const cp = Math.cos(S.pitch);
    want.set(tg.x + Math.sin(S.yaw) * cp * cdist, tg.y + Math.sin(S.pitch) * cdist, tg.z + Math.cos(S.yaw) * cp * cdist);
    cam.position.lerp(want, damp(driving ? 9 : 12, dt));
    if (driving && speed > 18) { const shake = Math.min(0.026, speed * 0.0007); cam.position.x += Math.sin(now * 17) * shake; cam.position.y += Math.cos(now * 22) * shake * 0.55; }
    cam.position.y = Math.max(cam.position.y, heightAt(cam.position.x, cam.position.z) + 0.7);
    if (inside) {   // keep the camera inside the room so walls never block the view
      cam.position.x = clamp(cam.position.x, CLUB.x0 + 0.8, CLUB.x1 - 0.8); cam.position.z = clamp(cam.position.z, CLUB.z0 + 0.8, CLUB.z1 - 0.8); cam.position.y = Math.min(cam.position.y, 5.5);
    }
    look.lerp(tg, damp(16, dt));
    fov = lerp(fov, driving ? 64 + clamp(speed * 0.22, 0, 8) : 52 + clamp(speed * 0.7, 0, 4), damp(3, dt));
  }
  if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.lookAt(look);
}

// ---------- main loop ----------
const clock = new T.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05), now = performance.now() / 1000;
  if (S.started) S.hour = (S.hour + dt / 30) % 24;
  updatePlayer(dt);
  const driving = pl.mode === 'car', inCar = driving || pl.mode === 'enter2';
  const px = inCar ? car.x : pl.x, pz = inCar ? car.z : pl.z;
  updateCamera(dt, now, px, pz, driving);
  updateSky(S.hour, tg);
  sea.position.y = -0.4 + Math.sin(now * 0.8) * 0.12; sea2.position.y = 0.06 + Math.sin(now * 0.9) * 0.025;
  updateCrowd(dt, px, pz);
  bandra.update(dt, now, px, pz, nightNow());
  bazaar.update(dt, now, px, pz, nightNow());
  rail.update(dt);
  updateStory(dt, px, pz, now);
  drawMinimap(px, pz);
  phoneTick(dt);
  { const r = navUpdate(px, pz, now), n = $('nav'); if (r && r.arrived) { n.style.display = 'none'; } else if (r) { const sp = driving ? 14 : 4.6, s = Math.round(r.rem / sp); n.style.display = 'block'; n.innerHTML = '▶ ' + r.label + '<small>' + Math.round(r.rem) + ' m · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + '</small>'; } else n.style.display = 'none'; }
  updateAudio(Math.hypot(px - 257, pz - 231), inClub(px, pz));
  saveT -= dt; if (saveT < 0) { saveT = 15; save(); }
  hudT -= dt;
  if (hudT < 0) {
    hudT = 0.15; const hh = Math.floor(S.hour), mm = Math.floor((S.hour % 1) * 60);
    const zone = Math.hypot(px - BAZAAR.x, pz - BAZAAR.z) < 34 ? 'Crawford Bazaar · Fort' : inClub(px, pz) ? 'Neon Mahal · Bandra' : px > 285 && px < 318 && pz > 215 && pz < 275 ? 'Filmistan Backlot · Bandra' : px < 25 ? 'Marine Drive' : ZONES[clamp(Math.floor(pz / P), 0, 7)];
    $('hud').innerHTML = '<span class="z">' + zone + '</span><span class="t">' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + '</span><span class="g">Gfx ' + (gfx.Q ? 'High' : 'Low') + ' · G</span>' + (S.hitT > 0 ? '<span class="w">Wanted: you hit a pedestrian</span>' : '');
    const sp = $('spd'); sp.style.display = driving ? 'block' : 'none'; if (driving) sp.innerHTML = Math.round(Math.abs(car.v) * 3.6) + '<small>KM/H</small>';
    const a = $('act'), txt = hint.text; a.style.display = txt && S.started && !S.lock ? 'block' : 'none'; a.textContent = txt;
  }
  ren.render(scene, cam);
  if (S.snap) { S.snap = false; capturePhoto(ren.domElement); }
  flushPresses();
}
const nightNow = () => sky.night;
