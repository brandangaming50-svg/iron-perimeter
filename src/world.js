import * as pc from 'playcanvas';
import { SOLIDS, BOXES } from './map.js';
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

  // Clone BOXES so we can safely add enterable building wall colliders
  const allBoxes = [...BOXES];

  const fixed = app.batcher.addGroup('base', false, 80);
  const extra = app.batcher.addGroup('detail', false, 80);
  const detail = new pc.Entity();
  app.root.addChild(detail);

  const put = (type, pos, size, m, group = fixed, parent = app.root) => {
    const e = shape(parent, type, pos, size, m);
    e.render.batchGroupId = group.id;
    return e;
  };
  const tile = n => Math.max(1, Math.round(n / 3));

  // Helper to add a solid wall/floor piece AND register its collision box
  const addSolidWall = (x, y, z, w, h, d, kind, registerCollision = true) => {
    put('box', [x, y, z], [w, h, d], surface(app, kind, tile(Math.max(w, d)), tile(h)));
    if (registerCollision) {
      allBoxes.push({
        min: [x - w / 2, y - h / 2, z - d / 2],
        max: [x + w / 2, y + h / 2, z + d / 2]
      });
    }
  };

  // Builds an enterable house with front doorway, side windows, inner room, and roof
  const buildEnterableHouse = (cx, cz, wallKind = 'concrete', roofKind = 'metal') => {
    const W = 12; // Total width (X)
    const D = 10; // Total depth (Z)
    const H = 4.2; // Wall height
    const T = 0.4; // Wall thickness
    const doorW = 2.4;
    const doorH = 2.6;

    // 1. Floor slab (slightly raised, thin enough to step onto smoothly)
    addSolidWall(cx, 0.08, cz, W, 0.16, D, 'concrete', true);

    // 2. Back wall (Solid)
    addSolidWall(cx, H / 2, cz - D / 2 + T / 2, W, H, T, wallKind, true);

    // 3. Front wall with centered doorway (Left side, Right side, Header above door)
    const sideW = (W - doorW) / 2;
    addSolidWall(cx - (doorW / 2 + sideW / 2), H / 2, cz + D / 2 - T / 2, sideW, H, T, wallKind, true);
    addSolidWall(cx + (doorW / 2 + sideW / 2), H / 2, cz + D / 2 - T / 2, sideW, H, T, wallKind, true);
    addSolidWall(cx, doorH + (H - doorH) / 2, cz + D / 2 - T / 2, doorW, H - doorH, T, wallKind, true);

    // 4. Left & Right walls with waist-high window openings (bottom sill + top header + pillars)
    const winBottom = 1.1;
    const winTop = 2.7;
    const winSpan = 3.0;
    const pillarD = (D - winSpan) / 2;

    [-1, 1].forEach(dir => {
      const wx = cx + dir * (W / 2 - T / 2);
      // Bottom sill (blocks walking through window, allows shooting out)
      addSolidWall(wx, winBottom / 2, cz, T, winBottom, winSpan, wallKind, true);
      // Top header above window
      addSolidWall(wx, winTop + (H - winTop) / 2, cz, T, H - winTop, winSpan, wallKind, true);
      // Front & Back corner pillars
      addSolidWall(wx, H / 2, cz - (winSpan / 2 + pillarD / 2), T, H, pillarD, wallKind, true);
      addSolidWall(wx, H / 2, cz + (winSpan / 2 + pillarD / 2), T, H, pillarD, wallKind, true);
    });

    // 5. Interior partition wall (splits house into 2 rooms with an interior doorway)
    addSolidWall(cx - 2.0, H / 2, cz - 0.5, 6.5, H, 0.3, wallKind, true);

    // 6. Roof overhang
    addSolidWall(cx, H + 0.2, cz, W + 0.8, 0.4, D + 0.8, roofKind, true);

    // 7. Interior ceiling light so rooms aren't pitch black
    const roomLight = new pc.Entity();
    roomLight.addComponent('light', {
      type: 'point',
      color: new pc.Color(1, 0.9, 0.75),
      intensity: 1.5,
      range: 14,
      castShadows: false
    });
    roomLight.setLocalPosition(cx, H - 0.4, cz);
    app.root.addChild(roomLight);
  };

  // Place 4 Enterable Buildings near key road intersections
  buildEnterableHouse(-22, -22, 'brick', 'metal');
  buildEnterableHouse(24, -25, 'concrete', 'wood');
  buildEnterableHouse(-24, 24, 'wood', 'metal');
  buildEnterableHouse(25, 22, 'brick', 'concrete');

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

  // 400x400 Ground & Highway Network
  const ground = put('box', [0, -0.5, 0], [400, 1, 400], surface(app, 'grass', 100, 100));
  ground.render.castShadows = false;
  put('plane', [0, 0.01, 0], [14, 1, 400], surface(app, 'road', 2, 50)).render.castShadows = false;
  put('plane', [0, 0.015, 0], [400, 1, 14], surface(app, 'road', 50, 2)).render.castShadows = false;
  put('plane', [-90, 0.018, 0], [10, 1, 360], surface(app, 'road', 2, 45)).render.castShadows = false;
  put('plane', [90, 0.018, 0], [10, 1, 360], surface(app, 'road', 2, 45)).render.castShadows = false;

  const leaf = mat(0.11, 0.3, 0.09);
  const bush = mat(0.18, 0.38, 0.11);

  for (let i = 0; i < SOLIDS.length; i++) {
    const item = SOLIDS.at(i);
    const box = BOXES.at(i);
    const x = item.at(0), z = item.at(1), w = item.at(2), h = item.at(3), d = item.at(4), kind = item.at(5);
    const yCenter = (box.min.at(1) + box.max.at(1)) / 2;

    if (kind === 'wood' && w < 1) {
      put('cylinder', [x, 1.9, z], [0.65, 3.8, 0.65], surface(app, 'wood'));
      for (let k = 0; k < 3; k++) {
        put('cone', [x, 3.5 + k * 1.25, z], [4.0 - k * 0.9, 2.3, 4.0 - k * 0.9], leaf);
      }
    } else if (kind === 'rock') {
      put('sphere', [x, 0.55, z], [w * 1.1, h * 1.4, d * 1.05], surface(app, 'rock'));
    } else if (kind === 'sand') {
      for (let row = 0; row < 3; row++) {
        for (let c = 0; c < 5; c++) {
          put('capsule', [x - 2 + c, 0.2 + row * 0.4, z], [0.42, 0.55, w / 5], surface(app, 'sand')).setLocalEulerAngles(0, 0, 90);
        }
      }
    } else {
      put('box', [x, yCenter, z], [w, h, d], surface(app, kind, tile(Math.max(w, d)), tile(h)));
    }
    if (box.min.at(1) === 0) {
      put('plane', [x, 0.03, z], [w * 1.3, 1, d * 1.3], ao).render.castShadows = false;
    }
  }

  let seed = 7;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 1200; i++) {
    const x = rand() * 380 - 190, z = rand() * 380 - 190, s = 0.25 + rand() * 0.45;
    if (Math.abs(x) < 8 || Math.abs(z) < 8 || allBoxes.some(b => x > b.min.at(0) - 1.5 && x < b.max.at(0) + 1.5 && z > b.min.at(2) - 1.5 && z < b.max.at(2) + 1.5)) continue;
    const high = i % 2;
    const sc = put(i % 7 ? 'cone' : 'sphere', [x, s / 3, z], [s, i % 7 ? s * 1.4 : s * 0.65, s], i % 7 ? bush : surface(app, 'rock'), high ? extra : fixed, high ? detail : app.root);
    sc.render.castShadows = false;
  }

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
  shape(app.root, 'sphere', [0, 0, 0], [750, 750, 750], sky).render.castShadows = false;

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
  const tCoords = [[0, -18], [-6, -26], [7, -30], [18, 8]];
  const targets = tCoords.map(pt => {
    const x = pt.at(0), z = pt.at(1);
    return {
      entity: shape(app.root, 'box', [x, 0.9, z], [0.8, 1.8, 0.4], red),
      hp: 100,
      box: { min: [x - 0.4, 0, z - 0.2], max: [x + 0.4, 1.8, z + 0.2] }
    };
  });

  const setQuality = q => {
    Object.assign(sun.light, { castShadows: q.shadows, shadowResolution: q.res, shadowDistance: q.dist });
    detail.enabled = q.detail;
  };
  return { boxes: allBoxes, targets, sun, setQuality };
}
