import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  function buildDetailedBuggy(color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.gloss = 0.88; bodyMat.metalness = 0.45; bodyMat.useMetalness = true; bodyMat.update();
    const darkMat = mat(0.11, 0.12, 0.14);
    const chromeMat = mat(0.88, 0.90, 0.94);
    chromeMat.metalness = 0.9; chromeMat.gloss = 0.95; chromeMat.update();
    const tailMat = mat(1.0, 0.15, 0.08, true);
    const flameMat = mat(0.05, 0.85, 1.0, true);
    const skinMat = mat(0.95, 0.74, 0.58);
    const hairMat = mat(0.32, 0.16, 0.07);
    const redMat = mat(0.9, 0.12, 0.1);
    const whiteMat = mat(0.95, 0.95, 0.95);

    // Buggy Main Chassis, Hood, Side Pods & Rear Wing
    shape(root, 'box', Array.of(0, 0.52, 0.1), Array.of(1.85, 0.36, 3.85), bodyMat);
    shape(root, 'box', Array.of(0, 0.74, 1.15), Array.of(1.35, 0.25, 1.45), bodyMat);
    shape(root, 'box', Array.of(0, 0.45, 2.02), Array.of(1.65, 0.22, 0.25), chromeMat); // Front Bumper
    shape(root, 'box', Array.of(0, 0.92, -1.35), Array.of(1.45, 0.48, 1.1), darkMat); // Rear Engine Block

    // Twin Chrome Exhaust Pipes & Twin Blue NOS Flame Cones
    shape(root, 'cylinder', Array.of(-0.36, 1.12, -1.85), Array.of(0.24, 0.65, 0.24), chromeMat).setLocalEulerAngles(75, 0, 0);
    shape(root, 'cylinder', Array.of(0.36, 1.12, -1.85), Array.of(0.24, 0.65, 0.24), chromeMat).setLocalEulerAngles(75, 0, 0);
    const flameL = shape(root, 'cone', Array.of(-0.36, 0.92, -2.55), Array.of(0.38, 1.25, 0.38), flameMat);
    const flameR = shape(root, 'cone', Array.of(0.36, 0.92, -2.55), Array.of(0.38, 1.25, 0.38), flameMat);
    flameL.setLocalEulerAngles(-95, 0, 0); flameR.setLocalEulerAngles(-95, 0, 0);
    flameL.enabled = flameR.enabled = false;

    // Roll Cage Bars & Roof
    shape(root, 'box', Array.of(0, 1.42, -0.15), Array.of(1.42, 0.07, 1.55), darkMat);
    for (const x of Array.of(-0.68, 0.68)) {
      for (const z of Array.of(0.55, -0.85)) shape(root, 'cylinder', Array.of(x, 1.0, z), Array.of(0.08, 0.85, 0.08), darkMat);
    }

    // Tail Lights
    shape(root, 'box', Array.of(-0.66, 0.72, -1.96), Array.of(0.38, 0.22, 0.08), tailMat);
    shape(root, 'box', Array.of(0.66, 0.72, -1.96), Array.of(0.38, 0.22, 0.08), tailMat);

    // 3D Stylized Driver Character (Red Skull Shirt, Spiky Brown Hair, Red Bandana & Goggles)
    const driver = new pc.Entity();
    driver.setLocalPosition(0, 0.72, -0.05);
    root.addChild(driver);
    shape(driver, 'box', Array.of(0, 0.32, 0), Array.of(0.52, 0.56, 0.34), redMat); // Red T-Shirt Torso
    shape(driver, 'sphere', Array.of(0, 0.34, -0.18), Array.of(0.24, 0.24, 0.05), whiteMat); // Skull Emblem on Back
    shape(driver, 'box', Array.of(-0.34, 0.38, 0.24), Array.of(0.15, 0.15, 0.45), skinMat).setLocalEulerAngles(-20, 15, 0); // Left Arm
    shape(driver, 'box', Array.of(0.34, 0.38, 0.24), Array.of(0.15, 0.15, 0.45), skinMat).setLocalEulerAngles(-20, -15, 0); // Right Arm
    shape(driver, 'sphere', Array.of(0, 0.76, 0.02), Array.of(0.46, 0.46, 0.46), skinMat); // Head
    shape(driver, 'cylinder', Array.of(0, 0.82, 0.02), Array.of(0.49, 0.14, 0.49), redMat); // Red Bandana
    shape(driver, 'box', Array.of(-0.12, 0.76, -0.26), Array.of(0.08, 0.24, 0.04), redMat).setLocalEulerAngles(25, 0, -15); // Bandana Tails
    shape(driver, 'box', Array.of(0.12, 0.76, -0.26), Array.of(0.08, 0.24, 0.04), redMat).setLocalEulerAngles(25, 0, 15);
    shape(driver, 'sphere', Array.of(0, 0.98, 0.0), Array.of(0.54, 0.34, 0.54), hairMat); // Spiky Hair
    shape(driver, 'cone', Array.of(-0.14, 1.12, -0.08), Array.of(0.22, 0.28, 0.22), hairMat).setLocalEulerAngles(-25, 0, 18);
    shape(driver, 'cone', Array.of(0.14, 1.12, -0.08), Array.of(0.22, 0.28, 0.22), hairMat).setLocalEulerAngles(-25, 0, -18);

    // Steering Wheel
    const steerPivot = new pc.Entity();
    steerPivot.setLocalPosition(0, 1.02, 0.55); steerPivot.setLocalEulerAngles(65, 0, 0);
    root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.38, 0.06, 0.38), darkMat);

    // Chunky Off-Road Tires + White Rims
    const wheels = Array.of();
    for (const wx of Array.of(-1.14, 1.14)) {
      for (const wz of Array.of(1.36, -1.36)) {
        const w = shape(root, 'cylinder', Array.of(wx, 0.54, wz), Array.of(1.08, 0.52, 1.08), darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        shape(w, 'cylinder', Array.of(0, wx > 0 ? 0.27 : -0.27, 0), Array.of(0.55, 0.04, 0.55), whiteMat);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, flameL, flameR, bodyMat };
  }
  const spawns = Array.of(
    { pos: Array.of(8, 0, 15), yaw: 0, color: Array.of(0.22, 0.34, 0.2) },
    { pos: Array.of(-10, 0, -15), yaw: 180, color: Array.of(0.85, 0.68, 0.15) },
    { pos: Array.of(95, 0, -90), yaw: 0, color: Array.of(0.95, 0.16, 0.12) }, // Hero Red Buggy
    { pos: Array.of(-65, 0, -55), yaw: 90, color: Array.of(0.12, 0.45, 0.95) },
    { pos: Array.of(95, 0, -75), yaw: 0, color: Array.of(0.18, 0.82, 0.25) }
  );

  const list = spawns.map(s => {
    const mesh = buildDetailedBuggy(s.color);
    mesh.root.setPosition(...s.pos); mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, nos: false, driver: null, entity: mesh.root, mesh };
  });

  const carUI = document.createElement('div');
  Object.assign(carUI.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '998', display: 'none' });
  document.body.appendChild(carUI);

  const makeBtn = (text, styles) => {
    const b = document.createElement('button'); b.textContent = text;
    Object.assign(b.style, { position: 'fixed', pointerEvents: 'auto', fontWeight: 'bold', border: '3px solid rgba(255,255,255,0.85)', borderRadius: '50%', color: '#fff', background: 'rgba(20,25,30,0.65)', userSelect: 'none', touchAction: 'none', cursor: 'pointer', ...styles });
    carUI.appendChild(b); return b;
  };

  const btnLeft = makeBtn('⬅', { bottom: '26px', left: '24px', width: '76px', height: '76px', fontSize: '30px' });
  const btnRight = makeBtn('➡', { bottom: '26px', left: '114px', width: '76px', height: '76px', fontSize: '30px' });
  const btnBrake = makeBtn('⬇', { bottom: '26px', right: '114px', width: '72px', height: '72px', fontSize: '26px', background: 'rgba(200,40,40,0.75)' });
  const btnGas = makeBtn('⬆', { bottom: '26px', right: '24px', width: '80px', height: '80px', fontSize: '32px', background: 'rgba(40,180,70,0.85)' });

  const btnEnterExit = document.createElement('button');
  Object.assign(btnEnterExit.style, { position: 'fixed', top: '185px', right: '25px', zIndex: '999', padding: '10px 16px', fontSize: '14px', fontWeight: 'bold', background: '#ff9800', color: '#000', border: '2px solid #fff', borderRadius: '10px', display: 'none', cursor: 'pointer' });
  document.body.appendChild(btnEnterExit);

  const ctrl = { left: false, right: false, gas: false, brake: false };
  const bindHold = (el, key) => {
    el.addEventListener('pointerdown', e => { e.stopPropagation(); ctrl[key] = true; el.style.transform = 'scale(0.92)'; });
    const release = () => { ctrl[key] = false; el.style.transform = 'scale(1)'; };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('pointerleave', release);
  };
  bindHold(btnLeft, 'left'); bindHold(btnRight, 'right'); bindHold(btnGas, 'gas'); bindHold(btnBrake, 'brake');

  let btnPressed = false;
  btnEnterExit.addEventListener('pointerdown', e => { e.stopPropagation(); btnPressed = true; });

  const hud = document.getElementById('hud');
  const setFootHUDVisible = visible => { if (hud) for (const child of hud.children) if (child.id !== 'info') child.style.display = visible ? '' : 'none'; };
  const toggleGunMeshes = (camera, visible) => { for (const c of camera.children) c.enabled = visible; };

  function update(dt, input, player, camera) {
    let nearest = null, minDist = 4.5;
    for (const v of list) {
      const d = Math.hypot(v.pos.at(0) - player.pos.at(0), v.pos.at(2) - player.pos.at(2));
      if (d < minDist) { minDist = d; nearest = v; }
    }

    if (player.vehicle) {
      btnEnterExit.style.display = player.mode === 'racing' ? 'none' : 'block';
      btnEnterExit.textContent = 'EXIT CAR';
      carUI.style.display = 'block'; setFootHUDVisible(false); toggleGunMeshes(camera, false);
    } else {
      carUI.style.display = 'none'; setFootHUDVisible(true); toggleGunMeshes(camera, true);
      btnEnterExit.style.display = nearest ? 'block' : 'none';
      if (nearest) btnEnterExit.textContent = 'DRIVE';
    }

    if ((input.drive || btnPressed) && player.mode !== 'racing') {
      input.drive = false; btnPressed = false;
      if (player.vehicle) {
        const v = player.vehicle, rad = v.yaw * Math.PI / 180;
        player.pos.splice(0, 3, v.pos.at(0) - Math.cos(rad) * 2.5, 0, v.pos.at(2) + Math.sin(rad) * 2.5);
        player.yaw = v.yaw; v.driver = null; player.vehicle = null;
      } else if (nearest && !nearest.driver) {
        player.vehicle = nearest; nearest.driver = player; player.yaw = nearest.yaw;
      }
    }

    for (const v of list) {
      if (v.driver === player) {
        const axes = input.axes(), ax = axes.at(0), ay = axes.at(1);
        const gasInput = (ctrl.gas || ay > 0.2 || v.nos) ? 1 : 0;
        const brakeInput = (ctrl.brake || ay < -0.2) ? 1 : 0;
        const steerInput = (ctrl.right || ax > 0.2 ? 1 : 0) - (ctrl.left || ax < -0.2 ? 1 : 0);

        const maxSpeed = v.nos ? 46 : 33, accel = v.nos ? 38 : 24, brakePower = 32, friction = 7;
        if (gasInput) v.speed = Math.min(maxSpeed, v.speed + accel * dt);
        else if (brakeInput) v.speed = v.speed > 0.5 ? Math.max(0, v.speed - brakePower * dt) : Math.max(-maxSpeed * 0.45, v.speed - accel * 0.8 * dt);
        else v.speed = v.speed > 0 ? Math.max(0, v.speed - friction * dt) : Math.min(0, v.speed + friction * dt);

        v.steerAngle += (steerInput * 55 - v.steerAngle) * Math.min(1, 10 * dt);
        v.mesh.steerPivot.setLocalEulerAngles(65, -v.steerAngle, 0);
        if (Math.abs(v.speed) > 0.4) v.yaw -= steerInput * 115 * (v.speed > 0 ? 1 : -1) * dt;

        const rad = v.yaw * Math.PI / 180, vx = Math.sin(rad) * v.speed * dt, vz = Math.cos(rad) * v.speed * dt;
        const prevX = v.pos.at(0), prevZ = v.pos.at(2);
        move(v.pos, Array.of(vx, 0, vz), 1.8, world.boxes);
        if (Math.hypot(v.pos.at(0) - prevX, v.pos.at(2) - prevZ) < Math.hypot(vx, vz) * 0.5) v.speed *= 0.25;

        v.mesh.flameL.enabled = v.mesh.flameR.enabled = !!v.nos;
        player.pos.splice(0, 3, v.pos.at(0), v.pos.at(1), v.pos.at(2));

        if (player.mode === 'racing') {
          const camDist = v.nos ? 7.2 : 6.1;
          camera.setPosition(v.pos.at(0) - Math.sin(rad) * camDist, v.pos.at(1) + 2.75, v.pos.at(2) - Math.cos(rad) * camDist);
          camera.setEulerAngles(-12, v.yaw + 180, 0);
        } else {
          camera.setPosition(v.pos.at(0) + Math.sin(rad) * 0.28 + Math.cos(rad) * 0.35, v.pos.at(1) + 1.34, v.pos.at(2) + Math.cos(rad) * 0.28 - Math.sin(rad) * 0.35);
          camera.setEulerAngles(-4, v.yaw + 180, 0);
        }
      } else {
        v.speed *= Math.pow(0.1, dt);
        v.mesh.flameL.enabled = v.mesh.flameR.enabled = false;
      }
      v.entity.setPosition(v.pos.at(0), v.pos.at(1), v.pos.at(2));
      v.entity.setEulerAngles(0, v.yaw, 0);
    }
  }
  return { update, list };
}
