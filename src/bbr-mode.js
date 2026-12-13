
import * as pc from 'playcanvas';
import { mat, shape } from './world.js';
import {
  BUGGIES,
  MAPS,
  applyBuggyStyle,
  openGarageModal
} from './bbr-garage.js';
import { createLocalLAN } from './local-lan.js';

export function createBBRMode(app, camera) {
  const root = new pc.Entity();
  root.enabled = false;
  app.root.addChild(root);

  const lan = createLocalLAN();

  // Racing route: clockwise around the island.
  const trackPts = [
    [144, 80],
    [144, 144],
    [0, 144],
    [-144, 144],
    [-144, 0],
    [-144, -144],
    [0, -144],
    [144, -144],
    [144, 0]
  ];

  // Correct starting position:
  // Start just before the eastern start/finish line.
  const START_X = 144;
  const START_Z = -18;
  const START_YAW = 0;

  const coins = [];
  const orbs = [];
  const netCars = new Map();

  const goldMat = mat(1.0, 0.78, 0.05, true);
  const orbMat = mat(0.35, 0.2, 1.0, true);

  const carColors = [
    [0.12, 0.45, 0.95],
    [0.98, 0.72, 0.08],
    [0.12, 0.82, 0.3],
    [0.95, 0.12, 0.15]
  ];

  function put(type, pos, size, material, parent = root) {
    return shape(parent, type, pos, size, material);
  }

  // Coins and nitro pickups.
  for (let i = 0; i < trackPts.length; i++) {
    const pt = trackPts[i];
    const next = trackPts[(i + 1) % trackPts.length];

    const coin = put(
      'cylinder',
      [pt[0], 1.5, pt[1]],
      [1.7, 0.3, 1.7],
      goldMat
    );

    coin.setLocalEulerAngles(90, 0, 0);

    coins.push({
      e: coin,
      x: pt[0],
      z: pt[1],
      cd: 0
    });

    const ox = (pt[0] + next[0]) / 2;
    const oz = (pt[1] + next[1]) / 2;

    const orb = put(
      'sphere',
      [ox, 2.0, oz],
      [2.4, 2.4, 2.4],
      orbMat
    );

    orbs.push({
      e: orb,
      x: ox,
      z: oz,
      cd: 0
    });
  }

  function getNetCar(id, idx) {
    if (netCars.has(id)) return netCars.get(id);

    const car = new pc.Entity();

    const bodyMat = mat(
      ...carColors[idx % carColors.length]
    );

    bodyMat.gloss = 0.85;
    bodyMat.update();

    const darkMat = mat(0.08, 0.09, 0.11);
    const glassMat = mat(0.12, 0.3, 0.4);

    put('box', [0, 0.65, 0], [1.9, 0.65, 3.8], bodyMat, car);
    put('box', [0, 1.15, -0.15], [1.45, 0.85, 1.8], glassMat, car);
    put('box', [0, 0.95, -1.65], [1.7, 0.35, 0.35], bodyMat, car);
    put('box', [0, 0.95, 1.65], [1.7, 0.35, 0.35], bodyMat, car);

    for (const wx of [-1.0, 1.0]) {
      for (const wz of [-1.25, 1.25]) {
        const wheel = put(
          'cylinder',
          [wx, 0.48, wz],
          [0.95, 0.42, 0.95],
          darkMat,
          car
        );

        wheel.setLocalEulerAngles(0, 0, 90);
      }
    }

    root.addChild(car);

    const entry = {
      e: car,
      pos: [START_X, 0, START_Z],
      yaw: START_YAW
    };

    netCars.set(id, entry);
    return entry;
  }

  // Racing HUD.
  const ui = document.createElement('div');

  Object.assign(ui.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '999',
    display: 'none',
    fontFamily: 'Arial, sans-serif'
  });

  document.body.appendChild(ui);

  const hudTop = document.createElement('div');

  Object.assign(hudTop.style, {
    position: 'fixed',
    top: '14px',
    left: '14px',
    color: '#fff',
    fontSize: '15px',
    fontWeight: 'bold',
    textShadow: '2px 2px 4px #000'
  });

  ui.appendChild(hudTop);

  const speedBox = document.createElement('div');

  Object.assign(speedBox.style, {
    position: 'fixed',
    bottom: '115px',
    right: '18px',
    color: '#fff',
    fontSize: '22px',
    fontWeight: 'bold',
    textShadow: '2px 2px 4px #000',
    textAlign: 'right'
  });

  ui.appendChild(speedBox);

  const pupBanner = document.createElement('div');

  Object.assign(pupBanner.style, {
    position: 'fixed',
    top: '18%',
    left: '50%',
    transform: 'translateX(-50%)',
    color: '#ffeb3b',
    fontSize: '25px',
    fontWeight: 'bold',
    textShadow: '2px 2px 5px #000',
    opacity: '0',
    transition: 'opacity 0.2s',
    textAlign: 'center',
    width: '90%'
  });

  ui.appendChild(pupBanner);

  function makeButton(text, right, bottom = null) {
    const btn = document.createElement('button');
    btn.textContent = text;

    Object.assign(btn.style, {
      position: 'fixed',
      top: bottom === null ? '14px' : 'auto',
      bottom: bottom === null ? 'auto' : bottom,
      right,
      padding: '9px 12px',
      borderRadius: '12px',
      background: '#ff9800',
      color: '#111',
      fontWeight: 'bold',
      fontSize: '13px',
      border: '2px solid white',
      pointerEvents: 'auto',
      cursor: 'pointer'
    });

    ui.appendChild(btn);
    return btn;
  }

  const garageBtn = makeButton('🏎️ GARAGE', '14px');
  const lanBtn = makeButton('📡 OFFLINE 2P', '112px');

  const nosBtn = document.createElement('button');
  nosBtn.textContent = '⚡ NOS';

  Object.assign(nosBtn.style, {
    position: 'fixed',
    bottom: '115px',
    right: '105px',
    width: '72px',
    height: '72px',
    borderRadius: '50%',
    background: 'radial-gradient(#00e5ff, #0277bd)',
    color: '#fff',
    fontWeight: 'bold',
    fontSize: '17px',
    border: '3px solid #fff',
    pointerEvents: 'auto',
    boxShadow: '0 0 18px #00e5ff'
  });

  ui.appendChild(nosBtn);

  // Mini map.
  const mini = document.createElement('canvas');
  mini.width = 150;
  mini.height = 150;

  Object.assign(mini.style, {
    position: 'fixed',
    top: '65px',
    right: '14px',
    width: '105px',
    height: '105px',
    background: 'rgba(0,0,0,0.55)',
    borderRadius: '12px',
    border: '2px solid rgba(255,255,255,0.7)'
  });

  ui.appendChild(mini);

  const mctx = mini.getContext('2d');

  let nosCharge = 100;
  let nosActive = 0;
  let pWp = 0;
  let pLap = 1;
  let coinsGot = 0;
  let raceTimer = 0;
  let activeBuggy = null;
  let lastPlayer = null;
  let lastVehicles = null;
  let finished = false;

  function showBanner(txt, persist = false) {
    pupBanner.innerHTML = txt;
    pupBanner.style.opacity = '1';

    if (!persist) {
      setTimeout(() => {
        pupBanner.style.opacity = '0';
      }, 1400);
    }
  }

  function applyMapTheme(mapSpec) {
    if (mapSpec && mapSpec.sky) {
      app.scene.fog.color = new pc.Color(...mapSpec.sky);
    }
  }

  garageBtn.addEventListener('pointerdown', e => {
    e.stopPropagation();

    openGarageModal((buggySpec, mapSpec) => {
      if (activeBuggy) {
        applyBuggyStyle(
          activeBuggy.entity,
          activeBuggy.mesh,
          buggySpec
        );
      }

      applyMapTheme(mapSpec);
      showBanner(`🔥 ${buggySpec.name.toUpperCase()}!`);
    });
  });

  lanBtn.addEventListener('pointerdown', e => {
    e.stopPropagation();

    lan.openOfflineLobby(slot => {
      if (lastPlayer && lastVehicles) {
        reset(lastPlayer, lastVehicles, slot);
      }

      showBanner('📡 OFFLINE HOTSPOT 2P CONNECTED!');
    });
  });

  nosBtn.addEventListener('pointerdown', e => {
    e.stopPropagation();

    if (nosCharge >= 35 && nosActive <= 0 && !finished) {
      nosActive = 2.0;
      nosCharge = Math.max(0, nosCharge - 50);
      showBanner('⚡ NITRO ACTIVATED!');
    }
  });

  // Reset race.
  function reset(player, vehicles, slotIndex = 0) {
    lastPlayer = player;
    lastVehicles = vehicles;

    pWp = 0;
    pLap = 1;
    coinsGot = 0;
    raceTimer = 0;
    nosCharge = 100;
    nosActive = 0;
    finished = false;

    pupBanner.style.opacity = '0';
    camera.camera.rect = new pc.Vec4(0, 0, 1, 1);
    camera.camera.fov = 75;

    const buggy = vehicles.list.at(2) || vehicles.list.at(0);

    if (!buggy) return;

    activeBuggy = buggy;

    const bIdx = Math.max(
      0,
      Math.min(
        BUGGIES.length - 1,
        Number(localStorage.getItem('bbr_buggy') || 0)
      )
    );

    const mIdx = Math.max(
      0,
      Math.min(
        MAPS.length - 1,
        Number(localStorage.getItem('bbr_map') || 0)
      )
    );

    applyBuggyStyle(
      buggy.entity,
      buggy.mesh,
      BUGGIES[bIdx] || BUGGIES[0]
    );

    applyMapTheme(MAPS[mIdx] || MAPS[0]);

    // Keep two local racers side by side before the start line.
    const laneOffset = slotIndex % 2 === 0 ? -4 : 4;
    const sx = START_X + laneOffset;
    const sz = START_Z - Math.floor(slotIndex / 2) * 5;

    buggy.pos.splice(0, 3, sx, 0, sz);
    buggy.yaw = START_YAW;
    buggy.speed = 0;
    buggy.nos = false;
    buggy.steerAngle = 0;

    buggy.entity.setPosition(sx, 0, sz);
    buggy.entity.setEulerAngles(0, START_YAW, 0);

    player.pos.splice(0, 3, sx, 0, sz);
    player.vehicle = buggy;
    player.yaw = START_YAW;
    buggy.driver = player;

    for (const c of coins) {
      c.cd = 0;
      c.e.enabled = true;
    }

    for (const o of orbs) {
      o.cd = 0;
      o.e.enabled = true;
    }
  }

  function drawMiniMap(v) {
    const size = 150;
    const scale = 0.43;
    const center = size / 2;

    mctx.clearRect(0, 0, size, size);

    mctx.fillStyle = 'rgba(0,0,0,0.45)';
    mctx.fillRect(0, 0, size, size);

    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 5;
    mctx.lineJoin = 'round';
    mctx.beginPath();

    trackPts.forEach((p, idx) => {
      const x = center + p[0] * scale;
      const y = center + p[1] * scale;

      if (idx === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    });

    mctx.closePath();
    mctx.stroke();

    // Start/finish marker.
    mctx.fillStyle = '#ffeb3b';
    mctx.beginPath();
    mctx.arc(
      center + START_X * scale,
      center,
      5,
      0,
      Math.PI * 2
    );
    mctx.fill();

    for (const rc of netCars.values()) {
      mctx.fillStyle = '#00e5ff';
      mctx.beginPath();
      mctx.arc(
        center + rc.pos[0] * scale,
        center + rc.pos[2] * scale,
        4,
        0,
        Math.PI * 2
      );
      mctx.fill();
    }

    mctx.fillStyle = '#ff1744';
    mctx.beginPath();
    mctx.arc(
      center + v.pos[0] * scale,
      center + v.pos[2] * scale,
      5,
      0,
      Math.PI * 2
    );
    mctx.fill();
  }

  function update(dt, player, remotePlayers = []) {
    if (!root.enabled || !player.vehicle) return;

    dt = Math.min(dt, 0.05);

    if (!finished) {
      raceTimer += dt;
    }

    const v = player.vehicle;

    v.nos = nosActive > 0;

    if (nosActive > 0 && !finished) {
      nosActive -= dt;
      v.speed = Math.max(v.speed, 46);
      camera.camera.fov = 86;
    } else {
      nosActive = 0;
      nosCharge = Math.min(100, nosCharge + dt * 8);
      camera.camera.fov = 75;
    }

    nosBtn.style.opacity = nosCharge >= 35 ? '1' : '0.45';

    // Coin collection.
    for (const c of coins) {
      c.e.rotate(0, 180 * dt, 0);

      if (c.cd > 0) {
        c.cd -= dt;
        c.e.enabled = c.cd <= 0;
        continue;
      }

      if (
        Math.hypot(
          v.pos[0] - c.x,
          v.pos[2] - c.z
        ) < 4.5
      ) {
        c.cd = 6;
        c.e.enabled = false;
        coinsGot++;
        nosCharge = Math.min(100, nosCharge + 20);
        showBanner('🪙 COIN COLLECTED!');
      }
    }

    // Nitro orb collection.
    for (const o of orbs) {
      o.e.rotate(0, 120 * dt, 0);

      if (o.cd > 0) {
        o.cd -= dt;
        o.e.enabled = o.cd <= 0;
        continue;
      }

      if (
        Math.hypot(
          v.pos[0] - o.x,
          v.pos[2] - o.z
        ) < 5
      ) {
        o.cd = 6;
        o.e.enabled = false;
        nosActive = 2.2;
        showBanner('⚡ NITRO SURGE!');
      }
    }

    // Ordered checkpoint and lap system.
    // Only the current target checkpoint can advance progress.
    if (!finished) {
      const targetPt = trackPts[pWp];

      if (
        targetPt &&
        Math.hypot(
          v.pos[0] - targetPt[0],
          v.pos[2] - targetPt[1]
        ) < 24
      ) {
        pWp++;

        if (pWp >= trackPts.length) {
          pWp = 0;
          pLap++;

          if (pLap > 2) {
            finished = true;
            nosActive = 0;
            v.nos = false;

            showBanner(
              `🏆 RACE FINISHED!<br>
              <span style="font-size:18px">
              Time: ${raceTimer.toFixed(1)}s
              </span>`,
              true
            );
          } else {
            showBanner(`🏁 LAP ${pLap}/2!`);
          }
        }
      }
    }

    const score = pLap * 100 + pWp;

    if (lan.isConnected()) {
      lan.sendCar(v.pos, v.yaw, score);
    }

    const allPeers = lan.isConnected()
      ? lan.getRemoteRacers()
      : remotePlayers;

    const modeTag = lan.isConnected()
      ? '📡 LAN'
      : player.online
        ? '🌐 ONLINE'
        : '🏝️ SOLO';

    // Remote racers.
    const activeIds = new Set();

    allPeers.forEach((rp, idx) => {
      if (!rp || !rp.id || !rp.p) return;

      activeIds.add(rp.id);

      const rc = getNetCar(rp.id, idx);

      rc.e.enabled = true;
      rc.pos.splice(0, 3, rp.p[0], 0, rp.p[2]);
      rc.yaw = rp.yaw || 0;

      rc.e.setPosition(rc.pos[0], 0, rc.pos[2]);
      rc.e.setEulerAngles(0, rc.yaw, 0);
    });

    for (const [id, rc] of netCars) {
      if (!activeIds.has(id)) {
        rc.e.destroy();
        netCars.delete(id);
      }
    }

    const totalRacers = 1 + allPeers.length;
    let rank = 1;

    for (const rp of allPeers) {
      if ((rp.raceScore || 0) > score) rank++;
    }

    const kmh = Math.round(Math.abs(v.speed) * 3.6);

    hudTop.innerHTML =
      `${modeTag} | POS ` +
      `<span style="color:#ffeb3b;font-size:25px">${rank}/${totalRacers}</span>` +
      ` | LAP ${Math.min(2, pLap)}/2 | 🪙 ${coinsGot}`;

    speedBox.innerHTML =
      `<span style="font-size:34px;color:#00e5ff">${kmh}</span>` +
      ` <span style="font-size:14px">KM/H</span>`;

    drawMiniMap(v);
  }

  return {
    setActive(on) {
      root.enabled = on;
      ui.style.display = on ? 'block' : 'none';

      if (!on) {
        camera.camera.fov = 75;
      }
    },

    getProgress() {
      return pLap * 100 + pWp;
    },

    reset,
    update
  };
}
