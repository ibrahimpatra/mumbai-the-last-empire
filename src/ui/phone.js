// Smartphone (press P): Messages (with reply choices), Contacts, Map, Bank, Missions, Camera, Settings.
// Every button on it does something real.
import { $, clamp } from '../core/util.js';
import { S, pl } from '../core/state.js';
import { gfx, setQ } from '../core/engine.js';
import { lockPointer, unlockPointer, takePress } from '../core/input.js';
import { G, save, reset, clock, inr, addMsg, onToast } from '../story/save.js';
import { MISSIONS, CONTACTS } from '../story/data.js';
import { drawFullMap } from './minimap.js';
import { audio } from './audio.js';
import { isTalking } from '../story/missions.js';

const root = $('phone'), photos = [];
let app = 'home', thread = null;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const initial = (n) => `<span class="ph-av" style="background:#${(CONTACTS[n]?.color ?? 0x4aa3ff).toString(16).padStart(6, '0')}">${esc(n[0])}</span>`;
const unreadTotal = () => Object.values(G.unread).reduce((a, b) => a + b, 0);

function toast(text) { const t = $('toast'); t.textContent = text; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => (t.style.opacity = 0), 3500); }
onToast(toast);

const APPS = [['msg', '💬', 'Messages'], ['con', '👥', 'Contacts'], ['map', '🗺️', 'Map'], ['bank', '🏦', 'Bank'], ['mis', '🎯', 'Missions'], ['cam', '📷', 'Camera'], ['set', '⚙️', 'Settings']];

function view() {
  if (app === 'home') {
    return `<div class="ph-grid">${APPS.map(([id, ic, nm]) => `<button data-app="${id}" class="ph-ic"><b>${ic}</b>${nm}${id === 'msg' && unreadTotal() ? `<i class="ph-badge">${unreadTotal()}</i>` : ''}</button>`).join('')}</div><p class="ph-note">Press P to close</p>`;
  }
  if (app === 'msg' && !thread) {
    const names = [...new Set(G.msgs.map((m) => m.from))];
    const last = (n) => { const l = G.msgs.filter((m) => m.from === n).pop(); return l ? l.text : ''; };
    return names.length ? `<div class="ph-list">${names.map((n) => `<button data-thread="${esc(n)}" class="ph-row">${initial(n)}<span><b>${esc(n)}</b>${G.unread[n] ? `<i class="ph-badge">${G.unread[n]}</i>` : ''}<small>${esc(last(n)).slice(0, 44)}</small></span></button>`).join('')}</div>` : '<p class="ph-note">No messages yet.</p>';
  }
  if (app === 'msg' && thread) {
    const ms = G.msgs.filter((m) => m.from === thread || m.to === thread);
    const ch = G.choice && G.choice.from === thread ? `<div class="ph-choices">${G.choice.opts.map((o, i) => `<button data-choice="${i}">${esc(o.label)}</button>`).join('')}</div>` : '';
    return `<div class="ph-chat" id="chat">${ms.map((m) => `<div class="b ${m.me ? 'me' : 'them'}">${esc(m.text)}<small>${m.t}</small></div>`).join('')}</div>${ch}`;
  }
  if (app === 'con') {
    const names = Object.keys(CONTACTS).filter((n) => G.met[n]);
    return `<div class="ph-list">${names.map((n) => `<div class="ph-row">${initial(n)}<span><b>${n}</b><small>${CONTACTS[n].role}</small>${G.rel[n] !== undefined ? `<small>${'♥'.repeat(Math.round(G.rel[n] / 20))}${'♡'.repeat(5 - Math.round(G.rel[n] / 20))} relationship</small>` : ''}</span><button data-open="${n}" class="ph-sm">Message</button></div>`).join('')}</div>`;
  }
  if (app === 'map') return `<canvas id="fullmap" width="260" height="240"></canvas><p class="ph-note">🔵 you · 🟡 objective · 🔴 your car</p>`;
  if (app === 'bank') return `<div class="ph-bal"><small>Balance</small><b>${inr(G.money)}</b></div><div class="ph-list">${G.tx.map((t) => `<div class="ph-row tx"><span><b>${esc(t.d)}</b><small>${t.t}</small></span><em class="${t.a >= 0 ? 'pos' : 'neg'}">${t.a >= 0 ? '+' : ''}${inr(t.a)}</em></div>`).join('')}</div>`;
  if (app === 'mis') {
    const cur = MISSIONS[G.mi];
    return `<div class="ph-list">${MISSIONS.map((m, i) => `<div class="ph-row"><span><b>${i < G.mi ? '✅' : i === G.mi ? '▶️' : '🔒'} ${esc(m.n)}</b><small>${i === G.mi && cur ? esc(cur.gate && !G.flags[cur.gate] ? cur.gateText : cur.s[G.ms].t) : i < G.mi ? 'Completed' : 'Locked'}</small></span><em class="pos">${inr(m.r)}</em></div>`).join('')}</div>`;
  }
  if (app === 'cam') return `<button data-snap class="ph-big">📸 Take photo</button><div class="ph-photos">${photos.map((p, i) => `<a href="${p}" download="mumbai-photo-${i + 1}.jpg"><img src="${p}" alt="photo ${i + 1}"></a>`).join('')}</div><p class="ph-note">${photos.length ? 'Tap a photo to save it.' : 'Frame a shot, then take a photo of the game view.'} Taken this session: ${G.photos}</p>`;
  if (app === 'set') return `<div class="ph-list"><button data-act="gfx" class="ph-row">🖥️ Graphics: <b>${gfx.Q ? 'High' : 'Low'}</b></button><button data-act="music" class="ph-row">🎵 Music: <b>${audio.on ? 'On' : 'Off'}</b></button><button data-act="save" class="ph-row">💾 Save now</button><button data-act="reset" class="ph-row danger">🗑️ Reset all progress</button></div>`;
  return '';
}

function render() {
  const title = { home: 'Home', msg: thread || 'Messages', con: 'Contacts', map: 'Map', bank: 'Bank', mis: 'Missions', cam: 'Camera', set: 'Settings' }[app];
  root.innerHTML = `<div class="ph-bar"><span>${clock()}</span><span>5G ▮▮▮▮</span></div><div class="ph-head">${app !== 'home' ? '<button data-back class="ph-sm">◀</button>' : ''}<b>${esc(title)}</b></div><div class="ph-body">${view()}</div>`;
  if (app === 'map') drawFullMap($('fullmap'), pl.x, pl.z);
  const chat = $('chat'); if (chat) chat.scrollTop = chat.scrollHeight;
  updateBadge();
}
function updateBadge() { const n = unreadTotal(), b = $('badge'); b.textContent = n ? '📱 ' + n + ' new · P' : '📱 P'; b.classList.toggle('new', n > 0); }

root.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.app) { app = d.app; thread = null; }
  else if (d.back !== undefined) { if (thread) thread = null; else app = 'home'; }
  else if (d.thread) { thread = d.thread; G.unread[thread] = 0; save(); }
  else if (d.open) { app = 'msg'; thread = d.open; G.unread[thread] = 0; }
  else if (d.choice !== undefined) {
    const c = G.choice, o = c.opts[+d.choice];
    G.msgs.push({ from: c.from, to: c.from, text: o.label, me: true, t: clock() });
    if (o.rel) G.rel[c.from] = clamp((G.rel[c.from] || 0) + o.rel, 0, 100);
    if (o.flag) { G.flags[o.flag] = true; G.choice = null; }
    setTimeout(() => { addMsg(c.from, o.reply); if (open) render(); }, 900);
    save();
  }
  else if (d.snap !== undefined) S.snap = true;
  else if (d.act === 'gfx') { gfx.Q = 1 - gfx.Q; setQ(); }
  else if (d.act === 'music') audio.on = !audio.on;
  else if (d.act === 'save') { save(); toast('Game saved'); }
  else if (d.act === 'reset') { if (confirm('Delete all progress and start again?')) reset(); }
  render();
});

let open = false;
export const phoneOpen = () => open;
export function togglePhone(force) {
  if (isTalking() || pl.mode === 'enter1' || pl.mode === 'enter2') return;
  open = force ?? !open; S.phone = open; S.lock = open;
  root.style.display = open ? 'block' : 'none';
  if (open) { app = 'home'; thread = null; unlockPointer(); render(); } else lockPointer();
}
addEventListener('keydown', (e) => { if (!S.started) return; if (e.code === 'KeyP') togglePhone(); if (e.code === 'Escape' && open) togglePhone(false); });
$('badge').addEventListener('click', () => togglePhone());

// called by the main loop after rendering when a photo was requested
export function capturePhoto(canvas) {
  const c = document.createElement('canvas'); c.width = 400; c.height = Math.round((400 * canvas.height) / canvas.width);
  c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  photos.unshift(c.toDataURL('image/jpeg', 0.8)); if (photos.length > 8) photos.pop(); G.photos++; toast('📸 Photo saved to Camera');
  if (open && app === 'cam') render();
}
let tick = 0;
export function phoneTick(dt) { tick -= dt; if (tick < 0) { tick = 1; updateBadge(); if (open && (app === 'home' || app === 'msg' && !thread)) render(); } }
export function initPhone() { updateBadge(); }
