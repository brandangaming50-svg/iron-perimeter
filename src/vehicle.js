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
      const ratio = Math.min(1.4, Math.abs(speed) / maxSpeed);
      engineOsc.frequency.setTargetAtTime(38 + ratio * 95, audioCtx.currentTime, 0.08);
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
    const rimMat = mat(0.85, 0.88, 0.92);
    rimMat.metalness = 0.8; rimMat.gloss = 0.9; rimMat.update();
    const lightOffMat = mat(0.4, 0.4, 0.35);
    const lightOnMat = mat(1, 0.98, 0.85, true);
    const tailMat = mat(0.9, 0.1, 0.1, true);
    const flameMat = mat(0.1, 0.85, 1.0, true);

    if (type === 'buggy') {
      shape(root, 'box', Array.of(0, 0.52, 0), Array.of(1.85, 0.38, 3.9), bodyMat);
      shape(root, 'box', Array.of(0, 0.82, -1.25), Array.of(1.2, 0.45, 1.1), rimMat);
      shape(root, 'box', Array.of(0, 1.32, -0.15), Array.of(1.45, 0.08, 1.55), darkMat);
      shape(root, 'box', Array.of(-0.72, 0.95, 0.5), Array.of(0.08, 0.75, 0.08), darkMat);
      shape(root, 'box', Array.of(0.72, 0.95, 0.5), Array.of(0.08, 0.75, 0.08), darkMat);
      shape(root, 'box', Array.of(-0.72, 0.95, -0.85), Array.of(0.08, 0.75, 0.08), darkMat);
      shape(root, 'box', Array.of(0.72, 0.95, -0.85), Array.of(0.08, 0.75, 0.08), darkMat);
    } else if (type === 'dacia') {
      shape(root, 'box', Array.of(0, 0.58, 0), Array.of(2.0, 0.55, 4.4), bodyMat);
      shape(root, 'box', Array.of(0, 1.15, -0.15), Array.of(1.75, 0.52, 2.1), bodyMat);
    } else {
      shape(root, 'box', Array.of(0, 0.7, 0), Array.of(2.15, 0.7, 4.2), bodyMat);
      shape(root, 'box', Array.of(0, 1.62, -0.45), Array.of(1.9, 0.12, 2.0), darkMat);
      shape(root, 'box', Array.of(-0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      shape(root, 'box', Array.of(0.9, 1.28, 0.5), Array.of(0.07, 0.6, 0.07), darkMat);
      const spare = shape(root, 'cylinder', Array.of(0, 0.95, -2.18), Array.of(0.82, 0.3, 0.82), darkMat);
      spare.setLocalEulerAngles(90, 0, 0);
    }

    const boostFlame = shape(root, 'cone', Array.of(0, 0.75, -2.25), Array.of(0.55, 1.1, 0.55), flameMat);
    boostFlame.setLocalEulerAngles(-90, 0, 0);
    boostFlame.enabled = false;

    shape(root, 'box', Array.of(0, 0.96, 0.72), Array.of(1.65, 0.2, 0.35), darkMat);
    const steerPivot = new pc.Entity();
    steerPivot.setLocalPosition(-0.35, 1.1, 0.55);
    steerPivot.setLocalEulerAngles(65, 0, 0);
    root.addChild(steerPivot);
    shape(steerPivot, 'cylinder', Array.of(0, 0, 0), Array.of(0.36, 0.05, 0.36), darkMat);
    shape(steerPivot, 'box', Array.of(0, 0.03, 0), Array.of(0.32, 0.02, 0.05), rimMat);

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
    const wSize = type === 'buggy' ? 1.02 : 0.88;
    for (const wx of Array.of(-1.08, 1.08)) {
      for (const wz of Array.of(1.38, -1.38)) {
        const w = shape(root, 'cylinder', Array.of(wx, wSize / 2, wz), Array.of(wSize, 0.45, wSize), darkMat);
        w.setLocalEulerAngles(0, 0, 90);
        wheels.push(w);
      }
    }
    app.root.addChild(root);
    return { root, wheels, steerPivot, hl1, hl2, spot, lightOffMat, lightOnMat, boostFlame };
  }

  const spawns = Array.of(
    { type: 'uaz',   pos: Array.of(8, 0, 15),    yaw: 0,    color: Array.of(0.22, 0.34, 0.2) },
    { type: 'dacia', pos: Array.of(-10, 0, -15), yaw: 180,  color: Array.of(0.85, 0.68, 0.15) },
    { type: 'buggy', pos: Array.of(50, 0, 35),   yaw: -90,  color: Array.of(0.95, 0.25, 0.12) },
    { type: 'uaz',   pos: Array.of(-65, 0, -55), yaw: 90,   color: Array.of(0.18, 0.35, 0.65) },
    { type: 'dacia', pos: Array.of(95, 0, -75),  yaw: 0,    color: Array.of(0.88, 0.88, 0.9) }
  );

  const list = spawns.map(s => {
    const mesh = buildPubgCar(s.type, s.color);
    mesh.root.setPosition(...s.pos);
    mesh.root.setEulerAngles(0, s.yaw, 0);
    return { pos: Array.from(s.pos), yaw: s.yaw, speed: 0, steerAngle: 0, boostTimer: 0, driver: null, lightsOn: false, entity: mesh.root, mesh };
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
