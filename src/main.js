import * as THREE from 'three';
// Version 0.2: Stage 1 prototype + city life + missions + Marine Drive.
// Next step: split into world/, characters/, vehicles/, ui/, story/ modules.

const T=THREE,PI=Math.PI,$=i=>document.getElementById(i);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(k,dt)=>1-Math.exp(-k*dt);
const angD=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const P=70,N=8,W=N*P;
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true});ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.enabled=true;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.3,1600);
scene.fog=new T.Fog(0x88aadd,90,650);
const hemi=new T.HemisphereLight(0xbfd8ff,0x3a3a30,.6);scene.add(hemi);
const moon=new T.DirectionalLight(0x8fa8ff,0);moon.position.set(.4,1,.5);scene.add(moon);
const pool=[0,1,2,3,4,5].map(()=>{const l=new T.PointLight(0xffd9a0,0,60,1.2);scene.add(l);return l});
const sun=new T.DirectionalLight(0xffffff,1);sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-70,right:70,top:70,bottom:-70,near:10,far:500});sun.shadow.bias=-.0006;scene.add(sun,sun.target);
const sunMesh=new T.Mesh(new T.SphereGeometry(30,16,12),new T.MeshBasicMaterial({color:0xffd080,fog:false}));scene.add(sunMesh);
let Q=1;function setQ(){ren.setPixelRatio(Q?Math.min(devicePixelRatio,2):1);sun.castShadow=!!Q;ren.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',setQ);

// ---------- World ----------
const std=(c,r=.85)=>new T.MeshStandardMaterial({color:c,roughness:r});
const plane=(w,d,c,x,y,z)=>{const m=new T.Mesh(new T.PlaneGeometry(w,d),std(c,1));m.rotation.x=-PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m};
const sea=plane(3000,3000,0x1d6fa5,-1560,-.4,W/2);sea.material.roughness=.15;
plane(W+160,W+160,0x4f7a3a,W/2+10,-.02,W/2);
plane(60,W+160,0xd8c48a,-30,.0,W/2);                       // beach
plane(W,W,0x3b3d42,W/2,.02,W/2);                            // asphalt
const dash=document.createElement('canvas');dash.width=4;dash.height=32;const dc=dash.getContext('2d');dc.fillStyle='#f2d24b';dc.fillRect(0,0,4,16);
const dtex=new T.CanvasTexture(dash);dtex.wrapT=dtex.wrapS=T.RepeatWrapping;dtex.repeat.set(1,W/8);
const lineM=new T.MeshBasicMaterial({map:dtex,transparent:true});
for(let k=0;k<=N;k++){const g=new T.PlaneGeometry(.6,W);g.rotateX(-PI/2);const a=new T.Mesh(g,lineM),b=a.clone();a.position.set(k*P,.05,W/2);b.rotation.y=PI/2;b.position.set(W/2,.05,k*P);scene.add(a,b)}
// window textures
const mk=()=>{const c=document.createElement('canvas');c.width=c.height=64;return c},dm=mk(),em=mk(),dx=dm.getContext('2d'),ex=em.getContext('2d');
dx.fillStyle='#d9d2c4';dx.fillRect(0,0,64,64);ex.fillStyle='#000';ex.fillRect(0,0,64,64);
for(let i=0;i<4;i++)for(let j=0;j<4;j++){const lit=rnd()>.25;dx.fillStyle='#2b3c52';dx.fillRect(i*16+3,j*16+4,10,9);if(lit){ex.fillStyle='#ffd98a';ex.fillRect(i*16+3,j*16+4,10,9)}}
const wt=new T.CanvasTexture(dm),et=new T.CanvasTexture(em);[wt,et].forEach(t=>{t.wrapS=t.wrapT=T.RepeatWrapping});
const bmats=[0xe8d9c0,0xb8c4d0,0xd9a98f,0xc7c7c7,0x9fb6a5].map(c=>new T.MeshStandardMaterial({color:c,map:wt,emissiveMap:et,emissive:0xffffff,emissiveIntensity:0,roughness:.8}));
const boxes=[],parks=[],trees=[];
const dmats=[0xf3e3c3,0xf6c7a8,0xbfe3d0,0xf2b8c6,0xe9dba5].map(c=>new T.MeshStandardMaterial({color:c,map:wt,emissiveMap:et,emissive:0xffffff,emissiveIntensity:0,roughness:.8}));
const padM=std(0x9a9a92,1);
for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const cx=i*P+P/2,cz=j*P+P/2,pad=new T.Mesh(new T.BoxGeometry(56,.06,56),padM);pad.position.set(cx,.03,cz);pad.receiveShadow=true;pad.matrixAutoUpdate=false;pad.updateMatrix();scene.add(pad);
  for(const ox of[-14,14])for(const oz of[-14,14]){
    const x=cx+ox,z=cz+oz;
    if(rnd()<.14){parks.push([x,z]);for(let t=0;t<6;t++)trees.push([x+(rnd()-.5)*18,z+(rnd()-.5)*18,.8+rnd()*.7]);continue}
    const w=17+rnd()*6,d=17+rnd()*6,h0=14+rnd()*rnd()*85*(1.1-j/N*.6),h=(i===0&&ox<0)?Math.min(h0,36):h0,g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*w/9,uv.getY(k)*h/9);
    const m=new T.Mesh(g,bmats[Math.floor(rnd()*5)]);m.position.set(x,h/2+.3,z);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);
    if(i===0&&ox<0){m.material=dmats[(j+i)%5];for(const[s,hh]of[[.78,5],[.5,4]]){const c=new T.Mesh(new T.BoxGeometry(w*s,hh,d*s),dmats[(j+1)%5]);c.position.set(x,h+.3+(s>.6?2.5:7),z);c.castShadow=true;scene.add(c)}}
    boxes.push({x,z,hw:w/2,hd:d/2});
  }}
{const tm=new T.InstancedMesh(new T.CylinderGeometry(.25,.35,3,6),std(0x5a3d25),trees.length),cm=new T.InstancedMesh(new T.ConeGeometry(2.2,6,7),std(0x2f6b34),trees.length),o=new T.Object3D();
trees.forEach((t,i)=>{o.position.set(t[0],1.8,t[1]);o.scale.setScalar(t[2]);o.updateMatrix();tm.setMatrixAt(i,o.matrix);o.position.y=5.2*t[2];o.updateMatrix();cm.setMatrixAt(i,o.matrix)});
tm.castShadow=cm.castShadow=true;tm.frustumCulled=cm.frustumCulled=false;scene.add(tm,cm)}
const lampN=(N+1)*(N+1),lp=new T.InstancedMesh(new T.CylinderGeometry(.12,.15,9,6),std(0x333333),lampN),lh=new T.InstancedMesh(new T.SphereGeometry(.6,8,6),new T.MeshBasicMaterial({color:0x888888}),lampN),o3=new T.Object3D();
for(let k=0;k<=N;k++)for(let l=0;l<=N;l++){const i=k*(N+1)+l;o3.position.set(k*P+8,4.5,l*P+8);o3.updateMatrix();lp.setMatrixAt(i,o3.matrix);o3.position.y=9.2;o3.updateMatrix();lh.setMatrixAt(i,o3.matrix)}
scene.add(lp,lh);
// ---------- Marine Drive: promenade, sea wall, tetrapods, Queen’s Necklace lights, palms ----------
plane(10,W,0xb9b4a8,-6,.03,W/2);
{const sw=new T.Mesh(new T.BoxGeometry(1.2,1.1,W),std(0xcfcac0,.9));sw.position.set(-12,.55,W/2);sw.castShadow=sw.receiveShadow=true;scene.add(sw)}
const sea2=plane(2000,W+400,0x1d6fa5,-1016,.06,W/2);sea2.material.roughness=.15;
{const n=150,tp=new T.InstancedMesh(new T.OctahedronGeometry(1.2),std(0x8d8a84,1),n),o=new T.Object3D();
 for(let i=0;i<n;i++){o.position.set(-14.5-rnd()*5,.3,rnd()*W);o.rotation.set(rnd()*3,rnd()*3,rnd()*3);o.scale.setScalar(.8+rnd()*.6);o.updateMatrix();tp.setMatrixAt(i,o.matrix)}
 tp.castShadow=true;tp.frustumCulled=false;scene.add(tp)}
const nz=Math.floor(W/12),nk=new T.InstancedMesh(new T.SphereGeometry(.45,8,6),new T.MeshBasicMaterial({color:0x888888}),nz),np=new T.InstancedMesh(new T.CylinderGeometry(.08,.1,4.2,5),std(0x333333),nz),pt=new T.InstancedMesh(new T.CylinderGeometry(.2,.3,7,6),std(0x7a5a3a),nz),pc=new T.InstancedMesh(new T.SphereGeometry(1.8,8,6),std(0x2e7d32),nz),o4=new T.Object3D();
for(let i=0;i<nz;i++){const z=6+i*12;o4.position.set(-10.5,2.1,z);o4.updateMatrix();np.setMatrixAt(i,o4.matrix);o4.position.y=4.4;o4.updateMatrix();nk.setMatrixAt(i,o4.matrix);
 o4.position.set(-2.5,3.5,z+6);o4.updateMatrix();pt.setMatrixAt(i,o4.matrix);o4.position.y=7.2;o4.scale.set(1.3,.45,1.3);o4.updateMatrix();pc.setMatrixAt(i,o4.matrix);o4.scale.set(1,1,1)}
[np,nk,pt,pc,lp,lh].forEach(m=>m.frustumCulled=false);pt.castShadow=pc.castShadow=true;scene.add(np,nk,pt,pc);

// ---------- Character rig (procedural skeleton, reusable for NPCs) ----------
const grp=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const bx=(w,h,d,c,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),std(c));m.position.set(0,y,z);m.castShadow=true;return m};
function makeChar(shirt=0x2f5d9e,pants=0x2b2f3a,hair=0x151515){
  const root=new T.Group(),hips=grp(root,0,.95,0),torso=grp(hips,0,.05,0);torso.add(bx(.46,.6,.26,shirt,.32));
  const head=grp(torso,0,.72,0),skin=0xc68a5e,hm=new T.Mesh(new T.SphereGeometry(.14,14,10),std(skin));hm.castShadow=true;head.add(hm);
  const hr=new T.Mesh(new T.SphereGeometry(.15,14,8,0,2*PI,0,PI/2),std(hair));hr.position.y=.02;head.add(hr);
  const eyes=[-1,1].map(s=>{const e=new T.Mesh(new T.SphereGeometry(.02,6,6),new T.MeshBasicMaterial({color:0x000000}));e.position.set(s*.05,.02,.125);head.add(e);return e});
  const L=[1,-1].map(s=>{const th=grp(hips,s*.12,0,0);th.add(bx(.17,.47,.19,pants,-.23));const kn=grp(th,0,-.46,0);kn.add(bx(.15,.46,.17,pants,-.23));kn.add(bx(.15,.08,.27,0x111111,-.47,.05));
    const sh=grp(torso,s*.3,.55,0);sh.add(bx(.12,.3,.12,shirt,-.14));const el=grp(sh,0,-.3,0);el.add(bx(.1,.28,.1,skin,-.14));return{th,kn,sh,el}});
  return{root,hips,torso,head,eyes,L,A:{ph:0,w:0,r:0,air:0,seat:0,land:0,acc:0,turn:0,blink:0,t:0}};
}
function animate(c,dt,sp,airborne,seated,steer){
  const A=c.A;A.t+=dt;const wT=seated?0:clamp(sp/1.4,0,1),rT=seated?0:clamp((sp-3.4)/2.6,0,1);
  A.w=lerp(A.w,wT,damp(9,dt));A.r=lerp(A.r,rT,damp(7,dt));A.air=lerp(A.air,airborne&&!seated?1:0,damp(12,dt));A.seat=lerp(A.seat,seated?1:0,damp(7,dt));A.land=Math.max(0,A.land-dt*3.2);
  A.ph+=dt*(5+sp*1.15);const{w,r,air,seat,land}=A,k=damp(18,dt),J=(j,x,z=0)=>{j.rotation.x=lerp(j.rotation.x,x,k);j.rotation.z=lerp(j.rotation.z,z,k)};
  const idle=1-w,breath=Math.sin(A.t*1.8);
  c.hips.position.y=lerp(.95-Math.abs(Math.sin(A.ph))*.045*w*(1+r)-.22*land,.5,seat);
  c.hips.rotation.z=lerp(c.hips.rotation.z,Math.sin(A.t*.6)*.03*idle,k);
  const lean=.04+r*.26+clamp(A.acc*.012,-.28,.3)+land*.25;
  J(c.torso,lerp(lean+breath*.012*idle,.06,seat),clamp(-A.turn*.06,-.15,.15));
  J(c.head,-lean*.5+Math.sin(A.t*.7)*.04*idle,Math.sin(A.t*.5)*.04*idle);
  A.blink-=dt;const bl=A.blink<0&&A.blink>-.12;if(A.blink<-.12)A.blink=2+Math.random()*3;c.eyes.forEach(e=>e.scale.y=bl?.1:1);
  c.L.forEach((l,i)=>{const s=i?-1:1,ph=Math.sin(A.ph+(i?PI:0)),ph2=Math.sin(A.ph+(i?PI:0)+1.2);
    let th=ph*(.45+.5*r)*w-.7*land,kn=Math.max(0,ph2)*(.5+.9*r)*w+.05+1.2*land,ar=-ph*(.4+.5*r)*w+Math.sin(A.t*1.3+i)*.03*idle,el=-(.25+.9*r)*w-.12,az=s*.05;
    th=lerp(th,i?.25:-.9,air);kn=lerp(kn,i?.8:1.2,air);ar=lerp(ar,-1.5,air);el=lerp(el,-.4,air);az=lerp(az,s*.3,air);
    th=lerp(th,-1.45,seat);kn=lerp(kn,1.45,seat);ar=lerp(ar,-1.1,seat);el=lerp(el,-.35,seat);az=lerp(az,steer*.5,seat);
    J(l.th,th);J(l.kn,kn);J(l.sh,ar,az);J(l.el,el)});
}
const pl={x:P+6,z:P-4,y:0,vx:0,vz:0,vy:0,yaw:PI,grounded:true,mode:'ground',et:0},hero=makeChar();scene.add(hero.root);hero.root.position.set(pl.x,0,pl.z);

// ---------- Car ----------
const car={g:new T.Group(),x:P,z:P+14,h:0,v:0,st:0,wheels:[]};
{const g=car.g,body=new T.Mesh(new T.BoxGeometry(2,.6,4.3),std(0xc0272d,.35)),cab=new T.Mesh(new T.BoxGeometry(1.75,.62,2.3),new T.MeshStandardMaterial({color:0x9fd0ff,transparent:true,opacity:.35,roughness:.1}));
body.position.y=.6;cab.position.set(0,1.2,-.15);body.castShadow=true;g.add(body,cab);
for(const[x,z]of[[-1,1.4],[1,1.4],[-1,-1.4],[1,-1.4]]){const st=grp(g,x,.38,z),sp=grp(st,0,0,0),w=new T.Mesh(new T.CylinderGeometry(.38,.38,.3,14),std(0x111111));w.rotation.z=PI/2;w.castShadow=true;sp.add(w);car.wheels.push({st,sp,front:z>0})}
for(const x of[-.7,.7]){const hl=new T.Mesh(new T.BoxGeometry(.4,.15,.05),new T.MeshBasicMaterial({color:0xffffcc}));hl.position.set(x,.7,2.17);g.add(hl)}
car.lamp=new T.SpotLight(0xfff2cc,0,70,.5,.5);car.lamp.position.set(0,.8,2);car.lamp.target.position.set(0,0,18);g.add(car.lamp,car.lamp.target);car.body=body;scene.add(g)}

// ---------- Input & camera ----------
const K={};let started=false,yaw=PI,pitch=.32,cdist=5.5,lastMouse=-9,qEdge=0,hour=17.2,fDown=false;
addEventListener('keydown',e=>{if(!started)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(!K[e.code]){if(e.code==='KeyF')fDown=true;if(e.code==='KeyT')hour=(hour+1)%24;if(e.code==='KeyG'){Q=1-Q;setQ()}}K[e.code]=1});
addEventListener('keyup',e=>K[e.code]=0);
let drag=false;const cvs=$('c');cvs.addEventListener('mousedown',()=>drag=true);addEventListener('mouseup',()=>drag=false);
addEventListener('mousemove',e=>{if(!started||!(drag||document.pointerLockElement===cvs))return;yaw-=e.movementX*.004;pitch=clamp(pitch+e.movementY*.003,.05,1.2);lastMouse=performance.now()/1000});
$('go').onclick=()=>{started=true;$('start').style.display='none';try{cvs.requestPointerLock()}catch(e){}};
let lock=false;const kd=(...c)=>!lock&&c.some(x=>K[x]);

// ---------- Collision ----------
function collide(o,r){let hit=false;for(const b of boxes){if(Math.abs(o.x-b.x)>b.hw+r+1||Math.abs(o.z-b.z)>b.hd+r+1)continue;
  const nx=clamp(o.x,b.x-b.hw,b.x+b.hw),nz=clamp(o.z,b.z-b.hd,b.z+b.hd),dx=o.x-nx,dz=o.z-nz,d2=dx*dx+dz*dz;
  if(d2<r*r&&d2>1e-6){const d=Math.sqrt(d2);o.x+=dx/d*(r-d);o.z+=dz/d*(r-d);hit=true}}
  o.x=clamp(o.x,-11,W+20);o.z=clamp(o.z,-20,W+20);return hit}

// ---------- Sky / day-night ----------
const cN=new T.Color(0x101c3e),cD=new T.Color(0x8cc4f0),cO=new T.Color(0xff8a4a),col=new T.Color(),sd=new T.Vector3();let nf=0;
function sky(h,tg){const a=(h-6)/12*PI,sh=Math.sin(a);sd.set(Math.cos(a),sh,.35).normalize();
  const df=clamp((sh+.1)/.5,0,1),ss=Math.exp(-Math.pow(sh/.22,2));nf=clamp(1-(sh+.05)/.25,0,1);
  col.copy(cN).lerp(cD,df).lerp(cO,ss*.65);scene.background=col;scene.fog.color.copy(col);
  sun.intensity=Math.max(0,sh)*1.15;sun.color.setRGB(1,lerp(1,.62,ss),lerp(1,.35,ss));hemi.intensity=.4+.35*df;hemi.color.setHex(df>.3?0xbfd8ff:0x7088c8);moon.intensity=nf*.6;
  {const k0=Math.floor((tg.x-8)/P),l0=Math.floor((tg.z-8)/P);pool.forEach((p,i)=>{p.position.set((k0+i%2)*P+8,8.5,(l0-1+Math.floor(i/2))*P+8);p.intensity=nf*2.4})}
  sun.position.copy(tg).addScaledVector(sd,150);sun.target.position.copy(tg);
  sunMesh.position.copy(cam.position).addScaledVector(sd,1000);sunMesh.visible=sh>-.06;sunMesh.material.color.setRGB(1,lerp(.9,.5,ss),lerp(.7,.2,ss));
  bmats.concat(dmats).forEach(m=>m.emissiveIntensity=nf*2.6);lh.material.color.setRGB(lerp(.5,1,nf),lerp(.5,.9,nf),lerp(.5,.6,nf));car.lamp.intensity=nf*2.8;nk.material.color.copy(lh.material.color)}

// ---------- Minimap ----------
const mc=$('mm').getContext('2d'),MX=x=>(x+80)*.5,MZ=z=>(z+30)*.5,mapC=document.createElement('canvas');mapC.width=(W+110)*.5;mapC.height=(W+60)*.5;
{const g=mapC.getContext('2d');g.fillStyle='#1d6fa5';g.fillRect(0,0,mapC.width,mapC.height);g.fillStyle='#d8c48a';g.fillRect(MX(-60),0,30,mapC.height);g.fillStyle='#4f7a3a';g.fillRect(MX(0),0,mapC.width,mapC.height);
g.fillStyle='#3b3d42';g.fillRect(MX(0),MZ(0),W*.5,W*.5);g.fillStyle='#8a8a84';for(let i=0;i<N;i++)for(let j=0;j<N;j++)g.fillRect(MX(i*P+7),MZ(j*P+7),28,28);
g.fillStyle='#2f8a3e';parks.forEach(p=>g.fillRect(MX(p[0]-12),MZ(p[1]-12),12,12));g.fillStyle='rgba(30,30,40,.55)';boxes.forEach(b=>g.fillRect(MX(b.x-b.hw),MZ(b.z-b.hd),b.hw,b.hd))}
function minimap(px,pz){mc.save();mc.clearRect(0,0,150,150);mc.beginPath();mc.arc(75,75,75,0,2*PI);mc.clip();mc.fillStyle='#0a1a2a';mc.fillRect(0,0,150,150);
  mc.translate(75,75);mc.rotate(yaw);mc.drawImage(mapC,-MX(px),-MZ(pz));mc.fillStyle='#ff4040';mc.fillRect(MX(car.x)-MX(px)-3,MZ(car.z)-MZ(pz)-3,6,6);
  {const rx=MX(tx)-MX(px),rz=MZ(tz)-MZ(pz),l=Math.hypot(rx,rz),c=Math.min(l,66)/(l||1);mc.fillStyle='#ffd200';mc.beginPath();mc.arc(rx*c,rz*c,5,0,2*PI);mc.fill()}
  mc.restore();
  mc.fillStyle='#ffb347';mc.beginPath();mc.moveTo(75,66);mc.lineTo(81,82);mc.lineTo(75,78);mc.lineTo(69,82);mc.fill()}

// ---------- City life: pedestrians + traffic (reuse the same rig) ----------
const npcs=[],trf=[],shirts=[0xc0392b,0x27ae60,0xf1c40f,0x8e44ad,0xecf0f1,0xe67e22,0x16a085],pnts=[0x2b2f3a,0x3b4a6b,0x5a4632,0x222222];
for(let i=0;i<30;i++){const c=makeChar(shirts[i%7],pnts[i%4],rnd()<.5?0x151515:0x4a2f1b);c.root.scale.setScalar(.92+rnd()*.15);scene.add(c.root);
  const ax=i%2,d=rnd()<.5?1:-1;c.root.rotation.order='YXZ';npcs.push({c,ax,d,off:0,lane:d*.7,down:0,fall:0,kvx:0,kvz:0,line:(1+Math.floor(rnd()*(N-1)))*P+(rnd()<.5?9:-9),p:rnd()*W,sp:1.2+rnd()*.5,wait:rnd()*4,v:0,yaw:Math.atan2(ax?0:d,ax?d:0),run:rnd()<.1})}
const tcols=[0xf1c40f,0x2c3e50,0xecf0f1,0x1abc9c,0x95a5a6,0xe67e22];
for(let i=0;i<14;i++){const g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(1.9,.7,4.1),std(tcols[i%6],.4)),cb=new T.Mesh(new T.BoxGeometry(1.6,.6,2.1),std(0x222a33,.2));b.position.y=.6;cb.position.set(0,1.2,-.2);b.castShadow=true;g.add(b,cb);scene.add(g);
  const ax=i%2,d=rnd()<.5?1:-1;trf.push({g,ax,d,v:5,line:Math.floor(rnd()*(N+1))*P+(ax?d*3.5:-d*3.5),p:rnd()*W,sp:8+rnd()*6,h:ax?(d>0?0:PI):d*PI/2})}
function crowdOld(dt,px,pz){
  for(const n of npcs){const x=n.ax?n.line:n.p,z=n.ax?n.p:n.line;n.c.root.visible=Math.hypot(x-px,z-pz)<120;if(!n.c.root.visible)continue;
    n.wait-=dt;if(n.wait<=0&&Math.random()<dt*.04)n.wait=2+Math.random()*4;
    n.v=lerp(n.v,n.wait>0?0:n.sp*(n.run?3:1),damp(5,dt));n.p+=n.d*n.v*dt;if(n.p>W-5)n.d=-1;if(n.p<5)n.d=1;
    const ty=Math.atan2(n.ax?0:n.d,n.ax?n.d:0);n.yaw+=angD(n.yaw,ty)*damp(8,dt);n.c.A.acc=0;n.c.root.position.set(n.ax?n.line:n.p,.06,n.ax?n.p:n.line);n.c.root.rotation.y=n.yaw;animate(n.c,dt,n.v,false,false,0)}
  for(const t of trf){t.p+=t.d*t.sp*dt;if(t.p>W+10)t.p=-10;if(t.p<-10)t.p=W+10;const x=t.ax?t.line:t.p,z=t.ax?t.p:t.line;t.g.position.set(x,0,z);t.g.rotation.y=t.h;
    const dx=car.x-x,dz=car.z-z,d=Math.hypot(dx,dz);if(d<3.4&&d>.01){car.x+=dx/d*(3.4-d)*.5;car.z+=dz/d*(3.4-d)*.5;car.v*=.75}}}

// ---------- Collisions between people and vehicles ----------
let hitT=0;
function crowd(dt,px,pz){
  hitT-=dt;const hs=Math.sin(car.h),hc=Math.cos(car.h);
  npcs.forEach((n,i)=>{
    n.x=n.ax?n.line+n.off:n.p;n.z=n.ax?n.p:n.line+n.off;const R=n.c.root;R.visible=Math.hypot(n.x-px,n.z-pz)<120;if(!R.visible)return;
    if(n.down<=0&&pl.mode==='car'&&Math.abs(car.v)>2.5){const dx=n.x-car.x,dz=n.z-car.z;
      if(Math.abs(dx*hs+dz*hc)<2.6&&Math.abs(dx*hc-dz*hs)<1.5){n.down=5;n.kvx=hs*car.v*.8;n.kvz=hc*car.v*.8;car.v*=.9;hitT=3}}
    if(n.down>0){n.down-=dt;const e=Math.exp(-2.5*dt);n.kvx*=e;n.kvz*=e;n.p+=(n.ax?n.kvx:n.kvz)*dt;n.off+=(n.ax?n.kvz:n.kvx)*dt;
      n.fall=lerp(n.fall,n.down>.9?1:0,damp(n.down>.9?14:4,dt));n.v=0;n.c.A.acc=0;animate(n.c,dt,0,false,false,0)}
    else{const mx=n.ax?n.d:0,mz=n.ax?0:n.d;let stop=n.wait>0;n.wait-=dt;if(n.wait<=0&&Math.random()<dt*.04)n.wait=2+Math.random()*4;
      for(let j=0;j<npcs.length;j++){if(j===i)continue;const o=npcs[j];if(o.x===undefined||o.down>0||!o.c.root.visible)continue;
        const dx=o.x-n.x,dz=o.z-n.z,d=Math.hypot(dx,dz);if(d>1.6)continue;
        if(d<.8)n.off+=((n.ax?-dz:-dx)>=0?1:-1)*(.8-d)*.5;
        if(j<i&&dx*mx+dz*mz>0&&Math.abs(dx*mz-dz*mx)<.55)stop=true}
      if(pl.mode==='ground'){const dx=n.x-pl.x,dz=n.z-pl.z,d=Math.hypot(dx,dz);if(d<.75&&d>.01){pl.x-=dx/d*(.75-d)*.5;pl.z-=dz/d*(.75-d)*.5;n.off+=(n.ax?dz:dx)/d*(.75-d)*.5}}
      n.v=lerp(n.v,stop?0:n.sp*(n.run?3:1),damp(6,dt));n.p+=n.d*n.v*dt;if(n.p>W-5)n.d=-1;if(n.p<5)n.d=1;
      n.lane=n.d*.7;n.off=lerp(n.off,n.lane,damp(1.2,dt));n.fall=lerp(n.fall,0,damp(8,dt));
      n.yaw+=angD(n.yaw,Math.atan2(n.ax?0:n.d,n.ax?n.d:0))*damp(8,dt);n.c.A.acc=0;animate(n.c,dt,n.v,false,false,0)}
    R.position.set(n.ax?n.line+n.off:n.p,.06+n.fall*.18,n.ax?n.p:n.line+n.off);R.rotation.y=n.yaw;R.rotation.x=-n.fall*PI/2});
  trf.forEach((t,i)=>{const hx=Math.sin(t.h),hz=Math.cos(t.h),gp=t.g.position;let lim=t.sp;
    const chk=(x,z,w,m)=>{const dx=x-gp.x,dz=z-gp.z,al=dx*hx+dz*hz;if(al>0&&al<12&&Math.abs(dx*hz-dz*hx)<w)lim=Math.min(lim,t.sp*clamp((al-m)/7,0,1))};
    npcs.forEach(n=>{if(n.c.root.visible)chk(n.x,n.z,1.7,4.5)});
    for(let j=0;j<i;j++)chk(trf[j].g.position.x,trf[j].g.position.z,2.3,6);
    chk(car.x,car.z,2.4,6.5);if(pl.mode==='ground')chk(pl.x,pl.z,1.7,4.5);
    t.v+=(lim-t.v)*damp(lim<t.v?3.5:.9,dt);t.p+=t.d*t.v*dt;if(t.p>W+10)t.p=-10;if(t.p<-10)t.p=W+10;
    const x=t.ax?t.line:t.p,z=t.ax?t.p:t.line;gp.set(x,0,z);t.g.rotation.y=t.h;
    let dx=car.x-x,dz=car.z-z,d=Math.hypot(dx,dz);if(d<3.4&&d>.01){car.x+=dx/d*(3.4-d)*.5;car.z+=dz/d*(3.4-d)*.5;car.v*=.75}
    if(pl.mode==='ground'){dx=pl.x-x;dz=pl.z-z;d=Math.hypot(dx,dz);if(d<1.6&&d>.01){pl.x+=dx/d*(1.6-d);pl.z+=dz/d*(1.6-d)}}})}

// ---------- Missions (story chapter 1 begins) ----------
const M=[{n:'Rohan’s Favour',r:3000,s:[{x:3*P,z:3*P,t:'Reach the Bandra crossing',say:'Rohan: Good, you made it. The film reels are in that van. Take them to the studio, quietly.'},{x:6*P,z:P,t:'Deliver the reels to the Andheri studio',say:'Studio guard: Finally! The boss will be pleased, Aarav.'}]},
{n:'Night Run',r:4500,s:[{x:P,z:6*P,t:'Meet the contact at the docks',say:'Unknown: You are late. Take this envelope. Do not open it.'},{x:7*P,z:7*P,t:'Drop the envelope at the Powai tower',say:'Mr. Sethi: Good work. You have a future in this city.'}]}];
let money=5000,mi=0,ms=0,subT=0,objText='',tx=0,tz=0,introDone=false;
const beam=new T.Mesh(new T.CylinderGeometry(2.2,2.2,80,16,1,true),new T.MeshBasicMaterial({color:0xffd200,transparent:true,opacity:.35,side:T.DoubleSide,fog:false}));scene.add(beam);
function say(s){const e=$('sub');e.textContent=s;e.style.display='block';subT=6}
function mission(dt,px,pz,now){return;
  if(started&&!introDone){introDone=true;say('Rohan (phone): Aarav, I need a favour. Meet me at the yellow marker.')}
  subT-=dt;if(subT<0)$('sub').style.display='none';
  const m=M[mi],s=m.s[ms];tx=s.x;tz=s.z;objText=m.n+': '+s.t;beam.position.set(tx,40,tz);beam.material.opacity=.3+Math.sin(now*3)*.1;
  if(Math.hypot(px-tx,pz-tz)<8){say(s.say);if(++ms>=m.s.length){money+=m.r;mi=(mi+1)%M.length;ms=0;setTimeout(()=>say('Mission passed! +₹'+m.r),3000)}}}

// ---------- Mission system v2: contacts, cinematic dialogue, one-time progress ----------
const MS2=[
 {n:'Rohan’s Favour',r:3000,s:[
  {k:3,l:3,w:'Rohan',c:0xe67e22,t:'Meet Rohan at the Bandra crossing',d:[['Rohan','Aarav! Thank God. I need a favour. A big one.'],['Aarav','Rohan? It is midnight. What kind of favour?'],['Rohan','Film reels from the studio. Someone wants them gone. Take them to Mr. Sethi in Andheri.']]},
  {k:6,l:1,w:'Sethi',c:0x8e44ad,t:'Deliver the reels to Mr. Sethi',d:[['Sethi','You brought them. Good. Your cousin owed me. Now you do too.'],['Aarav','I only came to deliver.'],['Sethi','Everyone says that. At first.']]}]},
 {n:'Night Run',r:4500,s:[
  {k:1,l:6,w:'Imran',c:0x16a085,t:'Meet Imran at the docks',d:[['Imran','You are late. Take this envelope. Do not open it.'],['Aarav','What is inside?'],['Imran','Your future. Or your funeral.']]},
  {k:7,l:7,w:'Priya',c:0xc0392b,t:'Hand the envelope to Priya at Powai',d:[['Priya','My father sent you? Thank you, Aarav.'],['Priya','Be careful who you trust in this city.']]}]},
 {n:'Family Secret',r:6000,s:[
  {k:0,l:2,w:'Meera',c:0xf1c40f,t:'Meet your sister Meera at Marine Drive',d:[['Meera','Bhaiya, did Papa ever mention Sethi?'],['Aarav','No. Why?'],['Meera','Because his name is in Papa’s old diary. Come home.']]},
  {k:4,l:4,w:'Aai',c:0x95a5a6,t:'Go home and speak to Aai',d:[['Aai','Beta, sit. Some secrets are bigger than one family.'],['Aarav','Then tell me everything, Aai.'],['Aai','Not tonight. Tomorrow, the city changes for you.']]}]}];
let mi2=0,ms2=0,money2=5000,talk=null,tw=0,bannerT=0;
try{const sv=JSON.parse(localStorage.getItem('mtle')||'{}');mi2=sv.mi||0;money2=sv.money||5000}catch(e){}
const saveG=()=>{try{localStorage.setItem('mtle',JSON.stringify({mi:mi2,money:money2}))}catch(e){}};
MS2.forEach(m=>m.s.forEach(s=>{s.c2=makeChar(s.c,0x2b2f3a);s.x=s.k*P+8.5;s.z=s.l*P+12;s.px=s.x;s.pz=s.z;s.v=0;s.c2.root.position.set(s.x,.06,s.z);s.c2.root.visible=false;scene.add(s.c2.root)}));
function banner(a,b){const e=$('ban');e.innerHTML=a+'<small>'+b+'</small>';e.style.opacity=1;bannerT=3.2}
function showLine(){const L=talk.s.d[talk.i];$('dn').textContent=L[0];$('av').textContent=L[0][0];$('av').style.background=L[0]==='Aarav'?'#4aa3ff':'#'+talk.s.c.toString(16).padStart(6,'0');tw=0;$('dx').textContent=''}
function startTalk(s){talk={s,i:0};lock=true;document.body.classList.add('talk');$('dlg').style.display='flex';car.v*=.3;showLine()}
// Extra life for mission characters: wave, talk gestures, listening pose, head tracking
function lively(c,s,now,dt,cd,talking,theirTurn,px,pz,walking){
  const g=c.G||(c.G={t:0,l:0,w:0}),k=damp(6,dt),R=c.L[0],L=c.L[1],set=(j,x,z,w)=>{j.rotation.x=lerp(j.rotation.x,x,w);j.rotation.z=lerp(j.rotation.z,z,w)};
  g.t=lerp(g.t,talking&&theirTurn?1:0,k);g.l=lerp(g.l,talking&&!theirTurn?1:0,k);g.w=lerp(g.w,!talking&&!walking&&cd>5&&cd<35?1:0,k);
  const want=clamp(angD(c.root.rotation.y,Math.atan2(px-s.px,pz-s.pz)),-.9,.9);c.head.rotation.y=lerp(c.head.rotation.y,cd<30?want:Math.sin(now*.4)*.5,damp(5,dt));
  if(!walking)c.hips.rotation.z=Math.sin(now*.9)*.04;
  set(R.sh,-2.7+Math.sin(now*9)*.12,-.35+Math.sin(now*9)*.25,g.w);set(R.el,-.5+Math.sin(now*9)*.5,0,g.w);
  set(R.sh,-.9+Math.sin(now*3.1)*.35,-.1,g.t);set(R.el,-1+Math.sin(now*4.3)*.35,0,g.t);set(L.sh,-.6+Math.sin(now*2.3+1)*.3,.15,g.t);set(L.el,-.8+Math.sin(now*3.7)*.3,0,g.t);
  c.torso.rotation.x=lerp(c.torso.rotation.x,.1+Math.sin(now*3)*.04,g.t);c.head.rotation.x=lerp(c.head.rotation.x,Math.sin(now*5)*.07,g.t);
  set(R.sh,-1.5,-.25,g.l);set(R.el,-2.3,0,g.l);set(L.sh,-.8,-.5,g.l);set(L.el,-1.5,0,g.l);c.head.rotation.x=lerp(c.head.rotation.x,.05+Math.sin(now*1.8)*.1,g.l)}
function nextLine(){if(!talk)return;const t=talk.s.d[talk.i][1];if(tw<t.length){tw=t.length;$('dx').textContent=t;return}
  if(++talk.i<talk.s.d.length){showLine();return}
  const m=MS2[mi2];talk=null;lock=false;document.body.classList.remove('talk');$('dlg').style.display='none';
  if(++ms2>=m.s.length){money2+=m.r;mi2++;ms2=0;saveG();banner('MISSION PASSED','+₹'+m.r.toLocaleString('en-IN')+' · '+m.n);
    setTimeout(()=>{if(mi2<MS2.length)banner('MISSION '+(mi2+1),MS2[mi2].n);else banner('CHAPTER 1 COMPLETE','Free roam: explore Mumbai')},3800)}}
addEventListener('keydown',e=>{if(talk&&(e.code==='KeyE'||e.code==='Enter'||e.code==='Space')){e.preventDefault();nextLine()}});
$('dlg').addEventListener('mousedown',e=>{e.stopPropagation();nextLine()});
function mission(dt,px,pz,now){
  const m=MS2[mi2];
  if(started&&!introDone){introDone=true;banner(m?'MISSION '+(mi2+1):'CHAPTER 1 COMPLETE',m?m.n:'Free roam: explore Mumbai')}
  bannerT-=dt;if(bannerT<0)$('ban').style.opacity=0;
  MS2.forEach(mm=>mm.s.forEach(s=>s.c2.root.visible=false));
  if(!m){beam.visible=false;tx=px;tz=pz;$('qt').textContent='Chapter 1 complete';$('qo').textContent='Free roam: explore Mumbai';$('qd').textContent='';$('qm').textContent='₹'+money2.toLocaleString('en-IN');return}
  const s=m.s[ms2],c=s.c2,dist=Math.hypot(px-s.x,pz-s.z);tx=s.x;tz=s.z;c.root.visible=true;
  beam.visible=!talk;beam.position.set(tx,40,tz);beam.material.opacity=.3+Math.sin(now*3)*.1;
  {const tz2=clamp(pz,s.z-6,s.z+6),gap=tz2-s.pz,go=!talk&&dist<30&&Math.abs(gap)>.4;s.v=lerp(s.v,go?1.5:0,damp(5,dt));if(go)s.pz+=Math.sign(gap)*s.v*dt;
  s.cd=Math.hypot(px-s.px,pz-s.pz);c.root.position.set(s.px,.06,s.pz);
  const face=s.v>.3?(gap>0?0:PI):Math.atan2(px-s.px,pz-s.pz);c.root.rotation.y+=angD(c.root.rotation.y,face)*damp(7,dt);c.A.acc=0;animate(c,dt,s.v,false,false,0);
  lively(c,s,now,dt,s.cd,!!talk,!!talk&&talk.s.d[talk.i][0]!=='Aarav',px,pz,s.v>.5)}
  
  $('qt').textContent='Mission '+(mi2+1)+' of '+MS2.length+' · '+m.n;$('qo').textContent=s.t;$('qd').textContent=Math.round(dist)+' m away';$('qm').textContent='₹'+money2.toLocaleString('en-IN');
  if(!talk&&pl.mode==='ground'&&s.cd<6)startTalk(s);
  if(talk){const t=talk.s.d[talk.i][1];tw=Math.min(t.length,tw+dt*50);$('dx').textContent=t.slice(0,Math.floor(tw))}}

// ---------- Main loop ----------
const clock=new T.Clock(),zones=['Colaba','Fort','Worli','Bandra','BKC','Andheri','Powai','Navi Mumbai'],tg=new T.Vector3(),want=new T.Vector3();let hudT=0,prevSp=0;
function doorPos(){return{x:car.x-Math.cos(car.h)*1.8,z:car.z+Math.sin(car.h)*1.8}}
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.05),now=performance.now()/1000;
  if(started)hour=(hour+dt/30)%24;
  const driving=pl.mode==='car';
  // car physics
  {const th=driving?(kd('KeyW','ArrowUp')?1:0)-(kd('KeyS','ArrowDown')?1:0):0,sT=driving?(kd('KeyA','ArrowLeft')?1:0)-(kd('KeyD','ArrowRight')?1:0):0;
   if(th>0)car.v+=(car.v<0?24:13)*dt;else if(th<0)car.v-=(car.v>0?24:8)*dt;else car.v*=Math.exp(-.45*dt);
   if(driving&&kd('Space'))car.v*=Math.exp(-2.6*dt);car.v=clamp(car.v-car.v*Math.abs(car.v)*.0028*dt*10,-10,36);
   car.st=lerp(car.st,sT,damp(7,dt));car.h+=car.st*1.7*dt*clamp(car.v/6,-1,1)/(1+Math.abs(car.v)*.035);
   car.x+=Math.sin(car.h)*car.v*dt;car.z+=Math.cos(car.h)*car.v*dt;if(collide(car,1.6))car.v*=.55;
   car.g.position.set(car.x,0,car.z);car.g.rotation.y=car.h;car.body.rotation.z=car.st*clamp(car.v/30,-1,1)*.05;
   car.wheels.forEach(w=>{w.sp.rotation.x+=car.v*dt/.38;if(w.front)w.st.rotation.y=car.st*.5})}
  // player
  let dx=0,dz=0,top=0,seated=pl.mode==='enter2'||driving;
  if(pl.mode==='ground'){const iz=(kd('KeyW','ArrowUp')?1:0)-(kd('KeyS','ArrowDown')?1:0),ix=(kd('KeyD','ArrowRight')?1:0)-(kd('KeyA','ArrowLeft')?1:0);
    dx=-Math.sin(yaw)*iz+Math.cos(yaw)*ix;dz=-Math.cos(yaw)*iz-Math.sin(yaw)*ix;top=kd('ShiftLeft','ShiftRight')?6.4:2.9;
    if(kd('Space')&&pl.grounded){pl.vy=6.8;pl.grounded=false}
    if(fDown&&Math.hypot(car.x-pl.x,car.z-pl.z)<4.5&&Math.abs(car.v)<5)pl.mode='enter1'}
  else if(pl.mode==='enter1'){const d=doorPos();dx=d.x-pl.x;dz=d.z-pl.z;top=3;if(Math.hypot(dx,dz)<.45){pl.mode='enter2';pl.et=0;car.g.add(hero.root);pl.vx=pl.vz=0;seated=true}}
  if(pl.mode==='enter1'||pl.mode==='ground'){const l=Math.hypot(dx,dz)||1;if(top){dx/=l;dz/=l}
    const k=damp(pl.grounded?(top?9:12):2,dt);pl.vx=lerp(pl.vx,dx*top,k);pl.vz=lerp(pl.vz,dz*top,k);
    const sp=Math.hypot(pl.vx,pl.vz);let turn=0;if(sp>.4){const ty=Math.atan2(pl.vx,pl.vz);turn=angD(pl.yaw,ty);pl.yaw+=turn*damp(11,dt)}
    hero.A.turn=lerp(hero.A.turn,turn,damp(8,dt));hero.A.acc=lerp(hero.A.acc,(sp-prevSp)/Math.max(dt,.001),damp(10,dt));prevSp=sp;
    pl.x+=pl.vx*dt;pl.z+=pl.vz*dt;if(pl.mode==='ground')collide(pl,.45);
    pl.vy-=18*dt;pl.y+=pl.vy*dt;if(pl.y<=0){if(!pl.grounded&&pl.vy<-3)hero.A.land=clamp(-pl.vy/9,.25,1);pl.y=0;pl.vy=0;pl.grounded=true}
    hero.root.position.set(pl.x,pl.y,pl.z);hero.root.rotation.y=pl.yaw;animate(hero,dt,sp,!pl.grounded,false,0)}
  else if(pl.mode==='enter2'){pl.et=Math.min(1,pl.et+dt/.5);const e=pl.et*pl.et*(3-2*pl.et);hero.root.position.set(lerp(-1.7,-.45,e),lerp(0,.25,e),.1);hero.root.rotation.y=lerp(hero.root.rotation.y,0,damp(10,dt));animate(hero,dt,0,false,true,0);if(pl.et>=1)pl.mode='car'}
  else{hero.root.position.set(-.45,.25,.1);animate(hero,dt,0,false,true,car.st);
    if(fDown&&Math.abs(car.v)<4){const d=doorPos();car.g.remove(hero.root);scene.add(hero.root);pl.x=d.x;pl.z=d.z;pl.y=0;pl.yaw=car.h;pl.vx=pl.vz=0;pl.mode='ground';hero.root.rotation.y=car.h;hero.root.position.set(pl.x,0,pl.z)}}
  fDown=false;
  // camera
  const px=driving||pl.mode==='enter2'?car.x:pl.x,pz=driving||pl.mode==='enter2'?car.z:pl.z;tg.set(px,(driving?1.6:1.5)+(pl.mode==='ground'?pl.y*.5:0),pz);
  if(driving&&now-lastMouse>1.5)yaw+=angD(yaw,car.h+PI)*damp(2.5,dt);
  cdist=lerp(cdist,driving?10:5.2,damp(3,dt));const cp=Math.cos(pitch);
  want.set(tg.x+Math.sin(yaw)*cp*cdist,tg.y+Math.sin(pitch)*cdist,tg.z+Math.cos(yaw)*cp*cdist);cam.position.lerp(want,damp(12,dt));cam.position.y=Math.max(cam.position.y,.7);cam.lookAt(tg);
  sky(hour,tg);sea.position.y=-.4+Math.sin(now*.8)*.12;sea2.position.y=.06+Math.sin(now*.9)*.025;
  crowd(dt,px,pz);mission(dt,px,pz,now);minimap(px,pz);
  hudT-=dt;if(hudT<0){hudT=.15;const hh=Math.floor(hour),mm=Math.floor((hour%1)*60);
    $('hud').innerHTML='<b>'+(px<25?'Marine Drive':zones[clamp(Math.floor(pz/P),0,7)])+'</b><br>'+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+(driving?' · '+Math.round(Math.abs(car.v)*3.6)+' km/h':'')+' · Graphics: '+(Q?'High':'Low')+(hitT>0?'<br>⚠ You hit a pedestrian!':'');
    const near=pl.mode==='ground'&&Math.hypot(car.x-pl.x,car.z-pl.z)<4.5,a=$('act');a.style.display=(near||driving)&&started?'block':'none';a.textContent=near?'Press F to get in':'Press F to get out (slow down first)'}
  ren.render(scene,cam)}
setQ();loop();
