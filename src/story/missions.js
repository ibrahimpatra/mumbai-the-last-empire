// Story engine: mission steps, contact characters, cinematic dialogue, banners and rewards.
import * as T from 'three';
import { PI, $, clamp, lerp, damp, angD } from '../core/util.js';
import { P } from '../core/config.js';
import { scene, cam } from '../core/engine.js';
import { S, pl } from '../core/state.js';
import { car } from '../vehicles/car.js';
import { makePerson } from '../characters/people.js';
import { SKINS } from '../characters/rig.js';
import { animate, playEmote, stopEmote, setFace, setTalking } from '../characters/animator.js';
import { lively } from '../characters/gestures.js';
import { hero } from '../characters/player.js';
import { inClub } from '../world/bandra.js';
import { MISSIONS, CONTACTS, AFTER_MISSION, START_MESSAGE } from './data.js';
import { G, save, addMsg, setChoice, pay, inr } from './save.js';

let talk = null, tw = 0, bannerT = 0, introDone = false;
export const isTalking = () => !!talk;
export const missionState = () => ({ m: MISSIONS[G.mi], s: MISSIONS[G.mi] ? MISSIONS[G.mi].s[G.ms] : null });

const beam = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, 80, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffd200, transparent: true, opacity: 0.35, side: T.DoubleSide, fog: false }));
scene.add(beam);

export function initStory() {
  // build one character per mission step so each contact can stand, gesture and dance on its own
  MISSIONS.forEach((m) => m.s.forEach((s) => {
    const ct = CONTACTS[s.w];
    if (s.k !== undefined) { s.x = s.k * P + 8.5; s.z = s.l * P + 12; }
    s.c2 = makePerson('npc', { seed: s.w.length + G.mi * 0, shirt: ct.color, pants: 0x2b2f3a, hair: s.female ? 0x1b0f0a : 0x151515, skin: SKINS[s.w.length % SKINS.length], female: s.female, dress: s.dress });
    s.px = s.x; s.pz = s.z; s.v = 0; s.prog = 0;
    s.c2.root.position.set(s.x, 0.06, s.z); s.c2.root.visible = false; scene.add(s.c2.root);
    if (s.emote) playEmote(s.c2, s.emote);
  }));
  if (G.mi === 0 && G.ms === 0 && !G.msgs.length) addMsg(START_MESSAGE[0], START_MESSAGE[1]);
}

// ---------- banner ----------
export function banner(a, b) { const e = $('ban'); e.innerHTML = a + '<small>' + b + '</small>'; e.style.opacity = 1; bannerT = 3.2; }

// ---------- dialogue ----------
function showLine() {
  const L = talk.s.d[talk.i], contact = talk.s.c2, speakerIsHero = L[0] === 'Aarav';
  $('dn').textContent = L[0]; $('av').textContent = L[0][0];
  $('av').style.background = speakerIsHero ? '#4aa3ff' : '#' + CONTACTS[talk.s.w].color.toString(16).padStart(6, '0');
  tw = 0; $('dx').textContent = '';
  // faces: speaker uses the line's emotion, listener reacts softly
  const em = L[2] || 'neutral';
  setFace(speakerIsHero ? hero : contact, em);
  setFace(speakerIsHero ? contact : hero, em === 'laugh' || em === 'happy' || em === 'flirty' ? 'happy' : em === 'angry' ? 'worried' : em === 'sad' ? 'sad' : 'neutral');
  hero.F.look = speakerIsHero ? 0 : 1; contact.F.look = speakerIsHero ? -1 : 0;
}
function startTalk(s) {
  talk = { s, i: 0 }; S.lock = true; document.body.classList.add('talk'); $('dlg').style.display = 'flex'; car.v *= 0.3;
  stopEmote(s.c2); stopEmote(hero);
  if (pl.mode === 'ground') { S.autoWalk = { x: s.px, z: s.pz, d: 2.3 }; S.faceTo = { x: s.px, z: s.pz }; }
  showLine();
}
function endTalk() {
  const s = talk.s; talk = null; S.lock = false; S.autoWalk = null; S.faceTo = null; S.cinematic = null;
  document.body.classList.remove('talk'); $('dlg').style.display = 'none';
  setTalking(s.c2, false); setTalking(hero, false); setFace(s.c2, 'neutral'); setFace(hero, 'neutral'); hero.F.look = 0; s.c2.F.look = 0;
  const m = MISSIONS[G.mi];
  if (++G.ms >= m.s.length) {
    pay('Mission: ' + m.n, m.r); const done = G.mi; G.mi++; G.ms = 0; save();
    banner('MISSION PASSED', '+' + inr(m.r) + ' · ' + m.n);
    (AFTER_MISSION[done] || []).forEach((it) => { if (it.choice) setChoice(it.choice, it.opts); else addMsg(it[0], it[1]); });
    setTimeout(() => { if (G.mi < MISSIONS.length) banner('MISSION ' + (G.mi + 1), MISSIONS[G.mi].n); else banner('CHAPTER 1 COMPLETE', 'Free roam: explore Mumbai'); }, 3800);
  } else save();
}
export function nextLine() {
  if (!talk) return;
  const t = talk.s.d[talk.i][1];
  if (tw < t.length) { tw = t.length; $('dx').textContent = t; return; }
  if (++talk.i < talk.s.d.length) { showLine(); return; }
  endTalk();
}
addEventListener('keydown', (e) => { if (talk && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); nextLine(); } });
$('dlg').addEventListener('mousedown', (e) => { e.stopPropagation(); nextLine(); });

// ---------- cinematic camera shot for the current line ----------
function shot() {
  const s = talk.s, L = s.d[talk.i], heroSpeaks = L[0] === 'Aarav';
  const ax = heroSpeaks ? pl.x : s.px, az = heroSpeaks ? pl.z : s.pz;     // speaker
  const bx = heroSpeaks ? s.px : pl.x, bz = heroSpeaks ? s.pz : pl.z;     // listener
  let dx = ax - bx, dz = az - bz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  const side = heroSpeaks ? 1 : -1;
  const back = Math.max(1.3, 2.2 - d * 0.25);
  let cx = bx - dx * back - dz * 0.7 * side, cz = bz - dz * back + dx * 0.7 * side;
  if (inClub(ax, az) && !inClub(cx, cz)) { cx = lerp(cx, bx, 0.6); cz = lerp(cz, bz, 0.6); }
  S.cinematic = { x: cx, y: 1.62, z: cz, lx: ax, ly: 1.55, lz: az };
}

// ---------- per-frame ----------
export function updateStory(dt, px, pz, now) {
  const m = MISSIONS[G.mi];
  if (S.started && !introDone) { introDone = true; banner(m ? 'MISSION ' + (G.mi + 1) : 'CHAPTER 1 COMPLETE', m ? m.n : 'Free roam: explore Mumbai'); }
  bannerT -= dt; if (bannerT < 0) $('ban').style.opacity = 0;
  MISSIONS.forEach((mm) => mm.s.forEach((s) => (s.c2.root.visible = false)));
  $('qm').textContent = inr(G.money);
  if (!m) { beam.visible = false; S.tx = px; S.tz = pz; $('qt').textContent = 'Chapter 1 complete'; $('qo').textContent = 'Free roam: explore Mumbai'; $('qd').textContent = ''; return; }
  if (m.gate && !G.flags[m.gate]) {   // waiting for the player to answer a phone message
    beam.visible = false; S.tx = px; S.tz = pz; $('qt').textContent = 'Mission ' + (G.mi + 1) + ' of ' + MISSIONS.length + ' · ' + m.n; $('qo').textContent = m.gateText; $('qd').textContent = '📱 Press P'; return;
  }
  const s = m.s[G.ms], c = s.c2, dist = Math.hypot(px - s.x, pz - s.z);
  S.tx = s.x; S.tz = s.z; c.root.visible = true;
  beam.visible = !talk; beam.position.set(s.x, 40, s.z); beam.material.opacity = 0.3 + Math.sin(now * 3) * 0.1;
  c.A.acc = 0;
  if (s.still) {
    s.v = 0; c.root.position.set(s.px, 0.06, s.pz); s.cd = Math.hypot(px - s.px, pz - s.pz);
    const busy = s.emote && !talk;
    const face = talk || (s.cd < 14 && !busy) ? Math.atan2(px - s.px, pz - s.pz) : c.root.rotation.y;
    c.root.rotation.y += angD(c.root.rotation.y, busy && s.cd > 3 ? Math.atan2(px - s.px, pz - s.pz) * 0.0 + c.root.rotation.y : face) * damp(7, dt);
    if (busy && s.cd < 14) c.root.rotation.y += angD(c.root.rotation.y, Math.atan2(px - s.px, pz - s.pz)) * damp(2.5, dt);
    animate(c, dt, 0, false, false, 0);
  } else {   // street contacts walk along the pavement to meet you
    const tz2 = clamp(pz, s.z - 6, s.z + 6), gap = tz2 - s.pz, go = !talk && dist < 30 && Math.abs(gap) > 0.4;
    s.v = lerp(s.v, go ? 1.5 : 0, damp(5, dt)); if (go) s.pz += Math.sign(gap) * s.v * dt;
    s.cd = Math.hypot(px - s.px, pz - s.pz); c.root.position.set(s.px, 0.06, s.pz);
    const face = s.v > 0.3 ? (gap > 0 ? 0 : PI) : Math.atan2(px - s.px, pz - s.pz);
    c.root.rotation.y += angD(c.root.rotation.y, face) * damp(7, dt);
    animate(c, dt, s.v, false, false, 0);
  }
  lively(c, s, now, dt, s.cd, !!talk, !!talk && talk.s.d[talk.i][0] !== 'Aarav', px, pz, !s.still && s.v > 0.5);

  // objective text
  $('qt').textContent = 'Mission ' + (G.mi + 1) + ' of ' + MISSIONS.length + ' · ' + m.n;
  $('qo').textContent = s.t;
  let ready = false;
  if (s.type === 'dance') {
    const onFloor = Math.hypot(px - 258, pz - 231) < 6.5, dancing = hero.A.emTgt > 0 && /dance/.test(hero.A.emote || '');
    if (!talk && onFloor && dancing) s.prog += dt; else if (!talk && !dancing) s.prog = Math.max(0, s.prog - dt * 0.5);
    $('qd').textContent = onFloor ? 'Dance ' + Math.min(s.need, s.prog).toFixed(0) + ' / ' + s.need + ' s' : Math.round(dist) + ' m away';
    ready = s.prog >= s.need;
  } else if (s.type === 'sit') {
    const sitting = pl.mode === 'sit' && pl.seat && pl.seat.name === 'chair';
    if (!talk && sitting) s.prog += dt; else if (!talk) s.prog = Math.max(0, s.prog - dt);
    $('qd').textContent = sitting ? 'Watching the shoot ' + Math.min(s.need, s.prog).toFixed(0) + ' / ' + s.need + ' s' : Math.round(dist) + ' m away';
    ready = s.prog >= s.need;
  } else {
    $('qd').textContent = Math.round(dist) + ' m away';
    ready = pl.mode === 'ground' && s.cd < 6;
  }
  if (!talk && ready && !S.lock) startTalk(s);
  if (talk) {
    const t = talk.s.d[talk.i][1], before = Math.floor(tw); tw = Math.min(t.length, tw + dt * 50); $('dx').textContent = t.slice(0, Math.floor(tw));
    const speakerIsHero = talk.s.d[talk.i][0] === 'Aarav', typing = tw < t.length;
    setTalking(hero, speakerIsHero && typing); setTalking(talk.s.c2, !speakerIsHero && typing);
    shot();
  }
}
