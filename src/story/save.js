// Save / load. Everything the player has earned lives in G and is stored in the browser (localStorage).
import { S, pl } from '../core/state.js';

const KEY = 'mtle3', OLD = 'mtle';
export const G = {
  v: 3,
  mi: 0,            // current mission index
  ms: 0,            // current step inside the mission
  money: 5000,
  flags: {},        // story flags, e.g. zoyaYes
  msgs: [],         // phone messages {from, text, me, t}
  unread: {},       // unread count per contact
  choice: null,     // pending reply choice {from, opts:[{label, flag, reply}]}
  tx: [{ t: 'Start', d: 'Opening balance', a: 5000 }],
  met: {},          // contacts the player has met or been messaged by
  rel: { Zoya: 0 }, // relationship points (0-100)
  hour: 17.2,
  pos: null,
  photos: 0,
};

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(G, JSON.parse(raw));
    else {   // migrate v0.2 saves
      const o = JSON.parse(localStorage.getItem(OLD) || '{}');
      if (o.mi) { G.mi = o.mi; G.money = o.money || G.money; }
    }
  } catch (e) { /* private mode: play without saving */ }
  if (G.pos && Number.isFinite(G.pos.x)) { pl.x = G.pos.x; pl.z = G.pos.z; }
  S.hour = G.hour ?? S.hour;
}
export function save() {
  try {
    G.hour = S.hour;
    if (pl.mode === 'ground') G.pos = { x: Math.round(pl.x), z: Math.round(pl.z) };
    localStorage.setItem(KEY, JSON.stringify(G));
  } catch (e) { /* ignore */ }
}
export function reset() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(OLD); } catch (e) { /* ignore */ }
  location.reload();
}

export const clock = () => { const h = Math.floor(S.hour), m = Math.floor((S.hour % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

// ---- helpers used by story + phone ----
let toastFn = () => {};
export const onToast = (fn) => { toastFn = fn; };
export function addMsg(from, text, opts = {}) {
  G.msgs.push({ from, text, me: !!opts.me, t: clock() });
  if (!opts.me) { G.unread[from] = (G.unread[from] || 0) + 1; G.met[from] = true; toastFn('📱 ' + from + ': ' + text.slice(0, 46) + (text.length > 46 ? '…' : '')); }
  save();
}
export function setChoice(from, opts) { G.choice = { from, opts }; save(); }
export function pay(desc, amt) { G.money += amt; G.tx.unshift({ t: clock(), d: desc, a: amt }); if (G.tx.length > 40) G.tx.pop(); save(); }
