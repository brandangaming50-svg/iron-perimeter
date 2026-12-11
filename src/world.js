import * as pc from 'playcanvas';
import { SOLIDS, ROOFS, BOXES } from './map.js';
import { surface, texture } from './textures.js';
export function mat(r, g, b, glow) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(r, g, b);
  if (glow) m.emissive = new pc.Color(r, g, b);
  m.update(); return m;
}
export function shape(parent, type, pos, size, material) {
  const e = new pc.Entity();
  e.addComponent('render', { type, material });
  e.setLocalPosition(...pos); e.setLocalScale(...size); parent.addChild(e); return e;
}
export function buildBase(app) {
  const fixed = app.batcher.addGroup('base', false, 30), extra = app.batcher.addGroup('detail', false, 30);
  const detail = new pc.Entity(); app.root.addChild(detail);
  const put = (type, pos, size, m, group = fixed, parent = app.root) => {
    const e = shape(parent, type, pos, size, m); e.render.batchGroupId = group.id; return e;
  };
  const tile = n => Math.max(1, Math.round(n/3));
  // soft dark patch under objects: a cheap stand-in for ambient occlusion
  const soft = texture(app, 64, g => { const r = g.createRadialGradient(32,32,8,32,32,32); r.addColorStop(0,'rgba(0,0,0,.7)'); r.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0,0,64,64); });
  const ao = mat(0,0,0); ao.opacityMap = soft; ao.blendType = pc.BLEND_NORMAL; ao.depthWrite = false; ao.update();
  const shade = (x, z, w, d) => put('plane', [x,0.03,z], [w*1.5,1,d*1.5], ao).render.castShadows = false;

  put('box', [0,-0.5,0], [80,1,80], surface(app,'grass',20,20));
  put('plane', [0,0.01,0], [8,1,80], surface(app,'road',1,10));
  put('plane', [0,0.02,-14], [60,1,5], surface(app,'sand',12,1));
  const roof = surface(app,'green',4,2), glass = mat(.08,.13,.18), door = surface(app,'rust'), leaf = mat(.13,.26,.1), bush = mat(.2,.34,.12);
  for (const [x,z,w,h,d,kind] of SOLIDS) {
    if (kind === 'wood') {
      put('cylinder', [x,1.5,z], [0.5,3,0.5], surface(app,'wood'));
      for (let i = 0; i < 3; i++) put('cone', [x,3+i*1.1,z], [3.4-i*0.8,2,3.4-i*0.8], leaf);
    } else if (kind === 'rock') {
      put('sphere', [x,0.45,z], [w*1.1,h*1.4,d*1.05], surface(app,'rock'));
      put('sphere', [x+0.7,0.2,z+0.6], [1,0.8,0.9], surface(app,'rock'));
    } else if (kind === 'sand') {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++)
        put('capsule', [x-2+i,0.2+row*0.4,z], [0.42,0.55,w/5], surface(app,'sand')).setLocalEulerAngles(0,0,90);
    } else put('box', [x,h/2,z], [w,h,d], surface(app,kind,tile(Math.max(w,d)),tile(h)));
    shade(x, z, w, d);
  }
  for (const [x,z] of ROOFS) {
    put('box', [x,5.2,z], [11,0.4,9], roof);
    put('box', [x,5.55,z], [3,0.5,2], surface(app,'concrete'));
    for (const side of [-1,1]) {
      put('box', [x,1.2,z+side*4.02], [1.6,2.4,0.06], door);
      for (const dx of [-3.4,3.4]) put('box', [x+dx,2.8,z+side*4.02], [1.6,1.2,0.06], glass);
    }
  }
  // small scenery with no collision; High adds the second half
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const x = rand()*74-37, z = rand()*74-37, s = 0.2+rand()*0.35;
    if (Math.abs(x) < 5 || BOXES.some(b => x > b.min[0]-1 && x < b.max[0]+1 && z > b.min[2]-1 && z < b.max[2]+1)) continue;
    const high = i % 2;
    put(i % 9 ? 'cone' : 'sphere', [x,s/3,z], [s,i % 9 ? s*1.3 : s*0.6,s], i % 9 ? bush : surface(app,'rock'), high ? extra : fixed, high ? detail : app.root).render.castShadows = false;
  }

  // V2 HIGH DETAIL BATTLEFIELD
  const roadEdge = mat(.72,.62,.32);
  const roadLine = mat(.82,.78,.58);
  const metal = mat(.19,.23,.24);
  const detailGreen = mat(.16,.29,.12);
  // Road markings
  for (const x of [-3.45,3.45]) {
    put('box',[x,.045,0],[.09,.025,78],roadEdge);
  }
  for (let z=-36; z<38; z+=7) {
    put('box',[0,.05,z],[.12,.025,3.2],roadLine);
  }
  // High-quality scenery: barriers, grass and stones
  for (let i=0;i<38;i++) {
    const x=(rand()*2-1)*34;
    const z=(rand()*2-1)*34;
    if (Math.abs(x)<6 || BOXES.some(b =>
      x>b.min[0]-2 && x<b.max[0]+2 &&
      z>b.min[2]-2 && z<b.max[2]+2
    )) continue;
    const h=.25+rand()*.45;
    const tuft=put('cone',[x,h/2,z],[.18,h,.18],detailGreen,extra,detail);
    tuft.render.castShadows=false;
  }
  for (const [x,z] of [[-7,-8],[7,-8],[-7,12],[7,12],[-13,22],[13,22]]) {
    const barrier=put('box',[x,.55,z],[2.8,1.1,.35],metal,extra,detail);
    barrier.render.castShadows=false;
    put('box',[x,.57,z-.19],[.18,.75,.025],roadEdge,extra,detail);
  }
  const lampPole = mat(.12,.15,.16);
  const lampGlow = mat(1,.72,.32,true);
  for (const [x,z] of [[-11,-30],[11,-30],[-11,30],[11,30]]) {
    put('cylinder',[x,2.4,z],[.12,4.8,.12],lampPole,extra,detail);
    put('box',[x,4.85,z],[.8,.12,.8],lampGlow,extra,detail);
    put('box',[x,4.65,z],[.5,.18,.5],lampGlow,extra,detail);
  }

  const sky = mat(0,0,0);
  sky.emissive = new pc.Color(1,1,1);
  sky.emissiveMap = texture(app, 512, (g,s) => {
    const k = g.createLinearGradient(0,0,0,s); k.addColorStop(0,'#3f6fae'); k.addColorStop(0.5,'#b9cbd8'); k.addColorStop(1,'#8f9a8c'); g.fillStyle = k; g.fillRect(0,0,s,s);
    g.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 500; i++) { g.beginPath(); g.ellipse(Math.random()*s, s*(0.2+Math.random()*0.25), 6+Math.random()*30, 3+Math.random()*7, 0, 0, 7); g.fill(); }
  });
  sky.useLighting = false; sky.useFog = false; sky.cull = pc.CULLFACE_FRONT; sky.depthWrite = false; sky.update();
  shape(app.root, 'sphere', [0,0,0], [300,300,300], sky).render.castShadows = false;

  const sun = new pc.Entity();
  sun.addComponent('light', { type:'directional', color:new pc.Color(1,.9,.74), intensity:1.5, castShadows:true, shadowDistance:35, shadowResolution:1024, shadowBias:0.2, normalOffsetBias:0.05 });
  sun.setEulerAngles(48, 35, 0); app.root.addChild(sun);
  app.scene.ambientLight = new pc.Color(.4,.45,.55);
  app.scene.fog.type = pc.FOG_LINEAR; app.scene.fog.color = new pc.Color(.62,.69,.72);
  app.scene.fog.start = 35; app.scene.fog.end = 120;
  const red = mat(.85,.15,.1);
  const targets = [[0,-18],[-6,-26],[7,-30],[18,8],[-16,-6]].map(([x,z]) => ({
    entity: shape(app.root,'box',[x,0.9,z],[0.8,1.8,0.4],red), hp:100,
    box:{ min:[x-.4,0,z-.2], max:[x+.4,1.8,z+.2] } }));
  const setQuality = q => {
    Object.assign(sun.light, { castShadows:q.shadows, shadowResolution:q.res, shadowDistance:q.dist });
    detail.enabled = q.detail;
    if (q.ambient) app.scene.ambientLight = new pc.Color(...q.ambient);
    if (q.fogStart !== undefined) app.scene.fog.start = q.fogStart;
    if (q.fogEnd !== undefined) app.scene.fog.end = q.fogEnd;
  };
  return { boxes:BOXES, targets, sun, setQuality };
}
