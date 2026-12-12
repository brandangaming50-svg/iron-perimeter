import * as pc from 'playcanvas';
import { SOLIDS, BOXES, RACE_SOLIDS, RACE_BOXES, RACE_CHECKPOINTS } from './map.js';
import { surface, texture } from './textures.js';

export function mat(r, g, b, glow) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(r, g, b);
  m.gloss = 0.38;
  m.metalness = 0.08;
  m.useMetalness = true;
  if (glow) {
    m.emissive = new pc.Color(r, g, b);
    m.emissiveIntensity = 1.4;
  }
  m.update();
  return m;
}

export function shape(parent, type, pos, size, material) {
  const e = new pc.Entity();
  e.addComponent('render', { type, material, castShadows: true, receiveShadows: true });
  e.setLocalPosition(...pos);
  e.setLocalScale(...size);
  parent.addChild(e);
  return e;
}

export function buildBase(app) {
  app.scene.gammaCorrection = pc.GAMMA_SRGB;
  app.scene.toneMapping = pc.TONEMAP_ACES;
  app.graphicsDevice.maxAnisotropy = 16;

  const battleRoot = new pc.Entity();
  const raceRoot = new pc.Entity();
  raceRoot.enabled = false;
  app.root.addChild(battleRoot);
  app.root.addChild(raceRoot);

  const detail = new pc.Entity();
  battleRoot.addChild(detail);

  const put = (type, pos, size, m, parent = battleRoot) => {
    return shape(parent, type, pos, size, m);
  };
  const tile = n => Math.max(1, Math.round(n / 3));

  const soft = texture(app, 128, g => {
    const r = g.createRadialGradient(64, 64, 16, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.65)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const ao = mat(0, 0, 0);
  ao.opacityMap = soft;
  ao.blendType = pc.BLEND_NORMAL;
  ao.depthWrite = false;
  ao.update();

  // Shared 400x400 Base Ground
  const ground = put('box', Array.of(0, -0.5, 0), Array.of(400, 1, 400), surface(app, 'grass', 100, 100), app.root);
  ground.render.castShadows = false;

  // --- 1. BATTLEGROUND ROADS & OBJECTS ---
  put('plane', Array.of(0, 0.01, 0), Array.of(14, 1, 400), surface(app, 'road', 2, 50), battleRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.015, 0), Array.of(400, 1, 14), surface(app, 'road', 50, 2), battleRoot).render.castShadows = false;
  put('plane', Array.of(-90, 0.018, 0), Array.of(10, 1, 360), surface(app, 'road', 2, 45), battleRoot).render.castShadows = false;
  put('plane', Array.of(90, 0.018, 0), Array.of(10, 1, 360), surface(app, 'road', 2, 45), battleRoot).render.castShadows = false;

  const leaf = mat(0.11, 0.3, 0.09);
  const bush = mat(0.18, 0.38, 0.11);

  for (let i = 0; i < SOLIDS.length; i++) {
    const item = SOLIDS.at(i);
    const box = BOXES.at(i);
    const x = item.at(0), z = item.at(1), w = item.at(2), h = item.at(3), d = item.at(4), kind = item.at(5);
    const yCenter = (box.min.at(1) + box.max.at(1)) / 2;

    if (kind === 'wood' && w < 1) {
      put('cylinder', Array.of(x, 1.9, z), Array.of(0.65, 3.8, 0.65), surface(app, 'wood'), battleRoot);
      for (let k = 0; k < 3; k++) {
        put('cone', Array.of(x, 3.5 + k * 1.25, z), Array.of(4.0 - k * 0.9, 2.3, 4.0 - k * 0.9), leaf, battleRoot);
      }
    } else if (kind === 'rock') {
      put('sphere', Array.of(x, 0.55, z), Array.of(w * 1.1, h * 1.4, d * 1.05), surface(app, 'rock'), battleRoot);
    } else if (kind === 'sand') {
      for (let row = 0; row < 3; row++) {
        for (let c = 0; c < 5; c++) {
          put('capsule', Array.of(x - 2 + c, 0.2 + row * 0.4, z), Array.of(0.42, 0.55, w / 5), surface(app, 'sand'), battleRoot).setLocalEulerAngles(0, 0, 90);
        }
      }
    } else {
      put('box', Array.of(x, yCenter, z), Array.of(w, h, d), surface(app, kind, tile(Math.max(w, d)), tile(h)), battleRoot);
    }
    if (box.min.at(1) === 0) {
      put('plane', Array.of(x, 0.03, z), Array.of(w * 1.3, 1, d * 1.3), ao, battleRoot).render.castShadows = false;
    }
  }

  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 800; i++) {
    const x = rand() * 380 - 190, z = rand() * 380 - 190, s = 0.25 + rand() * 0.45;
    if (Math.abs(x) < 8 || Math.abs(z) < 8 || BOXES.some(b => x > b.min.at(0) - 1.5 && x < b.max.at(0) + 1.5 && z > b.min.at(2) - 1.5 && z < b.max.at(2) + 1.5)) continue;
    const sc = put(i % 7 ? 'cone' : 'sphere', Array.of(x, s / 3, z), Array.of(s, i % 7 ? s * 1.4 : s * 0.65, s), i % 7 ? bush : surface(app, 'rock'), detail);
    sc.render.castShadows = false;
  }

  // --- 2. DEDICATED RACING CIRCUIT TRACK & CHECKPOINTS ---
  // 4 Wide Asphalt Highway Straights forming a 300x300 Grand Prix Loop
  put('plane', Array.of(145, 0.02, 0), Array.of(36, 1, 326), surface(app, 'road', 4, 40), raceRoot).render.castShadows = false;
  put('plane', Array.of(-145, 0.02, 0), Array.of(36, 1, 326), surface(app, 'road', 4, 40), raceRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.025, 145), Array.of(326, 1, 36), surface(app, 'road', 40, 4), raceRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.025, -145), Array.of(326, 1, 36), surface(app, 'road', 40, 4), raceRoot).render.castShadows = false;
  // Inner Drift Arena Pad
  put('plane', Array.of(0, 0.015, 0), Array.of(140, 1, 140), surface(app, 'concrete', 20, 20), raceRoot).render.castShadows = false;

  for (let i = 0; i < RACE_SOLIDS.length; i++) {
    const item = RACE_SOLIDS.at(i);
    const box = RACE_BOXES.at(i);
    const x = item.at(0), z = item.at(1), w = item.at(2), h = item.at(3), d = item.at(4), kind = item.at(5);
    const yCenter = (box.min.at(1) + box.max.at(1)) / 2;
    put('box', Array.of(x, yCenter, z), Array.of(w, h, d), surface(app, kind, tile(Math.max(w, d)), tile(h)), raceRoot);
  }

  // Glowing Checkpoint Beacons
  const cpMat = mat(1.0, 0.65, 0.0, true);
  const cpActiveMat = mat(0.1, 1.0, 0.3, true);
  const cpEntities = RACE_CHECKPOINTS.map((pt, idx) => {
    const e = put('cylinder', Array.of(pt.at(0), 3.0, pt.at(1)), Array.of(12, 6, 12), idx === 0 ? cpActiveMat : cpMat, raceRoot);
    e.render.castShadows = false;
    return e;
  });

  // Sky & Lighting
  const sky = mat(0, 0, 0);
  sky.emissive = new pc.Color(1, 1, 1);
  sky.emissiveMap = texture(app, 1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s);
    k.addColorStop(0, '#163e75');
    k.addColorStop(0.45, '#6fa8dc');
    k.addColorStop(1, '#d9eaf7');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,.14)';
    for (let i = 0; i < 800; i++) {
      g.beginPath();
      g.ellipse(Math.random() * s, s * (0.14 + Math.random() * 0.32), 10 + Math.random() * 45, 4 + Math.random() * 10, 0, 0, 7);
      g.fill();
    }
  });
  sky.useLighting = false;
  sky.useFog = false;
  sky.cull = pc.CULLFACE_FRONT;
  sky.depthWrite = false;
  sky.update();
  shape(app.root, 'sphere', Array.of(0, 0, 0), Array.of(750, 750, 750), sky).render.castShadows = false;

  const sun = new pc.Entity();
  sun.addComponent('light', {
    type: 'directional', color: new pc.Color(1, 0.93, 0.8), intensity: 1.9,
    castShadows: true, shadowType: pc.SHADOW_PCF3, shadowDistance: 160,
    shadowResolution: 4096, shadowBias: 0.15, normalOffsetBias: 0.04
  });
  sun.setEulerAngles(44, 36, 0);
  app.root.addChild(sun);

  app.scene.ambientLight = new pc.Color(0.46, 0.54, 0.65);
  app.scene.fog.type = pc.FOG_LINEAR;
  app.scene.fog.color = new pc.Color(0.74, 0.82, 0.88);
  app.scene.fog.start = 140;
  app.scene.fog.end = 390;

  const red = mat(0.88, 0.15, 0.1);
  const tCoords = Array.of(Array.of(0, -18), Array.of(-6, -26), Array.of(7, -30), Array.of(18, 8));
  const targets = tCoords.map(pt => {
    const x = pt.at(0), z = pt.at(1);
    return {
      entity: shape(battleRoot, 'box', Array.of(x, 0.9, z), Array.of(0.8, 1.8, 0.4), red),
      hp: 100,
      box: { min: Array.of(x - 0.4, 0, z - 0.2), max: Array.of(x + 0.4, 1.8, z + 0.2) }
    };
  });

  const worldState = {
    boxes: BOXES,
    targets,
    sun,
    checkpoints: RACE_CHECKPOINTS,
    cpEntities,
    cpMat,
    cpActiveMat,
    setMode(mode) {
      const isRace = mode === 'racing';
      battleRoot.enabled = !isRace;
      raceRoot.enabled = isRace;
      worldState.boxes = isRace ? RACE_BOXES : BOXES;
    },
    setQuality(q) {
      Object.assign(sun.light, { castShadows: q.shadows, shadowResolution: q.res, shadowDistance: q.dist });
      detail.enabled = q.detail;
    }
  };
  return worldState;
}
