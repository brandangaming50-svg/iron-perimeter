import * as pc from 'playcanvas';
import { mat, shape } from './world.js';

export function createBBRMode(app, camera) {
  const root = new pc.Entity();
  root.enabled = false;
  app.root.addChild(root);

  const put = (type, pos, size, m, p = root) => shape(p, type, pos, size, m);

  // Materials matching the Beach Buggy Racing artwork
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

  // Ocean, Shoreline Foam & Sandy Island
  put('plane', Array.of(0, 0.02, 0), Array.of(800, 1, 800), oceanMat).render.castShadows = false;
  put('plane', Array.of(-20, 0.03, 0), Array.of(340, 1, 360), foamMat).render.castShadows = false;
  put('plane', Array.of(-25, 0.04, 0), Array.of(320, 1, 345), sandMat).render.castShadows = false;

  // Track Waypoints (Winding Coastal Circuit)
  const trackPts = Array.of(
    Array.of(95, -90), Array.of(105, 0), Array.of(95, 95), Array.of(15, 130),
    Array.of(-75, 115), Array.of(-115, 35), Array.of(-95, -55), Array.of(-25, -115), Array.of(55, -125)
  );

  // Build Wide Sandy Road Segments + Red/White Chevron Signs
  for (let i = 0; i < trackPts.length; i++) {
    const a = trackPts.at(i), b = trackPts.at((i + 1) % trackPts.length);
    const mx = (a.at(0) + b.at(0)) / 2, mz = (a.at(1) + b.at(1)) / 2;
    const len = Math.hypot(b.at(0) - a.at(0), b.at(1) - a.at(1)) + 26;
    const ang = Math.atan2(b.at(0) - a.at(0), b.at(1) - a.at(1)) * 180 / Math.PI;
    const seg = put('plane', Array.of(mx, 0.05, mz), Array.of(28, 1, len), trackMat);
    seg.setLocalEulerAngles(0, ang, 0); seg.render.castShadows = false;

    // Chevron Turn Arrow Signs on Outer Corners
    const sign = put('box', Array.of(b.at(0) * 1.14, 2.2, b.at(1) * 1.14), Array.of(2.6, 1.5, 0.25), i % 2 === 0 ? redMat : whiteMat);
    sign.setLocalEulerAngles(0, ang + 90, 0);
  }

  // Stone Arch Bridge over Track (North Straight z = 122)
  put('box', Array.of(-30, 5.5, 102), Array.of(7, 11, 7), rockMat);
  put('box', Array.of(-30, 5.5, 142), Array.of(7, 11, 7), rockMat);
  put('box', Array.of(-30, 11.2, 122), Array.of(8, 2.8, 48), rockMat);
  put('box', Array.of(-30, 14.5, 122), Array.of(5, 3.6, 6), woodMat); // Tiki Lookout Hut on Arch

  // Cliff Mountain & Animated Waterfall (North-West Cliff)
  put('box', Array.of(-125, 14, 125), Array.of(42, 28, 38), rockMat);
  const waterfall = put('box', Array.of(-103, 13, 122), Array.of(1.5, 25, 11), fallMat);
  put('cylinder', Array.of(-98, 0.08, 122), Array.of(18, 0.1, 22), foamMat);

  // Pirate Galleon Ship in the Ocean (East Sea x = 195, z = 45)
  const ship = new pc.Entity(); ship.setLocalPosition(195, 0, 45); ship.setLocalEulerAngles(0, -25, 0); root.addChild(ship);
  put('box', Array.of(0, 2.5, 0), Array.of(11, 5, 34), woodMat, ship);
  put('box', Array.of(0, 5.8, -11), Array.of(10, 3.5, 10), woodMat, ship);
  put('cylinder', Array.of(0, 13, 2), Array.of(0.7, 22, 0.7), woodMat, ship);
  put('cylinder', Array.of(0, 11, -9), Array.of(0.6, 18, 0.6), woodMat, ship);
  put('box', Array.of(0, 15, 2.6), Array.of(13, 8, 0.3), whiteMat, ship);
  put('box', Array.of(0, 23, 2), Array.of(3.5, 2.2, 0.2), mat(0.08, 0.08, 0.1), ship); // Jolly Roger Flag

  // Tropical Palm Trees & Wooden Barrels around Track
  for (let i = 0; i < 36; i++) {
    const ang = (i / 36) * Math.PI * 2;
    const rad = i % 2 === 0 ? 138 : 65;
    const px = Math.cos(ang) * rad, pz = Math.sin(ang) * rad;
    put('cylinder', Array.of(px, 3.2, pz), Array.of(0.6, 6.4, 0.6), woodMat);
    for (let f = 0; f < 5; f++) {
      put('box', Array.of(px, 6.3, pz), Array.of(5.4, 0.2, 1.2), palmMat).setLocalEulerAngles(18, f * 36, 0);
    }
  }

  // Spinning Gold Coins & Mystery Power-Up Bubbles (?)
  const coins = Array.of(), orbs = Array.of();
  for (let i = 0; i < trackPts.length; i++) {
    const pt = trackPts.at(i);
    const c = put('cylinder', Array.of(pt.at(0), 1.3, pt.at(1)), Array.of(1.5, 0.28, 1.5), goldMat);
    c.setLocalEulerAngles(90, 0, 0);
    coins.push({ e: c, x: pt.at(0), z: pt.at(1), cd: 0 });

    const next = trackPts.at((i + 1) % trackPts.length);
    const ox = (pt.at(0) + next.at(0)) / 2, oz = (pt.at(1) + next.at(1)) / 2;
    const o = put('sphere', Array.of(ox, 1.5, oz), Array.of(2.1, 2.1, 2.1), orbMat);
    orbs.push({ e: o, x: ox, z: oz, cd: 0 });
  }

  // Build 5 Colorful AI Rival Buggies (Blue, Yellow, Green, Purple, Orange)
  const rivalColors = Array.of(
    Array.of(0.12, 0.45, 0.95), Array.of(0.98, 0.78, 0.1), Array.of(0.18, 0.82, 0.25),
    Array.of(0.72, 0.22, 0.92), Array.of(0.98, 0.48, 0.1)
  );
  const rivals = rivalColors.map((col, idx) => {
    const car = new pc.Entity();
    const bm = mat(...col); bm.gloss = 0.85; bm.update();
    const dm = mat(0.12, 0.13, 0.15);
    put('box', Array.of(0, 0.55, 0), Array.of(1.85, 0.4, 3.8), bm, car);
    put('box', Array.of(0, 1.25, -0.15), Array.of(1.4, 0.1, 1.5), dm, car);
    put('sphere', Array.of(0, 1.15, 0.1), Array.of(0.55, 0.55, 0.55), bm, car); // Driver Helmet
    for (const wx of Array.of(-1.05, 1.05)) for (const wz of Array.of(1.3, -1.3)) {
      put('cylinder', Array.of(wx, 0.5, wz), Array.of(1.0, 0.45, 1.0), dm, car).setLocalEulerAngles(0, 0, 90);
    }
    root.addChild(car);
    return { e: car, wp: 0, lap: 1, pos: Array.of(95 + (idx % 2 === 0 ? -4 : 4), 0, -85 + idx * 6), yaw: 0, speed: 24 + idx * 1.1 };
  });

  // BBR Style HUD: NOS Button, POS 1/6, LAP 1/2, Powerup Banner & Minimap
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
  Object.assign(mini.style, { position: 'fixed', top: '76px', right: '18px', background: 'rgba(0,0,0,0.45)', borderRadius: '14px', border: '2px solid rgba(255,255,255,0.6)' });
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

  function reset(player, vehicles) {
    pWp = 0; pLap = 1; coinsGot = 0; raceTimer = 0; nosCharge = 100; nosActive = 0;
    const buggy = vehicles.list.at(2) || vehicles.list.at(0);
    buggy.pos.splice(0, 3, 95, 0, -90); buggy.yaw = 0; buggy.speed = 0;
    player.pos.splice(0, 3, 95, 0, -90); player.vehicle = buggy; buggy.driver = player;
    rivals.forEach((r, idx) => { r.wp = 0; r.lap = 1; r.pos.splice(0, 3, 95 + (idx % 2 === 0 ? -4.5 : 4.5), 0, -82 + idx * 5); });
  }

  function update(dt, player) {
    if (!root.enabled || !player.vehicle) return;
    raceTimer += dt;
    const v = player.vehicle;

    // NOS Turbo Boost Effect
    if (nosActive > 0) {
      nosActive -= dt;
      v.speed = Math.max(v.speed, 45);
      camera.camera.fov = 86;
    } else {
      nosCharge = Math.min(100, nosCharge + dt * 8);
      camera.camera.fov = 75;
    }
    nosBtn.style.opacity = nosCharge >= 35 ? '1' : '0.45';

    // Animate & Collect Coins & Mystery Power-Ups
    for (const c of coins) {
      c.e.rotate(0, 180 * dt, 0);
      if (c.cd > 0) { c.cd -= dt; c.e.enabled = c.cd <= 0; continue; }
      if (Math.hypot(v.pos.at(0) - c.x, v.pos.at(2) - c.z) < 4.5) {
        c.cd = 6; c.e.enabled = false; coinsGot++; nosCharge = Math.min(100, nosCharge + 20);
      }
    }
    for (const o of orbs) {
      o.e.rotate(0, 120 * dt, 0);
      if (o.cd > 0) { o.cd -= dt; o.e.enabled = o.cd <= 0; continue; }
      if (Math.hypot(v.pos.at(0) - o.x, v.pos.at(2) - o.z) < 5.0) {
        o.cd = 6; o.e.enabled = false; nosActive = 2.2; showBanner('⚡ NITRO SURGE!');
      }
    }

    // Track Player Waypoint & Lap
    const targetPt = trackPts.at(pWp);
    if (Math.hypot(v.pos.at(0) - targetPt.at(0), v.pos.at(2) - targetPt.at(1)) < 24) {
      pWp++;
      if (pWp >= trackPts.length) { pWp = 0; pLap++; showBanner(`LAP ${pLap}!`); }
    }

    // Update 5 AI Rival Buggies
    for (const r of rivals) {
      const wp = trackPts.at(r.wp);
      const dx = wp.at(0) - r.pos.at(0), dz = wp.at(1) - r.pos.at(2);
      const dist = Math.hypot(dx, dz);
      if (dist < 18) {
        r.wp++;
        if (r.wp >= trackPts.length) { r.wp = 0; r.lap++; }
      } else {
        
