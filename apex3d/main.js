import * as THREE from './vendor/three.module.js';

/* ═══════════════════ ДАННЫЕ ═══════════════════ */
const TEAMS=[
 {name:"Scuderia Volta", c1:"#e10600",c2:"#ffffff",std:0,nums:[1,2],  drivers:["М. Белланди","Л. Ферранти"]},
 {name:"Falcon Apex",    c1:"#d81f26",c2:"#f5f5f5",std:1,nums:[7,8],  drivers:["О. Грант","Д. Уокер"]},
 {name:"Nordwind",       c1:"#b8bec6",c2:"#00a19c",std:3,nums:[11,12],drivers:["Й. Крюгер","Ф. Ланге"]},
 {name:"Élan GP",        c1:"#1e4fd8",c2:"#ffffff",std:0,nums:[15,16],drivers:["А. Мерсье","П. Ру"]},
 {name:"Sakura Dynamics",c1:"#f4f4f4",c2:"#ff7a00",std:1,nums:[19,20],drivers:["Х. Сасаки","К. Танака"]},
 {name:"Vortex Racing",  c1:"#14213d",c2:"#e63946",std:3,nums:[23,24],drivers:["Т. Брукс","Р. Эванс"]},
 {name:"Samba Motors",   c1:"#009739",c2:"#ffdf00",std:4,nums:[35,36],drivers:["Г. Рамос","Ж. Оливейра"]},
 {name:"Kestrel GP",     c1:"#00b3a4",c2:"#0d1b1a",std:2,nums:[39,40],drivers:["Л. Картер","С. Дрейк"]},
 {name:"Aurora Racing",  c1:"#7ec8e3",c2:"#ffffff",std:0,nums:[43,44],drivers:["Э. Виртанен","Ю. Койву"]},
 {name:"Zephyr GP",      c1:"#6a2c91",c2:"#f0e6ff",std:3,nums:[47,48],drivers:["М. Хофер","Н. Грубер"]},
 {name:"Boreal GP",      c1:"#ff7a00",c2:"#101820",std:1,nums:[55,56],drivers:["С. Халонен","А. Ниеми"]},
 {name:"Sirocco",        c1:"#ffd12e",c2:"#14213d",std:5,nums:[63,64],drivers:["О. Хаддад","Т. Нуар"]}];
const TYRES={
 S:{grip:1.045,wear:1.55,label:"SOFT",  color:"#ff3b30"},
 M:{grip:1.0,  wear:1.0, label:"MEDIUM",color:"#ffd12e"},
 H:{grip:0.958,wear:0.6, label:"HARD",  color:"#f2f2f2"}};
const CAMS=[
 {id:"chase", name:"Погоня"},
 {id:"onboard",name:"Борт"},
 {id:"tv",    name:"ТВ-камеры"},
 {id:"heli",  name:"Вертолёт"},
 {id:"free",  name:"Свободная"}];
const LIVERY_NAMES=["Полосы","Шевроны","Камуфляж","Дуотон","Волны","Клетка"];

/* ═══════════════════ ТРАССА (чистая математика) ═══════════════════ */
const CP=[ // контрольные точки центра, метры (x,z)
 [0,0],[200,0],[340,-30],[400,-120],[380,-220],[280,-280],[160,-260],[80,-200],
 [-20,-180],[-100,-220],[-160,-300],[-260,-320],[-340,-260],[-360,-160],
 [-300,-80],[-180,-40],[-80,-10]];
const ROAD_HALF=7, WALL_OFF=10.4, SAMPLE_STEP=2.0;

function buildTrackData(n){
 const curve=new THREE.CatmullRomCurve3(CP.map(p=>new THREE.Vector3(p[0],0,p[1])),true,'catmullrom',0.5);
 const total=curve.getLength();
 const N=n||Math.round(total/SAMPLE_STEP);
 const pts=[];const up=new THREE.Vector3(0,1,0);
 for(let i=0;i<N;i++){
  const u=i/N;
  const p=curve.getPointAt(u);
  const t=curve.getTangentAt(u).normalize();
  const nrm=new THREE.Vector3().crossVectors(up,t).normalize(); // право относительно движения
  pts.push({p,t,n:nrm,s:0,curv:0});}
 let acc=0;
 for(let i=0;i<N;i++){
  pts[i].s=acc;
  const nxt=pts[(i+1)%N].p;
  acc+=Math.hypot(nxt.x-pts[i].p.x,nxt.z-pts[i].p.z);}
 for(let i=0;i<N;i++){
  const a=pts[i].t,b=pts[(i+1)%N].t;
  const ang=Math.acos(THREE.MathUtils.clamp(a.dot(b),-1,1));
  const ds=pts[(i+1)%N].s-pts[i].s;
  const cross=a.x*b.z-a.z*b.x;
  pts[i].curv=(ang/Math.max(ds,0.001))*(cross>0?1:-1);}
 // сглаживание кривизны
 for(let pass=0;pass<3;pass++){
  const c2=pts.map((p,i)=>0.25*pts[(i+N-1)%N].curv+0.5*p.curv+0.25*pts[(i+1)%N].curv);
  pts.forEach((p,i)=>p.curv=c2[i]);}
 pts.forEach(p=>p.curv=THREE.MathUtils.clamp(p.curv,-0.055,0.055));
 // гоночная линия: срез к внутренней
 pts.forEach(p=>{p.race=THREE.MathUtils.clamp(-p.curv*260,-4.6,4.6);});
 for(let pass=0;pass<6;pass++){
  const r2=pts.map((p,i)=>0.5*p.race+0.25*pts[(i+N-1)%N].race+0.25*pts[(i+1)%N].race);
  pts.forEach((p,i)=>p.race=r2[i]);}
 return {curve,pts,N,total,step:total/N};}
function trackQuery(td,x,z,hint){
 const pts=td.pts,N=td.N;
 let best=-1,bd=Infinity;
 const lo=hint!==undefined?(hint-40+N)%N:0,cnt=hint!==undefined?80:N;
 for(let k=0;k<cnt;k++){
  const i=(lo+k)%N;
  const dx=x-pts[i].p.x,dz=z-pts[i].p.z;
  const d=dx*dx+dz*dz;
  if(d<bd){bd=d;best=i;}}
 const p=pts[best];
 const dx=x-p.p.x,dz=z-p.p.z;
 return {i:best,lat:dx*p.n.x+dz*p.n.z,along:dx*p.t.x+dz*p.t.z,s:p.s};}

/* ═══════════════════ ФИЗИКА (чистая) ═══════════════════ */
const VMAX=88,ACCEL=24,BRAKE=34,WHEELBASE=3.1;
function stepCar(c,inp,dt,td){
 const gripMul=c.onGrass?0.42:1;
 let a=0;
 if(inp.throttle>0)a+=ACCEL*inp.throttle*Math.max(0.12,1-Math.pow(c.v/VMAX,3))*gripMul;
 if(inp.brake>0)a-=(c.v>0.5?BRAKE:10)*inp.brake*gripMul;
 a-=0.00075*c.v*Math.abs(c.v)+0.5+((c.onGrass)?8+0.25*c.v:0);
 c.v=Math.max(0,Math.min(VMAX,c.v+a*dt));
 const maxSteer=0.42/(1+c.v*0.028);
 const target=THREE.MathUtils.clamp(inp.steer,-1,1)*maxSteer;
 c.steer+=(target-c.steer)*Math.min(1,dt*10);
 const latA=c.v*c.v*Math.abs(Math.tan(c.steer))/WHEELBASE;
 const tg=c.tyre?TYRES[c.tyre.cp].grip*(1-0.26*c.tyre.wear):1;
 const grip=Math.min(1,36*gripMul*tg/Math.max(8,latA));
 const yaw=(c.v/WHEELBASE)*Math.tan(c.steer)*grip*dt;
 c.h+=yaw;
 const slip=THREE.MathUtils.clamp((latA-30)/60,0,1);
 c.slide=slip;
 c.x+=Math.sin(c.h)*c.v*dt; // h=0 -> +z? фиксируем: forward=(sin h, cos h)
 c.z+=Math.cos(c.h)*c.v*dt;
 const q=trackQuery(td,c.x,c.z,c.si);
 c.si=q.i;c.lat=q.lat;
 const adist=Math.abs(q.lat);
 c.onGrass=adist>ROAD_HALF+1.8;
 if(adist>WALL_OFF){
  const p=td.pts[q.i];
  const over=adist-WALL_OFF;
  const sgn=Math.sign(q.lat);
  c.x-=p.n.x*over*sgn;c.z-=p.n.z*over*sgn;
  c.v*=0.93;c.wallHit=0.25;}
 else c.wallHit=Math.max(0,c.wallHit-dt);
 return c;}
function gearOf(v){const g=[0,9,17,26,36,47,59,72,88];let i=1;while(i<g.length-1&&v>g[i])i++;return i;}
function speedForCurvature(curv,skill){
 const k=Math.abs(curv);
 if(k<0.0015)return VMAX;
 return Math.min(VMAX*skill,Math.sqrt(27*skill/Math.max(k,0.0008)));}

/* ═══════════════════ AI ═══════════════════ */
function aiControl(c,td,race){
 const pts=td.pts,N=td.N;
 const sk=c.skill*(c.tyre?TYRES[c.tyre.cp].grip*(1-0.26*c.tyre.wear):1);
 const lookIdx=(c.si+Math.round(Math.max(6,c.v*0.6)/td.step))%N;
 const p=pts[lookIdx];
 let latT=THREE.MathUtils.clamp(p.race+c.aiOffset*0.9,-4.6,4.6);
 let vT=VMAX;
 for(let d=10;d<=70;d+=12){
  const i=(c.si+Math.round(d/td.step))%N;
  vT=Math.min(vT,speedForCurvature(pts[i].curv,sk));}
 const ahead=carAheadOf(race,td,c);
 let blocked=false;
 if(ahead){
  const sep=Math.abs(c.lat-ahead.lat);
  blocked=(ahead.gap<12||sep<2.4)&&ahead.gap<25;
  if(blocked)vT=Math.min(vT,ahead.v+(ahead.gap-8)*0.9);
  if(ahead.gap<18&&ahead.v<c.v+6){
   const away=(c.lat>=ahead.lat)?1:-1;
   latT=THREE.MathUtils.clamp(latT+away*2.4,-4.8,4.8);}}
 if(c.v<3&&ahead&&ahead.v<3){
  vT=Math.max(vT,11);
  latT=THREE.MathUtils.clamp(latT+((c.lat>=ahead.lat)?2.4:-2.4),-4.8,4.8);}
 if(race.sc>0)vT=Math.min(vT,26);
 const tx=p.p.x+p.n.x*latT,tz=p.p.z+p.n.z*latT;
 const dx=tx-c.x,dz=tz-c.z;
 const ang=Math.atan2(dx,dz)-c.h;
 const a2=Math.atan2(Math.sin(ang),Math.cos(ang));
 const steer=THREE.MathUtils.clamp(a2*2.2,-1,1);
 const throttle=c.v<vT-0.4?1:0;
 const brake=c.v>vT+1.2?Math.min(1,(c.v-vT)*0.14):0;
 let atk=0;
 if(ahead&&ahead.gap<12+8*c.aggr&&!blocked)atk=0.08+0.12*c.aggr;
 return {steer,throttle:Math.min(1,throttle+atk),brake};}

/* ═/* ═══════════════════ ТЕКСТУРЫ (canvas, процедурные) ═══════════════════ */
function cnv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function tex(canvas,rx,ry){
 const t=new THREE.CanvasTexture(canvas);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;
 if(rx)t.repeat.set(rx,ry||rx);
 t.colorSpace=THREE.SRGBColorSpace;
 t.anisotropy=4;
 return t;}
function asphaltTex(){
 const c=cnv(256,256),g=c.getContext('2d');
 g.fillStyle='#3a3d44';g.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){
  g.fillStyle=`rgba(${20+Math.random()*70|0},${20+Math.random()*70|0},${25+Math.random()*70|0},.5)`;
  g.fillRect(Math.random()*256,Math.random()*256,2,2);}
 g.fillStyle='#e8e8e8';g.fillRect(0,6,256,4);g.fillRect(0,246,256,4);
 return c;}
function kerbTex(){
 const c=cnv(64,64),g=c.getContext('2d');
 g.fillStyle='#d42020';g.fillRect(0,0,64,64);
 g.fillStyle='#f2f2f2';g.fillRect(0,0,64,32);
 return c;}
function grassTex(){
 const c=cnv(256,256),g=c.getContext('2d');
 g.fillStyle='#4d8a3d';g.fillRect(0,0,256,256);
 for(let i=0;i<3200;i++){
  g.fillStyle=`rgba(${40+Math.random()*60|0},${100+Math.random()*70|0},${30+Math.random()*40|0},.45)`;
  g.fillRect(Math.random()*256,Math.random()*256,3,3);}
 g.fillStyle='rgba(255,255,255,.05)';
 for(let y=0;y<256;y+=32)g.fillRect(0,y,256,16);
 return c;}
function wallTex(){
 const c=cnv(128,64),g=c.getContext('2d');
 g.fillStyle='#e8ecf4';g.fillRect(0,0,128,64);
 g.fillStyle='#1e4fd8';g.fillRect(0,0,64,64);
 g.fillStyle='#111';g.font='bold 26px Arial';g.fillText('APEX',64,42);
 return c;}
function checkerTex(){
 const c=cnv(128,32),g=c.getContext('2d');
 for(let x=0;x<8;x++)for(let y=0;y<2;y++){
  g.fillStyle=(x+y)%2?'#111':'#f2f2f2';g.fillRect(x*16,y*16,16,16);}
 return c;}
function skyTex(){
 const c=cnv(16,256),g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,0,256);
 gr.addColorStop(0,'#7db4e8');gr.addColorStop(.55,'#b8d8f2');gr.addColorStop(.8,'#e8f0f8');gr.addColorStop(1,'#cfe0c8');
 g.fillStyle=gr;g.fillRect(0,0,16,256);
 return c;}
function liveryCanvas(ti,li,baseImg,ov){
 const t=TEAMS[ti];
 const c1=(ov&&ov.c1)||t.c1,c2=(ov&&ov.c2)||t.c2;
 const num=(ov&&ov.num!==undefined)?ov.num:t.nums[0];
 const pat=(li===undefined||li===null||li<0)?(t.std||0):li%6;
 const c=cnv(512,256),g=c.getContext('2d');
 g.fillStyle=c1;g.fillRect(0,0,512,256);
 if(pat===0){g.fillStyle=c2;g.fillRect(0,150,512,34);g.fillRect(0,40,512,12);}
 else if(pat===1){g.fillStyle=c2;for(let x=-64;x<512;x+=96){g.beginPath();g.moveTo(x,256);g.lineTo(x+48,90);g.lineTo(x+96,90);g.lineTo(x+48,256);g.fill();}}
 else if(pat===2){g.fillStyle=c2;let sd=(ti*97+13)%2147483041+1;for(let i=0;i<40;i++){sd=(sd*16807)%2147483647;g.beginPath();g.ellipse(sd%512,(sd>>3)%256,14+sd%26,8+(sd>>5)%14,(sd%31)/10,0,7);g.fill();}}
 else if(pat===3){g.fillStyle=c2;g.fillRect(256,0,256,256);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(240,0,16,256);}
 else if(pat===4){g.strokeStyle=c2;g.lineWidth=14;for(let y=30;y<256;y+=52){g.beginPath();for(let x=0;x<=512;x+=16)g.lineTo(x,y+Math.sin(x*0.03)*14);g.stroke();}}
 else{for(let x=0;x<512;x+=64)for(let y=0;y<256;y+=64){g.fillStyle=((x+y)/64)%2?c2:c1;g.fillRect(x,y,64,64);}g.fillStyle=c1;g.fillRect(0,96,512,64);}
 g.fillStyle='rgba(255,255,255,.9)';g.font='bold 44px Arial';g.fillText('APEX',16,60);
 g.fillStyle='rgba(0,0,0,.55)';g.font='bold 30px Arial';g.fillText(t.name.toUpperCase(),150,238);
 g.fillStyle='#fff';g.beginPath();g.arc(452,196,34,0,7);g.fill();
 g.fillStyle='#111';g.font='bold 44px Arial';g.textAlign='center';g.fillText(String(num),452,212);g.textAlign='left';
 if(baseImg){g.drawImage(baseImg,0,0,512,256);}
 return c;}

/* ═══════════════════ ПОСТРОЕНИЕ СЦЕНЫ ═══════════════════ */
function ribbon(td,off1,off2,y,material,closed){
 const pts=td.pts,N=td.N;
 const pos=[],uv=[],idx=[];
 for(let i=0;i<N;i++){
  const p=pts[i];
  pos.push(p.p.x+p.n.x*off1,y,p.p.z+p.n.z*off1);
  pos.push(p.p.x+p.n.x*off2,y,p.p.z+p.n.z*off2);
  uv.push(0,p.s/8,1,p.s/8);}
 const segs=closed?N:N-1;
 for(let i=0;i<segs;i++){
  const a=i*2,b=i*2+1,c2=((i+1)%N)*2,d=((i+1)%N)*2+1;
  idx.push(a,c2,b,b,c2,d);}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 return new THREE.Mesh(g,material);}
function buildWorld(scene,td){
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1900,24,12),
  new THREE.MeshBasicMaterial({map:tex(skyTex()),side:THREE.BackSide,fog:false}));
 scene.add(sky);
 const gt=tex(grassTex(),220,220);
 const ground=new THREE.Mesh(new THREE.CircleGeometry(1700,48),new THREE.MeshLambertMaterial({map:gt}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-0.05;scene.add(ground);
 const road=ribbon(td,-ROAD_HALF,ROAD_HALF,0.01,new THREE.MeshLambertMaterial({map:tex(asphaltTex(),1,1)}),true);
 road.material.map.repeat.set(1,1);
 scene.add(road);
 const kt=tex(kerbTex(),1,1);
 const kerbMat=new THREE.MeshLambertMaterial({map:kt});
 scene.add(ribbon(td,ROAD_HALF,ROAD_HALF+1.7,0.03,kerbMat,true));
 scene.add(ribbon(td,-ROAD_HALF-1.7,-ROAD_HALF,0.03,kerbMat.clone(),true));
 const wt=tex(wallTex());wt.repeat.set(1,1);
 const wallMat=new THREE.MeshLambertMaterial({map:wt});
 // вертикальные стены
 [[WALL_OFF],[ -WALL_OFF]].forEach(([off],k)=>{
  const pts=td.pts,N=td.N,pos=[],uv=[],idx=[];
  for(let i=0;i<N;i++){const p=pts[i];
   pos.push(p.p.x+p.n.x*off,0,p.p.z+p.n.z*off);
   pos.push(p.p.x+p.n.x*off,1.1,p.p.z+p.n.z*off);
   uv.push(p.s/12,0,p.s/12,1);}
  for(let i=0;i<N;i++){const a=i*2,b=a+1,c2=((i+1)%N)*2,d=c2+1;idx.push(a,c2,b,b,c2,d);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:wt,side:THREE.DoubleSide})));});
 // стартовая линия и арка
 const s0=td.pts[0];
 const line=new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF*2,3),new THREE.MeshBasicMaterial({map:tex(checkerTex(),3,1)}));
 line.rotation.x=-Math.PI/2;line.rotation.z=-Math.atan2(s0.t.x,s0.t.z)+Math.PI/2;
 line.position.set(s0.p.x,0.02,s0.p.z);scene.add(line);
 const pm=new THREE.MeshLambertMaterial({color:0x30343e});
 [[-1],[1]].forEach(([sg])=>{
  const post=new THREE.Mesh(new THREE.BoxGeometry(0.8,7,0.8),pm);
  post.position.set(s0.p.x+s0.n.x*sg*(WALL_OFF+1.5),3.5,s0.p.z+s0.n.z*sg*(WALL_OFF+1.5));
  scene.add(post);});
 const beam=new THREE.Mesh(new THREE.BoxGeometry((WALL_OFF+2)*2,1.4,1),new THREE.MeshLambertMaterial({color:0xe10600}));
 beam.position.set(s0.p.x,7,s0.p.z);
 beam.rotation.y=-Math.atan2(s0.n.x,s0.n.z);
 scene.add(beam);
 // трибуны вдоль главной прямой
 const stTex=(()=>{const c=cnv(128,64),g=c.getContext('2d');g.fillStyle='#2a3042';g.fillRect(0,0,128,64);
  for(let y=4;y<64;y+=12){g.fillStyle=y%24?'#3b4256':'#e10600';g.fillRect(0,y,128,8);}return c;})();
 const stMat=new THREE.MeshLambertMaterial({map:tex(stTex,1,1)});
 for(let i=0;i<4;i++){
  const p=td.pts[Math.round(i*td.N/8)+8];
  const st=new THREE.Mesh(new THREE.BoxGeometry(46,9,10),stMat);
  st.position.set(p.p.x-p.n.x*26,4.5,p.p.z-p.n.z*26);
  st.rotation.y=Math.atan2(p.t.x,p.t.z);
  scene.add(st);}
 // деревья (инстансы)
 const trunkG=new THREE.CylinderGeometry(0.4,0.55,3,5);
 const crownG=new THREE.ConeGeometry(2.6,6,7);
 const trunkM=new THREE.MeshLambertMaterial({color:0x6b4a2f});
 const crownM=new THREE.MeshLambertMaterial({color:0x2f6b2f});
 const NT=90;
 const trunks=new THREE.InstancedMesh(trunkG,trunkM,NT);
 const crowns=new THREE.InstancedMesh(crownG,crownM,NT);
 const m=new THREE.Matrix4();let placed=0,guard=0;
 while(placed<NT&&guard++<3000){
  const x=(Math.random()*2-1)*700,z=(Math.random()*2-1)*700;
  const q=trackQuery(td,x,z);
  if(Math.abs(q.lat)<WALL_OFF+14)continue;
  const sc=0.8+Math.random()*0.9;
  m.makeScale(sc,sc,sc);m.setPosition(x,1.5*sc,z);trunks.setMatrixAt(placed,m);
  m.makeScale(sc,sc,sc);m.setPosition(x,(3+3)*sc*0.9+1,z);crowns.setMatrixAt(placed,m);
  placed++;}
 trunks.count=crowns.count=placed;
 scene.add(trunks);scene.add(crowns);}
const geoCache=new Map();
function cachedGeo(key,make){let g=geoCache.get(key);if(!g){g=make();geoCache.set(key,g);}return g;}
function boxGeo(w,h,d){return cachedGeo('b'+w+','+h+','+d,()=>new THREE.BoxGeometry(w,h,d));}
function buildCarMesh(ti,li,customImg,ov,slot){
 if(typeof document==='undefined'){
  return {position:{set(){}},rotation:{y:0,z:0},userData:{}};}
 const t=TEAMS[ti];
 slot=slot||0;
 const grp=new THREE.Group();
 const liveryTex=tex(liveryCanvas(ti,li,customImg||null,ov?{c1:ov.c1,c2:ov.c2,num:t.nums[slot]}:{num:t.nums[slot]}));
 const bodyMat=new THREE.MeshLambertMaterial({map:liveryTex});
 const dark=new THREE.MeshLambertMaterial({color:0x14161c});
 const tire=new THREE.MeshLambertMaterial({color:0x1a1a1a});
 const rim=new THREE.MeshLambertMaterial({color:0x8f96a3});
 const box=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(boxGeo(w,h,d),mat);m.position.set(x,y,z);grp.add(m);return m;};
 box(1.4,0.34,5.6,bodyMat,0,0.36,0);
 const nose=box(0.62,0.26,2.2,bodyMat,0,0.42,3.3);nose.rotation.x=0.06;
 box(2.0,0.09,0.75,bodyMat,0,0.22,4.15);
 box(0.14,0.2,0.6,dark,-0.8,0.32,3.9);box(0.14,0.2,0.6,dark,0.8,0.32,3.9);
 box(0.84,0.44,1.7,dark,0,0.72,0.4);
 const halo=new THREE.Mesh(cachedGeo('halo',()=>new THREE.TorusGeometry(0.5,0.055,6,12,Math.PI)),dark);
 halo.position.set(0,1.06,0.75);halo.rotation.y=Math.PI/2;grp.add(halo);
 box(0.06,0.5,0.06,dark,0,0.85,1.15);
 const helmet=new THREE.Mesh(cachedGeo('helm',()=>new THREE.SphereGeometry(0.26,10,8)),new THREE.MeshLambertMaterial({color:t.c2}));
 helmet.position.set(0,1.02,0.15);grp.add(helmet);
 box(0.5,0.5,2.6,bodyMat,-0.95,0.5,-0.3);box(0.5,0.5,2.6,bodyMat,0.95,0.5,-0.3);
 box(0.62,0.6,1.8,bodyMat,0,0.86,-1.15);
 box(0.3,0.34,0.5,dark,0,1.28,-0.7);
 box(1.5,0.1,0.5,bodyMat,0,1.12,-2.5);
 box(0.09,0.6,0.4,dark,-0.6,0.82,-2.5);box(0.09,0.6,0.4,dark,0.6,0.82,-2.5);
 box(1.3,0.28,0.5,dark,0,0.3,-2.7);
 const wheelG=cachedGeo('wheel',()=>new THREE.CylinderGeometry(0.52,0.52,0.44,12));
 const rimG=cachedGeo('rim',()=>new THREE.CylinderGeometry(0.24,0.24,0.46,8));
 [[-0.95,1.75],[0.95,1.75],[-1.0,-1.85],[1.0,-1.85]].forEach(([wx,wz])=>{
  const w=new THREE.Mesh(wheelG,tire);
  w.rotation.z=Math.PI/2;w.position.set(wx,0.52,wz);
  const r=new THREE.Mesh(rimG,rim);r.rotation.z=Math.PI/2;r.position.copy(w.position);
  grp.add(w);grp.add(r);});
 const sh=new THREE.Mesh(cachedGeo('shadow',()=>new THREE.CircleGeometry(2.6,14)),
  new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.32}));
 sh.rotation.x=-Math.PI/2;sh.position.y=0.02;grp.add(sh);
 grp.userData.bodyMat=bodyMat;
 return grp;}

/* ═/* ═══════════════════ ГОНКА ═══════════════════ */
function makeRacer(td,ti,slot,gridI,isPlayer,li,customImg,ov){
 const t=TEAMS[ti];
 slot=slot||0;
 const mesh=buildCarMesh(ti,li,customImg,ov,slot);
 const gi=(td.N-Math.round((10+gridI*7)/td.step))%td.N;
 const p=td.pts[gi];
 const lat=(gridI%2===0?-2.6:2.6);
 const c={
  ti,slot,gridI,isPlayer,name:t.drivers[slot],team:t.name,num:t.nums[slot],
  x:p.p.x+p.n.x*lat,z:p.p.z+p.n.z*lat,h:Math.atan2(p.t.x,p.t.z),
  v:0,steer:0,si:gi,lat,lap:0,s:0,prog:0,
  lapStart:0,lastLap:0,best:Infinity,finished:false,finTime:0,
  skill:isPlayer?1:Math.min(1.0,0.855+(((ti*5+slot*11)%10)*0.012)+Math.min(0.05,gridI*0.0022)),
  aggr:((ti*7+slot*3)%6)/10,
  tyre:{cp:'M',wear:0},stint2:'S',pitNext:false,pitT:0,
  onGrass:false,wallHit:0,slide:0,
  aiOffset:(Math.random()*2-1)*1.4,aiWobble:Math.random()*10,
  mesh};
 mesh.position.set(c.x,0,c.z);mesh.rotation.y=c.h;
 return c;}
function applyMesh(c,dt){
 c.mesh.position.set(c.x,0,c.z);
 c.mesh.rotation.y=c.h;
 const roll=THREE.MathUtils.clamp(-c.steer*c.v*0.0035,-0.09,0.09);
 c.mesh.rotation.z=roll*(c.isPlayer?1:0.7);}
function raceScore(c,td){return (c.lap-1)*td.total+c.s;}
function carAheadOf(race,td,c){
 let best=null,bg=Infinity;
 const my=raceScore(c,td);
 race.cars.forEach(o=>{
  if(o===c||o.finished)return;
  const g=raceScore(o,td)-my;
  if(g>0.5&&g<bg){bg=g;best=o;}});
 if(best)best.gap=bg/Math.max(20,best.v||20);
 return best;}

/* ═══════════════════ ИГРА ═══════════════════ */
function ApexGame(){
 const td=buildTrackData();
 let scene,camera,renderer,race,player,running=false,paused=false,countT=0,state='menu';
 let camMode=0,camNames=CAMS.map(c=>c.name);
 const free={yaw:0,pitch:0.35,dist:14};
 let rafId=0,lastT=0;
 const $=id=>document.getElementById(id);
 const settings={team:0,driver:0,laps:3,sound:true,livery:0,custom:null,customImg:null,c1:null,c2:null,pat:-1,tyre:'M'};
 try{const sv=localStorage.getItem('apex3d_settings');if(sv)Object.assign(settings,JSON.parse(sv));}catch(e){}
 function saveSettings(){try{localStorage.setItem('apex3d_settings',JSON.stringify(settings));}catch(e){}}

 /* --- рендер --- */
 function initGL(){
  renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xb8d8f2,400,1500);
  camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,0.3,2400);
  const hemi=new THREE.HemisphereLight(0xcfe4ff,0x3f5a33,0.95);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff2dd,1.25);sun.position.set(300,500,150);scene.add(sun);
  buildWorld(scene,td);
  addEventListener('resize',resize);
  resize();}
 function resize(){
  renderer.setSize(innerWidth,innerHeight,false);
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}

 /* --- гонка --- */
 function newRace(){
  if(race)race.cars.forEach(c=>scene.remove(c.mesh));
  if(showCar){scene.remove(showCar);showCar=null;}
  const entries=[];
  TEAMS.forEach((t,ti)=>[0,1].forEach(slot=>{
   const me=(ti===settings.team&&slot===settings.driver);
   entries.push({ti,slot,q:97-Math.random()*3.2-(me?0.7:0)});}));
  entries.sort((a,b)=>a.q-b.q);
  const cars=entries.map((e,gi)=>{
   const me=(e.ti===settings.team&&e.slot===settings.driver);
   const li=me?(settings.pat>=0?settings.pat:TEAMS[e.ti].std):TEAMS[e.ti].std;
   return makeRacer(td,e.ti,e.slot,gi,me,li,me?settings.customImg||null:null,
    me?{c1:settings.c1,c2:settings.c2}:null);});
  cars.forEach(c=>{
   if(!c.isPlayer){
    const r=Math.random(),L=settings.laps;
    c.tyre={cp:L<=3?(r<0.6?'S':'M'):L<=8?(r<0.35?'S':r<0.8?'M':'H'):(r<0.2?'S':r<0.75?'M':'H'),wear:0};
    c.stint2=c.tyre.cp==='S'?'M':(L>5&&Math.random()<0.5?'S':'M');}
   else{c.tyre={cp:settings.tyre||'M',wear:0};c.stint2=settings.tyre==='S'?'M':'S';}});
  cars.forEach(c=>scene.add(c.mesh));
  player=cars.find(c=>c.isPlayer)||cars[0];
  race={cars,sc:0,time:0,finished:0};
  state='count';countT=0;running=true;paused=false;lastLampCount=-1;
  $('countdownLights').classList.remove('hide');
  [...document.querySelectorAll('.lamp')].forEach(l=>l.className='lamp');
  $('hud').classList.remove('hide');
  document.querySelectorAll('.tbtn').forEach(b=>b.classList.remove('hide'));
  ['menu','resMenu','pauseMenu'].forEach(id=>$(id).classList.add('hide'));
  msg('');}
 function updateCount(dt){
  countT+=dt;
  const n=Math.min(5,Math.floor(countT/0.75));
  if(n!==lastLampCount){
   lastLampCount=n;
   [...document.querySelectorAll('.lamp')].forEach((l,i)=>l.className='lamp'+(i<n?' red':''));
   if(n<5)beep(440,0.08);}
  if(countT>=0.75*5+0.9){
   [...document.querySelectorAll('.lamp')].forEach(l=>l.className='lamp off');
   $('countdownLights').classList.add('hide');
   state='run';race.cars.forEach(cc=>cc.lapStart=race.time);
   msg('СТАРТ!');setTimeout(()=>msg(''),1100);
   beep(880,0.4);}}
 function msg(t){const m=$('msg');m.textContent=t;m.style.opacity=t?1:0;}
 let toastTimer=0;
 function toast(t){const m=$('toast');m.textContent=t;m.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>m.style.opacity=0,1800);}

 function requestPit(){
  if(state!=='run'||!player||player.finished||player.pitT>0)return;
  player.pitNext=true;
  toast('🔧 Пит-стоп — заезжай на линию!');}
 function updateRace(dt){
  race.time+=dt;
  if(race.sc>0)race.sc-=dt;
  if(state==='count')updateCount(dt);
  const lock=state==='count';
  race.cars.forEach(c=>{
   if(c.pitT>0){
    c.pitT-=dt;
    c.v=0;
    const pp=td.pts[c.si];
    const tx=pp.p.x+pp.n.x*5.6,tz=pp.p.z+pp.n.z*5.6;
    c.x+=(tx-c.x)*Math.min(1,dt*6);c.z+=(tz-c.z)*Math.min(1,dt*6);
    if(c.pitT<=0){
     c.tyre={cp:c.stint2||'M',wear:0};
     c.pitNext=false;
     if(c.isPlayer)toast('✔ Шины заменены: '+TYRES[c.tyre.cp].label);}
    applyMesh(c,dt);return;}
   let inp;
   if(c.isPlayer){
    inp=lock?{steer:0,throttle:0,brake:1}:inputState();}
   else{
    inp=lock?{steer:0,throttle:0,brake:1}:aiControl(c,td,race);
    c.aiWobble+=dt;
    inp.steer+=Math.sin(c.aiWobble*0.7+c.gridI*2)*0.03;}
   const prevS=c.s;
   stepCar(c,inp,dt,td);
   if(!lock&&c.tyre){
    c.tyre.wear=Math.min(1,c.tyre.wear+(c.v*dt/td.total)*0.12*TYRES[c.tyre.cp].wear*(0.55+c.slide*1.5));
    if(!c.isPlayer&&!c.pitNext&&c.lap>=1&&c.tyre.wear>0.68)c.pitNext=true;}
   c.s=td.pts[c.si].s;
   if(prevS>td.total*0.85&&c.s<td.total*0.15&&!lock){
    c.lap++;
    const lt=race.time-c.lapStart;
    if(c.lap>=2&&c.lapStart>0&&lt>20){
     c.lastLap=lt;
     if(lt<c.best){c.best=lt;if(c.isPlayer)toast('Круг: '+fmt(lt)+' 🏁');}}
    c.lapStart=race.time;
    if(c.pitNext&&!c.finished){
     c.pitT=c.isPlayer?4.2:3.4+Math.random()*1.4;
     c.v=0;
     if(c.isPlayer)toast('🔧 Пит-стоп...');
     applyMesh(c,dt);return;}
    if(c.lap>settings.laps&&!c.finished){
     c.finished=true;c.finTime=race.time;race.finished++;
     if(c.isPlayer){msg('ФИНИШ! P'+(standings().indexOf(c)+1));}
    }}
   applyMesh(c,dt);});
  for(let i=0;i<race.cars.length;i++)for(let j=i+1;j<race.cars.length;j++){
   const a=race.cars[i],b=race.cars[j];
   if(a.pitT>0||b.pitT>0)continue;
   const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;
   if(d2<17.5&&d2>0.0001){
    const d=Math.sqrt(d2),nx=dx/d,nz=dz/d,pen=(4.2-d)/2;
    a.x-=nx*pen;a.z-=nz*pen;b.x+=nx*pen;b.z+=nz*pen;
    const f=0.5*Math.min(a.v,b.v)*0.35;
    a.v*=0.965;b.v*=0.965;
    a.x-=nx*f*dt*30;a.z-=nz*f*dt*30;b.x+=nx*f*dt*30;b.z+=nz*f*dt*30;}}
  if(player.wallHit>0.24&&race.sc<=0&&Math.random()<0.02){race.sc=6;toast('⚠ Проверка трассы — сбросьте темп!');}
  updateHUD();}
 function standings(){
  return race.cars.slice().sort((a,b)=>{
   if(a.finished&&b.finished)return a.finTime-b.finTime;
   if(a.finished)return -1;if(b.finished)return 1;
   return raceScore(b,td)-raceScore(a,td);});}
 function fmt(t){
  if(!isFinite(t))return '—';
  const m=Math.floor(t/60),s=t-m*60;
  return m+':'+s.toFixed(2).padStart(5,'0');}
 /* --- HUD --- */
 function updateHUD(){
  $('hSpeed').querySelector('.v').textContent=Math.round(player.v*3.6);
  $('hSpeed').querySelector('.g').textContent=player.v<0.6?'N':gearOf(player.v);
  $('hLap').innerHTML='Круг <b>'+Math.min(Math.max(player.lap,1),settings.laps)+'/'+settings.laps+'</b> — '+player.name;
  const st=standings();
  const pi=st.indexOf(player);
  $('hPos').querySelector('.p').textContent=pi+1;
  const fl=race.cars.reduce((m,c)=>c.best<m?c.best:m,Infinity);
  $('hTimes').innerHTML='Тек: '+fmt(race.time-player.lapStart)+'<br>Луч: '+fmt(player.best)+'<br>Эталон: '+fmt(fl);
   const ty=player.tyre;
  $('hTyre').innerHTML='<span style="color:'+TYRES[ty.cp].color+'">●</span> '+TYRES[ty.cp].label+' — шина '+Math.round((1-ty.wear)*100)+'%';
  drawMinimap(st);}
 const mmPts=(()=>{
  let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;
  td.pts.forEach(p=>{minx=Math.min(minx,p.p.x);maxx=Math.max(maxx,p.p.x);minz=Math.min(minz,p.p.z);maxz=Math.max(maxz,p.p.z);});
  const sc=Math.min(280/(maxx-minx),200/(maxz-minz));
  return td.pts.filter((p,i)=>i%4===0).map(p=>[20+(p.p.x-minx)*sc+(280-(maxx-minx)*sc)/2,14+(p.p.z-minz)*sc+(200-(maxz-minz)*sc)/2]);})();
 function drawMinimap(st){
  const g=$('minimap').getContext('2d');
  g.clearRect(0,0,300,220);
  g.strokeStyle='#5a6478';g.lineWidth=5;g.lineJoin='round';
  g.beginPath();mmPts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.stroke();
  race.cars.forEach(c=>{
   const q=trackQuery(td,c.x,c.z,c.si);
   const p=mmPts[Math.floor(q.i/4)%mmPts.length];
   g.fillStyle=c.isPlayer?'#ffd12e':TEAMS[c.ti].c1;
   g.beginPath();g.arc(p[0],p[1],c.isPlayer?5:3.5,0,7);g.fill();
   if(c.isPlayer){g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();}});}
 /* --- камеры --- */
 const camPos=new THREE.Vector3(0,5,-10),camLook=new THREE.Vector3();
 let tvStation=0;
 const stations=[];
 (function(){
  for(let s=0;s<td.total;s+=140){
   const i=Math.round(s/td.step)%td.N;
   const p=td.pts[i];
   stations.push({x:p.p.x+p.n.x*22,y:6.5,z:p.p.z+p.n.z*22,i});}})();
 function fwdOf(c){return new THREE.Vector3(Math.sin(c.h),0,Math.cos(c.h));}
 function updateCamera(dt){
  const c=player;
  const mode=CAMS[camMode].id;
  let tp,tl;
  if(mode==='chase'){
   const f=fwdOf(c);
   tp=new THREE.Vector3(c.x,0,c.z).addScaledVector(f,-9.5).add(new THREE.Vector3(0,3.8,0));
   tl=new THREE.Vector3(c.x,1,c.z).addScaledVector(f,6);
   camPos.lerp(tp,1-Math.exp(-dt*5.5));camLook.lerp(tl,1-Math.exp(-dt*8));
  }else if(mode==='onboard'){
   const f=fwdOf(c);
   tp=new THREE.Vector3(c.x,0,c.z).addScaledVector(f,0.2).add(new THREE.Vector3(0,1.15,0));
   tl=tp.clone().addScaledVector(f,25).add(new THREE.Vector3(0,-1.5,0));
   camPos.copy(tp);camLook.lerp(tl,1-Math.exp(-dt*14));
  }else if(mode==='tv'){
   // ближайшая станция впереди по трассе
   let bi=0,bd=Infinity;
   stations.forEach((st,k)=>{
    let d=(st.i-((c.si+30)%td.N)+td.N)%td.N;
    d=d>td.N/2?td.N-d:d;
    const score=d<160?d:d+1000;
    if(score<bd){bd=score;bi=k;}});
   tvStation=bi;
   const st=stations[tvStation];
   tp=new THREE.Vector3(st.x,st.y,st.z);
   tl=new THREE.Vector3(c.x,0.8,c.z);
   camPos.copy(tp);camLook.lerp(tl,1-Math.exp(-dt*10));
  }else if(mode==='heli'){
   tp=new THREE.Vector3(c.x+40,110,c.z+55);
   tl=new THREE.Vector3(c.x,0,c.z);
   camPos.lerp(tp,1-Math.exp(-dt*3));camLook.lerp(tl,1-Math.exp(-dt*4));
  }else{ // free — орбита вокруг игрока
   tp=new THREE.Vector3(
    c.x+Math.sin(free.yaw)*Math.cos(free.pitch)*free.dist,
    1.5+Math.sin(free.pitch)*free.dist,
    c.z+Math.cos(free.yaw)*Math.cos(free.pitch)*free.dist);
   tl=new THREE.Vector3(c.x,0.8,c.z);
   camPos.lerp(tp,1-Math.exp(-dt*10));camLook.lerp(tl,1-Math.exp(-dt*12));}
  camera.position.copy(camPos);
  camera.lookAt(camLook);}
 /* --- ввод --- */
 const keys={};
 const touch={left:false,right:false,gas:false,brake:false};
 function inputState(){
  let steer=0,throttle=0,brake=0;
  if(keys.ArrowLeft||keys.KeyA||touch.left)steer-=1;
  if(keys.ArrowRight||keys.KeyD||touch.right)steer+=1;
  if(keys.ArrowUp||keys.KeyW||touch.gas)throttle=1;
  if(keys.ArrowDown||keys.KeyS||touch.brake)brake=1;
  return {steer,throttle,brake};}
 function bindInput(){
  addEventListener('keydown',e=>{
   keys[e.code]=true;
   if(e.code.startsWith('Digit')){
    const n=+e.code[5]-1;
    if(n>=0&&n<CAMS.length){camMode=n;showCam();}}
   if(e.code==='KeyP')togglePause();
   if(e.code==='KeyR'&&state!=='menu')newRace();
   if(e.code==='KeyX')requestPit();
   if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();});
  addEventListener('keyup',e=>keys[e.code]=false);
  const bind=(id,prop)=>{
   const el=$(id);
   const on=e=>{e.preventDefault();touch[prop]=true;el.classList.add('on');};
   const off=e=>{e.preventDefault();touch[prop]=false;el.classList.remove('on');};
   el.addEventListener('pointerdown',on);
   el.addEventListener('pointerup',off);
   el.addEventListener('pointercancel',off);
   el.addEventListener('pointerleave',off);};
  bind('tLeft','left');bind('tRight','right');bind('tGas','gas');bind('tBrake','brake');
  $('tCam').addEventListener('click',()=>{camMode=(camMode+1)%CAMS.length;showCam();});
  $('tPause').addEventListener('click',togglePause);
  $('tPit').addEventListener('click',requestPit);
  // свободная камера
  let drag=null,pinch=null;
  const cnv=$('c');
  cnv.addEventListener('pointerdown',e=>{
   if(CAMS[camMode].id!=='free')return;
   cnv.setPointerCapture(e.pointerId);
   drag={x:e.clientX,y:e.clientY,ids:[e.pointerId]};});
  cnv.addEventListener('pointermove',e=>{
   if(!drag)return;
   free.yaw-=(e.clientX-drag.x)*0.008;
   free.pitch=THREE.MathUtils.clamp(free.pitch+(e.clientY-drag.y)*0.006,0.06,1.35);
   drag.x=e.clientX;drag.y=e.clientY;});
  cnv.addEventListener('pointerup',()=>drag=null);
  cnv.addEventListener('wheel',e=>{
   if(CAMS[camMode].id!=='free')return;
   e.preventDefault();
   free.dist=THREE.MathUtils.clamp(free.dist*(e.deltaY>0?1.1:0.9),5,60);},{passive:false});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)togglePause();});}
 function showCam(){$('camname').textContent='🎥 '+camNames[camMode];}
 function togglePause(){
  if(state==='menu'||state==='fin')return;
  paused=!paused;
  $('pauseMenu').classList.toggle('hide',!paused);}
 /* --- звук --- */
 let AC=null,eng=null;
 function beep(f,d){
  if(!settings.sound)return;
  try{
   AC=AC||new (window.AudioContext||window.webkitAudioContext)();
   const o=AC.createOscillator(),g=AC.createGain();
   o.frequency.value=f;o.type='sine';
   g.gain.setValueAtTime(0.12,AC.currentTime);
   g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+d);
   o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
 function initAudio(){
  if(!settings.sound)return;
  try{
   AC=AC||new (window.AudioContext||window.webkitAudioContext)();
   eng={};
   eng.o1=AC.createOscillator();eng.o1.type='sawtooth';
   eng.o2=AC.createOscillator();eng.o2.type='square';
   eng.f=AC.createBiquadFilter();eng.f.type='lowpass';eng.f.frequency.value=900;
   eng.g=AC.createGain();eng.g.gain.value=0;
   eng.o1.connect(eng.f);eng.o2.connect(eng.f);eng.f.connect(eng.g);eng.g.connect(AC.destination);
   eng.o1.start();eng.o2.start();}catch(e){}}
 function updateAudio(){
  if(!eng)return;
  const rpm=player.v/VMAX;
  const gear=gearOf(player.v);
  const inGear=rpm*8-(gear-1);
  const f=68+inGear*46+(inputState().throttle*14);
  eng.o1.frequency.setTargetAtTime(f,AC.currentTime,0.03);
  eng.o2.frequency.setTargetAtTime(f/2,AC.currentTime,0.03);
  eng.f.frequency.setTargetAtTime(500+rpm*2600,AC.currentTime,0.05);
  const g=(state==='run'&&!paused)?(0.045+inputState().throttle*0.075+rpm*0.03):0;
  eng.g.gain.setTargetAtTime(g,AC.currentTime,0.08);}
 /* --- меню --- */
 const PALETTE=["#e10600","#ff7a00","#ffd12e","#43b02a","#00b3a4","#1e4fd8","#6a2c91","#e83e8c","#f4f4f5","#9aa3b2","#14213d","#101014"];
 let showCar=null;
 function refreshShowCar(){
  if(!scene)return;
  if(showCar){scene.remove(showCar);showCar=null;}
  const li=settings.pat>=0?settings.pat:TEAMS[settings.team].std;
  const ov={c1:settings.c1||null,c2:settings.c2||null,num:TEAMS[settings.team].nums[settings.driver]};
  showCar=buildCarMesh(settings.team,li,settings.customImg||null,ov,settings.driver);
  const p=td.pts[10];
  showCar.position.set(p.p.x,0,p.p.z);
  showCar.rotation.y=Math.atan2(p.t.x,p.t.z);
  scene.add(showCar);}
 function renderDrv(){
  const dr=$('drvRow');dr.innerHTML='';
  const t=TEAMS[settings.team];
  t.drivers.forEach((nm,slot)=>{
   const b=document.createElement('button');
   b.className='btn small'+(slot===settings.driver?' active':'');
   b.textContent='#'+t.nums[slot]+' '+nm;
   b.onclick=()=>{settings.driver=slot;saveSettings();renderDrv();updateLiveryPrev();};
   dr.appendChild(b);});}
 function renderPatterns(){
  const pr=$('patRow');pr.innerHTML='';
  const mk=(label,idx)=>{
   const b=document.createElement('button');
   b.className='btn small'+(settings.pat===idx?' active':'');
   b.textContent=label;
   b.onclick=()=>{settings.pat=idx;settings.custom=null;settings.customImg=null;saveSettings();renderPatterns();updateLiveryPrev();};
   pr.appendChild(b);};
  mk('Командная',-1);
  LIVERY_NAMES.forEach((n,i)=>mk(n,i));}
 function renderColors(){
  [['c1','colRow1'],['c2','colRow2']].forEach(([key,rid])=>{
   const row=$(rid);row.innerHTML='';
   PALETTE.forEach(col=>{
    const d=document.createElement('div');
    d.className='sw'+(settings[key]===col?' active':'');
    d.style.background=col;
    d.onclick=()=>{settings[key]=(settings[key]===col)?null:col;settings.custom=null;settings.customImg=null;saveSettings();renderColors();updateLiveryPrev();};
    row.appendChild(d);});});}
 function renderTyres(){
  const tr2=$('tyreRow');tr2.innerHTML='';
  ['S','M','H'].forEach(cp=>{
   const b=document.createElement('button');
   b.className='btn small'+(settings.tyre===cp?' active':'');
   b.innerHTML='<span style="color:'+TYRES[cp].color+'">●</span> '+TYRES[cp].label;
   b.onclick=()=>{settings.tyre=cp;saveSettings();renderTyres();};
   tr2.appendChild(b);});}
 function buildMenu(){
  if(settings.custom&&!settings.customImg){
   const im=new Image();
   im.onload=()=>{settings.customImg=im;updateLiveryPrev();};
   im.src=settings.custom;}
  const tr=$('teamRow');
  TEAMS.forEach((t,i)=>{
   const d=document.createElement('div');
   d.className='teamcard'+(i===settings.team?' active':'');
   d.innerHTML='<span class="tdot" style="background:'+t.c1+'"></span>'+t.name;
   d.onclick=()=>{settings.team=i;if(settings.driver>1)settings.driver=0;saveSettings();
    [...tr.children].forEach((el,k)=>el.classList.toggle('active',k===i));
    renderDrv();updateLiveryPrev();};
   tr.appendChild(d);});
  renderDrv();
  renderPatterns();
  renderColors();
  renderTyres();
  const lr=$('lapRow');
  [3,5,8,12].forEach(n=>{
   const b=document.createElement('button');
   b.className='btn small'+(n===settings.laps?' active':'');
   b.textContent=n+' кругов';
   b.onclick=()=>{settings.laps=n;saveSettings();[...lr.children].forEach(el=>el.classList.remove('active'));b.classList.add('active');};
   lr.appendChild(b);});
  const sr=$('sndRow');
  const sb=document.createElement('button');
  sb.className='btn small'+(settings.sound?' active':'');
  sb.textContent=settings.sound?'🔊 Вкл':'🔇 Выкл';
  sb.onclick=()=>{settings.sound=!settings.sound;saveSettings();
   sb.className='btn small'+(settings.sound?' active':'');
   sb.textContent=settings.sound?'🔊 Вкл':'🔇 Выкл';
   if(!settings.sound&&eng){eng.g.gain.value=0;}};
  sr.appendChild(sb);
  updateLiveryPrev();
  $('livNext').onclick=()=>{settings.pat=settings.pat>=5?-1:settings.pat+1;settings.custom=null;settings.customImg=null;saveSettings();renderPatterns();updateLiveryPrev();};
  $('livReset').onclick=()=>{settings.custom=null;settings.customImg=null;settings.pat=-1;settings.c1=null;settings.c2=null;saveSettings();renderPatterns();renderColors();updateLiveryPrev();toast('Ливрея сброшена к командной');};
  $('livFile').addEventListener('change',e=>{
   const f=e.target.files[0];if(!f)return;
   const img=new Image();
   img.onload=()=>{
    const c=cnv(512,256);c.getContext('2d').drawImage(img,0,0,512,256);
    settings.custom=c.toDataURL('image/png');settings.customImg=img;saveSettings();updateLiveryPrev();
    toast('Накладка применена!');};
   img.src=URL.createObjectURL(f);});
  $('btnStart').onclick=start;
  $('btnResume').onclick=togglePause;
  $('btnRestart').onclick=newRace;
  $('btnToMenu').onclick=()=>{paused=false;$('pauseMenu').classList.add('hide');$('menu').classList.remove('hide');state='menu';running=false;updateLiveryPrev();};
  $('btnAgain').onclick=newRace;
  $('btnResMenu').onclick=()=>{$('resMenu').classList.add('hide');$('menu').classList.remove('hide');state='menu';running=false;updateLiveryPrev();};}
 function updateLiveryPrev(){
  const prev=$('livPrev');
  if(settings.custom){prev.style.background='url('+settings.custom+') center/cover';}
  else{
   const li=settings.pat>=0?settings.pat:TEAMS[settings.team].std;
   const ov={num:TEAMS[settings.team].nums[settings.driver]};
   if(settings.c1)ov.c1=settings.c1;
   if(settings.c2)ov.c2=settings.c2;
   prev.style.background='url('+liveryCanvas(settings.team,li,null,ov).toDataURL()+') center/cover';}
  refreshShowCar();}
 function start(){
  if(!renderer)initGL();
  bindInputOnce();
  initAudio();
  $('menu').classList.add('hide');
  free.yaw=0;free.pitch=0.35;free.dist=14;
  newRace();}
 let bindDone=false;
 function bindInputOnce(){if(bindDone)return;bindDone=true;bindInput();}
 /* --- результаты --- */
 function showResults(){
  state='fin';
  const st=standings();
  const pi=st.indexOf(player);
  $('resTitle').textContent=pi===0?'🏆 ПОБЕДА!':'ФИНИШ — P'+(pi+1);
  let rows='<tr><th>#</th><th>Пилот</th><th>Команда</th><th>Лучший круг</th><th>Отставание</th></tr>';
  st.forEach((c,i)=>{
   const gap=i===0?fmt(c.finTime):'+'+((c.finTime||race.time)-st[0].finTime).toFixed(1)+'с';
   rows+='<tr'+(c.isPlayer?' class="me"':'')+'><td>'+(i+1)+'</td><td>#'+c.num+' '+c.name+(c.isPlayer?' (вы)':'')+'</td><td>'+c.team+'</td><td>'+fmt(c.best)+'</td><td>'+(c.finished?gap:'сход/круг')+'</td></tr>';});
  $('resTable').innerHTML=rows;
  $('resMenu').classList.remove('hide');
  if(pi===0)beep(660,0.5);}
 /* --- цикл --- */
 function loop(t){
  rafId=requestAnimationFrame(loop);
  const dt=Math.min(0.05,(t-lastT)/1000||0.016);
  lastT=t;
  if(state==='menu'){
   if(showCar){
    const a=t*0.00022;
    const p=showCar.position;
    camera.position.set(p.x+Math.sin(a)*9,p.y+2.8,p.z+Math.cos(a)*9);
    camera.lookAt(p.x,0.7,p.z);}
   renderer.render(scene,camera);
   return;}
  if(!paused){
   updateRace(dt);
   updateCamera(dt);
   updateAudio();}
  renderer.render(scene,camera);
  if(player.finished&&state==='run'&&!player.finShown){
   player.finShown=true;
   setTimeout(showResults,1400);}}
 /* --- старт --- */
 buildMenu();
 bindInputOnce();
 initGL();
 updateLiveryPrev();
 showCam();
 rafId=requestAnimationFrame(t=>{lastT=t;loop(t);});
 /* экспорт для тестов */
 if(typeof window==='undefined'){
  globalThis.__test={td,buildTrackData,trackQuery,stepCar,aiControl,speedForCurvature,makeRacer,raceScore,TEAMS,CAMS,TYRES};}
}
if(typeof document!=="undefined"){
 ApexGame();
}else{
 globalThis.__test={buildTrackData,trackQuery,stepCar,aiControl,speedForCurvature,raceScore,carAheadOf,makeRacer,TEAMS,CAMS,TYRES,ROAD_HALF,WALL_OFF};
}
