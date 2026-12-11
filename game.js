import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const $=id=>document.getElementById(id), screens=['loading','menu','roommenu','lobby','levelscreen','help','pausemenu','end'];
function show(id){screens.forEach(s=>$(s).classList.toggle('hidden',s!==id));}
let scene,camera,renderer,clock,player,monster,keyMeshes=[],keyLights=[],exitDoor,flash;
const KEY_SPOTS=[[0,0.92,18],[0,0.92,-3],[0,0.92,-24]], PARTITION_Z=[15,3,-9,-21,-33];
const flickerLights=[];
let running=false,paused=false,won=false,health=100,keyCount=0,monsterSpeed=1.55,monsterAlert=false;
const move={x:0,y:0},pressed={};let yaw=0,pitch=0,flashOn=true,damageClock=0;
const isMobile=matchMedia('(pointer:coarse)').matches;
let net=null,roomId=null,roomHost=false,ready=false,myId=null,players={},lastSend=0,reviveStart=0,reviveLastSend=0,revivingId=null;
const remoteMeshes=new Map();
const gltfLoader=new GLTFLoader();
let playerModelTemplate=null, schoolModel=null;
const SERVER_URL=(()=>{const q=new URLSearchParams(location.search).get('server');if(q)return q;return location.hostname==='localhost'||location.hostname==='127.0.0.1'?'ws://localhost:2567':`wss://${location.host}`;})();
function mat(color,rough=.9,emissive=0){return new THREE.MeshStandardMaterial({color,roughness:rough,emissive:emissive?color:0,emissiveIntensity:emissive});}
function loadGLB(url,onLoad,label){
 gltfLoader.load(url,gltf=>{try{onLoad(gltf.scene);}catch(err){console.warn(label+' model setup failed',err);}},undefined,err=>console.warn(label+' model failed to load',err));
}
function refreshRemoteModel(g){
 const tag=g.children.find(c=>c.isSprite);
 for(const child of [...g.children]){if(child!==tag)g.remove(child);}
 const model=playerModelTemplate.clone(true);
 model.scale.setScalar(.98);model.position.y=.95;model.rotation.y=Math.PI;
 g.add(model);g.userData={limbs:[],legs:[],model};
}

// Small procedural surface maps add worn paint, tile seams and grime without large downloads.
function surfaceTexture(base,kind='wall'){
 const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');
 x.fillStyle='#'+base.toString(16).padStart(6,'0');x.fillRect(0,0,512,512);
 let seed=base>>>0;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 if(kind==='floor'){
  x.strokeStyle='rgba(5,8,12,.48)';x.lineWidth=3;for(let n=0;n<=8;n++){const q=n*64;x.beginPath();x.moveTo(q,0);x.lineTo(q,512);x.moveTo(0,q);x.lineTo(512,q);x.stroke();}
  for(let i=0;i<1800;i++){const a=rnd(),b=rnd(),r=1+rnd()*8;x.fillStyle=`rgba(${rnd()>.5?'190,195,202':'0,0,0'},${.025+rnd()*.09})`;x.beginPath();x.ellipse(a*512,b*512,r,r*.35,rnd()*3,0,Math.PI*2);x.fill();}
 }else{
  for(let i=0;i<2600;i++){const a=rnd()*512,b=rnd()*512;x.fillStyle=`rgba(${rnd()>.5?'210,220,230':'0,0,0'},${.018+rnd()*.075})`;x.fillRect(a,b,1+rnd()*3,1+rnd()*9);}
  for(let i=0;i<38;i++){const a=rnd()*512,b=rnd()*512;x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=1+rnd()*2;x.beginPath();x.moveTo(a,b);x.lineTo(a+(rnd()-.5)*42,b+18+rnd()*70);x.stroke();}
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(kind==='floor'?4:2,kind==='floor'?16:10);t.anisotropy=2;t.needsUpdate=true;return t;
}
function box(x,y,z,sx,sy,sz,m){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);scene.add(o);o.castShadow=true;o.receiveShadow=true;return o;}
function makeWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x02050b);scene.fog=new THREE.FogExp2(0x050a13,.018);
 camera=new THREE.PerspectiveCamera(74,innerWidth/innerHeight,.1,100);camera.position.set(0,1.65,27);
 renderer=new THREE.WebGLRenderer({antialias:!isMobile,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.2:1.65));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;document.body.prepend(renderer.domElement);
 clock=new THREE.Clock();scene.add(new THREE.HemisphereLight(0x8da9d0,0x100c13,.72));
 // The full school exterior is shown behind the main menu; gameplay remains inside the corridor.
 const schoolGround=new THREE.Mesh(new THREE.PlaneGeometry(58,58),new THREE.MeshStandardMaterial({color:0x17221e,roughness:1}));
 schoolGround.rotation.x=-Math.PI/2;schoolGround.position.set(30,-.04,0);scene.add(schoolGround);
 loadGLB('assets/school.glb',model=>{
  schoolModel=model;schoolModel.scale.setScalar(14);schoolModel.position.set(30,6.06,0);scene.add(schoolModel);
  if(!running){camera.position.set(30,7.5,28);camera.lookAt(30,4.5,0);}
 },'School');
 loadGLB('assets/player.glb',model=>{
  playerModelTemplate=model;
  for(const g of remoteMeshes.values())refreshRemoteModel(g);
 },'Player');

 const moon=new THREE.DirectionalLight(0x7795c6,1.35);moon.position.set(-9,15,12);moon.castShadow=true;moon.shadow.mapSize.set(isMobile?512:1024,isMobile?512:1024);moon.shadow.camera.left=-18;moon.shadow.camera.right=18;moon.shadow.camera.top=18;moon.shadow.camera.bottom=-55;scene.add(moon);
 flash=new THREE.SpotLight(0xffe6c1,82,25,Math.PI/7,.48,1.15);flash.position.set(0,1.5,0);flash.target.position.set(0,1.3,-5);camera.add(flash);camera.add(flash.target);scene.add(camera);
 const viewArms=new THREE.Group(),sleeveMat=new THREE.MeshStandardMaterial({color:0x263748,roughness:.92}),handMat=new THREE.MeshStandardMaterial({color:0xb99a83,roughness:.9});for(const side of [-1,1]){const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,4,7),sleeveMat);sleeve.position.set(side*.34,-.43,-.68);sleeve.rotation.z=side*.34;sleeve.rotation.x=-.18;viewArms.add(sleeve);const hand=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),handMat);hand.position.set(side*.43,-.69,-.9);viewArms.add(hand);}camera.add(viewArms);
 const floor=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(0x34383d,'floor'),roughness:.96}),wall=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(0x202a36,'wall'),roughness:.98}),ceiling=mat(0x101722),locker=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(0x15384f,'wall'),roughness:.72,metalness:.16}),door=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(0x30272a,'wall'),roughness:.92}),wood=new THREE.MeshStandardMaterial({color:0xffffff,map:surfaceTexture(0x55483c,'wall'),roughness:.94}),trim=mat(0x657181),metal=mat(0x8793a0,.42),glass=new THREE.MeshStandardMaterial({color:0x4d7694,metalness:.25,roughness:.18,emissive:0x10283c,emissiveIntensity:.45});
 box(0,-.2,-5,18,.4,72,floor);box(0,4.25,-5,18,.35,72,ceiling);box(-9,2,-5,.5,4.5,72,wall);box(9,2,-5,.5,4.5,72,wall);
 // worn floor runner, tile seams and skirting make the corridor feel built rather than empty
 box(0,.012,-5,3.8,.025,71,mat(0x252a31));for(let z=-39;z<30;z+=3){box(0,.018,z,17.7,.018,.035,mat(0x48505a));}
 for(const x of [-8.72,8.72])box(x,.18,-5,.12,.32,71,mat(0x394958));
 // repeating classroom doors, observation windows, signs and lockers
 for(let z=24;z>-38;z-=12){
  for(const side of [-1,1]){
   const x=side*8.72;box(x,1.55,z, .12,3.05,2.25,door);box(x-side*.08,1.55,z, .08,2.82,2.02,mat(0x403238));
   box(x-side*.14,2.35,z-.35,.05,.72,.72,glass);box(x-side*.18,2.35,z-.35,.04,.82,.82,metal);
   const handle= new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),metal);handle.position.set(x-side*.2,1.45,z+.65);scene.add(handle);
   box(x-side*.16,3.35,z, .06,.42,1.7,mat(0x172536));
   box(side*7.95,1.55,z+3,1.2,2.8,.2,locker);for(let yy=.45;yy<2.8;yy+=.55)box(side*7.82,yy,z+3,.035,.035,.22,trim);
  }
 }
 // windows and cold moonlight on the right wall
 for(let z=19;z>-36;z-=12){box(8.72,2.75,z, .08,1.15,2.5,glass);box(8.66,2.75,z,.09,.08,2.62,metal);box(8.66,2.75,z,.09,1.24,.08,metal);box(8.62,2.75,z,.08,1.1,.055,metal);}
 for(let z=-39;z<30;z+=6){
  box(-5.5,1.9,z,7,3.8,.3,wall);box(5.5,1.9,z,7,3.8,.3,wall);box(0,4.03,z,17.5,.12,.12,trim);
  // fluorescent ceiling fixture with a soft pool of light
  box(0,4.02,z+2,2.15,.12,.72,mat(0x293746));box(0,3.94,z+2,1.72,.035,.42,mat(0xb9cbe0,.35,.55));
  const lamp=new THREE.PointLight(0x9db9e6,1.65,12);lamp.position.set(0,3.72,z+2);scene.add(lamp);flickerLights.push(lamp);
  // wall pipes and small warning placards
  for(const x of [-8.35,8.35])box(x,3.35,z+2,.08,.08,5,metal);
  box(-8.68,2.25,z+1,.035,.55,.85,mat(0x6b2029));box(-8.64,2.25,z+1,.025,.42,.68,mat(0x9c2934));
 }
 for(let z of [15,3,-9,-21,-33])for(let row=0;row<2;row++)for(let col=0;col<3;col++){box(-7+col*.9,.65,z+row*1.6,.7,.12,.55,wood);box(-7+col*.9,.32,z+row*1.6,.07,.55,.07,metal);}
 // a few abandoned school details: benches, notice boards and ceiling cables
 for(const z of [12,-12,-30]){box(-5.9,2.35,z,2.5,1.25,.12,mat(0x382b2a));box(-5.9,2.35,z-.08,2.25,1.02,.025,mat(0x6c4d3d));}
 box(0,3.82,-5,.06,.08,70,mat(0x202b38));
 // Door frames, kick plates, cable trays, faded warning notices and scattered floor debris.
 for(let z=24;z>-38;z-=12){for(const side of [-1,1]){const x=side*8.58;box(x,1.55,z,.12,3.18,2.42,mat(0x111a25));box(x-side*.09,.22,z,.045,.42,1.92,metal);box(x-side*.1,1.9,z-.35,.045,.06,.8,metal);}}
 for(let z=20;z>-35;z-=9){box(-8.55,2.55,z,.045,.72,1.1,mat(0x6a252b));box(-8.51,2.55,z,.025,.55,.9,mat(0xb52d39,.8,.22));box(-8.48,2.55,z,.018,.035,.7,mat(0xe1d8c8));}
 for(let z=26;z>-40;z-=4){box(0,4.08,z,3.2,.08,.08,metal);box(0,4.12,z,2.5,.025,.035,mat(0x05080d));}
 const debrisMat=[mat(0x5a5147),mat(0x252a31),mat(0x786b58)];for(let i=0;i<46;i++){const x=(Math.random()-.5)*14,z=25-Math.random()*63;const shard=new THREE.Mesh(new THREE.BoxGeometry(.08+Math.random()*.22,.018,.08+Math.random()*.16),debrisMat[i%3]);shard.position.set(x,.035,z);shard.rotation.y=Math.random()*Math.PI;scene.add(shard);}
 exitDoor=box(0,1.65,-40,3.2,3.3,.3,door);box(0,3.5,-40,4,.25,.5,mat(0x781b23));box(0,3.78,-39.78,2.2,.16,.08,mat(0xc32a37,.4,1.1));
 const keyMat=new THREE.MeshStandardMaterial({color:0xffd34e,emissive:0xff9d16,emissiveIntensity:1.7,metalness:.72,roughness:.22});
 const markerMat=new THREE.MeshBasicMaterial({color:0xffbd37,transparent:true,opacity:.42,side:THREE.DoubleSide});
 KEY_SPOTS.forEach((p,i)=>{const marker=new THREE.Mesh(new THREE.TorusGeometry(.62,.035,6,28),markerMat);marker.rotation.x=Math.PI/2;marker.position.set(p[0],.045,p[2]);scene.add(marker);const g=new THREE.Group();const ring=new THREE.Mesh(new THREE.TorusGeometry(.22,.055,10,24),keyMat);g.add(ring);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.43,10),keyMat);stem.position.set(0,-.27,0);g.add(stem);for(let n=0;n<2;n++){const tooth=new THREE.Mesh(new THREE.BoxGeometry(.12,.07,.07),keyMat);tooth.position.set(.075,-.39+n*.13,0);g.add(tooth);}g.position.set(p[0],p[1],p[2]);scene.add(g);keyMeshes.push(g);const l=new THREE.PointLight(0xffbd37,1.8,4);l.position.set(p[0],p[1],p[2]);scene.add(l);keyLights.push(l);});
 // Tall, ragged shadow creature: layered robe, elongated limbs, claws and a glowing face
 monster=new THREE.Group();
 const robeMat=new THREE.MeshStandardMaterial({color:0x08090e,roughness:.98,metalness:.08});const edgeMat=new THREE.MeshStandardMaterial({color:0x211923,roughness:1});const boneMat=new THREE.MeshStandardMaterial({color:0x34303a,roughness:.9});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.35,6,10),robeMat);torso.position.y=1.48;torso.scale.set(.9,1.12,.72);monster.add(torso);
 const mantle=new THREE.Mesh(new THREE.ConeGeometry(.82,1.25,9,1,true),edgeMat);mantle.position.set(0,1.65,-.02);mantle.rotation.x=Math.PI;mantle.scale.z=.8;monster.add(mantle);
 const chestRibs=[];for(let i=0;i<4;i++){const rib=new THREE.Mesh(new THREE.TorusGeometry(.29-i*.018,.025,5,14,Math.PI),boneMat);rib.position.set(0,1.65+i*.16,.39);rib.rotation.x=Math.PI/2;monster.add(rib);chestRibs.push(rib);}
 const hood=new THREE.Mesh(new THREE.SphereGeometry(.48,16,12),robeMat);hood.position.set(0,2.62,-.03);hood.scale.set(.82,1.12,.82);monster.add(hood);
 const face=new THREE.Mesh(new THREE.SphereGeometry(.29,14,10),new THREE.MeshStandardMaterial({color:0x050609,roughness:1}));face.position.set(0,2.5,.36);face.scale.set(.85,1.1,.45);monster.add(face);
 const eyeMat=new THREE.MeshBasicMaterial({color:0xff1826});for(let x of [-.145,.145]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.085,10,8),eyeMat);eye.position.set(x,2.57,.62);monster.add(eye);const glow=new THREE.PointLight(0xff1020,.45,2);glow.position.set(x,2.57,.72);monster.add(glow);}
 const limbs=[];for(let side of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,1.28,5,8),robeMat);arm.position.set(side*.63,1.45,-.03);arm.rotation.z=side*.12;monster.add(arm);limbs.push(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),boneMat);hand.position.set(side*.72,.72,-.08);monster.add(hand);for(let k=0;k<3;k++){const claw=new THREE.Mesh(new THREE.ConeGeometry(.055,.42,6),boneMat);claw.position.set(side*(.62+k*.1),.43,-.12);claw.rotation.x=Math.PI;claw.rotation.z=side*.18;monster.add(claw);}}
 for(let i=0;i<5;i++){const rag=new THREE.Mesh(new THREE.ConeGeometry(.18+Math.random()*.12,.8+Math.random()*.6,5),i%2?robeMat:edgeMat);rag.position.set((i-2)*.22,.35,-.02);rag.rotation.z=(i-2)*.16;monster.add(rag);}
 const aura=new THREE.Mesh(new THREE.SphereGeometry(1.05,12,10),new THREE.MeshBasicMaterial({color:0x56101d,transparent:true,opacity:.09,side:THREE.BackSide}));aura.position.y=1.55;monster.add(aura);monster.userData={limbs,aura,torso,hood,chestRibs,modelRoot:null};monster.position.set(5,0,-31);scene.add(monster);
 loadGLB('assets/monster.glb',model=>{while(monster.children.length)monster.remove(monster.children[0]);model.scale.setScalar(1.55);model.position.y=1.47;model.rotation.y=Math.PI;monster.add(model);monster.userData={limbs:[],aura:null,torso:null,hood:null,chestRibs:[],modelRoot:model};},'Monster');
 player={pos:camera.position,vel:new THREE.Vector3()};window.addEventListener('resize',resize);
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function send(type,data={}){if(net&&net.readyState===WebSocket.OPEN)net.send(JSON.stringify({type,...data}));}
function connectServer(){return new Promise((resolve,reject)=>{try{net=new WebSocket(SERVER_URL);}catch(e){reject(e);return;}const timer=setTimeout(()=>reject(new Error('Server connection timed out. Check the server URL.')),7000);net.onopen=()=>{clearTimeout(timer);$('networkStatus').textContent='Connected to multiplayer server.';resolve();};net.onerror=()=>{$('networkStatus').textContent='Could not connect. Deploy the multiplayer server first.';};net.onclose=()=>{$('networkStatus').textContent='Disconnected from server.';};net.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}handleMessage(m);};});}
function makeRemote(id){
 const g=new THREE.Group();
 if(playerModelTemplate){const model=playerModelTemplate.clone(true);model.scale.setScalar(.98);model.position.y=.95;model.rotation.y=Math.PI;g.add(model);}
 else{
  const hue=(Array.from(id).reduce((a,c)=>a+c.charCodeAt(0),0)*37)%360;
  const suit=new THREE.MeshStandardMaterial({color:new THREE.Color(`hsl(${hue},48%,36%)`),roughness:.86}),dark=new THREE.MeshStandardMaterial({color:0x111820,roughness:.92}),skin=new THREE.MeshStandardMaterial({color:0xb9a08c,roughness:.9});
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.31,.72,5,9),suit);torso.position.y=1.02;g.add(torso);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.235,14,12),skin);head.position.y=1.72;g.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.24,12,8),dark);hair.position.set(0,1.83,.025);hair.scale.set(1,.55,1);g.add(hair);
  const limbs=[],legs=[];for(const side of [-1,1]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.48,4,7),suit);arm.position.set(side*.37,1.03,0);g.add(arm);limbs.push(arm);const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,4,7),dark);leg.position.set(side*.15,.39,0);g.add(leg);legs.push(leg);}
  g.userData={limbs,legs};
 }
 const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='rgba(3,9,18,.88)';ctx.fillRect(3,3,250,58);ctx.strokeStyle='#a9c7df';ctx.lineWidth=3;ctx.strokeRect(3,3,250,58);ctx.fillStyle='#fff';ctx.font='bold 25px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('PLAYER '+id.slice(0,4).toUpperCase(),128,33);
 const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));tag.position.y=2.25;tag.scale.set(1.55,.39,1);g.add(tag);scene.add(g);remoteMeshes.set(id,g);return g;
}
function syncRemote(){for(const [id,p] of Object.entries(players)){if(id===myId)continue;let g=remoteMeshes.get(id)||makeRemote(id);g.visible=!p.down;g.position.set(p.x||0,0,p.z||0);g.rotation.y=Number(p.yaw)||0;}for(const [id,g] of remoteMeshes){if(!players[id]||id===myId){scene.remove(g);remoteMeshes.delete(id);}}}
function handleMessage(m){
 if(m.type==='error'){$('networkStatus').textContent=m.message;return;}
 if(m.type==='room-created'||m.type==='room-joined'){roomId=m.code;roomHost=!!m.host;myId=m.playerId;$('roomCode').textContent=roomId;ready=false;$('readyButton').textContent='READY';show('lobby');updateLobby(m.players||[]);}
 if(m.type==='lobby')updateLobby(m.players||[]);
 if(m.type==='started'){players=m.players||{};keyCount=m.keyCount||0;startGame(true);syncRemote();}
 if(m.type==='state'){players=m.players||{};keyCount=m.keyCount||0;$('keys').textContent=keyCount+'/3';$('teamCount').textContent=Object.keys(players).length+'/4';if(m.monster)monster.position.set(m.monster.x,0,m.monster.z);const me=players[myId];if(me){health=me.health;$('health').textContent=health;}keyMeshes.forEach((k,i)=>k.visible=!(m.collectedKeys||[]).includes(i));syncRemote();updateTeammates();}
 if(m.type==='player-down')say('A teammate is down! Help them!');
 if(m.type==='mission-end')finish(m.won);
 if(m.type==='revived')say('Teammate revived!');
}
function updateLobby(list){$('playerList').innerHTML='';list.forEach(p=>{const d=document.createElement('div');d.className='player-item';d.textContent=p.id===myId?'You':`Player ${p.id.slice(0,4)}`;const b=document.createElement('b');b.textContent=p.ready?'READY':'WAITING';d.appendChild(b);$('playerList').appendChild(d);});$('lobbyStatus').textContent=`${list.length}/4 players • Host: ${roomHost?'You':'Room creator'}`;$('startMatch').disabled=!roomHost||list.length<2;}
function updateTeammates(){const el=$('teammates');el.innerHTML='';Object.values(players).filter(p=>p.id!==myId).forEach(p=>{const d=document.createElement('div');d.className='mate'+(p.down?' down':'');d.textContent=(p.id||'Teammate').slice(0,8)+(p.down?' • DOWN':' • ACTIVE');el.appendChild(d);});}
async function createRoom(){try{await connectServer();send('create-room');}catch(e){$('networkStatus').textContent=e.message;}}
async function joinRoom(){const code=$('roomCodeInput').value.trim().toUpperCase();if(code.length!==6){$('networkStatus').textContent='Enter the full 6-character room code.';return;}try{await connectServer();send('join-room',{code});}catch(e){$('networkStatus').textContent=e.message;}}
function startGame(fromServer=false){reset();show('');$('hud').classList.remove('hidden');if(!fromServer)say('Find 3 keys. Avoid the monster. Reach the exit.');}
function reset(){health=100;keyCount=0;monsterSpeed=1.55;monster.position.set(5,0,-31);camera.position.set(0,1.65,27);yaw=0;pitch=0;won=false;paused=false;keyMeshes.forEach(k=>k.visible=true);$('health').textContent=health;$('keys').textContent='0/3';$('alert').classList.add('hidden');$('hud').classList.remove('hidden');running=true;clock.getDelta();updateTeammates();}
function say(t){$('message').textContent=t;}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function canMove(x,z){if(x < -8.25 || x > 8.25 || z < -39 || z > 29)return false;for(const wallZ of PARTITION_Z){if(Math.abs(z-wallZ)<.42 && Math.abs(x)>1.68)return false;}return true;}
function update(dt){
 if(!running||paused||won)return;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 let f=(pressed.KeyW?1:0)-(pressed.KeyS?1:0)+move.y,r=(pressed.KeyD?1:0)-(pressed.KeyA?1:0)+move.x;const speed=(pressed.ShiftLeft||pressed.run?5.4:3.1),dir=forward.multiplyScalar(f).add(right.multiplyScalar(r));if(dir.length()>1)dir.normalize();
 const nextX=clamp(camera.position.x+dir.x*speed*dt,-8.1,8.1),nextZ=clamp(camera.position.z+dir.z*speed*dt,-38.5,28.5);if(canMove(nextX,camera.position.z))camera.position.x=nextX;if(canMove(camera.position.x,nextZ))camera.position.z=nextZ;camera.position.y=1.65;camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 flash.visible=flashOn;flash.position.copy(camera.position);flash.target.position.copy(camera.position).add(forward.clone().multiplyScalar(6)).add(new THREE.Vector3(0,-.25,0));
 keyMeshes.forEach((k,i)=>{if(!k.visible)return;k.rotation.y+=dt*1.25;k.position.y=KEY_SPOTS[i][1]+Math.sin(performance.now()*.002+i)*.09;const dx=camera.position.x-k.position.x,dz=camera.position.z-k.position.z;if(Math.hypot(dx,dz)<1.45){if(roomId)send('collect-key',{index:i});else collectLocal(i);}});
 const flickerTime=performance.now()*.001;flickerLights.forEach((l,i)=>{l.intensity=1.45+Math.sin(flickerTime*3.1+i*2.4)*.12+(Math.sin(flickerTime*13+i)*.035);});
 if(roomId){const me=players[myId];if(me&&me.down)say('YOU ARE DOWN — WAIT FOR A TEAMMATE');else{const down=Object.values(players).find(p=>p.down);if(down){if(revivingId&&revivingId!==down.id){send('revive-cancel');reviveStart=0;reviveLastSend=0;}revivingId=down.id;const dx=down.x-camera.position.x,dz=down.z-camera.position.z;if(Math.hypot(dx,dz)<2.2){$('revive').classList.remove('hidden');if(pressed.revive){if(!reviveStart)reviveStart=performance.now();const sec=(performance.now()-reviveStart)/1000;say(`REVIVING TEAMMATE ${Math.min(5,sec).toFixed(1)}/5.0s`);if(performance.now()-reviveLastSend>250){send('revive',{target:down.id});reviveLastSend=performance.now();}}else{if(reviveStart)send('revive-cancel');reviveStart=0;reviveLastSend=0;}}else{$('revive').classList.add('hidden');if(reviveStart)send('revive-cancel');reviveStart=0;reviveLastSend=0;revivingId=null;}}else {$('revive').classList.add('hidden');if(reviveStart)send('revive-cancel');reviveStart=0;reviveLastSend=0;revivingId=null;}}}
 let target;if(roomId){const active=Object.values(players).filter(p=>!p.down);if(active.length){const nearest=active.sort((a,b)=>Math.hypot(a.x-monster.position.x,a.z-monster.position.z)-Math.hypot(b.x-monster.position.x,b.z-monster.position.z))[0];target=new THREE.Vector3(nearest.x,0,nearest.z);}}
 if(!target)target=new THREE.Vector3(camera.position.x,0,camera.position.z);
 const to=target.clone().sub(monster.position),dist=to.length();monsterAlert=dist<17;$('alert').classList.toggle('hidden',!monsterAlert);
 if(!roomId&&dist>1.35){to.normalize();monster.position.addScaledVector(to,(monsterSpeed+keyCount*.13)*dt);monster.lookAt(target.x,1.2,target.z);}
 if(!roomId&&dist<1.65){damageClock+=dt;if(damageClock>.75){health=Math.max(0,health-9);$('health').textContent=health;damageClock=0;say('The monster caught you! Run!');if(health===0)finish(false);}}else damageClock=0;
 if(!roomId&&keyCount===3&&camera.position.z<-36&&Math.abs(camera.position.x)<2.4)finish(true);
 if(roomId){const now=performance.now();if(now-lastSend>70){lastSend=now;send('move',{x:camera.position.x,z:camera.position.z,yaw});}}
 if(monster){const t=performance.now()*.001;if(monster.userData.modelRoot){monster.userData.modelRoot.position.y=1.47+Math.sin(t*2.2)*.035;monster.userData.modelRoot.rotation.z=Math.sin(t*2.8)*.025;}else{if(monster.userData.torso)monster.userData.torso.rotation.z=Math.sin(t*3.1)*.035;if(monster.userData.hood)monster.userData.hood.rotation.y=Math.sin(t*1.7)*.08;monster.userData.limbs.forEach((a,i)=>{a.rotation.z=(i===0?-1:1)*(.12+Math.sin(t*3.4+i)*.12);a.rotation.x=Math.sin(t*2.2+i)*.09;});if(monster.userData.aura)monster.userData.aura.scale.setScalar(1.02+Math.sin(t*2.4)*.07);monster.userData.chestRibs.forEach((r,i)=>{r.material.emissive.setHex(0x16040a);r.material.emissiveIntensity=.1+Math.max(0,Math.sin(t*2.1+i*.3))*.12;});}}
 for(const g of remoteMeshes.values()){const t=performance.now()*.006;g.userData.limbs.forEach((a,i)=>{a.rotation.x=Math.sin(t+i*Math.PI)*.18;});g.userData.legs.forEach((a,i)=>{a.rotation.x=Math.sin(t+i*Math.PI)*.16;});}
 renderer.render(scene,camera);
}
function collectLocal(i){if(!keyMeshes[i].visible)return;keyMeshes[i].visible=false;keyCount++;$('keys').textContent=keyCount+'/3';say('Key collected! '+keyCount+' of 3');}
function finish(win){running=false;won=win;$('hud').classList.add('hidden');$('endtitle').textContent=win?'MISSION COMPLETE':'MISSION FAILED';$('endtext').textContent=win?'Your team escaped the school.':'The monster caught you. Try again.';show('end');}
function interact(){if(!running)return;if(keyCount<3)say('Find all 3 keys before the exit can open.');else say('The exit is unlocked! Reach the red door.');}
function bind(){
 $('play').onclick=()=>{roomId=null;startGame();};$('multiplayer').onclick=()=>show('roommenu');$('createRoom').onclick=createRoom;$('joinRoom').onclick=joinRoom;$('roomBack').onclick=()=>show('menu');
 $('readyButton').onclick=()=>{ready=!ready;$('readyButton').textContent=ready?'NOT READY':'READY';send('ready',{ready});};$('startMatch').onclick=()=>send('start');
 $('leaveRoom').onclick=()=>{send('leave');if(net)net.close();net=null;roomId=null;players={};remoteMeshes.forEach(g=>scene.remove(g));remoteMeshes.clear();show('roommenu');};
 $('levels').onclick=()=>show('levelscreen');$('back').onclick=()=>show('menu');$('how').onclick=()=>show('help');$('helpback').onclick=()=>show('menu');document.querySelector('[data-level="0"]').onclick=()=>{roomId=null;startGame();};
 $('pause').onclick=()=>{paused=true;show('pausemenu');};$('resume').onclick=()=>{paused=false;show('');$('hud').classList.remove('hidden');};$('restart').onclick=()=>{if(roomId)send('restart');else startGame();};$('mainmenu').onclick=()=>{running=false;$('hud').classList.add('hidden');show('menu');};$('again').onclick=()=>{if(roomId)send('restart');else startGame();};$('endmenu').onclick=()=>show('menu');
 $('interact').onclick=interact;$('light').onclick=()=>{flashOn=!flashOn;say(flashOn?'Flashlight on':'Flashlight off');};$('run').onpointerdown=()=>pressed.run=true;$('run').onpointerup=$('run').onpointercancel=()=>pressed.run=false;
 $('revive').onpointerdown=()=>pressed.revive=true;$('revive').onpointerup=$('revive').onpointercancel=()=>{pressed.revive=false;reviveStart=0;reviveLastSend=0;revivingId=null;send('revive-cancel');};
 window.addEventListener('keydown',e=>{pressed[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='Escape'&&running){paused=!paused;show(paused?'pausemenu':'');$('hud').classList.toggle('hidden',paused);}});window.addEventListener('keyup',e=>pressed[e.code]=false);
 renderer.domElement.addEventListener('click',()=>{if(!isMobile&&running&&!paused)renderer.domElement.requestPointerLock?.();});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.25,1.25);}});
 let look=null;renderer.domElement.addEventListener('pointerdown',e=>{if(isMobile&&e.clientX>innerWidth*.38){look={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointermove',e=>{if(look){yaw-=(e.clientX-look.x)*.006;pitch=clamp(pitch-(e.clientY-look.y)*.006,-1.2,1.2);look={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointerup',()=>look=null);
 const stick=$('stick'),knob=$('knob');let stickId=null;stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e);});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)joystick(e);});
 function joystick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=38;if(len>max){dx*=max/len;dy*=max/len;}move.x=dx/max;move.y=-dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;}
 function release(){stickId=null;move.x=0;move.y=0;knob.style.transform='translate(0,0)';}stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);
}
function boot(){makeWorld();bind();let p=0;const timer=setInterval(()=>{p+=10;$('loadbar').style.width=p+'%';$('loadtext').textContent=p<100?'Preparing the school...':'Ready';if(p>=100){clearInterval(timer);show('menu');}},100);animate();}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);}boot();
