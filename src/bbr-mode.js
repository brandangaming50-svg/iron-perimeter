import * as pc from 'playcanvas';
import { mat, shape } from './world.js';

export function createBBRMode(app, camera) {
  const root = new pc.Entity();
  root.enabled = false;
  app.root.addChild(root);

  const put = (type, pos, size, m, p = root) => shape(p, type, pos, size, m);

  const oceanMat = mat(0.04, 0.58, 0.88); oceanMat.gloss = 0.92; oceanMat.update();
  const foamMat = mat(0.88, 0.97, 1.0);
  const sandMat = mat(0.96, 0.82, 0.48);
  const trackMat = mat(0.88, 0.72, 0.40);
  const rockMat = mat(0.45, 0.44, 0.42);
  const woodMat = mat(0.42, 0.25, 0.12);
  const palmMat = mat(0.14, 0.62, 0.15);
  const fallMat = mat(0.45, 0.88, 1.0, true);
  const goldMat = mat(1.0, 0.82, 0.1, true);
  const orbMat = mat(0.55, 0.25, 1.0, true);
  const redMat = mat(0.92, 0.18, 0.15);
  const whiteMat = mat(0.96, 0.96, 0.96);

  put('plane', [0, 0.02, 0], [800, 1, 800], oceanMat).render.castShadows = false;
  put('plane', [-20, 0.03, 0], [340, 1, 360], foamMat).render.castShadows = false;
  put('plane', [-25, 0.04, 0], [320, 1, 345], sandMat).render.castShadows = false;

  const trackPts = [
    [95, -90], [105, 0], [95, 95], [15, 130],
    [-75, 115], [-115, 35], [-95, -55], [-25, -115], [55, -125]
  ];

  for (let i = 0; i < trackPts.length; i++) {
    const a = trackPts[i], b = trackPts[(i + 1) % trackPts.length];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 26;
    const ang = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
    const seg = put('plane', [mx, 0.05, mz], [28, 1, len], trackMat);
    seg.setLocalEulerAngles(0, ang, 0); seg.render.castShadows = false;
    const sign = put('box', [b[0] * 1.14, 2.2, b[1] * 1.14], [2.6, 1.5, 0.25], i % 2 === 0 ? redMat : whiteMat);
    sign.setLocalEulerAngles(0, ang + 90, 0);
  }

  put('box', [-30, 5.5, 102], [7, 11, 7], rockMat);
  put('box', [-30, 5.5, 142], [7, 11, 7], rockMat);
  put('box', [-30, 11.2, 122], [8, 2.8, 48], rockMat);
  put('box', [-30, 14.5, 122], [5, 3.6, 6], woodMat);

  put('box', [-125, 14, 125], [42, 28, 38], rockMat);
  put('box', [-103, 13, 122], [1.5, 25, 11], fallMat);
  put('cylinder', [-98, 0.08, 122], [18, 0.1, 22], foamMat);

  const ship = new pc.Entity(); ship.setLocalPosition(195, 0, 45); ship.setLocalEulerAngles(0, -25, 0); root.addChild(ship);
  put('box', [0, 2.5, 0], [11, 5, 34], woodMat, ship);
  put('box', [0, 5.8, -11], [10, 3.5, 10], woodMat, ship);
  put('cylinder', [0, 13, 2], [0.7, 22, 0.7], woodMat, ship);
  put('cylinder', [0, 11, -9], [0.6, 18, 0.6], woodMat, ship);
  put('box', [0, 15, 2.6], [13, 8, 0.3], whiteMat, ship);
  put('box', [0, 23, 2], [3.5, 2.2, 0.2], mat(0.08, 0.08, 0.1), ship);

  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2, rad = i % 2 === 0 ? 138 : 65;
    const px = Math.cos(ang) * rad, pz = Math.sin(ang) * rad;
    put('cylinder', [px, 3.2, pz], [0.6, 6.4, 0.6], woodMat);
    for (let f = 0; f < 5; f++) put('box', [px, 6.3, pz], [5.4, 0.2, 1.2], palmMat).setLocalEulerAngles(18, f * 36, 0);
  }

  const coins = [], orbs = [];
  for (let i = 0; i < trackPts.length; i++) {
    const pt = trackPts[i];
    const c = put('cylinder', [pt[0], 1.3, pt[1]], [1.5, 0.28, 1.5], goldMat);
    c.setLocalEulerAngles(90, 0, 0);
    coins.push({ e: c, x: pt[0], z: pt[1], cd: 0 });
    const next = trackPts[(i + 1) % trackPts.length];
    const ox = (pt[0] + next[0]) / 2, oz = (pt[1] + next[1]) / 2;
    const o = put('sphere', [ox, 1.5, oz], [2.1, 2.1, 2.1], orbMat);
    orbs.push({ e: o, x: ox, z: oz, cd: 0 });
  }

  const netCars = new Map();
  const carColors = [[0.12, 0.45, 0.95], [0.98, 0.78, 0.1], [0.18, 0.82, 0.25], [0.72, 0.22, 0.92]];

  function getNetCar(id, idx) {
    if (netCars.has(id)) return netCars.get(id);
    const car = new pc.Entity();
    const bm = mat(...carColors[idx % carColors.length]); bm.gloss = 0.85; bm.update();
    const dm = mat(0.12, 0.13, 0.15);
    put('box', [0, 0.55, 0], [1.85, 0.4, 3.8], bm, car);
    put('box', [0, 1.25, -0.15], [1.4, 0.1, 1.5], dm, car);
    put('sphere', [0, 1.15, 0.1], [0.55, 0.55, 0.55], bm, car);
    for (const wx of [-1.05, 1.05]) for (const wz of [1.3, -1.3]) {
      put('cylinder', [wx, 0.5, wz], [1.0, 0.45, 1.0], dm, car).setLocalEulerAngles(0, 0, 90);
    }
    root.addChild(car);
    const entry = { e: car, pos: [95, 0, -90], yaw: 0 };
    netCars.set(id, entry);
    return entry;
  }

  const ui = document.createElement('div');
  Object.assign(ui.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '999', display: 'none', fontFamily: 'Impact, sans-serif' });
  document.body.appendChild(ui);

  const hudTop = document.createElement('div');
  Object.assign(hudTop.style, { position: 'fixed', top: '14px', left: '18px', color: '#fff', fontSize: '22px', textShadow: '2px 2px 0 #000' });
  ui.appendChild(hudTop);

  const pupBanner = document.createElement('div');
  Object.assign(pupBanner.style, { position: 'fixed', top: '18%', left: '50%', transform: 'translateX(-50%)', color: '#ffeb3b', fontSize: '26px', textShadow: '2px 2px 0 #000', opacity: '0', transition: 'opacity 0.2s' });
  ui.appendChild(pupBanner);

  const nosBtn = document.createElement('button');
  nosBtn.textContent = 'NOS';
  Object.assign(nosBtn.style, { position: 'fixed', bottom: '125px', right: '115px', width: '74px', height: '74px', borderRadius: '50%', background: 'radial-gradient(#00e5ff, #0277bd)', color: '#fff', fontWeight: 'bold', fontSize: '18px', border: '3px solid #fff', pointerEvents: 'auto', boxShadow: '0 0 15px #00e5ff' });
  ui.appendChild(nosBtn);

  const mini = document.createElement('canvas');
  mini.width = mini.height = 110;
      Object.assign(mini.style, {
    position: 'fixed', top: '76px', right: '18px',
    width: '110px', height: '110px',
    background: 'rgba(0,0,0,0.45)', borderRadius: '14px',
    border: '2px solid rgba(255,255,255,0.6)', zIndex: '1000'
  });
  const mctx = mini.getContext('2d');

  let nosCharge = 100, nosActive = 0, pWp = 0, pLap = 1, coinsGot = 0, raceTimer = 0;
  nosBtn.addEventListener('pointerdown', e => {
    e.stopPropagation();
    if (nosCharge >= 35) { nosActive = 2.0; nosCharge = Math.max(0, nosCharge - 50); }
  });

  function showBanner(txt) {
    pupBanner.textContent = txt; pupBanner.style.opacity = '1';
    setTimeout(() => pupBanner.style.opacity = '0', 1200);
  }

  function reset(player, vehicles, slotIndex = 0) {
    pWp = 0; pLap = 1; coinsGot = 0; raceTimer = 0; nosCharge = 100; nosActive = 0;
    const buggy = vehicles.list[2] || vehicles.list[0];
    const sx = 95 + (slotIndex % 2 === 0 ? -4 : 4);
    const sz = -90 - Math.floor(slotIndex / 2) * 7;
    buggy.pos.splice(0, 3, sx, 0, sz); buggy.yaw = 0; buggy.speed = 0;
    player.pos.splice(0, 3, sx, 0, sz); player.vehicle = buggy; buggy.driver = player;
  }

  function update(dt, player, remotePlayers = []) {
    if (!root.enabled || !player.vehicle) return;
    raceTimer += dt;
    const v = player.vehicle;

    if (nosActive > 0) { nosActive -= dt; v.speed = Math.max(v.speed, 45); camera.camera.fov = 86; }
    else { nosCharge = Math.min(100, nosCharge + dt * 8); camera.camera.fov = 75; }
    nosBtn.style.opacity = nosCharge >= 35 ? '1' : '0.45';

    for (const c of coins) {
      c.e.rotate(0, 180 * dt, 0);
      if (c.cd > 0) { c.cd -= dt; c.e.enabled = c.cd <= 0; continue; }
      if (Math.hypot(v.pos[0] - c.x, v.pos[2] - c.z) < 4.5) { c.cd = 6; c.e.enabled = false; coinsGot++; nosCharge = Math.min(100, nosCharge + 20); }
    }
    for (const o of orbs) {
      o.e.rotate(0, 120 * dt, 0);
      if (o.cd > 0) { o.cd -= dt; o.e.enabled = o.cd <= 0; continue; }
      if (Math.hypot(v.pos[0] - o.x, v.pos[2] - o.z) < 5.0) { o.cd = 6; o.e.enabled = false; nosActive = 2.2; showBanner('⚡ NITRO SURGE!'); }
    }

    const targetPt = trackPts[pWp];
    if (Math.hypot(v.pos[0] - targetPt[0], v.pos[2] - targetPt[1]) < 24) {
      pWp++;
      if (pWp >= trackPts.length) { pWp = 0; pLap++; showBanner(`LAP ${pLap}!`); }
    }

    const activeIds = new Set();
    remotePlayers.forEach((rp, idx) => {
      activeIds.add(rp.id);
      const rc = getNetCar(rp.id, idx);
      rc.e.enabled = true;
      rc.pos.splice(0, 3, rp.p[0], 0, rp.p[2]);
      rc.yaw = rp.yaw;
      rc.e.setPosition(rc.pos[0], 0, rc.pos[2]);
      rc.e.setEulerAngles(0, rc.yaw, 0);
    });
    for (const [id, rc] of netCars) if (!activeIds.has(id)) { rc.e.destroy(); netCars.delete(id); }

    const totalRacers = 1 + remotePlayers.length;
    let rank = 1;
    for (const rp of remotePlayers) if ((rp.raceScore || 0) > (pLap * 100 + pWp)) rank++;

    hudTop.innerHTML = `POS. <span style="color:#ffeb3b;font-size:30px">${rank}/${totalRacers}</span> &nbsp; LAP ${pLap}/2 &nbsp; 🪙 ${coinsGot} &nbsp; ⏱ ${raceTimer.toFixed(1)}s`;

    mctx.clearRect(0, 0, 110, 110);
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 5; mctx.beginPath();
    trackPts.forEach((p, idx) => {
      const mx = 55 + p[0] * 0.34, my = 55 + p[1] * 0.34;
      if (idx === 0) mctx.moveTo(mx, my); else mctx.lineTo(mx, my);
    });
    mctx.closePath(); mctx.stroke();
    for (const rc of netCars.values()) {
      mctx.fillStyle = '#00e5ff'; mctx.beginPath(); mctx.arc(55 + rc.pos[0] * 0.34, 55 + rc.pos[2] * 0.34, 3.5, 0, 7); mctx.fill();
    }
    mctx.fillStyle = '#ff1744'; mctx.beginPath(); mctx.arc(55 + v.pos[0] * 0.34, 55 + v.pos[2] * 0.34, 4.5, 0, 7); mctx.fill();
  }

  return {
    setActive(on) { root.enabled = on; ui.style.display = on ? 'block' : 'none'; },
    getProgress: () => pLap * 100 + pWp,
    reset,
    update
  };
}
