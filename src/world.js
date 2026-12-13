
import * as pc from 'playcanvas';
import {
  SOLIDS, BOXES, RACE_SOLIDS, RACE_BOXES,
  RACE_CHECKPOINTS, RACE_BOOST_PADS
} from './map.js';
import { surface, texture } from './textures.js';

export function mat(r, g, b, glow = false) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(r, g, b);
  m.gloss = 0.55;
  m.metalness = 0.05;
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
  e.addComponent('render', {
    type,
    material,
    castShadows: true,
    receiveShadows: true
  });

  e.setLocalPosition(...pos);
  e.setLocalScale(...size);
  parent.addChild(e);
  return e;
}

function palm(parent, x, z, height, wood, leaves) {
  const trunk = shape(
    parent,
    'cylinder',
    [x, height / 2, z],
    [0.65, height, 0.65],
    wood
  );

  trunk.setLocalEulerAngles(0, 0, 5);

  const topY = height * 0.88;

  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;

    const lx = x + Math.cos(angle) * 2.1;
    const lz = z + Math.sin(angle) * 2.1;

    const leaf = shape(
      parent,
      'box',
      [lx, topY, lz],
      [5.0, 0.16, 0.75],
      leaves
    );

    leaf.setLocalEulerAngles(
      -12,
      -angle * 180 / Math.PI,
      Math.cos(angle) * 17
    );

    leaf.render.castShadows = false;
  }

  const coconuts = mat(0.34, 0.17, 0.06);

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;

    shape(
      parent,
      'sphere',
      [
        x + Math.cos(a) * 0.65,
        topY - 0.2,
        z + Math.sin(a) * 0.65
      ],
      [0.48, 0.48, 0.48],
      coconuts
    );
  }
}

function buildWaterfall(parent, put) {
  const cliff = mat(0.32, 0.34, 0.30);
  const darkRock = mat(0.19, 0.23, 0.24);
  const water = mat(0.25, 0.82, 0.96, true);
  const foam = mat(0.82, 0.96, 1.0);

  // Giant central cliff
  put(
    'box',
    [0, 15, -79],
    [58, 32, 11],
    cliff,
    parent
  );

  // Rocky formations
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 5.2;

    const rock = put(
      'sphere',
      [x, 18 + (i % 3) * 2, -72],
      [6 + (i % 3), 11 + (i % 4) * 2, 7],
      i % 2 ? cliff : darkRock,
      parent
    );

    rock.setLocalEulerAngles(i * 7, i * 13, i * 5);
  }

  // Waterfall sheets
  for (let i = 0; i < 3; i++) {
    const fall = put(
      'plane',
      [(i - 1) * 4, 10, -72.8],
      [5, 1, 24],
      water,
      parent
    );

    fall.setLocalEulerAngles(90, 0, 0);
    fall.render.castShadows = false;
  }

  // Waterfall pool
  put(
    'plane',
    [0, 0.08, -58],
    [62, 1, 37],
    water,
    parent
  ).render.castShadows = false;

  // Foam around waterfall
  for (let i = 0; i < 9; i++) {
    put(
      'sphere',
      [
        (i - 4) * 4.5,
        0.3,
        -51 + Math.sin(i) * 4
      ],
      [3.5, 0.3, 2.5],
      foam,
      parent
    ).render.castShadows = false;
  }

  // Waterfall side cliffs
  for (let side of [-1, 1]) {
    put(
      'cone',
      [side * 34, 13, -75],
      [18, 27, 17],
      darkRock,
      parent
    );

    put(
      'sphere',
      [side * 39, 7, -64],
      [13, 12, 14],
      cliff,
      parent
    );
  }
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

  const put = (type, pos, size, m, parent = battleRoot) =>
    shape(parent, type, pos, size, m);

  const tile = n => Math.max(1, Math.round(n / 3));

  // MATERIALS
  const grassMat = surface(app, 'grass', 100, 100);
  const sandMat = mat(0.92, 0.78, 0.48);
  const beachMat = mat(0.96, 0.85, 0.62);
  const palmWood = mat(0.38, 0.22, 0.10);
  const palmLeaves = mat(0.12, 0.48, 0.12);
  const brightLeaves = mat(0.24, 0.68, 0.16);
  const bushes = mat(0.10, 0.35, 0.10);

  // ORIGINAL BATTLEGROUND
  const ground = put(
    'box',
    [0, -0.5, 0],
    [400, 1, 400],
    grassMat,
    app.root
  );

  ground.render.castShadows = false;

  put(
    'plane',
    [0, 0.01, 0],
    [14, 1, 400],
    surface(app, 'road', 2, 50),
    battleRoot
  ).render.castShadows = false;

  put(
    'plane',
    [0, 0.015, 0],
    [400, 1, 14],
    surface(app, 'road', 50, 2),
    battleRoot
  ).render.castShadows = false;

  put(
    'plane',
    [-90, 0.018, 0],
    [10, 1, 360],
    surface(app, 'road', 2, 45),
    battleRoot
  ).render.castShadows = false;

  put(
    'plane',
    [90, 0.018, 0],
    [10, 1, 360],
    surface(app, 'road', 2, 45),
    battleRoot
  ).render.castShadows = false;

  // ORIGINAL BATTLEGROUND SOLIDS
  for (let i = 0; i < SOLIDS.length; i++) {
    const item = SOLIDS[i];
    const box = BOXES[i];

    const x = item[0];
    const z = item[1];
    const w = item[2];
    const h = item[3];
    const d = item[4];
    const kind = item[5];

    const y = (box.min[1] + box.max[1]) / 2;

    if (kind === 'wood' && w < 1) {
      put('cylinder', [x, 1.9, z], [0.65, 3.8, 0.65],
        surface(app, 'wood'));

      for (let k = 0; k < 3; k++) {
        put(
          'cone',
          [x, 3.5 + k * 1.25, z],
          [4 - k * 0.9, 2.3, 4 - k * 0.9],
          bushes
        );
      }
    } else if (kind === 'rock') {
      put(
        'sphere',
        [x, 0.55, z],
        [w * 1.1, h * 1.4, d * 1.05],
        surface(app, 'rock')
      );
    } else {
      put(
        'box',
        [x, y, z],
        [w, h, d],
        surface(app, kind, tile(Math.max(w, d)), tile(h))
      );
    }
  }

  // ORIGINAL BATTLEGROUND DETAIL
  let seed = 7;

  const rand = () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };

  for (let i = 0; i < 600; i++) {
    const x = rand() * 380 - 190;
    const z = rand() * 380 - 190;
    const s = 0.25 + rand() * 0.45;

    if (
      Math.abs(x) < 8 ||
      Math.abs(z) < 8 ||
      BOXES.some(b =>
        x > b.min[0] - 1.5 &&
        x < b.max[0] + 1.5 &&
        z > b.min[2] - 1.5 &&
        z < b.max[2] + 1.5
      )
    ) continue;

    put(
      i % 7 ? 'cone' : 'sphere',
      [x, s / 3, z],
      [s, i % 7 ? s * 1.4 : s * 0.65, s],
      i % 7 ? bushes : surface(app, 'rock'),
      detail
    ).render.castShadows = false;
  }

  // ==================================================
  // NEW TROPICAL ISLAND RACING WORLD
  // ==================================================

  const oceanMat = mat(0.015, 0.40, 0.72);
  oceanMat.gloss = 0.95;
  oceanMat.update();

  const lagoonMat = mat(0.04, 0.68, 0.76);
  const roadMat = surface(app, 'sand', 8, 45);
  const roadMatH = surface(app, 'sand', 45, 8);

  // Deep ocean surrounding island
  put(
    'plane',
    [0, -1.1, 0],
    [900, 1, 900],
    oceanMat,
    raceRoot
  ).render.castShadows = false;

  // Turquoise shallow water around beach
  put(
    'plane',
    [0, -0.35, 0],
    [460, 1, 460],
    lagoonMat,
    raceRoot
  ).render.castShadows = false;

  // Main sandy island
  put(
    'plane',
    [0, 0.025, 0],
    [404, 1, 404],
    beachMat,
    raceRoot
  ).render.castShadows = false;

  // Inner island ground
  put(
    'plane',
    [0, 0.035, 0],
    [392, 1, 392],
    sandMat,
    raceRoot
  ).render.castShadows = false;

  // RACING TRACK
  put(
    'plane',
    [144, 0.05, 0],
    [36, 1, 326],
    roadMat,
    raceRoot
  ).render.castShadows = false;

  put(
    'plane',
    [-144, 0.05, 0],
    [36, 1, 326],
    roadMat,
    raceRoot
  ).render.castShadows = false;

  put(
    'plane',
    [0, 0.055, 144],
    [326, 1, 36],
    roadMatH,
    raceRoot
  ).render.castShadows = false;

  put(
    'plane',
    [0, 0.055, -144],
    [326, 1, 36],
    roadMatH,
    raceRoot
  ).render.castShadows = false;

  // TRACK EDGE DETAILS
  const curb = mat(0.85, 0.55, 0.20);

  for (let i = -150; i <= 150; i += 15) {
    for (const side of [-1, 1]) {
      put(
        'box',
        [144 + side * 19, 0.12, i],
        [0.7, 0.22, 5],
        curb,
        raceRoot
      ).render.castShadows = false;
    }
  }

  // CHECKERED START FINISH
  const checkW = mat(0.95, 0.95, 0.95);
  const checkB = mat(0.08, 0.08, 0.10);

  for (let c = -16; c <= 16; c += 4) {
    put(
      'plane',
      [144 + c, 0.075, 0],
      [4, 1, 4],
      Math.abs(c / 4) % 2 === 0 ? checkW : checkB,
      raceRoot
    ).render.castShadows = false;
  }

  // PALM TREE ENVIRONMENT
  for (let i = -180; i <= 180; i += 25) {
    palm(raceRoot, i, -184, 8 + (i % 3), palmWood, palmLeaves);
    palm(raceRoot, i, 184, 9, palmWood, brightLeaves);

    palm(raceRoot, -184, i, 8, palmWood, brightLeaves);
    palm(raceRoot, 184, i, 9, palmWood, palmLeaves);
  }

  // BEACH VEGETATION
  for (let i = 0; i < 70; i++) {
    const x = Math.sin(i * 12.5) * 170;
    const z = Math.cos(i * 8.3) * 170;

    if (Math.abs(x) > 155 && Math.abs(z) > 155) continue;

    if (Math.abs(Math.abs(x) - 144) < 24 ||
        Math.abs(Math.abs(z) - 144) < 24) continue;

    const bush = put(
      'sphere',
      [x, 0.8, z],
      [2 + (i % 3), 1.5 + (i % 2), 2 + (i % 3)],
      i % 2 ? brightLeaves : bushes,
      raceRoot
    );

    bush.render.castShadows = false;
  }

  // LARGE TROPICAL WATERFALL
  buildWaterfall(raceRoot, put);

  // MOUNTAIN RANGE
  const mountainMat = surface(app, 'rock');
  const mountainGreen = mat(0.16, 0.35, 0.14);

  for (let i = 0; i < 18; i++) {
    const angle = i * Math.PI * 2 / 18;

    const x = Math.cos(angle) * 220;
    const z = Math.sin(angle) * 220;

    const h = 24 + (i % 5) * 10;
    const width = 30 + (i % 4) * 8;

    const mountain = put(
      'cone',
      [x, h / 2 - 2, z],
      [width, h, width],
      i % 3 === 0 ? mountainGreen : mountainMat,
      raceRoot
    );

    mountain.setLocalEulerAngles(0, i * 17, 0);
  }

  // ROCKS AROUND THE ISLAND
  for (let i = 0; i < 45; i++) {
    const angle = i * 2.399;
    const radius = 188 + (i % 4) * 5;

    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const rock = put(
      'sphere',
      [x, 0.8, z],
      [4 + i % 4, 2 + i % 3, 5 + i % 3],
      mountainMat,
      raceRoot
    );

    rock.setLocalEulerAngles(i * 11, i * 17, i * 7);
  }

  // ORIGINAL RACE SOLIDS
  const tikiEyeMat = mat(1.0, 0.35, 0.05, true);

  for (let i = 0; i < RACE_SOLIDS.length; i++) {
    const item = RACE_SOLIDS[i];
    const box = RACE_BOXES[i];

    const x = item[0];
    const z = item[1];
    const w = item[2];
    const h = item[3];
    const d = item[4];
    const kind = item[5];

    const y = (box.min[1] + box.max[1]) / 2;

    if (kind === 'palm') {
      palm(raceRoot, x, z, 7, palmWood, palmLeaves);
    } else if (kind === 'tiki') {
      put(
        'box',
        [x, y, z],
        [w, h, d],
        surface(app, 'wood', 1, 3),
        raceRoot
      );

      put(
        'box',
        [x - 0.55, h * 0.72, z + d / 2 + 0.05],
        [0.45, 0.35, 0.1],
        tikiEyeMat,
        raceRoot
      );

      put(
        'box',
        [x + 0.55, h * 0.72, z + d / 2 + 0.05],
        [0.45, 0.35, 0.1],
        tikiEyeMat,
        raceRoot
      );

      put(
        'box',
        [x, h * 0.45, z + d / 2 + 0.05],
        [1.3, 0.3, 0.1],
        tikiEyeMat,
        raceRoot
      );
    } else if (kind === 'rock') {
      put(
        'sphere',
        [x, 0.75, z],
        [w * 1.1, h * 1.2, d * 1.1],
        mountainMat,
        raceRoot
      );
    } else {
      put(
        'box',
        [x, y, z],
        [w, h, d],
        surface(app, kind, tile(Math.max(w, d)), tile(h)),
        raceRoot
      );
    }
  }

  // TURBO BOOST PADS
  const boostMat = mat(0.0, 0.9, 1.0, true);

  for (const bp of RACE_BOOST_PADS) {
    put(
      'box',
      [bp[0], 0.09, bp[1]],
      [7.5, 0.06, 11],
      boostMat,
      raceRoot
    ).render.castShadows = false;
  }

  // CHECKPOINTS
  const cpMat = mat(1.0, 0.65, 0.0, true);
  const cpActiveMat = mat(0.1, 1.0, 0.35, true);

  const cpEntities = RACE_CHECKPOINTS.map((pt, idx) => {
    const e = put(
      'cylinder',
      [pt[0], 3.0, pt[1]],
      [13, 6, 13],
      idx === 0 ? cpActiveMat : cpMat,
      raceRoot
    );

    e.render.castShadows = false;
    return e;
  });

  // SKY
  const sky = mat(0, 0, 0);

  sky.emissive = new pc.Color(1, 1, 1);

  sky.emissiveMap = texture(app, 512, (g, s) => {
    const k = g.createLinearGradient(0, 0, 0, s);

    k.addColorStop(0, '#0d47a1');
    k.addColorStop(0.45, '#4fc3f7');
    k.addColorStop(1, '#e1f5fe');

    g.fillStyle = k;
    g.fillRect(0, 0, s, s);
  });

  sky.useLighting = false;
  sky.useFog = false;
  sky.cull = pc.CULLFACE_FRONT;
  sky.depthWrite = false;
  sky.update();

  shape(
    app.root,
    'sphere',
    [0, 0, 0],
    [1000, 1000, 1000],
    sky
  ).render.castShadows = false;

  // SUNLIGHT
  const sun = new pc.Entity();

  sun.addComponent('light', {
    type: 'directional',
    color: new pc.Color(1, 0.95, 0.82),
    intensity: 2.0,
    castShadows: true,
    shadowType: pc.SHADOW_PCF3,
    shadowDistance: 160,
    shadowResolution: 2048,
    shadowBias: 0.15,
    normalOffsetBias: 0.04
  });

  sun.setEulerAngles(44, 36, 0);
  app.root.addChild(sun);

  // ATMOSPHERE
  app.scene.ambientLight = new pc.Color(0.5, 0.58, 0.68);

  app.scene.fog.type = pc.FOG_LINEAR;
  app.scene.fog.color = new pc.Color(0.68, 0.84, 0.92);
  app.scene.fog.start = 170;
  app.scene.fog.end = 470;

  // ORIGINAL BATTLEGROUND TARGETS
  const red = mat(0.88, 0.15, 0.1);

  const tCoords = [
    [0, -18],
    [-6, -26],
    [7, -30],
    [18, 8]
  ];

  const targets = tCoords.map(pt => {
    const x = pt[0];
    const z = pt[1];

    return {
      entity: shape(
        battleRoot,
        'box',
        [x, 0.9, z],
        [0.8, 1.8, 0.4],
        red
      ),
      hp: 100,
      box: {
        min: [x - 0.4, 0, z - 0.2],
        max: [x + 0.4, 1.8, z + 0.2]
      }
    };
  });

  // WORLD STATE
  const worldState = {
    boxes: BOXES,
    targets,
    sun,
    checkpoints: RACE_CHECKPOINTS,
    boostPads: RACE_BOOST_PADS,
    cpEntities,
    cpMat,
    cpActiveMat,

    setMode(mode) {
      const isRace = mode === 'racing';
      const isBBR = mode === 'bbr';

      battleRoot.enabled = !isRace && !isBBR;

      // BBR AND RACING BOTH USE THE ISLAND
      raceRoot.enabled = isRace || isBBR;

      ground.render.material =
        (isRace || isBBR) ? sandMat : grassMat;

      worldState.boxes = isRace
        ? RACE_BOXES
        : isBBR
          ? []
          : BOXES;
    },

    setQuality(q) {
      Object.assign(sun.light, {
        castShadows: q.shadows,
        shadowResolution: q.res,
        shadowDistance: q.dist
      });

      detail.enabled = q.detail;
    }
  };

  return worldState;
}
