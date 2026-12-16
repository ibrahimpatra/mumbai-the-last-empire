// Procedural club music (Web Audio, no files needed): kick, clap, hats, bass and a Bollywood-flavoured lead.
// It is loud inside the Neon Mahal and a muffled thump on the street outside.
let ctx = null, master, lp, nextT = 0, step = 0, timer = 0, noiseBuf;
export const audio = { on: true };
const BPM = 122, SP = 60 / BPM / 4;
const SCALE = [0, 1, 4, 5, 7, 8, 10];   // Phrygian dominant, the classic "filmi" scale
const hz = (n) => 146.83 * Math.pow(2, n / 12);   // D3 base

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0; lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    master.connect(lp); lp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextT = ctx.currentTime + 0.1; timer = setInterval(sched, 60);
  } catch (e) { ctx = null; }
}
function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function osc(type, f, t, dur, peak, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.005, dur, peak); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, dur, peak, hp) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  env(g, t, 0.003, dur, peak); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
}
const LEAD = [0, -1, 2, -1, 3, 2, -1, 0, 4, -1, 3, 2, 0, -1, 1, -1];
function sched() {
  if (!ctx) return;
  while (nextT < ctx.currentTime + 0.25) {
    const s = step % 16, t = nextT;
    if (s % 4 === 0) osc('sine', 150, t, 0.18, 0.9, 40);
    if (s === 4 || s === 12) noise(t, 0.12, 0.35, 1500);
    if (s % 2 === 1) noise(t, 0.04, 0.12, 7000);
    const bass = [0, 0, 7, 0, 5, 0, 4, 0][Math.floor(s / 2) % 8];
    if (s % 2 === 0) osc('sawtooth', hz(bass - 12), t, SP * 1.6, 0.2);
    const l = LEAD[s]; if (l >= 0 && Math.floor(step / 16) % 2 === 1) osc('triangle', hz(SCALE[l % 7] + 12 * (1 + Math.floor(l / 7))), t, SP * 2.2, 0.16);
    nextT += SP; step++;
  }
}
// dist = metres to the club door/centre, inside = player is inside
export function updateAudio(dist, inside) {
  if (!ctx) return;
  const want = !audio.on ? 0 : inside ? 0.55 : Math.max(0, 1 - dist / 70) * 0.28;
  master.gain.value += (want - master.gain.value) * 0.08;
  lp.frequency.value += ((inside ? 9000 : 450) - lp.frequency.value) * 0.08;
}
