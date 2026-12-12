import * as pc from 'playcanvas';
import { move } from './physics.js';
import { mat, shape } from './world.js';

export function createVehicles(app, world) {
  let audioCtx = null;
  function playHorn() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const tones = [ 420, 520 ];
      for (const freq of tones) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch (e) {}
  }

  function buildCarMesh(color) {
    const root = new pc.Entity();
    const bodyMat = mat(...color);
    bodyMat.shininess = 60;
    bodyMat.metalness = 0.4;
    bodyMat.useMetalness = true;
    bodyMat.update();

    const darkMat = mat(0.12, 0.13, 0.15);
    const glassMat = mat(0.1, 0.2, 0.28);
    glassMat.opacity = 0.45;
    glassMat.blendType = pc.BLEND_NORMAL;
    glassMat.update();

    const lightOffMat = mat(0.4, 0.4, 0.35);
    const lightOnMat = mat(1, 0.98, 0.85, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);

    // Chassis & Hood
    shape(root, 'box', [ 0, 0.65, 0 ], [ 2.1, 0.65, 4.2 ], bodyMat);
    // Cabin Pillars & Roof
    shape(root, 'box', [ 0, 1.55, -0.35 ], [ 1.85, 0.12, 1.9 ], bodyMat);
    shape(root, 'box', [ -0.85, 1.25, 0.55 ], [ 0.1, 0.55, 0.1 ], darkMat);
    shape(root, 'box', [ 0.85, 1.25, 0.55 ], [ 0.1, 0.55, 0.1 ], darkMat);
    // Dashboard & Steering Wheel inside for FPS Cockpit view
    shape(root, 'box', [ 0, 1.0, 0.65 ], [ 1.75, 0.25, 0.35 ], darkMat);
    const wheel = shape(root, 'cylinder', [ -0.42, 1.15, 0.45 ], [ 0.35, 0.06, 0.35 ], darkMat);
    wheel.setLocalEulerAngles(65, 0, 0);

    // Bumpers
    shape(root, 'box', [ 0, 0.45, 2.15 ], [ 2.2, 0.3, 0.25 ], darkMat);
    shape(root, 'box', [ 0, 0.45, -2.15 ], [ 2.2, 0.3, 0.25 ], darkMat);

    // Headlights & Taillights
    const hl1 = shape(root, 'box', [ -0.7, 0.7, 2.11 ], [ 0.4, 0.2, 0.05 ], lightOffMat);
    const hl2 = shape(root, 'box', [ 0.7, 0.7, 2.11 ], [ 0.4, 0.2, 0.05 ], lightOffMat);
    shape(root, 'box', [ -0.7, 0.7, -2.11 ], [ 0.4, 0.2, 0.05 ], tailMat);
    shape(root, 'box', [ 0.7, 0.7, -2.11 ], [ 0.4, 0.2, 0.05 ], tailMat);

    // Real SpotLight for Headlights
    const spot = new pc.Entity();
    spot.addComponent('light', {
      type: 'spot', color: new pc.Color(1, 0.95, 0.8), intensity: 4,
      range: 45, innerConeAngle: 25, outerConeAngle: 45, castShadows: false
    });
    spot.setLocalPosition(0, 0.8, 2.15);
    spot.setLocalEulerAngles(-85, 0, 0);
    spot.enabled = false;
    root.addChild(spot);

    // 4 Wheels
    const wheels = [];
    const wxList = [ -1.05, 1.05 ];
    const wzList = [ 1.3, -1.3 ];
    for (const wx of wxList) {
      for (const wz of wzList) {
        const w = shape(root, 'cylinder', [ wx, 0.42, wz ], [ 0.84, 0.38, 0.84 ], darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, hl1, hl2, spot, lightOffMat, lightOnMat };
  }

  const spawns = [
    { pos: [ 8, 0, 15 ], yaw: 0, color: [ 0.85, 0.2, 0.15 ] },
    { pos: [ -10, 0, -15 ], yaw: 180, color: [ 0.15, 0.45, 0.8 ] },
    { pos: [ 45, 0, 35 ], yaw: -90, color: [ 0.2, 0.65, 0.25 ] },
    { pos: [ -55, 0, -45 ], yaw: 90, color: [ 0.85, 0.65, 0.1 ] },
  ];

  const list = spawns.map(s => {
    const mesh = buildCarMesh(s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return {
      pos: [ ...s.pos ], yaw: s.yaw, speed: 0, driver: null, lightsOn: false,
      entity: mesh.root, mesh
    };
  });

  // --- CAR UI OVERLAY ---
  const carUI = document.createElement('div');
  Object.assign(carUI.style, {
    position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '998', display: 'none'
  });
  document.body.appendChild(carUI);

  const makeBtn = (text, styles) => {
    const b = document.createElement('button');
    b.textContent = text;
    Object.assign(b.style, {
      position: 'fixed', pointerEvents: 'auto', fontWeight: 'bold',
      border: '2px solid rgba(255,255,255,0.8)', borderRadius: '12px',
      color: '#fff', background: 'rgba(20,25,30,0.75)',
      userSelect: 'none', touchAction: 'none', cursor: 'pointer',
      ...styles
    });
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
  Object.assign(btnEnterExit.style, {
    position: 'fixed', top: '185px', right: '25px', zIndex: '999',
    padding: '10px 16px', fontSize: '14px', fontWeight: 'bold',
    background: '#ff9800', color: '#000', border: '2px solid #fff',
    borderRadius: '10px', display: 'none', cursor: 'pointer', touchAction: 'manipulation'
  });
  document.body.appendChild(btnEnterExit);

  const ctrl = { left: false, right: false, gas: false, brake: false };
  const bindHold = (el, key) => {
    el.addEventListener('pointerdown', e => { e.stopPropagation(); ctrl[key] = true; el.style.transform = 'scale(0.93)'; });
    const release = () => { ctrl[key] = false; el.style.transform = 'scale(1)'; };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('pointerleave', release);
  };
  bindHold(btnLeft, 'left');
  bindHold(btnRight, 'right');
  bindHold(btnGas, 'gas');
  bindHold(btnBrake, 'brake');

  btnHorn.addEventListener('pointerdown', e => { e.stopPropagation(); playHorn(); });

  let toggleLights = false;
  btnLights.addEventListener('pointerdown', e => { e.stopPropagation(); toggleLights = true; });

  let btnPressed = false;
  btnEnterExit.addEventListener('pointerdown', e => { e.stopPropagation(); btnPressed = true; });

  window.addEventListener('keydown', e => {
    if (e.code === 'KeyH') playHorn();
    if (e.code === 'KeyL') toggleLights = true;
  });

  const hud = document.getElementById('hud');
  const setFootHUDVisible = visible => {
    if (!hud) return;
    for (const child of hud.children) {
      if (child.id !== 'info') child.style.display = visible ? '' : 'none';
    }
  };

  function toggleGunMeshes(camera, visible) {
    for (const c of camera.children) c.enabled = visible;
  }

  function update(dt, input, player, camera) {
    let nearest = null, minDist = 4.5;
    for (const v of list) {
      const dx = v.pos[ 0 ] - player.pos[ 0 ];
      const dz = v.pos[ 2 ] - player.pos[ 2 ];
      const d = Math.hypot(dx, dz);
      if (d < minDist) { minDist = d; nearest = v; }
    }

    if (player.vehicle) {
      btnEnterExit.style.display = 'block';
      btnEnterExit.textContent = 'EXIT CAR [E]';
      btnEnterExit.style.background = '#f44336';
      btnEnterExit.style.color = '#fff';
      carUI.style.display = 'block';
      setFootHUDVisible(false);
      toggleGunMeshes(camera, false);
    } else {
      carUI.style.display = 'none';
      setFootHUDVisible(true);
      toggleGunMeshes(camera, true);
      if (nearest) {
        btnEnterExit.style.display = 'block';
        btnEnterExit.textContent = 'DRIVE [E]';
        btnEnterExit.style.background = '#ff9800';
        btnEnterExit.style.color = '#000';
      } else {
        btnEnterExit.style.display = 'none';
      }
    }

    if (input.drive || btnPressed) {
      input.drive = false;
      btnPressed = false;
      if (player.vehicle) {
        const v = player.vehicle;
        const rad = v.yaw * Math.PI / 180;
        player.pos[ 0 ] = v.pos[ 0 ] - Math.cos(rad) * 2.5;
        player.pos[ 2 ] = v.pos[ 2 ] + Math.sin(rad) * 2.5;
        player.pos[ 1 ] = 0;
        player.yaw = v.yaw;
        player.pitch = 0;
        v.driver = null;
        player.vehicle = null;
      } else if (nearest && !nearest.driver) {
        player.vehicle = nearest;
        nearest.driver = player;
        player.yaw = nearest.yaw;
        player.pitch = 0;
        btnLights.textContent = nearest.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
      }
    }

    for (const v of list) {
      if (v.driver === player) {
        if (toggleLights) {
          toggleLights = false;
          v.lightsOn = !v.lightsOn;
          v.mesh.spot.enabled = v.lightsOn;
          const m = v.lightsOn ? v.mesh.lightOnMat : v.mesh.lightOffMat;
          v.mesh.hl1.render.material = m;
          v.mesh.hl2.render.material = m;
          btnLights.textContent = v.lightsOn ? 'LIGHTS: ON' : 'LIGHTS: OFF';
          btnLights.style.background = v.lightsOn ? '#fdd835' : 'rgba(20,25,30,0.75)';
          btnLights.style.color = v.lightsOn ? '#000' : '#fff';
        }

        const axes = input.axes();
        const ax = axes[ 0 ];
        const ay = axes[ 1 ];
        const gasInput = (ctrl.gas || ay > 0.2) ? 1 : 0;
        const brakeInput = (ctrl.brake || ay < -0.2) ? 1 : 0;
