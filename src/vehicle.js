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
  // Better rendering tone mapping & gamma for realistic graphics
  app.scene.gammaCorrection = pc.GAMMA_SRGB;
  app.scene.toneMapping = pc.TONEMAP_ACES;

  const fixed = app.batcher.addGroup('base', false, 60), extra = app.batcher.addGroup('detail', false, 60);
  const detail = new pc.Entity(); app.root.addChild(detail);
  const put = (type, pos, size, m, group = fixed, parent = app.root) => {
    const e = shape(parent, type, pos, size, m); e.render.batchGroupId = group.id; return e;
  };
  const tile = n => Math.max(1, Math.round(n/3));

  // Ambient occlusion shadow patch
  const soft = texture(app, 64, g => {
    const r = g.createRadialGradient(32,32,8,32,32,32);
    r.addColorStop(0,'rgba(0,0,0,.65)'); r.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(0,0,64,64);
  });
  const ao = mat(0,0,0); ao.opacityMap = soft; ao.blendType = pc.BLEND_NORMAL; ao.depthWrite = false; ao.update();
  const shade = (x, z, w, d) => put('plane', [x,0.03,z], [w*1.5,1,d*1.5], ao).render.castShadows = false;

  // Enlarged 240x240 Ground & Highway Cross Roads
  put('box', [0,-0.5,0], [240,1,240], surface(app,'grass',60,60));
  put('plane', [0,0.01,0], [12,1,240], surface(app,'road',2,30)); // North-South Main Road
  put('plane', [0,0.015,0], [240,1,12], surface(app,'road',30,2)); // East-West Main Road
  put('plane', [0,0.02,-14], [120,1,6], surface(app,'sand',24,1));

  const roof = surface(app,'green',4,2), glass = mat(.08,.18,.26), door = surface(app,'rust'), leaf = mat(.11,.28,.09), bush = mat(.18,.36,.11);
  glass.shininess = 90; glass.update();

  for (const [x,z,w,h,d,kind] of SOLIDS) {
    if (kind === 'wood') {
      put('cylinder', [x,1.75,z], [0.6,3.5,0.6], surface(app,'wood'));
      for (let i = 0; i < 3; i++) put('cone', [x,3.3+i*1.2,z], [3.8-i*0.9,2.2,3.8-i*0.9], leaf);
    } else if (kind === 'rock') {
      put('sphere', [x,0.5,z], [w*1.1,h*1.4,d*1.05], surface(app,'rock'));
      put('sphere', [x+0.8,0.25,z+0.7], [1.2,0.9,1.1], surface(app,'rock'));
    } else if (kind === 'sand') {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++)
        put('capsule', [x-2+i,0.2+row*0.4,z], [0.42,0.55,w/5], surface(app,'sand')).setLocalEulerAngles(0,0,90);
    } else {
      put('box', [x,h/2,z], [w,h,d], surface(app,kind,tile(Math.max(w,d)),tile(h)));
    }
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

  // Dense Scenery (Bushes & Rocks) across 240x240 map
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 750; i++) {
    const x = rand()*226-113, z = rand()*226-113, s = 0.25+rand()*0.45;
    if (Math.abs(x) < 7 || Math.abs(z) < 7 || BOXES.some(b => x > b.min[0]-1.5 && x < b.max[0]+1.5 && z > b.min[2]-1.5 && z < b.max[2]+1.5)) continue;
    const high = i % 2;
    put(i % 7 ? 'cone' : 'sphere', [x,s/3,z], [s,i % 7 ? s*1.4 : s*0.65,s], i % 7 ? bush : surface(app,'rock'), high ? extra : fixed, high ? detail : app.root).render.castShadows = false;
  }

  // Vibrant Sky Dome with Sun Glow
  const sky = mat(0,0,0);
  sky.emissive = new pc.Color(1,1,1);
  sky.emissiveMap = texture(app, 512, (g,s) => {
    const k = g.createLinearGradient(0,0,0,s);
    k.addColorStop(0,'#1e4d8c'); k.addColorStop(0.45,'#7fb3d5'); k.addColorStop(1,'#d4e6f1');
    g.fillStyle = k; g.fillRect(0,0,s,s);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 650; i++) {
      g.beginPath(); g.ellipse(Math.random()*s, s*(0.15+Math.random()*0.3), 8+Math.random()*35, 3+Math.random()*8, 0, 0, 7); g.fill();
    }
  });
  sky.useLighting = false; sky.useFog = false; sky.cull = pc.CULLFACE_FRONT; sky.depthWrite = false; sky.update();
  shape(app.root, 'sphere', [0,0,0], [500,500,500], sky).render.castShadows = false;

  // Golden Hour Directional Sunlight & Fog
  const sun = new pc.Entity();
  sun.addComponent('light', {
    type:'directional', color:new pc.Color(1,.92,.78), intensity:1.8,
    castShadows:true, shadowDistance:120, shadowResolution:2048, shadowBias:0.2, normalOffsetBias:0.05
  });
  sun.setEulerAngles(45, 35, 0); app.root.addChild(sun);

  app.scene.ambientLight = new pc.Color(.45,.52,.62);
  app.scene.fog.type = pc.FOG_LINEAR;
  app.scene.fog.color = new pc.Color(.72,.80,.85);
  app.scene.fog.start = 95;
  app.scene.fog.end = 260;

  const red = mat(.85,.15,.1);
  const targets = [[0,-18],[-6,-26],[7,-30],[18,8],[-16,-6],[45,25],[-45,-25]].map(([x,z]) => ({
    entity: shape(app.root,'box',[x,0.9,z],[0.8,1.8,0.4],red), hp:100,
    box:{ min:[x-.4,0,z-.2], max:[x+.4,1.8,z+.2] }
  }));

  const setQuality = q => {
    Object.assign(sun.light, { castShadows:q.shadows, shadowResolution:q.res, shadowDistance:q.dist });
    detail.enabled = q.detail;
  };
  return { boxes:BOXES, targets, sun, setQuality };
}
