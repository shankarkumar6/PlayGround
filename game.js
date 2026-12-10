import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bd5e7);
scene.fog = new THREE.Fog(0x9bd5e7, 85, 235);
const camera = new THREE.PerspectiveCamera(57, innerWidth/innerHeight, .1, 320);
const hemi = new THREE.HemisphereLight(0xdff6ff, 0x997044, 2.15); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe6bc, 3.2); sun.position.set(-35,60,20); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-85;sun.shadow.camera.right=85;sun.shadow.camera.top=85;sun.shadow.camera.bottom=-85; sun.shadow.bias=-.00015; scene.add(sun);
const mat=(color,rough=.85)=>new THREE.MeshStandardMaterial({color,roughness:rough});
const mats={road:mat(0x42494e),walk:mat(0xd8bc8d),white:mat(0xfff8e9),black:mat(0x171b20),skin:mat(0x9a5837),hair:mat(0x211c18),yellow:mat(0xffbb27),green:mat(0x2d9a69),red:mat(0xe65b47),blue:mat(0x3c7fbb),cream:mat(0xf1dfb8),glass:new THREE.MeshStandardMaterial({color:0x9cdae3,roughness:.22,metalness:.1}),leaf:mat(0x378b4d),leaf2:mat(0x5cae56),trunk:mat(0x775039)};
function box(parent,w,h,d,material,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
function sphere(parent,r,material,x=0,y=0,z=0,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,12,10),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;parent.add(m);return m;}
function cyl(parent,rt,rb,h,material,x=0,y=0,z=0,seg=10){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;}
const ground=box(scene,500,.3,500,mat(0xc9b384),0,-.24,0); ground.receiveShadow=true;
// Main roads and an expanding street grid.
function road(x,z,w,d){box(scene,w,.08,d,mats.road,x,.005,z);}
road(0,0,15,440); road(0,0,440,15);
for(let v=-180;v<=180;v+=60){if(v===0)continue;road(v,0,10,440);road(0,v,440,10);}
function line(x,z,w,d,color=0xe6c767){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.025,d),mat(color));m.position.set(x,.065,z);scene.add(m);}
for(let v=-210;v<=210;v+=60){for(let q=-210;q<=210;q+=8){line(v,q,.12,3,.75?0xe9cb6f:0xe9cb6f);line(q,v,3,.12);}}
// sidewalk grids: broad platforms beside roads
for(let x=-180;x<=180;x+=60)for(let z=-180;z<=180;z+=60){
  box(scene,44,.18,44,mats.walk,x,.08,z);
  if(Math.abs(x)<20&&Math.abs(z)<20)continue;
  createBlock(x,z);
}
function createBlock(cx,cz){
  const palette=[0xffd690,0xeca46e,0xe9d2a0,0x9bc6ae,0xe7a6a0,0xa7c8db,0xd8b4d7,0xf3cb72];
  for(let i=0;i<5;i++){
    const x=cx+(i%3-1)*12+(Math.random()-.5)*3, z=cz+(i<3?-9:9)+(Math.random()-.5)*3;
    const w=7+Math.random()*4,d=7+Math.random()*4,h=5+Math.random()*12;
    const wall=mat(palette[Math.floor(Math.random()*palette.length)]);
    box(scene,w,h,d,wall,x,.17+h/2,z);
    box(scene,w+.4,.38,d+.4,mat(Math.random()>.5?0x9c4c3b:0x485d69),x,.17+h+.19,z);
    const doorMat=mat(0x674832);box(scene,1.3,2.4,.08,doorMat,x,.17+1.2,z-d/2-.055);
    for(let wx=-1;wx<=1;wx++)for(let wy=3;wy<h-1;wy+=3){
      const wm=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.35),new THREE.MeshStandardMaterial({color:Math.random()>.25?0x6da9b2:0xffe29b,roughness:.35,emissive:0x201408}));
      wm.position.set(x+wx*2.15,.17+wy,z-d/2-.065);scene.add(wm);
      box(scene,1.5,.12,.17,mat(0xf4d8ae),x+wx*2.15,.17+wy-.76,z-d/2-.08);
    }
    if(Math.random()>.48){const sign=box(scene,4,.65,.14,mat([0x1c856a,0xc84837,0x244d74,0xdb8d1c][Math.floor(Math.random()*4)]),x,.17+2.9,z-d/2-.18);sign.rotation.y=0;}
  }
  for(let k=0;k<4;k++)tree(cx+(k%2?17:-17),cz+(k<2?17:-17));
}
function tree(x,z){cyl(scene,.25,.38,2.5,mats.trunk,x,1.25,z);sphere(scene,1.7,mats.leaf,x,3.2,z,1.1,1.05,1);sphere(scene,1.2,mats.leaf2,x+.9,3.3,z-.4,1,1,1);}
// Central plaza and recognizable Indian street details.
box(scene,19,.14,19,mat(0xe1bb81),18,.1,18);
for(let i=0;i<4;i++){const x=11+i*4.5;box(scene,3.7,2.5,2.7,mat([0xc84933,0x318668,0xe2a52c,0x4d83ad][i]),x,1.3,19);box(scene,3.5,.22,2.8,mat(0xffd47c),x,2.55,19);}
const chaiSign=box(scene,6,.45,.12,mat(0x1a725f),18,3.2,17.55);chaiSign.userData.label='CUTTING CHAI';
// Simple street lamp posts.
for(let v=-180;v<=180;v+=30){for(const [x,z] of [[8.9,v],[-8.9,v],[v,8.9],[v,-8.9]]){cyl(scene,.08,.11,4.4,mat(0x37434a),x,2.2,z);box(scene,.9,.13,.22,mat(0x3e4a4b),x,4.3,z);sphere(scene,.2,mat(0xffe6a1),x,4.2,z,1,.65,1);}}
// Character built from friendly stylized primitives.
function makeSheru(){const g=new THREE.Group();const body=new THREE.Group();g.add(body);
  cyl(body,.37,.45,1.05,mats.white,0,1.25,0,12);sphere(body,.38,mats.skin,0,2.08,0,1,.94,.9);sphere(body,.39,mats.hair,0,2.33,-.03,1,.4,.95);
  // sunglasses across the face
  box(body,.68,.14,.12,mats.black,0,2.1,.34);box(body,.26,.12,.08,mat(0x20262b,.25),-.19,2.1,.4);box(body,.26,.12,.08,mat(0x20262b,.25),.19,2.1,.4);
  cyl(body,.22,.21,.08,mat(0xd6ac38),0,1.82,.12,10);
  for(const s of [-1,1]){const arm=new THREE.Group();arm.position.set(s*.48,1.55,0);body.add(arm);cyl(arm,.13,.15,.78,mats.white,0,-.35,0,9);sphere(arm,.14,mats.skin,0,-.78,.02);const leg=new THREE.Group();leg.position.set(s*.2,.78,0);g.add(leg);cyl(leg,.17,.2,.77,mat(0xeee7d9),0,-.23,0,9);box(leg,.3,.16,.48,mats.black,0,-.63,.1);g.userData.legs??=[];g.userData.legs.push(leg);}
  g.userData.body=body;return g;}
const sheru=makeSheru();scene.add(sheru);sheru.position.set(1,0,5);
// Cars are drivable with E near them; taxi is the first mission ride.
function makeCar(color=0xe9b933,taxi=false){const root=new THREE.Group();const shell=mat(color,.42);box(root,2.25,.78,4,shell,0,.78,0);box(root,1.8,.72,2.15,mat(0x3e7180,.3),0,1.46,-.25);box(root,1.88,.18,1.85,shell,0,1.88,-.28);
  box(root,1.95,.18,.28,mat(0xfff2d0),0,.73,2.02);for(const s of [-1,1]){box(root,.18,.25,.28,mat(0xffe8a4),s*.9,.94,2.03);box(root,.18,.25,.28,mat(0xe74a3b),s*.9,.94,-2.02);for(const z of [-1.25,1.25]){const wheel=cyl(root,.42,.42,.24,mat(0x20252b),s*1.14,.47,z,12);wheel.rotation.z=Math.PI/2;const hub=cyl(root,.2,.2,.255,mat(0xb8b8b1),s*1.14,.47,z,10);hub.rotation.z=Math.PI/2;}}
  if(taxi){box(root,1.05,.25,.52,mat(0xffd552),0,2.08,-.2);const sign=box(root,.72,.11,.08,mat(0x222a30),0,2.22,-.2);}
  root.userData.wheels=[];root.traverse(o=>{if(o.geometry&&o.geometry.type==='CylinderGeometry'&&o.position.y===.47)root.userData.wheels.push(o)});return root;}
const cars=[];
function placeCar(x,z,yaw,color,taxi=false){const o=makeCar(color,taxi);o.position.set(x,0,z);o.rotation.y=yaw;scene.add(o);cars.push({mesh:o,speed:0,yaw,taxi});return cars[cars.length-1];}
const taxi=placeCar(-5,9,Math.PI/2,0xf0b932,true);placeCar(8,-6,Math.PI,0x4b94c7);placeCar(-16,-7,Math.PI/2,0xe6554e);placeCar(26,3,-Math.PI/2,0x41a575);

function makeWalker(shirt=0x5ea785){const g=new THREE.Group();cyl(g,.28,.34,.82,mat(shirt),0,1.08,0,9);sphere(g,.25,mats.skin,0,1.66,0);sphere(g,.26,mats.hair,0,1.84,-.02,1,.42,.9);for(const s of [-1,1]){cyl(g,.095,.1,.65,mat(shirt),s*.36,1.06,0,7);cyl(g,.12,.14,.67,mat(0x404550),s*.15,.35,0,7);}return g;}
const walkers=[];
for(let i=0;i<20;i++){const colors=[0x4e8daf,0xb85e50,0x67a269,0x985e9c,0xe2aa3a];const npc=makeWalker(colors[i%colors.length]);npc.position.set((Math.random()-.5)*95,0,(Math.random()-.5)*95);if(Math.abs(npc.position.x)<13)npc.position.x+=17;if(Math.abs(npc.position.z)<13)npc.position.z-=19;scene.add(npc);walkers.push({mesh:npc,phase:Math.random()*6.28,dir:Math.random()*6.28,speed:.65+Math.random()*.45});}
const motuGroup=new THREE.Group();scene.add(motuGroup);motuGroup.position.set(13,0,14);motuGroup.rotation.y=-Math.PI/3;
new GLTFLoader().load('public/assets/motu.glb',gltf=>{const model=gltf.scene;model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model);const size=bounds.getSize(new THREE.Vector3());const scale=2.65/Math.max(size.y,.01);model.scale.setScalar(scale);model.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(model);model.position.y-=b.min.y;motuGroup.add(model);},undefined,e=>console.warn('Motu model unavailable',e));
const patlu=makeWalker(0x32a4a0);patlu.scale.set(.86,1.1,.86);patlu.position.set(20,0,13);scene.add(patlu);
function createMarker(color=0xffbc39){const group=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.11,8,32),new THREE.MeshBasicMaterial({color}));ring.rotation.x=Math.PI/2;ring.position.y=.12;group.add(ring);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.38,3,16,1,true),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,side:THREE.DoubleSide}));beam.position.y=1.7;group.add(beam);const top=new THREE.Mesh(new THREE.OctahedronGeometry(.32,0),new THREE.MeshBasicMaterial({color}));top.position.y=3.55;group.add(top);scene.add(group);return group;}
const marker=createMarker();
const missions=[
 {name:'A FRIEND IN NEED',desc:'Find Motu near the chai stall',target:'MOTU',start:{x:13,z:14},reward:500,step:'Talk to Motu',next:'Motu needs his lunch parcel. Pick it up at the food cart.',type:'talk'},
 {name:'CHAI, PARCEL & DOSTI',desc:'Pick up Motu’s parcel at the food cart',target:'FOOD CART',start:{x:15,z:19},reward:350,step:'Collect the food parcel',next:'Parcel secured! Drop it off at Motu’s home.',type:'pickup'},
 {name:'DELIVERY DOST',desc:'Deliver the parcel to Motu',target:'MOTU',start:{x:13,z:14},reward:650,step:'Deliver to Motu',next:'Motu is smiling again. One last favour: drive the taxi!',type:'deliver'},
 {name:'MUMBAI TAXI RUN',desc:'Get in the yellow taxi',target:'TAXI',start:{x:-5,z:9},reward:900,step:'Hop into the taxi',destination:{x:66,z:-28},next:'You did it! Mumbai’s finest taxi bhai!',type:'taxi-enter'},

];
let missionIndex=0,missionPhase=0,hasParcel=false,money=1250,activeCar=null,dialogueOpen=false,gamePaused=false;
const $=s=>document.querySelector(s), missionCard=$('#mission-card');
function currentMission(){return missions[missionIndex]||null;}
function setMission(){const m=currentMission();const number=$('.mission-num');if(!m){$('#mission-title').textContent='MUMBAI’S FINEST';$('#mission-desc').textContent='All missions complete. The city is yours!';$('#mission-step').textContent='CITY LEGEND';$('#mission-reward').textContent=`₹ ${missions.reduce((sum,item)=>sum+item.reward,0).toLocaleString('en-IN')} EARNED`;number.textContent=`${missions.length} / ${missions.length}`;$('#mission-progress').style.width='100%';marker.visible=false;return;}
 number.textContent=`${String(missionIndex+1).padStart(2,'0')} / ${String(missions.length).padStart(2,'0')}`;$('#mission-title').textContent=m.name;$('#mission-desc').textContent=m.type==='taxi-enter'&&missionPhase?'Drive the taxi to Dadar Station':m.desc;$('#mission-step').textContent=m.type==='taxi-enter'?`${missionPhase?1:0} / 2 OBJECTIVES`:'0 / 1 OBJECTIVE';$('#mission-progress').style.width=`${m.type==='taxi-enter'&&missionPhase?50:0}%`;$('#mission-reward').textContent=`+ ₹${m.reward}`;marker.visible=true;const target=m.type==='taxi-enter'&&missionPhase?m.destination:m.start;marker.position.set(target.x,0,target.z);}
setMission();
function toast(text){
const t=$('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2100);}
function showDialogue(name,text,avatar='👨🏽'){dialogueOpen=true;$('#dialogue-name').textContent=name;$('#dialogue-text').textContent=text;$('#dialogue-avatar').textContent=avatar;$('#dialogue').classList.remove('hidden');}
function closeDialogue(){$('#dialogue').classList.add('hidden');dialogueOpen=false;}
function completeMission(){const m=currentMission();if(!m)return;money+=m.reward;$('#money').textContent=`₹ ${money.toLocaleString('en-IN')}`;$('#mission-progress').style.width='100%';$('#modal-title').textContent=m.name;$('#modal-desc').textContent=m.next;$('#mission-modal .modal-reward').textContent=`+ ₹${m.reward}`;$('#mission-modal').classList.remove('hidden');}
function continueMission(){const m=currentMission();if(!m)return;$('#mission-modal').classList.add('hidden');if(m.type==='pickup')hasParcel=true;if(m.type==='deliver')hasParcel=false;missionIndex++;missionPhase=0;setMission();const n=currentMission();if(n)toast(`NEW MISSION  •  ${n.name}`);else toast('MUMBAI IS YOURS, SHERU BHAI!');}

const keys={};let joy={x:0,y:0};let jumpVelocity=0,onGround=true,punchTime=0,playerYaw=0;
const player={speed:5.2};
function doJump(){if(onGround&&!activeCar){jumpVelocity=7.6;onGround=false;}}
function nearestInteract(){const p=activeCar?activeCar.mesh.position:sheru.position;const d=(x,z)=>Math.hypot(p.x-x,p.z-z);const m=currentMission();if(m&&m.type==='talk'&&missionPhase===0&&d(m.start.x,m.start.z)<4)return{kind:'motu',dist:d(m.start.x,m.start.z)};
 if(m&&m.type==='pickup'&&d(15,19)<3.8)return{kind:'pickup',dist:d(15,19)};
 if(m&&m.type==='deliver'&&d(13,14)<4)return{kind:'deliver',dist:d(13,14)};
 const motuDist=d(13,14),patluDist=d(20,13);if(motuDist<3.2)return{kind:'motu-chat',dist:motuDist};if(patluDist<3.2)return{kind:'patlu',dist:patluDist};
 const near=cars.map(c=>({kind:'car',car:c,dist:p.distanceTo(c.mesh.position)})).sort((a,b)=>a.dist-b.dist)[0];if(near&&near.dist<4)return near;
 return null;}
function interact(){if(dialogueOpen){closeDialogue();return;}const near=nearestInteract();const m=currentMission();if(!near){toast('Nothing nearby to interact with, bhai!');return;}
 if(near.kind==='car'){if(activeCar){sheru.position.copy(activeCar.mesh.position);sheru.position.add(new THREE.Vector3(-Math.sin(activeCar.yaw)*2,0,Math.cos(activeCar.yaw)*2));sheru.visible=true;activeCar=null;toast('Back on your feet!');}
 else{activeCar=near.car;sheru.visible=false;activeCar.speed=0;toast('Ride safe, Sheru bhai!');if(m?.type==='taxi-enter'&&near.car.taxi&&!missionPhase){missionPhase=1;setMission();toast('DESTINATION MARKED  •  DADAR STATION');}}return;}
 if(near.kind==='motu'||near.kind==='motu-chat'){showDialogue('MOTU',m?.type==='talk'?'Sheru bhai! My lunch parcel got lost. Can you help me find it?':'Arre Sheru bhai! Aaj toh full hero lag rahe ho!','👨🏽');if(m?.type==='talk'){setTimeout(()=>{if(dialogueOpen){closeDialogue();completeMission();}},2200);}return;}
 if(near.kind==='patlu'){showDialogue('PATLU','Motu ko dhoondh rahe ho? Chai stall ke paas hi hoga!','🙂');return;}
 if(near.kind==='pickup'){showDialogue('FOOD VENDOR','Parcel for Motu? Garma-garam! Sambhaal ke le jaana.','🥡');setTimeout(()=>{if(dialogueOpen){closeDialogue();completeMission();}},1400);return;}
 if(near.kind==='deliver'){if(hasParcel){showDialogue('MOTU','Wah bhai! My lunch! You are the best.','😋');setTimeout(()=>{if(dialogueOpen){closeDialogue();completeMission();}},1500);}else toast('Pehle parcel toh le aao, bhai!');}}
function doPunch(){if(activeCar){toast('Jump out first to throw hands!');return;}punchTime=.38;const body=sheru.userData.body;body.rotation.x=-.35;setTimeout(()=>body.rotation.x=0,250);toast('HYA!');}
function promptUpdate(){const prompt=$('#interact-prompt'),label=$('#prompt-label'),near=nearestInteract();if(!near){prompt.classList.add('hidden');return;}let text=near.kind==='car'?(activeCar?'EXIT VEHICLE':'ENTER VEHICLE'):near.kind==='patlu'?'TALK TO PATLU':near.kind==='pickup'?'PICK UP PARCEL':near.kind==='deliver'?'DELIVER PARCEL':'TALK TO MOTU';if(activeCar)text='PRESS E TO EXIT';label.textContent=text;prompt.classList.remove('hidden');}

const joyEl=$('#joystick'),knob=$('#joy-knob');let joyPointer=null;
function joyMove(e){const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=31,l=Math.hypot(dx,dy);if(l>max){dx*=max/l;dy*=max/l;}joy.x=dx/max;joy.y=-dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;}
joyEl.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joyEl.setPointerCapture(e.pointerId);joyMove(e);});joyEl.addEventListener('pointermove',e=>{if(joyPointer===e.pointerId)joyMove(e);});function resetJoy(){joyPointer=null;joy={x:0,y:0};knob.style.transform='translate(0,0)';}joyEl.addEventListener('pointerup',resetJoy);joyEl.addEventListener('pointercancel',resetJoy);
document.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==='KeyE')interact();if(e.code==='Space')doJump();if(e.code==='KeyF')doPunch();if(e.code==='Escape')togglePause();});document.addEventListener('keyup',e=>keys[e.code]=false);
$('#jump-btn').addEventListener('pointerdown',e=>{e.preventDefault();doJump();});$('#punch-btn').addEventListener('pointerdown',e=>{e.preventDefault();doPunch();});$('#enter-btn').addEventListener('pointerdown',e=>{e.preventDefault();interact();});$('#dialogue-close').onclick=closeDialogue;$('#modal-continue').onclick=continueMission;$('#pause-btn').onclick=()=>togglePause();$('#resume-btn').onclick=()=>togglePause();
function togglePause(){gamePaused=!gamePaused;$('#pause-overlay').classList.toggle('hidden',!gamePaused);}
$('#map-toggle').onclick=()=>$('#map-wrap').classList.toggle('hidden');
// Food cart, bunting and a few small street props give the plaza its local character.
const cart=new THREE.Group();cart.position.set(15,0,20.5);scene.add(cart);box(cart,2.4,.95,1.3,mat(0xc9583c),0,.68,0);box(cart,2.65,.17,1.5,mat(0xf6c84f),0,1.3,0);for(const x of [-1,1])cyl(cart,.08,.08,1.7,mat(0x584b3d),x*1.1,.9,0,8);box(cart,2.3,.65,.08,mat(0xe4a24c),0,1.75,0);box(cart,.6,.23,.09,mat(0x267558),0,2.12,.01);
for(let i=0;i<6;i++){const bunting=new THREE.Mesh(new THREE.ConeGeometry(.12,.2,3),mat([0xed5944,0xffd24b,0x378b63][i%3]));bunting.rotation.z=Math.PI; bunting.position.set(11+i*2.6,3.8,20.5);scene.add(bunting);}
// Tiny road islands with palms, planters and a temple roof in the distance.
for(let i=0;i<8;i++){const x=-40+i*12;box(scene,3,.32,1.5,mat(0x789354),x,.22,7.7);for(const s of [-.65,.65])sphere(scene,.5,mats.leaf2,x+s,.7,7.7,.8,1,.8);}
for(let i=0;i<5;i++){const y=9+i*1.1;const arch=box(scene,5,.22,.35,mat(0xd0784a),88,y,-65);arch.position.y=y;}

const mapCanvas=$('#minimap'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){const w=mapCanvas.width,h=mapCanvas.height,cx=w/2,cy=h/2,scale=1.05,p=activeCar?activeCar.mesh.position:sheru.position;mapCtx.clearRect(0,0,w,h);mapCtx.fillStyle='#15394b';mapCtx.fillRect(0,0,w,h);mapCtx.save();mapCtx.translate(cx-p.x*scale,cy-p.z*scale);
 mapCtx.fillStyle='#515c5b';for(let v=-240;v<=240;v+=60){mapCtx.fillRect(v-4,-260,8,520);mapCtx.fillRect(-260,v-4,520,8);}
 mapCtx.fillStyle='#a5a080';for(let x=-210;x<=210;x+=60)for(let z=-210;z<=210;z+=60)mapCtx.fillRect(x-25,z-25,50,50);
 const m=currentMission();if(m){const target=m.type==='taxi-enter'&&missionPhase?m.destination:m.start;mapCtx.fillStyle='#ffbd3e';mapCtx.beginPath();mapCtx.arc(target.x,target.z,4.2,0,Math.PI*2);mapCtx.fill();}
 for(const c of cars){mapCtx.fillStyle=c.taxi?'#f5c335':'#65a8cf';mapCtx.fillRect(c.mesh.position.x-2,c.mesh.position.z-1,4,2);}
 mapCtx.restore();mapCtx.fillStyle='#fff';mapCtx.beginPath();mapCtx.arc(cx,cy,4,0,Math.PI*2);mapCtx.fill();mapCtx.strokeStyle='#ffbe42';mapCtx.lineWidth=2;mapCtx.stroke();mapCtx.strokeStyle='#fff';mapCtx.beginPath();mapCtx.moveTo(cx,cy-5);mapCtx.lineTo(cx+4,cy+4);mapCtx.lineTo(cx,cy+2);mapCtx.lineTo(cx-4,cy+4);mapCtx.closePath();mapCtx.fillStyle='#ffbf47';mapCtx.fill();}
const cameraTarget=new THREE.Vector3(),desiredCamera=new THREE.Vector3(),clock=new THREE.Clock();let elapsed=0;
function update(dt){elapsed+=dt;if(gamePaused||!$('#mission-modal').classList.contains('hidden')||dialogueOpen)return;
 let ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;let iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy.y;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}
 if(activeCar){const car=activeCar,acc=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy.y;const steer=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;car.speed+=acc*11*dt;car.speed*=Math.pow(.985,dt*60);car.speed=THREE.MathUtils.clamp(car.speed,-7,16);car.yaw-=steer*dt*Math.min(Math.abs(car.speed)*.075,.9)*Math.sign(car.speed||1);car.mesh.rotation.y=car.yaw;car.mesh.position.x+=Math.sin(car.yaw)*car.speed*dt;car.mesh.position.z+=Math.cos(car.yaw)*car.speed*dt;car.mesh.position.x=THREE.MathUtils.clamp(car.mesh.position.x,-215,215);car.mesh.position.z=THREE.MathUtils.clamp(car.mesh.position.z,-215,215);for(const wheel of car.mesh.userData.wheels)wheel.rotation.x=car.speed*dt*1.8;
 }else if(il>.03){const velocity=keys.ShiftLeft||keys.ShiftRight?8.3:5.2;sheru.position.x+=ix*velocity*dt;sheru.position.z+=iz*velocity*dt;playerYaw=Math.atan2(ix,iz);sheru.rotation.y=playerYaw;for(let i=0;i<sheru.userData.legs.length;i++)sheru.userData.legs[i].rotation.x=Math.sin(elapsed*12+i*Math.PI)*.52;}else{for(const leg of sheru.userData.legs)leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,0,8,dt);}
 if(!activeCar){sheru.position.x=THREE.MathUtils.clamp(sheru.position.x,-215,215);sheru.position.z=THREE.MathUtils.clamp(sheru.position.z,-215,215);if(!onGround){jumpVelocity-=19*dt;sheru.position.y+=jumpVelocity*dt;if(sheru.position.y<=0){sheru.position.y=0;jumpVelocity=0;onGround=true;}}sheru.userData.body.position.y=onGround&&il>.03?Math.abs(Math.sin(elapsed*12))*.07:0;}
 for(const w of walkers){w.phase+=dt*w.speed;w.mesh.position.x+=Math.sin(w.dir)*w.speed*dt;w.mesh.position.z+=Math.cos(w.dir)*w.speed*dt;if(Math.abs(w.mesh.position.x)>55||Math.abs(w.mesh.position.z)>55)w.dir+=Math.PI;w.mesh.rotation.y=w.dir;w.mesh.position.y=Math.abs(Math.sin(w.phase*5))*.025;}
 marker.visible=!!currentMission();marker.position.y=.12+Math.sin(elapsed*2.8)*.12;marker.children[2].rotation.y=elapsed*1.2;
 const focus=activeCar?activeCar.mesh.position:sheru.position;cameraTarget.set(focus.x,2.2+focus.y,focus.z);const yaw=activeCar?activeCar.yaw:playerYaw;desiredCamera.set(focus.x-Math.sin(yaw)*10,focus.y+6.1,focus.z-Math.cos(yaw)*10);camera.position.lerp(desiredCamera,1-Math.exp(-4.2*dt));camera.lookAt(cameraTarget);
 const m=currentMission();if(m?.type==='taxi-enter'&&missionPhase===1&&activeCar?.taxi&&activeCar.mesh.position.distanceTo(new THREE.Vector3(m.destination.x,0,m.destination.z))<8){missionPhase=2;$('#mission-step').textContent='2 / 2 OBJECTIVES';$('#mission-progress').style.width='100%';completeMission();}
 promptUpdate();$('#location-name').textContent=focus.x>50?'DADAR STATION':(focus.x< -40?'MARINE DRIVE':Math.abs(focus.x)<25&&Math.abs(focus.z)<25?'CHOWPATTY CROSSING':'GIRGAUM LANE');
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);drawMap();renderer.render(scene,camera);}
animate();setTimeout(()=>$('#loading').classList.add('done'),1200);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
