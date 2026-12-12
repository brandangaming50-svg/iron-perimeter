import * as pc from 'playcanvas';
import { mat, shape } from './world.js';

export function createBBRMode(app, camera) {
  const root = new pc.Entity();
  root.enabled = false;
  app.root.addChild(root);

  const put = (type, pos, size, m, p = root) => shape(p, type, pos, size, m);

  const oceanMat = mat(0.03, 0.56, 0.88); oceanMat.gloss = 0.92; oceanMat.update();
  const foamMat = mat(0.90, 0.98, 1.0);
  const sandMat = mat(0.96, 0.82, 0.48);
  const trackMat = mat(0.89, 0.72, 0.38);
  const tireMat = mat(0.76, 0.58, 0.28);
  const rockMat = mat(0.46, 0.44, 0.42);
  const woodMat = mat(0.45, 0.26, 0.12);
  const palmMat = mat(0.13, 0.64, 0.14);
  const fallMat = mat(0.45, 0.90, 1.0, true);
  const goldMat = mat(1.0, 0.82, 0.1, true);
  const orbMat = mat(0.45, 0.25, 1.0, true);
  const redMat = mat(0.92, 0.16, 0.14);
  const whiteMat = mat(0.96, 0.96, 0.96);

  // Tropical Ocean, Shoreline Foam & Golden Beach Island
  put('plane', Array.of(0, 0.02, 0), Array.of(850, 1, 850), oceanMat).render.castShadows = false;
  put('plane', Array.of(-20, 0.03, 0), Array.of(345, 1, 365), foamMat).render.castShadows = false;
  put('plane', Array.of(-25, 0.04, 0), Array.of(325, 1, 350), sandMat).render.castShadows = false;

  const trackPts = Array.of(
    Array.of(95, -90), Array.of(105, 0), Array.of(95, 95), Array.of(15, 130),
    Array.of(-75, 115), Array.of(-115, 35), Array.of(-95, -55), Array.of(-25, -115), Array.of(55, -125)
  );

  // Winding Sandy Road + Tire Tracks + Red/White Chevron Arrows + Wooden Fences
  for (let i = 0; i < trackPts.length; i++) {
    const a = trackPts.at(i), b = trackPts.at((i + 1) % trackPts.length);
    const mx = (a.at(0) + b.at(0)) / 2, mz = (a.at(1) + b.at(1)) / 2;
    const len = Math.hypot(b.at(0) - a.at(0), b.at(1) - a.at(1)) + 28;
    const ang = Math.atan2(b.at(0) - a.at(0), b.at(1) - a.at(1)) * 180 / Math.PI;
    const seg = put('plane', Array.of(mx, 0.05, mz), Array.of(30, 1, len), trackMat);
    seg.setLocalEulerAngles(0, ang, 0); seg.render.castShadows = false;

    const ruts = put('plane', Array.of(mx, 0.055, mz), Array.of(9, 1, len), tireMat);
    ruts.setLocalEulerAngles(0, ang, 0); ruts.render.castShadows = false;

    // Chevron Turn Arrow Signs & Wooden Fence Posts
    const sign = put('box', Array.of(b.at(0) * 1.15, 2.3, b.at(1) * 1.15), Array.of(2.8, 1.6, 0.25), i % 2 === 0 ? redMat : whiteMat);
    sign.setLocalEulerAngles(0, ang + 90, 0);
    put('cylinder', Array.of(b.at(0) * 1.15, 1.1, b.at(1) * 1.15), Array.of(0.25, 2.2, 0.25), woodMat);
  }

  // Stone Arch Bridge & Tiki Hut on Top (North Straight)
  put('box', Array.of(-30, 6.0, 100), Array.of(8, 12, 8), rockMat);
  put('box', Array.of(-30, 6.0, 144), Array.of(8, 12, 8), rockMat);
  put('box', Array.of(-30, 12.2, 122), Array.of(9, 3.2, 52), rockMat);
  put('box', Array.of(-30, 15.8, 122), Array.of(5.5, 4.0, 6.5), woodMat);
  put('cone', Array.of(-30, 19.0, 122), Array.of(8.5, 3.0, 8.5), sandMat);

  // Cliff Mountain & Animated Waterfall
  put('box', Array.of(-125, 15, 125), Array.of(44, 30, 40), rockMat);
  put('box', Array.of(-102, 14, 122), Array.of(1.8, 27, 12), fallMat);
  put('cylinder', Array.of(-97, 0.08, 122), Array.of(20, 0.1, 24), foamMat);

  // Pirate Galleon Ship in Ocean (Right Beach Side)
  const ship = new pc.Entity(); ship.setLocalPosition(185, 0, 55); ship.setLocalEulerAngles(0, -30, 0); root.addChild(ship);
  put('box', Array.of(0, 2.6, 0), Array.of(12, 5.2, 36), woodMat, ship);
  put('box', Array.of(0, 6.0, -12), Array.of(11, 3.8, 11), woodMat, ship);
  put('cylinder', Array.of(0, 14, 2), Array.of(0.75, 24, 0.75), woodMat, ship);
  put('cylinder', Array.of(0, 12, -9), Array.of(0.65, 20, 0.65), woodMat, ship);
  put('box', Array.of(0, 16, 2.6), Array.of(14, 8.5, 0.3), whiteMat, ship);
  put('box', Array.of(0, 25, 2), Array.of(3.8, 2.4, 0.2), mat(0.08, 0.08, 0.1), ship);

  // Wooden Barrels & Curved Coconut Palm Trees
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI * 2, rad = i % 2 === 0 ? 138 : 64;
    const px = Math.cos(ang) * rad, pz = Math.sin(ang) * rad;
    put('cylinder', Array.of(px, 3.4, pz), Array.of(0.62, 6.8, 0.62), woodMat);
    for (let f = 0; f < 6; f++) put('box', Array.of(px, 6.7, pz), Array.of(5.8, 0.2, 1.25), palmMat).setLocalEulerAngles(20, f * 30, 0);
    if (i % 4 === 0) put('cylinder', Array.of(px + 2.5, 0.75, pz), Array.of(1.1, 1.5, 1.1), woodMat); // Beach Barrel
  }
  const coins = Array.of(), orbs = Array.of();
  for (let i = 0; i < trackPts.length; i++) {
    const pt = trackPts.at(i);
    const c = put('cylinder', Array.of(pt.at(0), 1.4, pt.at(1)), Array.of(1.6, 0.3, 1.6), goldMat);
    c.setLocalEulerAngles(90, 0, 0);
    coins.push({ e: c, x: pt.at(0), z: pt.at(1), cd: 0 });

    const next = trackPts.at((i + 1) % trackPts.length);
    const ox = (pt.at(0) + next.at(0)) / 2, oz = (pt.at(1) + next.at(1)) / 2;
    const o = put('sphere', Array.of(ox, 1.6, oz), Array.of(2.3, 2.3, 2.3), orbMat);
    orbs.push({ e: o, x: ox, z: oz, cd: 0 });
  }

  const netCars = new Map();
  const carColors = Array.of(Array.of(0.12, 0.45, 0.95), Array.of(0.98, 0.78, 0.1), Array.of(0.18, 0.82, 0.25), Array.of(0.72, 0.22, 0.92));

  function getNetCar(id, idx) {
    if (netCars.has(id)) return netCars.get(id);
    const car = new pc.Entity();
    const bm = mat(...carColors.at(idx % carColors.length)); bm.gloss = 0.85; bm.update();
    const dm = mat(0.12, 0.13, 0.15);
    put('box', Array.of(0, 0.55, 0), Array.of(1.85, 0.4, 3.8), bm, car);
    put('box', Array.of(0, 1.25, -0.15), Array.of(1.4, 0.1, 1.5), dm, car);
    put('sphere', Array.of(0, 1.15, 0.1), Array.of(0.55, 0.55, 0.55), bm, car);
    for (const wx of Array.of(-1.05, 1.05)) for (const wz of Array.of(1.3, -1.3)) {
      put('cylinder', Array.of(wx, 0.5, wz), Array.of(1.0, 0.45, 1.0), dm, car).setLocalEulerAngles(0, 0, 90);
    }
    root.addChild(car);
    const entry = { e: car, pos: Array.of(95, 0, -90), yaw: 0 };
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
  Object.assign(pupBanner.style, { position: 'fixed', top: '18%', left: '50%', transform: 'translateX(-50%)', color: '#ffeb3b', fontSize: '28px', textShadow: '2px 2px 0 #000', opacity: '0', transition: 'opacity 0.2s' });
  ui.appendChild(pupBanner);

  // NOS Bottle Button placed cleanly above Brake/Gas
  const nosBtn = document.createElement('button');
  nosBtn.textContent = 'NOS';
  Object.assign(nosBtn.style, { position: 'fixed', bottom: '115px', right: '112px', width: '74px', height: '74px', borderRadius: '50%', background: 'radial-gradient(#00e5ff, #0277bd)', color: '#fff', fontWeight: 'bold', fontSize: '18px', border: '3px solid #fff', pointerEvents: 'auto', boxShadow: '0 0 18px #00e5ff' });
  ui.appendChild(nosBtn);

  // Fixed Size Minimap Canvas (110x110px)
  const mini = document.createElement('canvas');
  mini.width = 110; mini.height = 110;
  Object.assign(mini.style, { position: 'fixed', top: '76px', right: '18px', width: '110px', height: '110px', background: 'rgba(0,0,0,0.45)', borderRadius: '14px', border: '2px solid rgba(255,255,255,0.6)', zIndex: '1000' });
  ui.appendChild(mini);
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
    const buggy = vehicles.list.at(2) || vehicles.list.at(0);
    const sx = 95 + (slotIndex % 2 === 0 ? -4 : 4);
    const sz = -90 - Math.floor(slotIndex / 2) * 7;
    buggy.pos.splice(0, 3, sx, 0, sz); buggy.yaw = 0; buggy.speed = 0;
    player.pos.splice(0, 3, sx, 0, sz); player.vehicle = buggy; buggy.driver = player;
  }

  function update(dt, player, remotePlayers = Array.of()) {
    if (!root.enabled || !player.vehicle) return;
    raceTimer += dt;
    const v = player.vehicle;

    v.nos = nosActive > 0;
    if (nosActive > 0) { nosActive -= dt; v.speed = Math.max(v.speed, 46); camera.camera.fov = 86; }
    else { nosCharge = Math.min(100, nosCharge + dt * 8); camera.camera.fov = 75; }
    nosBtn.style.opacity = nosCharge >= 35 ? '1' : '0.45';

    for (const c of coins) {
      c.e.rotate(0, 180 * dt, 0);
      if (c.cd > 0) { c.cd -= dt; c.e.enabled = c.cd <= 0; continue; }
      if (Math.hypot(v.pos.at(0) - c.x, v.pos.at(2) - c.z) < 4.5) { c.cd = 6; c.e.enabled = false; coinsGot++; nosCharge = Math.min(100, nosCharge + 20); }
    }
    for (const o of orbs) {
      o.e.rotate(0, 120 * dt, 0);
      if (o.cd > 0) { o.cd -= dt; o.e.enabled = o.cd <= 0; continue; }
      if (Math.hypot(v.pos.at(0) - o.x, v.pos.at(2) - o.z) < 5.0) { o.cd = 6; o.e.enabled = false; nosActive = 2.2; showBanner('⚡ NITRO SURGE!'); }
    }

    const targetPt = trackPts.at(pWp);
    if (Math.hypot(v.pos.at(0) - targetPt.at(0), v.pos.at(2) - targetPt.at(1)) < 24) {
      pWp++;
      if (pWp >= trackPts.length) { pWp = 0; pLap++; showBanner(`LAP ${pLap}!`); }
    }

    const activeIds = new Set();
    remotePlayers.forEach((rp, idx) => {
      activeIds.add(rp.id);
      const rc = getNetCar(rp.id, idx);
      rc.e.enabled = true;
      rc.pos.splice(0, 3, rp.p.at(0), 0, rp.p.at(2));
      rc.yaw = rp.yaw;
      rc.e.setPosition(rc.pos.at(0), 0, rc.pos.at(2));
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
      const mx = 55 + p.at(0) * 0.34, my = 55 + p.at(1) * 0.34;
      if (idx === 0) mctx.moveTo(mx, my); else mctx.lineTo(mx, my);
    });
    mctx.closePath(); mctx.stroke();
    for (const rc of netCars.values()) {
      mctx.fillStyle = '#00e5ff'; mctx.beginPath(); mctx.arc(55 + rc.pos.at(0) * 0.34, 55 + rc.pos.at(2) * 0.34, 3.5, 0, 7); mctx.fill();
    }
    mctx.fillStyle = '#ff1744'; mctx.beginPath(); mctx.arc(55 + v.pos.at(0) * 0.34, 55 + v.pos.at(2) * 0.34, 4.5, 0, 7); mctx.fill();
  }

  return {
    setActive(on) { root.enabled = on; ui.style.display = on ? 'block' : 'none'; },
    getProgress: () => pLap * 100 + pWp,
    reset,
    update
  };
}
