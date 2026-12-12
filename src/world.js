import * as pc from 'playcanvas';
import { SOLIDS, BOXES, RACE_SOLIDS, RACE_BOXES, RACE_CHECKPOINTS, RACE_BOOST_PADS } from './map.js';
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

  // Shared 400x400 Ground (Switches between Battle Grass & Golden Beach Sand)
  const grassMat = surface(app, 'grass', 100, 100);
  const beachSandMat = mat(0.96, 0.84, 0.52);
  const ground = put('box', Array.of(0, -0.5, 0), Array.of(400, 1, 400), grassMat, app.root);
  ground.render.castShadows = false;

  // --- 1. BATTLEGROUND ROADS & OBJECTS ---
  put('plane', Array.of(0, 0.01, 0), Array.of(14, 1, 400), surface(app, 'road', 2, 50), battleRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.015, 0), Array.of(400, 1, 14), surface(app, 'road', 50, 2), battleRoot).render.castShadows = false;
  put('plane', Array.of(-90, 0.018, 0), Array.of(10, 1, 360), surface(app, 'road', 2, 45), battleRoot).render.castShadows = false;
  put('plane', Array.of(90, 0.018, 0), Array.of(10, 1, 360), surface(app, 'road', 2, 45), battleRoot).render.castShadows = false;

  const leaf = mat(0.11, 0.3, 0.09);
  const palmLeaf = mat(0.14, 0.62, 0.14);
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

  // --- 2. BEACH BUGGY RACING GAME MODEL TRACK & TROPICAL ISLAND ---
  const oceanMat = mat(0.02, 0.65, 0.92);
  oceanMat.gloss = 0.92;
  oceanMat.update();
  const foamMat = mat(0.85, 0.96, 1.0);
  put('plane', Array.of(0, 0.01, 0), Array.of(760, 1, 760), oceanMat, raceRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.012, 0), Array.of(404, 1, 404), foamMat, raceRoot).render.castShadows = false;

  // Golden Sandy Island Base
  put('plane', Array.of(0, 0.015, 0), Array.of(392, 1, 392), beachSandMat, raceRoot).render.castShadows = false;

  // Packed Dirt Racing Track Loop (36m wide) + Red/White Racing Curbs
  const dirtTrackMat = surface(app, 'sand', 6, 45);
  const dirtTrackMatH = surface(app, 'sand', 45, 6);
  put('plane', Array.of(144, 0.025, 0), Array.of(36, 1, 326), dirtTrackMat, raceRoot).render.castShadows = false;
  put('plane', Array.of(-144, 0.025, 0), Array.of(36, 1, 326), dirtTrackMat, raceRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.03, 144), Array.of(326, 1, 36), dirtTrackMatH, raceRoot).render.castShadows = false;
  put('plane', Array.of(0, 0.03, -144), Array.of(326, 1, 36), dirtTrackMatH, raceRoot).render.castShadows = false;

  // Checkered Start / Finish Line Strip on East Straight (x = 144, z = 0)
  const checkWhite = mat(0.95, 0.95, 0.95);
  const checkBlack = mat(0.1, 0.1, 0.12);
  for (let c = -16; c <= 16; c += 4) {
    put('plane', Array.of(144 + c, 0.04, 0), Array.of(4, 1, 4), (Math.abs(c / 4) % 2 === 0) ? checkWhite : checkBlack, raceRoot).render.castShadows = false;
  }

  // Central Tropical Lagoon Water
  put('plane', Array.of(0, 0.035, 0), Array.of(78, 1, 78), oceanMat, raceRoot).render.castShadows = false;

  // Glowing Cyan Turbo Boost Pads (Like Beach Buggy Racing!)
  const boostMat = mat(0.0, 0.9, 1.0, true);
  for (const bp of RACE_BOOST_PADS) {
    const pad = put('box', Array.of(bp.at(0), 0.05, bp.at(1)), Array.of(7.5, 0.06, 11.0), boostMat, raceRoot);
    pad.render.castShadows = false;
  }

  // Tiki Totem Glowing Eyes Material
  const tikiEyeMat = mat(1.0, 0.35, 0.05, true);

  for (let i = 0; i < RACE_SOLIDS.length; i++) {
    const item = RACE_SOLIDS.at(i);
    const box = RACE_BOXES.at(i);
    const x = item.at(0), z = item.at(1), w = item.at(2), h = item.at(3), d = item.at(4), kind = item.at(5);
    const yCenter = (box.min.at(1) + box.max.at(1)) / 2;

    if (kind === 'palm') {
      put('cylinder', Array.of(x, 2.8, z), Array.of(0.55, 5.6, 0.55), surface(app, 'wood'), raceRoot);
      for (let f = 0; f < 5; f++) {
        const frond = put('box', Array.of(x, 5.5, z), Array.of(5.0, 0.18, 1.15), palmLeaf, raceRoot);
        frond.setLocalEulerAngles(16, f * 36, 0);
      }
    } else if (kind === 'tiki') {
      // Giant Polynesian Tiki Totem Pillar with Glowing Orange Eyes!
      put('box', Array.of(x, yCenter, z), Array.of(w, h, d), surface(app, 'wood', 1, 3), raceRoot);
      put('box', Array.of(x - 0.55, h * 0.72, z + d / 2 + 0.05), Array.of(0.45, 0.35, 0.1), tikiEyeMat, raceRoot);
      put('box', Array.of(x + 0.55, h * 0.72, z + d / 2 + 0.05), Array.of(0.45, 0.35, 0.1), tikiEyeMat, raceRoot);
      put('box', Array.of(x, h * 0.45, z + d / 2 + 0.05), Array.of(1.3, 0.3, 0.1), tikiEyeMat, raceRoot);
    } else if (kind === 'rock') {
      put('sphere', Array.of(x, 0.75, z), Array.of(w * 1.1, h * 1.2, d * 1.1), surface(app, 'rock'), raceRoot);
    } else {
      put('box', Array.of(x, yCenter, z), Array.of(w, h, d), surface(app, kind, tile(Math.max(w, d)), tile(h)), raceRoot);
    }
  }

  // Glowing Checkpoint Rings
  const cpMat = mat(1.0, 0.65, 0.0, true);
  const cpActiveMat = mat(0.1, 1.0, 0.35, true);
  const cpEntities = RACE_CHECKPOINTS.map((pt, idx) => {
    const e = put('cylinder', Array.of(pt.at(0), 3.0, pt.at(1)), Array.of(13, 6, 13), idx === 0 ? cpActiveMat : cpMat, raceRoot);
    e.render.castShadows = false;
    return e;
  });

  // Sky & Lighting
  const sky = mat(0, 0, 0);
  sky.emissive = new pc.Color(1, 1, 1);
  sky.emissiveMap = texture(app, 1024, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s);
    k.addColorStop(0, '#0d47a1');
    k.addColorStop(0.45, '#4fc3f7');
    k.addColorStop(1, '#e1f5fe');
    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(255,255,255,.18)';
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
    type: 'directional', color: new pc.Color(1, 0.95, 0.82), intensity: 2.0,
    castShadows: true, shadowType: pc.SHADOW_PCF3, shadowDistance: 160,
    shadowResolution: 4096, shadowBias: 0.15, normalOffsetBias: 0.04
  });
  sun.setEulerAngles(44, 36, 0);
  app.root.addChild(sun);

  app.scene.ambientLight = new pc.Color(0.5, 0.58, 0.68);
  app.scene.fog.type = pc.FOG_LINEAR;
  app.scene.fog.color = new pc.Color(0.76, 0.88, 0.96);
  app.scene.fog.start = 150;
  app.scene.fog.end = 400;

  const red = mat(0.88, 0.15, 0.1);
  const tCoords = Array.of(Array.of(0, -18), Array.of(-6, -26), Array.of(7, -30), Array.of(18, 8));
