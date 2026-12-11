import * as THREE from 'three';
const $=id=>document.getElementById(id), screens=['loading','menu','roommenu','lobby','levelscreen','help','pausemenu','end'];
function show(id){screens.forEach(s=>$(s).classList.toggle('hidden',s!==id));}
let scene,camera,renderer,clock,player,monster,keyMeshes=[],exitDoor,flash;
let running=false,paused=false,won=false,health=100,keyCount=0,monsterSpeed=1.55,monsterAlert=false;
const move={x:0,y:0},pressed={};let yaw=0,pitch=0,flashOn=true,damageClock=0;
const isMobile=matchMedia('(pointer:coarse)').matches;
let net=null,roomId=null,roomHost=false,ready=false,myId=null,players={},lastSend=0,reviveStart=0,reviveLastSend=0,revivingId=null;
const remoteMeshes=new Map();
const SERVER_URL=(()=>{const q=new URLSearchParams(location.search).get('server');if(q)return q;return location.hostname==='localhost'||location.hostname==='127.0.0.1'?'ws://localhost:2567':`wss://${location.host}`;})();
function mat(color,rough=.9,emissive=0){return new THREE.MeshStandardMaterial({color,roughness:rough,emissive:emissive?color:0,emissiveIntensity:emissive});}
function box(x,y,z,sx,sy,sz,m){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);scene.add(o);o.castShadow=true;o.receiveShadow=true;return o;}
function makeWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x030811);scene.fog=new THREE.Fog(0x030811,12,58);camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,100);camera.position.set(0,1.65,27);
 renderer=new THREE.WebGLRenderer({antialias:!isMobile});renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.25:1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;document.body.prepend(renderer.domElement);
 clock=new THREE.Clock();scene.add(new THREE.HemisphereLight(0x8298bd,0x15101a,1.05));const moon=new THREE.DirectionalLight(0x8ca8d5,1.15);moon.position.set(-8,15,12);moon.castShadow=true;scene.add(moon);
 flash=new THREE.SpotLight(0xffe7c2,65,23,Math.PI/7,.45,1.2);flash.position.set(0,1.5,0);flash.target.position.set(0,1.3,-5);camera.add(flash);camera.add(flash.target);scene.add(camera);
 const floor=mat(0x34383b),wall=mat(0x28313b),ceiling=mat(0x111923),locker=mat(0x183e59),door=mat(0x332a2a),wood=mat(0x55483c);
 box(0,-.18,-5,18,.35,72,floor);box(0,4.2,-5,18,.3,72,ceiling);box(-9,2,-5,.45,4,72,wall);box(9,2,-5,.45,4,72,wall);
 for(let z=-39;z<30;z+=6){box(-5.5,1.9,z,7,3.8,.3,wall);box(5.5,1.9,z,7,3.8,.3,wall);for(let x of [-8,8]){box(x,1.45,z+.8,1.5,2.6,.18,locker);box(x,2.5,z+.8,1.5,.06,.22,mat(0x467087));}box(0,4.03,z,17.5,.12,.12,mat(0x46505b));const lamp=new THREE.PointLight(0x9db9e6,1.2,10);lamp.position.set(0,3.7,z+2);scene.add(lamp);}
 for(let z of [15,3,-9,-21,-33])for(let row=0;row<2;row++)for(let col=0;col<3;col++){box(-7+col*.9,.65,z+row*1.6,.7,.12,.55,wood);box(-7+col*.9,.32,z+row*1.6,.07,.55,.07,mat(0x343b43));}
 exitDoor=box(0,1.65,-40,3.2,3.3,.3,door);box(0,3.5,-40,4,.25,.5,mat(0x781b23));
 const keyMat=new THREE.MeshStandardMaterial({color:0xffc83d,emissive:0x8a4a00,emissiveIntensity:1.4,metalness:.65,roughness:.25});
 for(const p of [[-6,1.1,18],[6,1.1,-3],[-6,1.1,-24]]){const g=new THREE.Group(),ring=new THREE.Mesh(new THREE.TorusGeometry(.22,.055,8,18),keyMat);g.add(ring);const stem=new THREE.Mesh(new THREE.BoxGeometry(.08,.45,.08),keyMat);stem.position.y=-.28;g.add(stem);g.position.set(...p);scene.add(g);keyMeshes.push(g);const l=new THREE.PointLight(0xffbd37,1.2,3);l.position.set(...p);scene.add(l);}
 monster=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,1.15,5,8),mat(0x15151a));body.position.y=1.15;monster.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.42,16,12),mat(0x29232a));head.position.y=2.05;monster.add(head);const eyeMat=new THREE.MeshBasicMaterial({color:0xff1010});for(let x of [-.17,.17]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),eyeMat);eye.position.set(x,2.1,-.34);monster.add(eye);}for(let x of [-.62,.62]){const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.95,4,6),mat(0x21191f));arm.position.set(x,1.1,-.02);monster.add(arm);}monster.position.set(5,0,-31);scene.add(monster);
 player={pos:camera.position,vel:new THREE.Vector3()};window.addEventListener('resize',resize);
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function send(type,data={}){if(net&&net.readyState===WebSocket.OPEN)net.send(JSON.stringify({type,...data}));}
function connectServer(){return new Promise((resolve,reject)=>{try{net=new WebSocket(SERVER_URL);}catch(e){reject(e);return;}const timer=setTimeout(()=>reject(new Error('Server connection timed out. Check the server URL.')),7000);net.onopen=()=>{clearTimeout(timer);$('networkStatus').textContent='Connected to multiplayer server.';resolve();};net.onerror=()=>{$('networkStatus').textContent='Could not connect. Deploy the multiplayer server first.';};net.onclose=()=>{$('networkStatus').textContent='Disconnected from server.';};net.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}handleMessage(m);};});}
function makeRemote(id){const g=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.32,.75,4,7),mat(0x287caa)),head=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),mat(0xb8c5ce));body.position.y=.8;head.position.y=1.55;g.add(body,head);g.position.y=0;scene.add(g);remoteMeshes.set(id,g);return g;}
function syncRemote(){for(const [id,p] of Object.entries(players)){if(id===myId)continue;let g=remoteMeshes.get(id)||makeRemote(id);g.visible=!p.down;g.position.set(p.x||0,0,p.z||0);}for(const [id,g] of remoteMeshes){if(!players[id]||id===myId){scene.remove(g);remoteMeshes.delete(id);}}}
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
function update(dt){
 if(!running||paused||won)return;
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 let f=(pressed.KeyW?1:0)-(pressed.KeyS?1:0)+move.y,r=(pressed.KeyD?1:0)-(pressed.KeyA?1:0)+move.x;const speed=(pressed.ShiftLeft||pressed.run?5.4:3.1),dir=forward.multiplyScalar(f).add(right.multiplyScalar(r));if(dir.length()>1)dir.normalize();
 camera.position.addScaledVector(dir,speed*dt);camera.position.x=clamp(camera.position.x,-7.7,7.7);camera.position.z=clamp(camera.position.z,-37,28);camera.position.y=1.65;camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 flash.visible=flashOn;flash.position.copy(camera.position);flash.target.position.copy(camera.position).add(forward.clone().multiplyScalar(6)).add(new THREE.Vector3(0,-.25,0));
 keyMeshes.forEach((k,i)=>{if(!k.visible)return;k.rotation.y+=dt*1.5;k.position.y=1.1+Math.sin(performance.now()*.002+i)*.12;if(camera.position.distanceTo(k.position)<1.35){if(roomId)send('collect-key',{index:i});else collectLocal(i);}});
 if(roomId){const me=players[myId];if(me&&me.down)say('YOU ARE DOWN — WAIT FOR A TEAMMATE');else{const down=Object.values(players).find(p=>p.down);if(down){const dx=down.x-camera.position.x,dz=down.z-camera.position.z;if(Math.hypot(dx,dz)<2.2){$('revive').classList.remove('hidden');if(pressed.revive){if(!reviveStart)reviveStart=performance.now();const sec=(performance.now()-reviveStart)/1000;say(`REVIVING TEAMMATE ${Math.min(5,sec).toFixed(1)}/5.0s`);if(performance.now()-reviveLastSend>250){send('revive',{target:down.id});reviveLastSend=performance.now();}}else{if(reviveStart)send('revive-cancel');reviveStart=0;reviveLastSend=0;}}else{$('revive').classList.add('hidden');if(reviveStart)send('revive-cancel');reviveStart=0;reviveLastSend=0;}}else $('revive').classList.add('hidden');}}
 let target;if(roomId){const active=Object.values(players).filter(p=>!p.down);if(active.length){const nearest=active.sort((a,b)=>Math.hypot(a.x-monster.position.x,a.z-monster.position.z)-Math.hypot(b.x-monster.position.x,b.z-monster.position.z))[0];target=new THREE.Vector3(nearest.x,0,nearest.z);}}
 if(!target)target=new THREE.Vector3(camera.position.x,0,camera.position.z);
 const to=target.clone().sub(monster.position),dist=to.length();monsterAlert=dist<17;$('alert').classList.toggle('hidden',!monsterAlert);
 if(!roomId&&dist>1.35){to.normalize();monster.position.addScaledVector(to,(monsterSpeed+keyCount*.13)*dt);monster.lookAt(target.x,1.2,target.z);}
 if(!roomId&&dist<1.65){damageClock+=dt;if(damageClock>.75){health=Math.max(0,health-9);$('health').textContent=health;damageClock=0;say('The monster caught you! Run!');if(health===0)finish(false);}}else damageClock=0;
 if(!roomId&&keyCount===3&&camera.position.z<-36&&Math.abs(camera.position.x)<2.4)finish(true);
 if(roomId){const now=performance.now();if(now-lastSend>70){lastSend=now;send('move',{x:camera.position.x,z:camera.position.z,yaw});}}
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
 $('revive').onpointerdown=()=>pressed.revive=true;$('revive').onpointerup=$('revive').onpointercancel=()=>{pressed.revive=false;reviveStart=0;reviveLastSend=0;send('revive-cancel');};
 window.addEventListener('keydown',e=>{pressed[e.code]=true;if(e.code==='KeyE')interact();if(e.code==='Escape'&&running){paused=!paused;show(paused?'pausemenu':'');$('hud').classList.toggle('hidden',paused);}});window.addEventListener('keyup',e=>pressed[e.code]=false);
 renderer.domElement.addEventListener('click',()=>{if(!isMobile&&running&&!paused)renderer.domElement.requestPointerLock?.();});document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.25,1.25);}});
 let look=null;renderer.domElement.addEventListener('pointerdown',e=>{if(isMobile&&e.clientX>innerWidth*.38){look={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointermove',e=>{if(look){yaw-=(e.clientX-look.x)*.006;pitch=clamp(pitch-(e.clientY-look.y)*.006,-1.2,1.2);look={x:e.clientX,y:e.clientY};}});renderer.domElement.addEventListener('pointerup',()=>look=null);
 const stick=$('stick'),knob=$('knob');let stickId=null;stick.addEventListener('pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);joystick(e);});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId)joystick(e);});
 function joystick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=38;if(len>max){dx*=max/len;dy*=max/len;}move.x=dx/max;move.y=-dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;}
 function release(){stickId=null;move.x=0;move.y=0;knob.style.transform='translate(0,0)';}stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);
}
function boot(){makeWorld();bind();let p=0;const timer=setInterval(()=>{p+=10;$('loadbar').style.width=p+'%';$('loadtext').textContent=p<100?'Preparing the school...':'Ready';if(p>=100){clearInterval(timer);show('menu');}},100);animate();}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);}boot();
