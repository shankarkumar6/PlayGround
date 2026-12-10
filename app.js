(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const screens = ['welcomeScreen','pauseScreen','endScreen','garageScreen','mapsScreen'].map($);
  const controls = {gas:false,brake:false,tiltLeft:false,tiltRight:false};
  const vehicles = [
    {id:'jeep',name:'Sheru Jeep',emoji:'🚙',cost:0,speed:1,grip:1},
    {id:'bike',name:'Desi Bike',emoji:'🏍️',cost:180,speed:1.16,grip:.82},
    {id:'tractor',name:'Kisan Tractor',emoji:'🚜',cost:360,speed:.83,grip:1.2},
    {id:'monster',name:'Monster Truck',emoji:'🛻',cost:700,speed:1.12,grip:1.08}
  ];
  const maps = [
    {id:'village',name:'Village',emoji:'🏡',cost:0,tag:'VILLAGE RUN'},
    {id:'desert',name:'Desert',emoji:'🌵',cost:120,tag:'DESERT DASH'},
    {id:'snow',name:'Snow',emoji:'❄️',cost:260,tag:'SNOWY SUMMIT'},
    {id:'city',name:'City',emoji:'🌆',cost:480,tag:'CITY SPRINT'}
  ];
  const saved = JSON.parse(localStorage.getItem('sheruSave') || '{}');
  const state = {
    money: saved.money || 0, best: saved.best || 0,
    ownedVehicles: saved.ownedVehicles || ['jeep'], ownedMaps: saved.ownedMaps || ['village'],
    vehicle: saved.vehicle || 'jeep', map: saved.map || 'village', running:false, paused:false, ended:false,
    width:0,height:0,dpr:1,time:0,camera:0,distance:0,runCoins:0,fuel:100,
    x:0,y:0,vx:0,vy:0,angle:0,omega:0,airTime:0,flippedFor:0,scoreDistance:0,
    sound:true,lastTime:0,toastTimer:0,particles:[],
  };
  const vehicle = () => vehicles.find(v => v.id===state.vehicle) || vehicles[0];
  const mapData = () => maps.find(m => m.id===state.map) || maps[0];
  function save(){ localStorage.setItem('sheruSave',JSON.stringify({money:state.money,best:state.best,ownedVehicles:state.ownedVehicles,ownedMaps:state.ownedMaps,vehicle:state.vehicle,map:state.map})); }
  function showScreen(target){ screens.forEach(s=>s.hidden=s!==target); }
  function toast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),1900);}
  function updateTop(){ $('moneyValue').textContent=state.money; $('bestValue').textContent=`${state.best} m`; $('fuelValue').textContent=`${Math.ceil(state.fuel)}%`; $('fuelFill').style.width=`${Math.max(0,state.fuel)}%`; $('fuelFill').style.background=state.fuel<25?'#ef6650':'#79c846'; }
  function setScreen(name){ const target=$(name);showScreen(target); }
  function resize(){const r=canvas.getBoundingClientRect();state.dpr=Math.min(window.devicePixelRatio||1,2);state.width=r.width;state.height=r.height;canvas.width=Math.round(r.width*state.dpr);canvas.height=Math.round(r.height*state.dpr);ctx.setTransform(state.dpr,0,0,state.dpr,0,0);}
  window.addEventListener('resize',resize); resize();
  function terrain(x){
    const base=state.height*.77;
    return base + Math.sin(x*.006+1.1)*34 + Math.sin(x*.014+.7)*19 + Math.sin(x*.027)*7 + Math.sin(x*.0017)*24;
  }
  function colorSet(){return {village:['#8bd6e8','#5bb9bd','#8cce76','#5a9e54'],desert:['#f6c37c','#e89960','#dbb467','#b9864d'],snow:['#a8dcea','#8ac5d1','#e6f4f2','#93b9bd'],city:['#a7dafa','#6ca9d4','#a1bdb1','#718c84']}[state.map]||['#8bd6e8','#5bb9bd','#8cce76','#5a9e54'];}
  function drawBackground(){
    const w=state.width,h=state.height, colors=colorSet();
    const sky=ctx.createLinearGradient(0,0,0,h*.8);sky.addColorStop(0,colors[0]);sky.addColorStop(1,'#e1f4d0');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    // warm sun and soft clouds
    ctx.fillStyle=state.map==='snow'?'#fff5cf':'#ffe99a';ctx.beginPath();ctx.arc(w*.79,h*.2,35,0,Math.PI*2);ctx.fill();
    for(let i=0;i<5;i++){const x=((i*247-state.camera*.12)%(w+160)+w+160)%(w+160)-70;const y=h*(.12+(i%3)*.07);drawCloud(x,y, .75+(i%2)*.25);}
    // distant rounded hills
    ctx.fillStyle=colors[1];ctx.beginPath();ctx.moveTo(0,h*.61);for(let x=0;x<=w+10;x+=12)ctx.lineTo(x,h*.55+Math.sin((x+state.camera*.19)*.004)*40+Math.sin(x*.009)*13);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    ctx.fillStyle=state.map==='snow'?'#e7f2eb':'#7fc886';ctx.beginPath();ctx.moveTo(0,h*.68);for(let x=0;x<=w+10;x+=12)ctx.lineTo(x,h*.64+Math.sin((x+state.camera*.3)*.005+2)*32+Math.sin(x*.013)*10);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
    if(state.map==='village') drawVillage(w,h); else if(state.map==='desert') drawDesert(w,h); else if(state.map==='snow') drawSnow(w,h); else drawCity(w,h);
  }
  function drawCloud(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#fff9e6aa';ctx.beginPath();ctx.ellipse(0,7,32,12,0,0,Math.PI*2);ctx.ellipse(-16,3,14,13,0,0,Math.PI*2);ctx.ellipse(1,-5,18,19,0,0,Math.PI*2);ctx.ellipse(20,5,16,12,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  function drawVillage(w,h){
    for(let i=0;i<7;i++){const x=((i*210-state.camera*.42)%(w+250)+w+250)%(w+250)-90;const y=h*.56+(i%3)*23;drawTree(x,y,.76+(i%3)*.15);if(i%2===0)drawHouse(x+65,y+22,.7+(i%3)*.12);}
    // tiny birds
    ctx.strokeStyle='#496b6d88';ctx.lineWidth=2;for(let i=0;i<3;i++){let x=((i*95-state.camera*.6)%(w+50)+w+50)%(w+50);let y=h*.3+i*11;ctx.beginPath();ctx.arc(x,y,7,Math.PI,Math.PI*1.7);ctx.arc(x+14,y,7,Math.PI*1.3,Math.PI*2);ctx.stroke();}
  }
  function drawTree(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#96633e';ctx.fillRect(-6,-43,12,48);ctx.fillStyle='#51a866';ctx.beginPath();ctx.arc(0,-54,23,0,Math.PI*2);ctx.arc(-17,-44,16,0,Math.PI*2);ctx.arc(16,-44,16,0,Math.PI*2);ctx.fill();ctx.fillStyle='#80ca6b';ctx.beginPath();ctx.arc(-7,-64,10,0,Math.PI*2);ctx.fill();ctx.restore();}
  function drawHouse(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#f3bd71';ctx.fillRect(-28,-37,56,40);ctx.fillStyle='#ce6952';ctx.beginPath();ctx.moveTo(-34,-37);ctx.lineTo(0,-62);ctx.lineTo(34,-37);ctx.closePath();ctx.fill();ctx.fillStyle='#754d3b';ctx.fillRect(-8,-20,16,23);ctx.fillStyle='#a5d7d1';ctx.fillRect(-23,-28,10,10);ctx.fillRect(13,-28,10,10);ctx.restore();}
  function drawDesert(w,h){for(let i=0;i<8;i++){const x=((i*165-state.camera*.4)%(w+100)+w+100)%(w+100)-30;let y=h*.65+(i%2)*24;ctx.fillStyle=i%2?'#68a768':'#779f5f';ctx.fillRect(x-4,y-22,8,27);ctx.fillRect(x-13,y-17,9,6);ctx.fillRect(x+4,y-14,10,6);}}
  function drawSnow(w,h){for(let i=0;i<8;i++){let x=((i*187-state.camera*.44)%(w+100)+w+100)%(w+100)-20,y=h*.61+(i%3)*13;ctx.fillStyle='#567c7d';ctx.beginPath();ctx.moveTo(x-25,y);ctx.lineTo(x,y-65-(i%2)*25);ctx.lineTo(x+27,y);ctx.fill();ctx.fillStyle='#fff9e9';ctx.beginPath();ctx.moveTo(x,y-65-(i%2)*25);ctx.lineTo(x-10,y-35-(i%2)*12);ctx.lineTo(x+3,y-40);ctx.lineTo(x+10,y-22);ctx.fill();}}
  function drawCity(w,h){for(let i=0;i<9;i++){let x=((i*115-state.camera*.35)%(w+100)+w+100)%(w+100)-35,ht=45+(i*37%75);ctx.fillStyle=['#e78a67','#617d9a','#dbb36d','#8199a4'][i%4];ctx.fillRect(x,h*.67-ht,52,ht);ctx.fillStyle='#ffe79c';for(let yy=h*.67-ht+12;yy<h*.65;yy+=18)for(let xx=x+9;xx<x+48;xx+=18)ctx.fillRect(xx,yy,7,8);}}
  function drawGround(){
    const w=state.width,h=state.height, c=colorSet();
    ctx.beginPath();ctx.moveTo(0,h);for(let sx=-10;sx<=w+10;sx+=6)ctx.lineTo(sx,terrain(sx+state.camera));ctx.lineTo(w,h);ctx.closePath();
    const dirt=ctx.createLinearGradient(0,h*.68,0,h);dirt.addColorStop(0,c[2]);dirt.addColorStop(.14,c[3]);dirt.addColorStop(1,state.map==='snow'?'#dce9df':'#8c6245');ctx.fillStyle=dirt;ctx.fill();
    ctx.beginPath();for(let sx=-8;sx<=w+8;sx+=6){let y=terrain(sx+state.camera);if(sx===-8)ctx.moveTo(sx,y);else ctx.lineTo(sx,y);}ctx.lineWidth=7;ctx.lineCap='round';ctx.strokeStyle=state.map==='snow'?'#f8fff4':'#52985b';ctx.stroke();
    ctx.beginPath();for(let sx=-8;sx<=w+8;sx+=8){let y=terrain(sx+state.camera)+8;if(sx===-8)ctx.moveTo(sx,y);else ctx.lineTo(sx,y);}ctx.strokeStyle='#e6ba76';ctx.lineWidth=3;ctx.stroke();
  }
  function pickupInfo(i){const x=430+i*265;return {x,type:i%8===6?'fuel':'coin',y:terrain(x)-(i%8===6?93:74+(i%3)*16)};}
  function drawPickups(){
    const start=Math.max(0,Math.floor((state.camera-600-430)/265)),end=Math.ceil((state.camera+state.width+650-430)/265);
    for(let i=start;i<=end;i++){if(i<0)continue;const p=pickupInfo(i);if(p.x<state.camera-50)continue;const sx=p.x-state.camera, bob=Math.sin(state.time*3+i)*3;ctx.save();ctx.translate(sx,p.y+bob);if(p.type==='fuel'){
      ctx.shadowColor='#172b3266';ctx.shadowBlur=8;ctx.fillStyle='#f9f1d8';roundRect(-12,-17,24,34,6);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#e85b46';roundRect(-9,-12,18,24,3);ctx.fill();ctx.fillStyle='#fff0c8';ctx.fillRect(-3,-21,8,7);ctx.fillStyle='#fff5db';ctx.font='bold 11px Nunito';ctx.textAlign='center';ctx.fillText('F',0,4);
    }else{
      ctx.shadowColor='#4b4d2e66';ctx.shadowBlur=7;ctx.fillStyle='#ffd451';ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#f39a37';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#fff4a8';ctx.beginPath();ctx.arc(-4,-5,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#b97823';ctx.font='900 14px Baloo 2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('₹',0,1);
    }ctx.restore();}
  }
  function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
  function drawWheel(x,y,r){ctx.fillStyle='#29343b';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#53616a';ctx.beginPath();ctx.arc(x,y,r*.58,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d9ded6';ctx.beginPath();ctx.arc(x,y,r*.22,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#d5dad3';ctx.lineWidth=2;for(let i=0;i<4;i++){let a=i*Math.PI/2;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.25,y+Math.sin(a)*r*.25);ctx.lineTo(x+Math.cos(a)*r*.49,y+Math.sin(a)*r*.49);ctx.stroke();}}
  function drawJeep(){
    const sx=state.x-state.camera, sy=state.y, bike=state.vehicle==='bike', tractor=state.vehicle==='tractor', monster=state.vehicle==='monster';
    ctx.save();ctx.translate(sx,sy);ctx.rotate(state.angle);
    if(bike){
      drawWheel(-26,12,10);drawWheel(26,12,10);ctx.strokeStyle='#d63e32';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-26,10);ctx.lineTo(-8,-1);ctx.lineTo(9,10);ctx.lineTo(26,10);ctx.moveTo(-8,-1);ctx.lineTo(3,-11);ctx.lineTo(14,-7);ctx.stroke();ctx.fillStyle='#f0523d';roundRect(-5,-16,20,7,4);ctx.fill();ctx.fillStyle='#394955';ctx.beginPath();ctx.arc(5,-23,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#efb27b';ctx.beginPath();ctx.arc(6,-23,5,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e34f42';ctx.beginPath();ctx.arc(5,-28,8,Math.PI,Math.PI*2);ctx.fill();
    }else if(tractor){
      drawWheel(-28,12,17);drawWheel(25,10,10);ctx.fillStyle='#4b9d4c';roundRect(-33,-17,49,26,6);ctx.fill();ctx.fillStyle='#75c556';roundRect(-8,-32,23,22,4);ctx.fill();ctx.fillStyle='#d9f0e2';ctx.fillRect(-4,-28,13,13);ctx.fillStyle='#4b9d4c';ctx.fillRect(-1,-41,5,11);ctx.fillStyle='#f5cb4e';ctx.fillRect(13,-8,5,5);
    }else{
      const wr=monster?19:14;drawWheel(-29,13,wr);drawWheel(30,13,wr);
      ctx.fillStyle=monster?'#4b91d2':'#df493b';roundRect(-44,-16,monster?88:82,31,9);ctx.fill();
      ctx.fillStyle=monster?'#3981bf':'#c83731';ctx.fillRect(-40,5,76,6);
      ctx.fillStyle='#f7f0d7';ctx.beginPath();ctx.moveTo(-18,-16);ctx.lineTo(-10,-35);ctx.lineTo(17,-35);ctx.lineTo(29,-16);ctx.closePath();ctx.fill();
      ctx.fillStyle='#80cbd3';ctx.beginPath();ctx.moveTo(-12,-19);ctx.lineTo(-7,-31);ctx.lineTo(2,-31);ctx.lineTo(2,-19);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(6,-31);ctx.lineTo(15,-31);ctx.lineTo(24,-19);ctx.lineTo(6,-19);ctx.closePath();ctx.fill();
      ctx.fillStyle='#ffd65c';roundRect(34,-8,10,9,3);ctx.fill();ctx.fillStyle='#455461';ctx.fillRect(-34,13,9,4);ctx.fillRect(21,13,9,4);
      // Sheru Bhai's cheerful face and saffron pagri
      ctx.fillStyle='#694b40';ctx.beginPath();ctx.arc(7,-24,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c9855b';ctx.beginPath();ctx.arc(7,-23,6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f4a843';ctx.beginPath();ctx.arc(7,-29,8,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(1,-30,13,3);ctx.fillStyle='#fff';ctx.fillRect(8,-25,2,2);
    }
    ctx.restore();
  }
  function drawMenuJeep(){const x=state.width*.43,y=terrain(x)-30;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan((terrain(x+25)-terrain(x-25))/50));drawWheel(-29,13,14);drawWheel(30,13,14);ctx.fillStyle='#df493b';roundRect(-44,-16,82,31,9);ctx.fill();ctx.fillStyle='#f7f0d7';ctx.beginPath();ctx.moveTo(-18,-16);ctx.lineTo(-10,-35);ctx.lineTo(17,-35);ctx.lineTo(29,-16);ctx.closePath();ctx.fill();ctx.fillStyle='#8bd3d9';ctx.fillRect(-11,-30,12,11);ctx.fillRect(6,-30,16,11);ctx.fillStyle='#c9855b';ctx.beginPath();ctx.arc(8,-23,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f4a843';ctx.beginPath();ctx.arc(8,-29,8,Math.PI,Math.PI*2);ctx.fill();ctx.restore();}
  function update(dt){
    if(!state.running||state.paused||state.ended)return;
    const v=vehicle(),ground=terrain(state.x),slope=Math.atan2(terrain(state.x+35)-terrain(state.x-35),70);
    const throttle=controls.gas?1:0,brake=controls.brake?1:0;
    state.vx += (throttle*320*v.speed-brake*410-Math.max(0,state.vx)*.11)*dt;
    state.vx=Math.max(-20,Math.min(state.vx,245*v.speed));
    if(throttle)state.fuel-=dt*(.34+Math.min(1,state.vx/180)*.22);else state.fuel-=dt*.035;
    const gravity=860;
    state.vy+=gravity*dt;state.y+=state.vy*dt;state.x+=state.vx*dt;
    const wheelBottom=state.y+28, newGround=terrain(state.x);
    if(wheelBottom>=newGround){
      if(state.airTime>.12&&state.vy>190){state.vy=-Math.min(100,state.vy*.12);}
      else state.vy=Math.min(0,state.vy);
      state.y=newGround-28;state.airTime=0;
      const target=slope + (brake?-.08:0);
      state.omega+=(target-state.angle)*9*dt;state.omega*=Math.pow(.08,dt);
    }else{
      state.airTime+=dt;
      const lean=(controls.tiltRight?1:0)-(controls.tiltLeft?1:0);
      state.omega+=lean*5.2*dt;state.omega*=Math.pow(.86,dt);
    }
    state.angle+=state.omega*dt;
    state.camera=Math.max(0,state.x-state.width*.31);
    state.distance=Math.max(0,Math.floor((state.x-state.startX)/10));
    state.fuel=Math.max(0,state.fuel);
    const first=Math.max(0,Math.floor((state.x-90-430)/265)),last=Math.ceil((state.x+90-430)/265);
    for(let i=first;i<=last;i++){
      if(i<0||state.collected.has(i))continue;
      const p=pickupInfo(i);if(Math.abs(state.x-p.x)<30&&Math.abs(state.y-p.y)<105){state.collected.add(i);
        if(p.type==='fuel'){state.fuel=Math.min(100,state.fuel+34);toast('Fuel up! Keep that jeep moving ⛽');}
        else{state.runCoins++;state.money+=1;updateTop();save();if(state.runCoins%5===0)toast('Shabaash! Coin collected 🪙');}
      }
    }
    if(Math.cos(state.angle)<-.22)state.flippedFor+=dt;else state.flippedFor=Math.max(0,state.flippedFor-dt*2);
    if(state.fuel<=0)endRun('fuel');else if(state.flippedFor>.65)endRun('flip');
  }
  function startRun(){
    state.running=true;state.paused=false;state.ended=false;state.camera=0;state.startX=state.width*.32;state.x=state.startX;state.y=terrain(state.x)-28;state.vx=35;state.vy=0;state.angle=0;state.omega=0;state.airTime=0;state.flippedFor=0;state.distance=0;state.runCoins=0;state.fuel=100;state.collected=new Set();controls.gas=false;controls.brake=false;
    $('mapTag').textContent=mapData().tag;$('distanceValue').textContent='0';updateTop();showScreen(null);$('gameHud').hidden=false;$('touchControls').hidden=false;
  }
  function endRun(reason){
    if(state.ended)return;state.ended=true;state.running=false;state.paused=false;controls.gas=false;controls.brake=false;
    state.best=Math.max(state.best,state.distance);save();updateTop();$('gameHud').hidden=true;$('touchControls').hidden=true;
    $('resultDistance').textContent=state.distance;$('resultCoins').textContent=state.runCoins;
    $('endIcon').textContent=reason==='fuel'?'⛽':'🙃';$('endEyebrow').textContent=reason==='fuel'?'OUT OF PETROL!':'WHAT A FLIP!';$('endTitle').textContent=reason==='fuel'?'FUEL FINISHED':'UPSIDE DOWN!';$('endMessage').textContent=reason==='fuel'?'Sheru Bhai needs a refill. Collect the red cans!':'That landing was a little too adventurous.';
    setScreen('endScreen');
  }
  function openGarage(){buildGarage();setScreen('garageScreen');}
  function buildGarage(){
    const grid=$('vehicleGrid');grid.innerHTML='';vehicles.forEach(v=>{const owned=state.ownedVehicles.includes(v.id),card=document.createElement('button');card.className=`choice-card ${state.vehicle===v.id?'selected':''}`;card.innerHTML=`<span class="vehicle-art">${v.emoji}</span><strong>${v.name}</strong><small>${owned?'Ready to ride':`🪙 ${v.cost}`}</small>${owned?'':`<span class="lock">🔒<br>🪙 ${v.cost}</span>`}`;card.addEventListener('click',()=>{if(!owned){if(state.money<v.cost){toast('Collect more coins to unlock this ride!');return;}state.money-=v.cost;state.ownedVehicles.push(v.id);toast(`${v.name} unlocked!`);}state.vehicle=v.id;save();updateTop();buildGarage();});grid.appendChild(card);});
  }
  function buildMaps(){
    const grid=$('mapGrid');grid.innerHTML='';maps.forEach(m=>{const owned=state.ownedMaps.includes(m.id),card=document.createElement('button');card.className=`choice-card ${state.map===m.id?'selected':''}`;card.innerHTML=`<span class="map-emoji">${m.emoji}</span><strong>${m.name}</strong><small>${owned?'Ready to explore':`🪙 ${m.cost}`}</small>${owned?'':`<span class="lock">🔒<br>🪙 ${m.cost}</span>`}`;card.addEventListener('click',()=>{if(!owned){if(state.money<m.cost){toast('Find more coins to unlock this map!');return;}state.money-=m.cost;state.ownedMaps.push(m.id);toast(`${m.name} unlocked!`);}state.map=m.id;save();updateTop();buildMaps();});grid.appendChild(card);});
  }
  function togglePause(){if(!state.running||state.ended)return;state.paused=!state.paused;if(state.paused){controls.gas=false;controls.brake=false;setScreen('pauseScreen');$('touchControls').hidden=true;}else{showScreen(null);$('touchControls').hidden=false;}}
  function activateControl(key,on){controls[key]=on;const button=document.querySelector(`[data-control="${key}"]`);if(button)button.classList.toggle('pressed',on);}
  document.querySelectorAll('[data-control]').forEach(button=>{
    const key=button.dataset.control;
    button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture?.(e.pointerId);activateControl(key,true);});
    ['pointerup','pointercancel','lostpointercapture','pointerleave'].forEach(type=>button.addEventListener(type,()=>activateControl(key,false)));
  });
  window.addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();
    if(e.repeat)return;
    if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')activateControl('gas',true);
    if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')activateControl('brake',true);
    if(e.key.toLowerCase()==='w'||e.key.toLowerCase()==='e')activateControl('tiltRight',true);
    if(e.key.toLowerCase()==='q'||e.key.toLowerCase()==='r')activateControl('tiltLeft',true);
    if(e.key==='Escape'||e.key===' ')togglePause();
  });
  window.addEventListener('keyup',e=>{
    if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')activateControl('gas',false);
    if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')activateControl('brake',false);
    if(['w','e'].includes(e.key.toLowerCase()))activateControl('tiltRight',false);
    if(['q','r'].includes(e.key.toLowerCase()))activateControl('tiltLeft',false);
  });
  $('playButton').addEventListener('click',startRun);
  $('garageButton').addEventListener('click',openGarage);
  $('mapsButton').addEventListener('click',()=>{buildMaps();setScreen('mapsScreen');});
  $('garagePlay').addEventListener('click',startRun);
  $('mapPlay').addEventListener('click',startRun);
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>setScreen('welcomeScreen')));
  $('pauseButton').addEventListener('click',togglePause);
  $('resumeButton').addEventListener('click',togglePause);
  $('quitButton').addEventListener('click',()=>{state.running=false;state.paused=false;$('gameHud').hidden=true;$('touchControls').hidden=true;setScreen('welcomeScreen');});
  $('retryButton').addEventListener('click',startRun);
  $('endHomeButton').addEventListener('click',()=>{setScreen('welcomeScreen');});
  $('homeButton').addEventListener('click',()=>{if(state.running)togglePause();else if(state.ended||$('garageScreen').hidden)setScreen('welcomeScreen');});
  $('soundButton').addEventListener('click',()=>{state.sound=!state.sound;$('soundButton').textContent=state.sound?'♫':'♪̸';toast(state.sound?'Sound on':'Sound off');});
  updateTop();
  function frame(now){const dt=Math.min(.035,Math.max(0,(now-state.lastTime)/1000));state.lastTime=now;state.time+=dt;update(dt);render();requestAnimationFrame(frame);}
  function render(){
    ctx.clearRect(0,0,state.width,state.height);drawBackground();
    if(state.running||state.ended){drawPickups();drawGround();drawJeep();}
    else{drawPickups();drawGround();drawMenuJeep();}
    if(state.running&&!state.paused&&!state.ended){$('distanceValue').textContent=state.distance;}
  }
  requestAnimationFrame(frame);
})();
