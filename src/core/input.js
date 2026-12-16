// Keyboard + mouse input. K[code] is true while a key is held.
import { $, clamp, PI } from './util.js';
import { S } from './state.js';
import { gfx, setQ } from './engine.js';

export const K = {};
export const kd = (...c) => !S.lock && c.some((x) => K[x]);
const pressed = [];   // one-shot key presses, consumed by modules via takePress()
export const takePress = (code) => { const i = pressed.indexOf(code); if (i >= 0) { pressed.splice(i, 1); return true; } return false; };

addEventListener('keydown', (e) => {
  if (!S.started) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (!K[e.code]) {
    pressed.push(e.code);
    if (e.code === 'KeyF') S.fDown = true;
    if (e.code === 'KeyT' && !S.lock) S.hour = (S.hour + 1) % 24;
    if (e.code === 'KeyG') { gfx.Q = 1 - gfx.Q; setQ(); }
  }
  K[e.code] = 1;
});
addEventListener('keyup', (e) => { K[e.code] = 0; });
addEventListener('blur', () => { for (const k in K) K[k] = 0; });

export const cvs = $('c');
let drag = false;
cvs.addEventListener('mousedown', () => { drag = true; });
addEventListener('mouseup', () => { drag = false; });
addEventListener('mousemove', (e) => {
  if (!S.started || S.phone || !(drag || document.pointerLockElement === cvs)) return;
  S.yaw -= e.movementX * 0.004;
  S.pitch = clamp(S.pitch + e.movementY * 0.003, 0.05, 1.2);
  S.lastMouse = performance.now() / 1000;
});
export const lockPointer = () => { try { cvs.requestPointerLock(); } catch (e) { /* ignore */ } };
export const unlockPointer = () => { try { document.exitPointerLock(); } catch (e) { /* ignore */ } };
// Call once per frame after everything has had a chance to read key presses.
export const flushPresses = () => { pressed.length = 0; };
