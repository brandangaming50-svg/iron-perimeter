import * as pc from 'playcanvas';
import { SOLIDS, ROOFS, BOXES } from './map.js';
import { surface, texture } from './textures.js';

export function mat(r, g, b, glow) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(r, g, b);
  m.gloss = 0.35;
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
  // 4K HDR Filmic Tone Mapping & Sharp Texture Filtering
  app.scene.gammaCorrection = pc.GAMMA_SRGB;
  app.scene.toneMapping = pc.TONEMAP_ACES;
  app.graphicsDevice.maxAnisotropy = 16;

  const fixed = app.batcher.addGroup('base', false, 60);
  const extra = app.batcher.addGroup('detail', false, 60);
  const detail = new pc.Entity();
  app.root.addChild(detail);

  const put = (type, pos, size, m, group = fixed, parent = app.root) => {
    const e = shape(parent, type, pos, size, m);
    e.render.batchGroupId = group.id;
    return e;
  };
  const tile = n => Math.max(1, Math.round(n / 3));

  // Soft Ambient Occlusion ground shadow patch
  const soft = texture(app, 128, g => {
    const r = g.createRadialGradient(64, 64, 16, 64, 64, 64);
    r.addColorStop(0, 'rgba(0,0,0,.68)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const ao = mat(0, 0, 0);
  ao.opacityMap = soft;
  ao.blendType = pc.BLEND_NORMAL;
  ao.depthWrite = false;
  ao.update();
  const shade = (x, z, w, d) => {
    const s = put('plane', Array.of(x, 0.03, z), Array.of(w * 1.5, 1, d * 1.5), ao);
    s.render.castShadows = false;
  };

  // Enlarged 240x240 Ground & Highway Cross Roads
  const ground = put('box', Array.of(0, -0.5, 0), Array.of(240, 1, 240), surface(app, 'grass', 60, 60));
  ground.render.castShadows = false;
  put('plane', Array.of(0, 0.01, 0), Array.of(12, 1, 240), surface(app, 'road', 2, 30)).render.castShadows = false;
  put('plane', Array.of(0, 0.015, 0), Array.of(240, 1, 12), surface(app, 'road', 30, 2)).render.castShadows = false;
  put('plane', Array.of(0, 0.02, -14), Array.of(120, 1, 6), surface(app, 'sand', 24, 1)).render.castShadows = false;

  const roof = surface(app, 'green', 4, 2);
  const glass = mat(0.06, 0.16, 0.25);
  glass.gloss = 0.92;
  glass.metalness = 0.7;
  glass.update();

  const door = surface(app, 'rust');
  const leaf = mat(0.11, 0.3, 0.09);
  const bush = mat(0.18, 0.38, 0.11);

  for (const item of SOLIDS) {
    const x = item.at(0), z = item.at(1), w = item.at(2), h = item.at(3), d = item.at(4), kind = item.at(5);
    if (kind === 'wood') {
      put('cylinder', Array.of(x, 1.75, z), Array.of(0.6, 3.5, 0.6), surface(app, 'wood'));
      for (let i = 0; i < 3; i++) {
        put('cone', Array.of(x, 3.3 + i * 1.2, z), Array.of(3.8 - i * 0.9, 2.2, 3.8 - i * 0.9), leaf);
      }
    } else if (kind === 'rock') {
      put('sphere', Array.of(x, 0.5, z), Array.of(w * 1.1, h * 1.4, d * 1.05), surface(app, 'rock'));
      put('sphere', Array.of(x + 0.8, 0.25, z + 0.7), Array.of(1.2, 0.9, 1.1), surface(app, 'rock'));
    } else if (kind === 'sand') {
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 5; i++) {
          put('capsule', Array.of(x - 2 + i, 0.2 + row * 0.4, z), Array.of(0.42, 0.55, w / 5), surface(app, 'sand')).setLocalEulerAngles(0, 0, 90);
        }
      }
    } else {
      put('box', Array.of(x, h / 2, z), Array.of(w, h, d), surface(app, kind, tile(Math.max(w, d)), tile(h)));
    }
    shade(x, z, w, d);
  }

  for (const rPos of ROOFS) {
    const x = rPos.at(0), z = rPos.at(1);
    put('box', Array.of(x, 5.2, z), Array.of(11, 0.4, 9), roof);
    put('box', Array.of(x, 5.55, z), Array.of(3, 0.5, 2), surface(app, 'concrete'));
    const sides = Array.of(-1, 1);
    for (const side of sides) {
      put('box', Array.of(x, 1.2, z + side * 4.02), Array.of(1.6, 2.4, 0.06), door);
      const dxs = Array.of(-3.4, 3.4);
      for (const dx of dxs) {
        put('box', Array.of(x + dx, 2.8, z + side * 4.02), Array.of(1.6, 1.2, 0.06), glass);
      }
    }
  }

  // Rich Foliage & Rocks across 240x240 map
  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 850; i++) {
    const x = rand() * 226 - 113, z = rand() * 226 - 113, s = 0.25 + rand() * 0.45;
    if (Math.abs(x) < 7 || Math.abs(z) < 7 || BOXES.some(b => x > b.min.at(0) - 1.5 && x < b.max.at(0) + 1.5 && z > b.min.at(2) - 1.5 && z < b.max.at(2) + 1.5)) continue;
    const high = i % 2;
    const sc = put(i % 7 ? 'cone' : 'sphere', Array.of(x, s / 3, z), Array.of(s, i % 7 ? s * 1.4 : s * 0.65, s), i % 7 ? bush : surface(app, 'rock'), high ? extra : fixed, high ? detail : app.root);
    sc.render.castShadows = false;
  }

  // High-Res 1024px Sky Dome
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
  shape(app.root, 'sphere', Array.of(0, 0, 0), Array.of(520, 520, 520), sky).render.castShadows = false;

  // 4K Soft PCF3 Directional Sunlight & Atmospheric Fog
  const sun = new pc.Entity();
  sun.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1, 0.93, 0.8),
    intensity: 1.9,
    castShadows: true,
    shadowType: pc.SHADOW_PCF3,
    shadowDistance: 150,
    shadowResolution: 4096,
    shadowBias: 0.15,
    normalOffsetBias: 0.04
  });
  sun.setEulerAngles(44, 36, 0);
  app.root.addChild(sun);

  app.scene.ambientLight = new pc.Color(0.46, 0.54, 0.65);
  app.scene.fog.type = pc.FOG_LINEAR;
  app.scene.fog.color = new pc.Color(0.74, 0.82, 0.88);
  app.scene.fog.start = 110;
  app.scene.fog.end = 280;

  const red = mat(0.88, 0.15, 0.1);
  const tCoords = Array.of(
    Array.of(0, -18), Array.of(-6, -26), Array.of(7, -30),
    Array.of(18, 8), Array.of(-16, -6), Array.of(45, 25), Array.of(-45, -25)
  );
  const targets = tCoords.map(pt => {
    const x = pt.at(0), z = pt.at(1);
    return {
      entity: shape(app.root, 'box', Array.of(x, 0.9, z), Array.of(0.8, 1.8, 0.4), red),
      hp: 100,
      box: { min: Array.of(x - 0.4, 0, z - 0.2), max: Array.of(x + 0.4, 1.8, z + 0.2) }
    };
  });

  const setQuality = q => {
    Object.assign(sun.light, { castShadows: q.shadows, shadowResolution: q.res, shadowDistance: q.dist });
    detail.enabled = q.detail;
  };
  return { boxes: BOXES, targets, sun, setQuality };
}
