import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  let audioCtx = null, engineOsc = null, engineGain = null;

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function startEngineSound() {
    try {
      ensureAudio();
      if (engineOsc) return;
      engineOsc = audioCtx.createOscillator();
      engineGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(145, audioCtx.currentTime);
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.setValueAtTime(38, audioCtx.currentTime);
      engineGain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(audioCtx.destination);
      engineOsc.start();
    } catch (e) {}
  }

  function updateEngineSound(speed, maxSpeed) {
    if (!engineOsc || !audioCtx) return;
    try {
      const ratio = Math.min(1, Math.abs(speed) / maxSpeed);
      engineOsc.frequency.setTargetAtTime(38 + ratio * 85, audioCtx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.05 + ratio * 0.07, audioCtx.currentTime, 0.08);
    } catch (e) {}
  }

  function stopEngineSound() {
    try {
      if (engineOsc) { engineOsc.stop(); engineOsc.disconnect(); engineOsc = null; }
    } catch (e) {}
  }

  function playHorn() {
    try {
      ensureAudio();
      const now = audioCtx.currentTime;
      for (const freq of Array.of(420, 520)) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch (e) {}
  }

  function buildPubgCar(type, color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.gloss = 0.85; bodyMat.metalness = 0.55; bodyMat.useMetalness = true; bodyMat.update();
    const darkMat = mat(0.12, 0.13, 0.15);
    const rimMat = mat(0.8, 0.82, 0.86);
    rimMat.metalness = 0.8; rimMat.gloss = 0.9; rimMat.update();
    const lightOffMat = mat(0.4, 0.4, 0.35);
    const lightOnMat = mat(1, 0.98, 0.85, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);

    if (type === 'buggy') {
      // PUBG Open Roll-Cage Buggy
      shape(root, 'box', Array.of(0, 0.5, 0), Array.of(1.7, 0.35, 3.8), bodyMat);
      shape(root, 'box', Array.of(0, 1.25, -0.2), Array.of(1.4, 0.08, 1.5), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, 0.45), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(-0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
      shape(root, 'box', Array.of(0.68, 0.9, -0.85), Array.of(0.07, 0.7, 0.07), darkMat);
    } else if (type === 'dacia') {
      // PUBG Classic Dacia 1300 Sedan
      shape(root, 'box', Array.of(0, 0.58, 0), Array.of(2.0, 0.55, 4.4), bodyMat);
      shape(root, 'box', Array.of(0, 1.15, -0.15), Array.of(1.75, 0.52, 2.1), bodyMat);
    } else {
      // PUBG Military UAZ Jeep + Spare Wheel on Back
      shape(root, 'box', Array.of(0, 0.7, 0), Array.of(2.15, 0.7, 4.2), bodyMat);
      shape(root, 'box', Array.of(0, 1.62, -0.45), Array.of(1.9, 0.12, 2.0), darkMat);
      shape(root, 'box', Array.of(-0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      shape(root, 'box', Array.of(0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      const spare = shape(root, 'cylinder', Array.of(0, 0.95, -2.18), Array.of(0.82, 0.3, 0.82), darkMat);
      spare.setLocalEulerAngles(90, 0, 0);
    }

    // Dashboard & Rotating Steering Wheel
    shape(root, 'box', Array.of(0, 0.96, 0.72), Array.of(1.65, 0.2, 0.35), darkMat);
    const steerPivot = new pc.Entity();
    steerPivot.setLocalPosition(-0.35, 1.1, 0.55);
    steerPivot.setLocalEulerAngles(65, 0, 0);
    root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.36, 0.05, 0.36), darkMat);
    shape(steerPivot, 'box', Array.of(0, 0.03, 0), Array.of(0.32, 0.02, 0.05), rimMat);

    // Headlights & SpotLight
    const hl1 = shape(root, 'box', Array.of(-0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    const hl2 = shape(root, 'box', Array.of(0.68, 0.68, 2.12), Array.of(0.38, 0.2, 0.05), lightOffMat);
    shape(root, 'box', Array.of(-0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);
    shape(root, 'box', Array.of(0.68, 0.68, -2.12), Array.of(0.38, 0.2, 0.05), tailMat);

    const spot = new pc.Entity();
    spot.addComponent('light', { type: 'spot', color: new pc.Color(1, 0.95, 0.8), intensity: 4.5, range: 60, innerConeAngle: 25, outerConeAngle: 45, castShadows: false });
    spot.setLocalPosition(0, 0.8, 2.15);
    spot.setLocalEulerAngles(-85, 0, 0);
    spot.enabled = false;
    root.addChild(spot);

    const wheels = Array.of();
    for (const wx of Array.of(-1.05, 1.05)) {
      for (const wz of Array.of(1.35, -1.35)) {
        const w = shape(root, 'cylinder', Array.of(wx, 0.44, wz), Array.of(0.88, 0.4, 0.88), darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, hl1, hl2, spot, lightOffMat, lightOnMat };
  }

  const spawns = Array.of(
    { type: 'uaz',   pos: Array.of(8, 0, 15),    yaw: 0,    color: Array.of(0.22, 0.34, 0.2) },  // Olive Military UAZ
    { type: 'dacia', pos: Array.of(-10, 0, -15), yaw: 180,  color: Array.of(0.85, 0.68, 0.15) }, // Yellow PUBG Dacia
    { type: 'buggy', pos: Array.of(50, 0, 35),   yaw: -90,  color: Array.of(0.85, 0.22, 0.15) }, // Red Roll-Cage Buggy
    { type: 'uaz',   pos: Array.of(-65, 0, -55), yaw: 90,   color: Array.of(0.18, 0.35, 0.65) }, // Blue UAZ
    { type: 'dacia', pos: Array.of(95, 0, -75),  yaw: 0,    color: Array.of(0.88, 0.88, 0.9) }   // White Dacia
  );

  const list = spawns.map(s => {
    const mesh = buildPubgCar(s.type, s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, driver: null, lightsOn: false, entity: mesh.root, mesh };
  });
    const carUI = document.createElement('div');
  Object.assign(carUI.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '998', display: 'none' });
  document.body.appendChild(carUI);

  const makeBtn = (text, styles) => {
    const b = document.createElement('button');
    b.textContent = text;
    Object.assign(b.style, { position: 'fixed', pointerEvents: 'auto', fontWeight: 'bold', border: '2px solid rgba(255,255,255,0.8)', borderRadius: '12px', color: '#fff', background: 'rgba(20,25,30,0.75)', userSelect: 'none', touchAction: 'none', cursor: 'pointer', ...styles });
    carUI.appendChild(b);
    return b;
  };

  const btnLeft = makeBtn('◀', { bottom: '30px', left: '25px', width: '75px', height: '75px', fontSize: '28px' });
  const btnRight = makeBtn('▶', { bottom: '30px', left: '115px', width: '75px', height: '75px', fontSize: '28px' });
  const btnBrake = makeBtn('BRAKE', { bottom: '30px', right: '115px', width: '75px', height: '85px', fontSize: '14px', background: 'rgba(200,40,40,0.8)' });
  const btnGas = makeBtn('GAS', { bottom: '30px', right: '25px', width: '75px', height: '105px', fontSize: '16px', background: 'rgba(40,170,60,0.85)' });
  const btnHorn = makeBtn('HORN', { top: '85px', right: '25px', padding: '10px 16px', fontSize: '14px', background: '#ff9800', color: '#000' });
  const btnLights = makeBtn('LIGHTS: OFF', { top: '135px', right: '25px', padding: '10px 14px', fontSize: '13px' });

  const btnEnterExit = document.createElement('button');
  Object.assign(btnEnterExit.style, { position: 'fixed', top: '185px', right: '25px', zIndex: '999', padding: '10px 16px', fontSize: '14px', fontWeight: 'bold', background: '#ff9800', color: '#000', border: '2px solid #fff', borderRadius: '10px', display: 'none', cursor: 'pointer', touchAction: 'manipulation' });
  document.body.appendChild(btnEnterExit);

  const ctrl = { left: false, right: false, gas: false, brake: false };
  const bindHold = (el, key) => {
    el.addEventListener('pointerdown', e => { e.stopPropagation(); ctrl[key] = true; el.style.transform = 'scale(0.93)'; });
    const release = () => { ctrl[key] = false; el.style.transform = 'scale(1)'; };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release); el.addEventListener('pointerleave', release);
  };
  bindHold(btnLeft, 'left'); bindHold(btnRight, 'right'); bindHold(btnGas, 'gas'); bindHold(btnBrake, 'brake');

  btnHorn.addEventListener('pointerdown', e => { e.stopPropagation(); playHorn(); });
  let toggleLights = false;
  btnLights.addEventListener('pointerdown', e => { e.stopPropagation(); toggleLights = true; });
  let btnPressed = false;
  btnEnterExit.addEventListener('pointerdown', e => { e.stopPropagation(); btnPressed = true; });
  window.addEventListener('keydown', e => { if (e.code === 'KeyH') playHorn(); if (e.code === 'KeyL') toggleLights = true; });

  const hud = document.getElementById('hud');
  const setFootHUDVisible = visible => {
    if (!hud) return;
    for (const child of hud.children) if (child.id !== 'info') child.style.display = visible ? '' : 'none';
  };
  function toggleGunMeshes(camera, visible) { for (const c of camera.children) c.enabled = visible; }

  function update(dt, input, player, camera) {
    let nearest = null, minDist = 4.5;
    for (const v of list) {
      const d = Math.hypot(v.pos.at(0) - player.pos.at(0), v.pos.at(2) - player.pos.at(2));
      if (d < minDist) { minDist = d; nearest = v; }
    }

    if (player.vehicle) {
      btnEnterExit.style.display = 'block'; btnEnterExit.textContent = 'EXIT CAR [E]'; btnEnterExit.style.background = '#f44336'; btnEnterExit.style.color = '#fff';
      carUI.style.display = 'block'; setFootHUDVisible(false); toggleGunMeshes(camera, false);
    } else {
      carUI.style.display = 'none'; setFootHUDVisible(true); toggleGunMeshes(camera, true);
      if (nearest) {
        btnEnterExit.style.display = 'block'; btnEnterExit.textContent = 'DRIVE [E]'; btnEnterExit.style.background = '#ff9800'; btnEnterExit.style.color = '#000';
      } else {
        btnEnterExit.style.display = 'none';
      }
    }

    if (input.drive || btnPressed) {
      input.drive = false; btnPressed = false;
      if (player.vehicle) {
        const v = player.vehicle, rad = v.yaw * Math.PI / 180;
        player.pos.splice(0, 3, v.pos.at(0) - Math.cos(rad) * 2.5, 0, v.pos.at(2) + Math.sin(rad) * 2.5);
        player.yaw = v.yaw; player.pitch = 0; v.driver = null; player.vehicle = null;
        stopEngineSound();
      } else if (nearest && !nearest.driver) {
        player.vehicle = nearest; nearest.driver = player; player.yaw = nearest.yaw; player.pitch = 0;
        btnLights.textContent = nearest.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
        startEngineSound();
      }
    }

    for (const v of list) {
      if (v.driver === player) {
        if (toggleLights) {
          toggleLights = false; v.lightsOn = !v.lightsOn; v.mesh.spot.enabled = v.lightsOn;
          const m = v.lightsOn ? v.mesh.lightOnMat : v.mesh.lightOffMat;
          v.mesh.hl1.render.material = m; v.mesh.hl2.render.material = m;
          btnLights.textContent = v.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
          btnLights.style.background = v.lightsOn ? '#fdd835' : 'rgba(20,25,30,0.75)';
          btnLights.style.color = v.lightsOn ? '#000' : '#fff';
        }

        const axes = input.axes(), ax = axes.at(0), ay = axes.at(1);
        const gasInput = (ctrl.gas || ay > 0.2) ? 1 : 0;
        const brakeInput = (ctrl.brake || ay < -0.2) ? 1 : 0;
        const steerInput = (ctrl.right || ax > 0.2 ? 1 : 0) - (ctrl.left || ax < -0.2 ? 1 : 0);

        const maxSpeed = 28, accel = 20, brakePower = 30, friction = 7;
        if (gasInput) v.speed = Math.min(maxSpeed, v.speed + accel * dt);
        else if (brakeInput) v.speed = v.speed > 0.5 ? Math.max(0, v.speed - brakePower * dt) : Math.max(-maxSpeed * 0.45, v.speed - accel * 0.8 * dt);
        else v.speed = v.speed > 0 ? Math.max(0, v.speed - friction * dt) : Math.min(0, v.speed + friction * dt);

        v.steerAngle += (steerInput * 55 - v.steerAngle) * Math.min(1, 10 * dt);
        v.mesh.steerPivot.setLocalEulerAngles(65, -v.steerAngle, 0);

        if (Math.abs(v.speed) > 0.4) v.yaw -= steerInput * 105 * (v.speed > 0 ? 1 : -1) * dt;

        const rad = v.yaw * Math.PI / 180, vx = Math.sin(rad) * v.speed * dt, vz = Math.cos(rad) * v.speed * dt;
        const prevX = v.pos.at(0), prevZ = v.pos.at(2);
        move(v.pos, Array.of(vx, 0, vz), 1.8, world.boxes);
        if (Math.hypot(v.pos.at(0) - prevX, v.pos.at(2) - prevZ) < Math.hypot(vx, vz) * 0.5) v.speed *= 0.2;

        if (world.targets && Math.abs(v.speed) > 5) {
          for (const t of world.targets) {
            if (t.hp > 0) {
              const tPos = t.entity.getPosition();
              if (Math.hypot(tPos.x - v.pos.at(0), tPos.z - v.pos.at(2)) < 2.4) {
                t.hp = 0; t.entity.setLocalEulerAngles(85, v.yaw, 0); t.entity.setPosition(tPos.x, 0.2, tPos.z); playHorn();
              }
            }
          }
        }

        updateEngineSound(v.speed, maxSpeed);
        player.pos.splice(0, 3, v.pos.at(0), v.pos.at(1), v.pos.at(2));

        camera.setPosition(
          v.pos.at(0) + Math.sin(rad) * 0.28 + Math.cos(rad) * 0.35,
          v.pos.at(1) + 1.34,
          v.pos.at(2) + Math.cos(rad) * 0.28 - Math.sin(rad) * 0.35
        );
        camera.setEulerAngles(-4, v.yaw + 180, 0);
      } else {
        v.speed *= Math.pow(0.1, dt);
      }
      v.entity.setPosition(v.pos.at(0), v.pos.at(1), v.pos.at(2));
      v.entity.setEulerAngles(0, v.yaw, 0);
    }
  }
  return { update, list };
}
