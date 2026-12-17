// Full-screen master map (M). The first zoom level is the complete Western Corridor plan;
// click-to-route remains enabled only on the existing playable prototype area.
import { $, PI, clamp } from '../core/util.js';
import { P, N, W } from '../core/config.js';
import { S, pl, boxes, pois } from '../core/state.js';
import { lockPointer, unlockPointer } from '../core/input.js';
import { parks } from '../world/city.js';
import { car } from '../vehicles/car.js';
import { heightAt, ghatPoints } from '../world/terrain.js';
import { nav, setWaypoint, clearWaypoint } from '../world/nav.js';
import { G, inr } from '../story/save.js';
import { MASTER_MAP } from '../world/map_layout.js';

const root = $('bigmap'), cv = $('bm'), g = cv.getContext('2d'), list = $('bmlist');
const { x0: WX0, x1: WX1, z0: WZ0, z1: WZ1 } = MASTER_MAP.extent;
let open = false, cx = 4500, cz = 2500, zoom = 0.08, drag = null, moved = false;
export const bigMapOpen = () => open;

const sx = (x) => (x - cx) * zoom + cv.width / 2;
const sz = (z) => (z - cz) * zoom + cv.height / 2;
const wx = (X) => (X - cv.width / 2) / zoom + cx;
const wz = (Y) => (Y - cv.height / 2) / zoom + cz;
const rgba = (hex, alpha) => {
  const n = parseInt(hex.slice(1), 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
};

function path(points, color, width, dash = []) {
  if (!points || points.length < 2) return;
  g.beginPath();
  points.forEach((p, i) => (i ? g.lineTo(sx(p[0]), sz(p[1])) : g.moveTo(sx(p[0]), sz(p[1]))));
  g.strokeStyle = color;
  g.lineWidth = Math.max(1, width * zoom);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.setLineDash(dash);
  g.stroke();
  g.setLineDash([]);
}
function label(text, x, z, size = 12, color = '#f7f0dc', align = 'center') {
  g.font = '700 ' + clamp(size * (zoom / 0.08), 9, 21) + 'px Rajdhani, system-ui';
  g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = 3; g.strokeStyle = 'rgba(16,25,29,.82)';
  g.strokeText(text, sx(x), sz(z));
  g.fillStyle = color; g.fillText(text, sx(x), sz(z));
}
function drawLandAndTerrain() {
  // Water first, then a curving western shoreline and the land mass.
  g.fillStyle = '#477e95'; g.fillRect(0, 0, cv.width, cv.height);
  const coast = [[-75,-2500],[-25,-1850],[-115,-1200],[-35,-550],[-18,100],[-120,760],[-300,1450],[-420,2350],[-560,3400],[-750,4550],[-950,5900],[-1100,7500]];
  g.beginPath(); coast.forEach((p,i)=>(i?g.lineTo(sx(p[0]),sz(p[1])):g.moveTo(sx(p[0]),sz(p[1]))));
  g.lineTo(sx(WX1),sz(WZ1)); g.lineTo(sx(WX1),sz(WZ0)); g.closePath();
  g.fillStyle = '#c5c4a6'; g.fill();
  path(coast, '#e3d3ad', 18);
  path(coast, '#f3e4c1', 2);

  // Western Ghats mass and hand-drawn contour lines give the centre a clear topographic identity.
  g.beginPath();
  [[3450,-2100],[5100,-2350],[7100,-1700],[7750,-300],[7400,1650],[6200,2550],[4400,2450],[3300,850]].forEach((p,i)=>(i?g.lineTo(sx(p[0]),sz(p[1])):g.moveTo(sx(p[0]),sz(p[1]))));
  g.closePath(); g.fillStyle = 'rgba(77,119,83,.34)'; g.fill();
  const contours = [
    [4300,-450,980,1480,-0.30],[5350,250,1250,1900,0.18],[6550,600,1050,1500,-0.24],
    [4750,1250,720,950,0.34],[6100,-1050,660,850,-0.2]
  ];
  contours.forEach(([x,z,rx,rz,r])=>{
    for(let i=0;i<4;i++){g.beginPath();g.ellipse(sx(x),sz(z),rx*zoom*(1-i*.14),rz*zoom*(1-i*.14),r,0,Math.PI*2);g.strokeStyle='rgba(49,91,61,.32)';g.lineWidth=1;g.stroke();}
  });
  // Agricultural belts south of the two city centres.
  [[2500,3000,3300,6900],[6900,2550,10400,6900]].forEach(([x0,z0,x1,z1],i)=>{
    g.fillStyle = i ? 'rgba(187,174,112,.16)' : 'rgba(160,174,111,.18)';
    g.fillRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);
    for(let z=z0+220;z<z1;z+=340) path([[x0,z],[x1,z-120]],'rgba(115,133,81,.26)',3,[7,9]);
  });
}
function drawDistrictsAndRegions() {
  MASTER_MAP.regions.forEach(r=>{
    const [x0,z0,x1,z1]=r.bounds;
    g.fillStyle=rgba(r.fill,.11);g.fillRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);
    g.strokeStyle=rgba(r.fill,.9);g.lineWidth=2;g.setLineDash([9,6]);
    g.strokeRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);g.setLineDash([]);
    label(r.name,(x0+x1)/2,(z0+z1)/2,18,'#fff1d2');
    if(zoom>.12) label(r.subtitle,(x0+x1)/2,(z0+z1)/2+145,10,'#dfe7d7');
  });
  MASTER_MAP.districts.forEach(d=>{
    const [x0,z0,x1,z1]=d.bounds;
    g.fillStyle=rgba(d.color,.23);g.fillRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);
    g.strokeStyle=rgba(d.color,.95);g.lineWidth=1.4;g.setLineDash([5,4]);
    g.strokeRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);g.setLineDash([]);
    const px=(x0+x1)/2,pz=(z0+z1)/2;
    if((x1-x0)*zoom>40 && (z1-z0)*zoom>24) label(d.name,px,pz,10,'#fff9e9');
  });
  // The only currently playable city grid is deliberately distinguished from future districts.
  const live = MASTER_MAP.currentPlayable[0].bounds;
  g.fillStyle='rgba(37,48,57,.82)';g.fillRect(sx(live[0]),sz(live[1]),(live[2]-live[0])*zoom,(live[3]-live[1])*zoom);
  g.strokeStyle='#f1d18a';g.lineWidth=2;g.setLineDash([]);
  g.strokeRect(sx(live[0]),sz(live[1]),(live[2]-live[0])*zoom,(live[3]-live[1])*zoom);
  for(let i=0;i<=N;i++) for(let j=0;j<=N;j++){
    g.strokeStyle='rgba(222,218,194,.36)';g.lineWidth=1;
    g.strokeRect(sx(i*P+7),sz(j*P+7),56*zoom,56*zoom);
  }
  if(zoom>.18){
    g.fillStyle='#e9dfc9';parks.forEach(p=>g.fillRect(sx(p[0]-12),sz(p[1]-12),24*zoom,24*zoom));
    g.fillStyle='rgba(12,18,24,.7)';boxes.forEach(b=>g.fillRect(sx(b.x-b.hw),sz(b.z-b.hd),b.hw*2*zoom,b.hd*2*zoom));
  }
}
function drawRoadsAndTransport() {
  // Existing ghat road segment (solid) joins the planned expressway corridor (dashed).
  const gp=ghatPoints(4);
  const ghat=gp.map(p=>[p.x,p.z]);
  path(ghat,'#222b30',17);path(ghat,'#e2d5aa',10);path(ghat,'#b38d45',1.5,[7,7]);
  MASTER_MAP.roads.forEach(r=>{
    const col=r.kind==='expressway'?'#30383d':r.kind==='bridge'?'#3d5360':'#77776b';
    const width=r.kind==='expressway'?18:r.kind==='bridge'?13:9;
    path(r.points,'rgba(20,25,28,.72)',width+5,r.status==='planned'?[9,7]:[]);
    path(r.points,col,width,r.status==='planned'?[9,7]:[]);
    if(r.kind==='expressway') path(r.points,'#e5c56c',1.5,[8,9]);
  });
  // Existing prototype railway, plus the reserved intercity / suburban corridors.
  path([[-30,-14],[596,-14]],'#3a3e42',9);path([[-30,-14],[596,-14]],'#d6c9a6',2,[5,5]);
  MASTER_MAP.railways.forEach(r=>{
    path(r.points,'#4b5050',7,[5,5]);path(r.points,'#d2c4a5',1.5,[3,5]);
  });
  // Airport runways and aprons.
  MASTER_MAP.airports.forEach(a=>{
    const [x0,z0,x1,z1]=a.bounds;
    g.fillStyle='#555d5e';g.fillRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);
    g.strokeStyle='#ece8d8';g.lineWidth=1;g.strokeRect(sx(x0),sz(z0),(x1-x0)*zoom,(z1-z0)*zoom);
    path([[x0+25,(z0+z1)/2],[x1-25,(z0+z1)/2]],'#f4f0dd',2,[9,8]);
  });
  MASTER_MAP.lakes.forEach(l=>{
    g.beginPath();g.ellipse(sx(l.center[0]),sz(l.center[1]),l.radius[0]*zoom,l.radius[1]*zoom,0,0,Math.PI*2);
    g.fillStyle='#4e91a7';g.fill();g.strokeStyle='#d3e5db';g.lineWidth=1.5;g.stroke();
    label(l.name,l.center[0],l.center[1],10,'#fff');
  });
  // Important live markers from the existing playable prototype.
  MASTER_MAP.liveLandmarks.forEach(p=>{
    g.beginPath();g.arc(sx(p.x),sz(p.z),Math.max(3,4*zoom/0.08),0,PI*2);
    g.fillStyle=p.kind==='viewpoint'?'#82d49a':'#ffd27a';g.fill();
    g.strokeStyle='#182229';g.lineWidth=1.5;g.stroke();
    if(zoom>.16) label(p.name,p.x+22,p.z-18,10,'#fff5d9','left');
  });
}
function drawMapChrome() {
  // North arrow, map title, scale and status legend.
  g.fillStyle='rgba(12,22,29,.78)';g.fillRect(16,16,260,52);
  g.fillStyle='#f3d18a';g.font='700 16px Rajdhani,system-ui';g.textAlign='left';g.textBaseline='middle';
  g.fillText(MASTER_MAP.title,28,34);
  g.fillStyle='#e9eee2';g.font='600 11px Rajdhani,system-ui';
  g.fillText('MASTER PLAN · ~120 KM² · 1 WORLD UNIT = 1 METRE',28,53);
  g.fillStyle='rgba(12,22,29,.72)';g.fillRect(cv.width-124,16,108,86);
  g.fillStyle='#fff';g.textAlign='center';g.font='700 13px Rajdhani,system-ui';g.fillText('N',cv.width-70,32);
  g.beginPath();g.moveTo(cv.width-70,40);g.lineTo(cv.width-80,72);g.lineTo(cv.width-70,66);g.lineTo(cv.width-60,72);g.closePath();g.fill();
  const px=1000*zoom, bx=28, by=cv.height-34;
  g.fillStyle='rgba(12,22,29,.75)';g.fillRect(bx-10,by-22,Math.max(112,px+24),30);
  g.fillStyle='#f4ead1';g.fillRect(bx,by-7,px,3);g.fillRect(bx,by-10,2,9);g.fillRect(bx+px-2,by-10,2,9);
  g.font='600 10px Rajdhani,system-ui';g.textAlign='left';g.fillText('1 km',bx,by-13);
  g.fillStyle='rgba(12,22,29,.76)';g.fillRect(cv.width-260,cv.height-58,244,42);
  g.font='600 10px Rajdhani,system-ui';g.fillStyle='#e9eee2';g.textAlign='left';
  g.fillText('SOLID = CURRENT PROTOTYPE   DASHED = PLANNED',cv.width-250,cv.height-39);
  g.fillStyle='#f1d18a';g.fillText('MOUSE: PAN / WHEEL: ZOOM   C: PLAYER   V: FULL MAP',cv.width-250,cv.height-24);
  label('ARABIAN SEA',-900,1500,14,'#d4edf1');
  label('WESTERN GHATS',5550,2600,15,'#f2f1d9');
  label('MIRA BAY',1650,-1150,20,'#fff1d2');
  label('DECCAN CITY',9000,-1100,20,'#fff1d2');
}
function draw() {
  if(!open)return;
  requestAnimationFrame(draw);
  g.clearRect(0,0,cv.width,cv.height);
  drawLandAndTerrain();
  drawDistrictsAndRegions();
  drawRoadsAndTransport();
  if(nav.pts.length>1){
    path(nav.pts.map(p=>[p.x,p.z]),'#111',12);
    path(nav.pts.map(p=>[p.x,p.z]),'#ffd24a',6);
  }
  const px=S.pxv??pl.x,pz=S.pzv??pl.z;
  const dot=(x,z,color,r)=>{
    g.beginPath();g.arc(sx(x),sz(z),r,0,PI*2);g.fillStyle=color;g.fill();g.lineWidth=2;g.strokeStyle='#101820';g.stroke();
  };
  MASTER_MAP.liveLandmarks.forEach(p=>dot(p.x,p.z,p.kind==='viewpoint'?'#82d49a':'#ffd27a',3));
  pois.forEach(p=>{dot(p.x,p.z,p.c,4);if(zoom>.16)label(p.l,p.x+12,p.z,10,'#fff','left');});
  dot(car.x,car.z,'#ff5757',5);
  if(S.tx||S.tz)dot(S.tx,S.tz,'#ffd200',6);
  if(nav.wp){dot(nav.wp.x,nav.wp.z,'#4aa8ff',6);label(nav.label,nav.wp.x+15,nav.wp.z-15,11,'#fff','left');}
  g.save();g.translate(sx(px),sz(pz));g.rotate(-(pl.mode==='car'?car.h:pl.yaw)+PI);
  g.fillStyle='#ffb347';g.strokeStyle='#111';g.lineWidth=2;g.beginPath();g.moveTo(0,-8);g.lineTo(6,7);g.lineTo(0,4);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore();
  drawMapChrome();
  $('bmzoom').textContent=Math.round(zoom*100)+'%';
  const c=$('bmcur');
  if(cur)c.textContent='x '+Math.round(cur.x)+' · z '+Math.round(cur.z)+' · height '+Math.round(heightAt(cur.x,cur.z))+' m';
}
let cur=null;

function pointIsPlayable(x,z){
  if(x>=0&&x<=W&&z>=0&&z<=W)return true;
  const pts=ghatPoints(2);
  return pts.some(p=>(p.x-x)**2+(p.z-z)**2<28*28);
}
function buildList(){
  const items=[];
  if(S.tx||S.tz)items.push({l:'Mission objective',x:S.tx,z:S.tz,c:'#ffd200'});
  items.push({l:'My car',x:car.x,z:car.z,c:'#ff4040'});
  pois.forEach(p=>items.push(p));
  list.innerHTML='<h3>Destinations</h3>'+items.map((it,i)=>'<button data-i="'+i+'"><i style="background:'+it.c+'"></i>'+it.l+'</button>').join('')+'<button class="clr" data-clr="1">Clear route</button>';
  list.onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.clr)return clearWaypoint();
    const it=items[+b.dataset.i];setWaypoint(it.x,it.z,it.l);cx=it.x;cz=it.z;zoom=Math.max(zoom,.48);
  };
}

function size(){cv.width=innerWidth;cv.height=innerHeight;}
export function toggleMap(force){
  if(!S.started)return;
  if(!open&&(S.phone||S.lock))return;
  open=force??!open;S.phone=open;S.lock=open;root.style.display=open?'block':'none';
  if(open){size();buildList();cx=(WX0+WX1)/2;cz=(WZ0+WZ1)/2;zoom=0.08;unlockPointer();draw();}
  else lockPointer();
}
addEventListener('resize',()=>open&&size());
addEventListener('keydown',e=>{
  if(!S.started)return;
  if(e.code==='KeyM')toggleMap();
  if(!open)return;
  if(e.code==='Escape')toggleMap(false);
  if(e.code==='KeyC'){cx=S.pxv??pl.x;cz=S.pzv??pl.z;zoom=.85;}
  if(e.code==='KeyV'){cx=(WX0+WX1)/2;cz=(WZ0+WZ1)/2;zoom=.08;}
  if(e.code==='Backspace')clearWaypoint();
});
cv.addEventListener('mousedown',e=>{drag={x:e.clientX,y:e.clientY};moved=false;});
addEventListener('mouseup',e=>{
  if(drag&&open&&!moved&&e.target===cv&&e.button===0){
    const x=wx(e.clientX),z=wz(e.clientY);
    if(pointIsPlayable(x,z))setWaypoint(x,z,'Waypoint');
    else $('bmcur').textContent='PLANNED AREA · ROAD / DISTRICT NOT YET PLAYABLE';
  }
  drag=null;
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();clearWaypoint();});
cv.addEventListener('mousemove',e=>{
  cur={x:wx(e.clientX),z:wz(e.clientY)};
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
  if(moved){cx-=dx/zoom;cz-=dy/zoom;drag.x=e.clientX;drag.y=e.clientY;}
});
cv.addEventListener('wheel',e=>{
  e.preventDefault();const bx=wx(e.clientX),bz=wz(e.clientY);
  zoom=clamp(zoom*(e.deltaY<0?1.15:1/1.15),.055,6);
  cx=bx-(e.clientX-cv.width/2)/zoom;cz=bz-(e.clientY-cv.height/2)/zoom;
},{passive:false});
