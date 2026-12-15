// Shared mutable game state. Modules import S and read/write its fields.
import { P, W } from './config.js';
import { PI } from './util.js';

export const S = {
  started: false,
  lock: false,        // true while dialogue / phone blocks movement input
  hour: 17.2,
  yaw: PI,
  pitch: 0.32,
  lastMouse: -9,
  fDown: false,
  tx: 0, tz: 0,       // current objective position (for minimap)
  hitT: 0,            // "you hit a pedestrian" timer
  interior: null,     // name of building the player is inside (camera tweak)
  cinematic: null,    // {x,y,z,lx,ly,lz} dialogue camera shot
};

// Player on foot. mode: ground | enter1 | enter2 | car | sit
export const pl = { x: P + 6, z: P - 4, y: 0, vx: 0, vz: 0, vy: 0, yaw: PI, grounded: true, mode: 'ground', et: 0 };

// Static collision boxes (axis-aligned) registered by world modules
export const boxes = [];
// Places the player can sit: {x,z,yaw,h}
export const seats = [];
// Points of interest drawn on the minimap: {x,z,c,l}
export const pois = [];
export { P, W };
